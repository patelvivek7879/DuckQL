import { LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { readSSE } from '../../../shared/sse';
import { useDuckdb } from '../../providers/DuckdbProvider';
import { runReadonlySQL } from './readonly-sql';

type CallMetadata = { id?: string; extra_content?: { google: { thought_signature: string } } };
type ToolResult = { call?: CallMetadata; sql: string; rows?: Record<string, unknown>[]; error?: string; truncated?: boolean };
type Card = ToolResult & { ms?: number; status: string };
export default function AgentPanel({ columns }: { columns: { column_name: string; column_type: string }[] }) {
  const { db } = useDuckdb();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [cards, setCards] = useState<Card[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [consent, setConsent] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const stop = () => { controller.current?.abort(); };
  async function ask(event: React.FormEvent) {
    event.preventDefault();
    if (!db || !question.trim() || !consent || controller.current) return;
    const abort = new AbortController(); controller.current = abort;
    setProgress('Connecting to Gemini…');
    setBusy(true); setAnswer(''); setCards([]); setError('');
    const schema = [{ table: 'data', columns: columns.map(column => ({ name: column.column_name, type: column.column_type })) }];
    const results: ToolResult[] = [];
    let errors = 0;
    try {
      for (let round = 0; round <= 3; round++) {
        abort.signal.throwIfAborted();
        setProgress(results.length ? (results.at(-1)?.error ? 'Gemini is correcting the SQL…' : 'Gemini is analyzing the results…') : 'Gemini is thinking…');
        const response = await fetch(results.length ? '/api/chat/continue' : '/api/chat', { method: 'POST', signal: abort.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, schema, ...(results.length ? { results } : {}) }) });
        if (!response.ok || !response.body) throw new Error(`Agent server unavailable (${response.status}). Check that npm run dev:all is running.`);
        let tool: { sql: string; call?: CallMetadata } | undefined;
        let done = false;
        for await (const event of readSSE(response.body)) {
          abort.signal.throwIfAborted();
          if (event.type === 'status' && typeof event.message === 'string') setProgress(event.message);
          if (event.type === 'token') {
            setProgress('Streaming answer…');
            setAnswer(text => text + event.text);
          }
          if (event.type === 'error') throw new Error(event.message);
          if (event.type === 'done') done = true;
          if (event.type === 'tool_call') {
            if (tool || results.length >= 3 || event.name !== 'run_readonly_sql' || typeof event.args?.sql !== 'string') throw new Error('Agent tool limit reached or invalid tool request.');
            tool = { ...event.args, call: event.call };
          }
        }
        if (!done) throw new Error('Agent stream disconnected. Please try again.');
        if (!tool) break;
        const sql = tool.sql;
        setAnswer('');
        const index = results.length;
        setProgress('Running SQL in your browser…');
        setCards(items => [...items, { sql, status: 'Running…' }]);
        const start = performance.now();
        let result: ToolResult;
        try { result = { sql, call: tool.call, ...await runReadonlySQL(db, sql, abort.signal) }; }
        catch (failure) {
          abort.signal.throwIfAborted();
          errors++;
          result = { sql, call: tool.call, error: failure instanceof Error ? failure.message : 'SQL failed' };
        }
        abort.signal.throwIfAborted();
        setCards(items => items.map((card, i) => i === index ? { ...result, ms: Math.round(performance.now() - start), status: result.error ? 'Failed' : 'Complete' } : card));
        results.push(result);
        if (errors > 1) throw new Error('SQL failed after one correction attempt. Try rephrasing your question.');
      }
    } catch (failure) {
      setError(abort.signal.aborted ? 'Stopped.' : failure instanceof Error ? failure.message : 'Agent failed.');
      setCards(items => items.map(card => card.status === 'Running…' ? { ...card, status: 'Stopped' } : card));
    } finally { if (controller.current === abort) { controller.current = null; setBusy(false); setProgress(''); } }
  }
  return <aside className="absolute inset-0 z-20 flex w-full min-h-0 flex-col border-l bg-background lg:static lg:z-auto lg:w-96 shrink-0" aria-label="Data agent">
    <header className="border-b p-4 font-semibold">Ask your data <span className="text-xs font-normal text-muted-foreground">Gemini</span></header>
    <div className="flex-1 min-h-0 overflow-auto p-4 space-y-4">
      {!busy && !cards.length && !answer && <p className="text-sm text-muted-foreground">Try “Which region generated the most revenue?” SQL runs in your browser.</p>}
      {cards.map((card, index) => <article key={index} className="rounded border p-3 space-y-2 text-xs">
        <div className="flex justify-between"><strong>run_readonly_sql</strong><span>{card.status}{card.ms !== undefined ? ` · ${card.ms} ms` : ''}</span></div>
        <pre className="whitespace-pre-wrap break-words rounded bg-muted p-2">{card.sql}</pre>
        {card.error && <p className="text-destructive">{card.error}</p>}
        {card.rows && <><p>{card.rows.length} rows{card.truncated ? ' · truncated preview' : ''}</p><div className="overflow-auto max-h-52"><table className="w-full text-left"><thead><tr>{Object.keys(card.rows[0] ?? {}).map(key => <th key={key} className="p-1 border-b">{key}</th>)}</tr></thead><tbody>{card.rows.map((row, i) => <tr key={i}>{Object.entries(row).map(([key, value]) => <td key={key} className="p-1 border-b whitespace-nowrap">{value == null ? 'NULL' : typeof value === 'object' ? JSON.stringify(value) : String(value)}</td>)}</tr>)}</tbody></table></div></>}
      </article>)}
      {answer && <p className="text-sm whitespace-pre-wrap" aria-live="polite">{answer}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
    {busy && <div role="status" aria-live="polite" className="flex shrink-0 items-center gap-2 border-t bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
      <LoaderCircle aria-hidden="true" className="size-4 shrink-0 animate-spin motion-reduce:animate-none" />
      <span>{progress}</span>
    </div>}
    <form onSubmit={ask} className="shrink-0 border-t p-4 space-y-3">
      <label className="flex gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={consent} disabled={busy} onChange={event => setConsent(event.target.checked)} />Allow sending my question, schema, and up to 50 result rows to Google Gemini through the local server.</label>
      <textarea aria-label="Ask a question about your data" placeholder="Ask about this dataset…" maxLength={2000} value={question} disabled={busy} onChange={event => setQuestion(event.target.value)} className="w-full rounded border bg-background p-2 text-sm resize-none" rows={2} />
      <div className="flex justify-end gap-2">{busy ? <button type="button" onClick={stop} className="rounded border px-3 py-2 text-sm">Stop</button> : <button disabled={!consent || !question.trim()} className="rounded bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50 cursor-pointer">Ask Gemini</button>}</div>
    </form>
  </aside>;
}
