// The notepad server. Serves the page and stores all notes in one notes.json
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FILE = process.env.MEMO_FILE || path.join(HERE, 'notes.json');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

async function readNotes() {
  try { return await fs.readFile(FILE, 'utf8'); }
  catch (e) { if (e.code === 'ENOENT') return '[]'; throw e; }
}

// Writes a temp file, then renames it, so the original survives if writing stops halfway
async function writeNotes(text) {
  const notes = JSON.parse(text);
  const temp = `${FILE}.${process.hrtime.bigint()}.tmp`;
  await fs.writeFile(temp, JSON.stringify(notes, null, 2));
  await fs.rename(temp, FILE);
}

async function bodyOf(req) {
  const parts = [];
  for await (const part of req) parts.push(part);
  return Buffer.concat(parts).toString('utf8');
}

export const server = http.createServer(async (req, res) => {
  try {
    if (req.url === '/api/notes' && req.method === 'GET') {
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(await readNotes());
    }
    if (req.url === '/api/notes' && req.method === 'PUT') {
      await writeNotes(await bodyOf(req));
      res.writeHead(204);
      return res.end();
    }
    const name = req.url === '/' ? 'index.html' : path.basename(req.url);
    const page = await fs.readFile(path.join(HERE, 'public', name));
    res.writeHead(200, { 'content-type': (TYPES[path.extname(name)] || 'text/plain') + '; charset=utf-8' });
    res.end(page);
  } catch (e) {
    res.writeHead(e.code === 'ENOENT' ? 404 : 500);
    res.end();
  }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(4170, '127.0.0.1', () => console.log('Notepad: http://localhost:4170'));
}
