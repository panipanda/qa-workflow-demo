import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createStore } from './store.mjs';

const store = createStore(process.env.DEMO_FAULT || 'none');
const port = Number(process.env.PORT || 4173);
const html = await readFile(new URL('./index.html', import.meta.url));

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  } else if (req.method === 'GET' && url.pathname === '/health') {
    json(res, 200, { status: 'ok' });
  } else if (req.method === 'GET' && url.pathname === '/api/entries') {
    const workerId = url.searchParams.get('workerId');
    if (!workerId) return json(res, 400, { error: 'WORKER_REQUIRED' });
    const entries = store.list(workerId);
    json(res, 200, { entries, totalSeconds: entries.reduce((n, e) => n + e.durationSeconds, 0) });
  } else if (req.method === 'POST' && url.pathname === '/api/entries') {
    try {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 8192) return json(res, 413, { error: 'PAYLOAD_TOO_LARGE' });
      }
      const result = store.submit(JSON.parse(body));
      json(res, result.status, result.entry ? { entry: result.entry } : { error: result.error });
    } catch {
      json(res, 400, { error: 'INVALID_JSON' });
    }
  } else json(res, 404, { error: 'NOT_FOUND' });
});

server.listen(port, '127.0.0.1', () => console.log(`Demo running: http://127.0.0.1:${port}`));
