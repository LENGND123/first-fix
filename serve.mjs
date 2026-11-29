import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = {
  '/': ['index.html', 'text/html'],
  '/style.css': ['style.css', 'text/css'],
  '/app.mjs': ['app.mjs', 'text/javascript'],
};
createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  if (!Object.hasOwn(files, pathname)) {
    response.writeHead(404).end();
    return;
  }
  const [name, type] = files[pathname];
  try {
    const body = await readFile(new URL('dist/' + name, import.meta.url));
    response.writeHead(200, { 'Content-Type': type + '; charset=utf-8' }).end(body);
  } catch {
    response.writeHead(500).end('Cannot read ' + name);
  }
}).listen(4173, 'localhost', () => console.log('First Fix: http://localhost:4173'));
