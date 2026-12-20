// api/chat.ts
// import { ChatRequest, buildMessages, streamGemini } from '../server/agent-core.js';
// api/chat.ts
import { ChatRequest, buildMessages, streamGemini } from '../server/agent-core';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const parsed = ChatRequest.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid request' });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');

  const emit = (type, value) =>
    res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...value })}\n\n`);

  try {
    for await (const event of streamGemini(buildMessages(parsed.data), true)) {
      emit(event.type, event);
    }
  } catch (error) {
    emit('error', { message: error instanceof Error ? error.message : 'Agent request failed.' });
  } finally {
    emit('done', {});
    res.end();
  }
}