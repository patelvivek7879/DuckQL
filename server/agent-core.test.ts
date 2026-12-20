import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { ChatRequest, ContinueRequest, buildMessages, streamGemini } from './agent-core.ts';
import { readSSE } from '../shared/sse.ts';
import { validateSelectAST } from '../src/features/agent/readonly-sql.ts';

const schema = [{ table: 'data' as const, columns: [{ name: 'region', type: 'VARCHAR' }] }];
const request = { question: 'Which region has the most revenue?', schema };
function stream(text: string) {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream<Uint8Array>({ start(controller) { for (let i = 0; i < bytes.length; i += 3) controller.enqueue(bytes.slice(i, i + 3)); controller.close(); } });
}
test('SSE handles fragmented UTF-8, CRLF and done sentinel', async () => {
  const values = [];
  for await (const event of readSSE(stream('data: {"text":"héllo"}\r\n\r\ndata: [DONE]\r\n\r\n'))) values.push(event);
  assert.deepEqual(values, [{ text: 'héllo' }]);
});
test('request boundaries and continuation history', () => {
  assert.equal(ChatRequest.safeParse({ ...request, question: '' }).success, false);
  assert.equal(ContinueRequest.safeParse({ ...request, results: [{ sql: 'SELECT 1', rows: Array(51).fill({}) }] }).success, false);
  assert.equal(ContinueRequest.safeParse({ ...request, results: [{ sql: 'SELECT 1', rows: [], error: 'bad' }] }).success, false);
  const messages = buildMessages({ ...request, results: [{ sql: 'SELECT bad FROM data', error: 'Column missing' }] });
  assert.equal(messages.length, 4);
  assert.match(JSON.stringify(messages), /tool_call_id/);
});
test('Gemini stream assembles tool fragments and passes abort signal', async () => {
  process.env.GEMINI_API_KEY = 'test-only';
  const signal = new AbortController().signal;
  const mock: typeof fetch = async (_url, init) => {
    assert.equal(init?.signal, signal);
    assert.match(String(init?.body), /run_readonly_sql/);
    return new Response(stream([
      { choices: [{ delta: { tool_calls: [{ index: 0, id: 'call_1', extra_content: { google: { thought_signature: 'opaque-provider-metadata' } }, function: { name: 'run_readonly_sql', arguments: '{"sql":"SELECT ' } }] } }] },
      { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: '1"}' } }] } }] },
    ].map(value => `data: ${JSON.stringify(value)}\n\n`).join('') + 'data: [DONE]\n\n'));
  };
  const events = [];
  for await (const event of streamGemini(buildMessages(request), true, signal, mock)) events.push(event);
  assert.deepEqual(events, [{ type: 'tool_call', name: 'run_readonly_sql', args: { sql: 'SELECT 1' }, call: { id: 'call_1', extra_content: { google: { thought_signature: 'opaque-provider-metadata' } } } }]);
  assert.match(JSON.stringify(buildMessages({ ...request, results: [{ sql: 'SELECT 1', rows: [{ value: 1 }], call: { id: 'call_1', extra_content: { google: { thought_signature: 'opaque-provider-metadata' } } } }] })), /opaque-provider-metadata/);
  await assert.rejects(async () => { for await (const _event of streamGemini([], false, signal, async () => new Response('', { status: 401 }))) { assert.ok(_event); } }, /401/);
});
test('actual DuckDB WASM: SELECT, Parquet schema, aggregate and blocked unsafe ASTs', async () => {
  const require = createRequire(import.meta.url);
  const duckdb = require('@duckdb/duckdb-wasm/dist/duckdb-node-blocking.cjs');
  const db = await duckdb.createDuckDB({ mvp: { mainModule: require.resolve('@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm') } }, new duckdb.VoidLogger(), duckdb.NODE_RUNTIME);
  await db.instantiate();
  const connection = db.connect();
  try {
    db.registerFileBuffer('sample.parquet', new Uint8Array(readFileSync(new URL('../public/samples/orders.parquet', import.meta.url))));
    connection.query("CREATE VIEW data AS SELECT * FROM read_parquet('sample.parquet')");
    const ast = (sql: string) => JSON.parse(String(connection.query(`SELECT json_serialize_sql('${sql.replaceAll("'", "''")}') AS ast`).toArray()[0].ast));
    for (const sql of ["SELECT 1 AS id, 'hello' AS msg", 'SELECT * FROM data LIMIT 5', 'SELECT region, SUM(revenue) AS total FROM data GROUP BY region ORDER BY total DESC']) {
      validateSelectAST(ast(sql));
      assert.ok(connection.query(sql).numRows > 0);
    }
    assert.equal(connection.query('DESCRIBE data').numRows, 6);
    assert.equal(String(connection.query('SELECT COUNT(*) AS n FROM data').toArray()[0].n), '240');
    for (const sql of ['DELETE FROM data', 'SELECT 1; SELECT 2', "SELECT * FROM read_csv('https://example.com')", 'SELECT * FROM information_schema.tables', "SELECT nextval('seq')", 'SELECT * FROM range(100)', 'WITH x AS (SELECT * FROM data) SELECT * FROM x', 'SELECT * FROM data JOIN data AS b ON true']) assert.throws(() => validateSelectAST(ast(sql)), Error, sql);
  } finally { connection.close(); db.reset(); }
});

test('Express adapter: validation, origin rejection, SSE tool and grounded continuation', async () => {
  const { app } = await import('./index.ts');
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const url = `http://127.0.0.1:${address.port}`;
  const originalFetch = globalThis.fetch;
  const providerRequests: Record<string, unknown>[] = [];
  globalThis.fetch = async (input, init) => {
    if (!String(input).startsWith('https://generativelanguage.googleapis.com/')) return originalFetch(input, init);
    const body = JSON.parse(String(init?.body)); providerRequests.push(body);
    const delta = body.messages.some((message: { role: string }) => message.role === 'tool')
      ? { content: 'North generated the most revenue.' }
      : { tool_calls: [{ index: 0, function: { name: 'run_readonly_sql', arguments: JSON.stringify({ sql: 'SELECT region, SUM(revenue) FROM data GROUP BY region' }) } }] };
    return new Response(stream(`data: ${JSON.stringify({ choices: [{ delta }] })}\n\ndata: [DONE]\n\n`));
  };
  const post = (route: string, body: unknown, origin = 'http://localhost:5173') => originalFetch(url + route, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(body) });
  try {
    assert.equal((await post('/api/chat', {})).status, 400);
    assert.equal((await post('/api/chat', request, 'https://untrusted.example')).status, 403);
    const first = await post('/api/chat', request);
    assert.match(first.headers.get('content-type') ?? '', /text\/event-stream/);
    assert.match(await first.text(), /event: tool_call/);
    const final = await post('/api/chat/continue', { ...request, results: [{ sql: 'SELECT region, SUM(revenue) FROM data GROUP BY region', rows: [{ region: 'North', revenue: 123 }] }] });
    assert.match(await final.text(), /North generated the most revenue/);
    assert.match(JSON.stringify(providerRequests[1]), /123/);
    assert.equal((await post('/api/chat/continue', { ...request, results: Array(4).fill({ sql: 'SELECT 1', rows: [] }) })).status, 400);
  } finally {
    globalThis.fetch = originalFetch;
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
