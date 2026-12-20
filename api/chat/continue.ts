// api/chat/continue.ts
// import { ContinueRequest, buildMessages, streamGemini } from '../../server/agent-core.js';
import { ContinueRequest, buildMessages, streamGemini } from '../../server/agent-core';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const parsed = ContinueRequest.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid request' });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');

  const emit = (type, value) =>
    res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...value })}\n\n`);

  const results = parsed.data.results ?? [];
  const withTools = results.length < 3 && results.filter(r => r.error).length <= 1;

  try {
    for await (const event of streamGemini(buildMessages(parsed.data), withTools)) {
      emit(event.type, event);
    }
  } catch (error) {
    emit('error', { message: error instanceof Error ? error.message : 'Agent request failed.' });
  } finally {
    emit('done', {});
    res.end();
  }
}