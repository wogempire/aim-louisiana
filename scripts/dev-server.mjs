// Local preview: serves ./public (run `npm run build` first) and runs the /api functions the way Vercel does.
//   npm run serve            (http://localhost:8000)
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, dirname, normalize } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.PORT || 8000);
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".mp4": "video/mp4", ".woff2": "font/woff2", ".json": "application/json", ".txt": "text/plain" };

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    const api = url.pathname.match(/^\/api\/([a-z-]+)\/?$/);
    if (api) {
      const chunks = []; for await (const c of req) chunks.push(c);
      const raw = Buffer.concat(chunks).toString("utf8");
      try { req.body = raw && /json/.test(req.headers["content-type"] || "") ? JSON.parse(raw) : raw; } catch { req.body = raw; }
      res.status = (code) => { res.statusCode = code; return res; };
      res.json = (data) => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(data)); return res; };
      const mod = await import(pathToFileURL(join(root, "api", `${api[1]}.js`)).href);
      return await mod.default(req, res);
    }
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
    let file = join(root, "public", path);
    if ((await stat(file).catch(() => null))?.isDirectory()) file = join(file, "index.html");
    const data = await readFile(file);
    res.setHeader("content-type", types[extname(file)] || "application/octet-stream");
    res.end(data);
  } catch (err) {
    if (err?.code === "ENOENT" || err?.code === "ERR_MODULE_NOT_FOUND") { res.statusCode = 404; return res.end("Not found"); }
    console.error(err); res.statusCode = 500; res.end("Server error");
  }
}).listen(port, () => console.log(`AIM Louisiana preview: http://localhost:${port}`));
