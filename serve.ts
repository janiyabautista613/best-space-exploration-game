// Local play server for Starfall Frontier: serves game/ on localhost so the
// game can be played and screenshotted in a desktop browser.
//   node serve.ts   ->  http://localhost:8080

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const gameDir = join(here, 'game');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript' };

const server = createServer(async (req, res) => {
  const path = (req.url ?? '/').split('?')[0].split('#')[0] || '/';
  const file = join(gameDir, path === '/' ? 'index.html' : decodeURIComponent(path));
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});

server.listen(8080, '127.0.0.1', () => {
  console.log('Starfall Frontier at http://localhost:8080');
});
