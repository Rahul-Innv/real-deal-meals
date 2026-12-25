// Runs the server on this computer: node local.mjs, then connect to http://localhost:8787/mcp
import http from 'node:http';
import { handler } from './server.mjs';
const port = Number(process.env.PORT) || 8787;
http.createServer(async (req, res) => {
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '') || (req.headers.origin && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.origin))) { res.writeHead(403).end(); return; }
  const url = new URL(req.url, `http://localhost:${port}`);
  if (url.pathname !== '/mcp') { res.writeHead(404).end(); return; }
  const body = req.method === 'POST' ? Buffer.concat(await Array.fromAsync(req)) : undefined;
  const out = await handler.fetch(new Request(url, { method: req.method, headers: Object.entries(req.headers).filter(([k]) => k !== 'content-length'), body }));
  res.writeHead(out.status, Object.fromEntries(out.headers));
  if (out.body) for await (const c of out.body) res.write(c);
  res.end();
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/mcp`));
