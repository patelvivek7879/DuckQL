import express from 'express';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import { ChatRequest, ContinueRequest, buildMessages, streamGemini } from './agent-core.ts';

try { loadEnvFile(fileURLToPath(new URL('../.env.local', import.meta.url))); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
export const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowed = ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:8787', 'http://127.0.0.1:8787'];
  if (origin && !allowed.includes(origin)) { res.status(403).json({ error: 'Origin not allowed' }); return; }
  if (req.method === 'POST' && !req.is('application/json')) { res.status(415).json({ error: 'JSON required' }); return; }
  next();
});
app.use(express.json({ limit: '256kb' }));
let active = 0;
for (const route of ['/api/chat', '/api/chat/continue']) app.post(route, async (req, res) => {
  const parsed = (route.endsWith('/continue') ? ContinueRequest : ChatRequest).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid request', details: parsed.error.flatten() }); return; }
  if (active >= 4) { res.status(429).json({ error: 'Too many active requests' }); return; }
  active++;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);
  res.on('close', () => controller.abort());
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.flushHeaders();
  const emit = (type: string, value: unknown) => { if (!res.destroyed) res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...value as object })}\n\n`); };
  try {
    const results = ContinueRequest.safeParse(parsed.data).data?.results ?? [];
    const withTools = results.length < 3 && results.filter(result => result.error).length <= 1;
    emit('status', { message: results.length ? (results.at(-1)?.error ? 'Gemini is correcting the SQL…' : 'Gemini is analyzing the results…') : 'Gemini is thinking…' });
    for await (const event of streamGemini(buildMessages(parsed.data), withTools, controller.signal)) emit(event.type, event);
  } catch (error) { emit('error', { message: controller.signal.aborted ? 'Request cancelled or timed out.' : error instanceof Error ? error.message : 'Agent request failed.' }); }
  finally { clearTimeout(timeout); active--; emit('done', {}); res.end(); }
});
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => { void _next; res.status(400).json({ error: error instanceof SyntaxError ? 'Invalid JSON' : 'Request rejected' }); });
if (process.argv[1] === fileURLToPath(import.meta.url)) app.listen(8787, '127.0.0.1', () => console.log('DuckQL agent: http://127.0.0.1:8787'));
