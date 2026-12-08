// Builds the public site into ./public (the only directory Vercel serves):
//   src/pages + src/partials -> public/**/index.html, and assets/ -> public/assets/.
// No dependencies. Vercel runs this on every deploy (see vercel.json); public/ is not committed.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, cpSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pub = join(root, "public");
rmSync(pub, { recursive: true, force: true });
mkdirSync(pub, { recursive: true });
cpSync(join(root, "assets"), join(pub, "assets"), { recursive: true });
const partial = (name) => readFileSync(join(root, "src/partials", `${name}.html`), "utf8").trim();

for (const file of readdirSync(join(root, "src/pages")).filter((f) => f.endsWith(".html"))) {
  const raw = readFileSync(join(root, "src/pages", file), "utf8");
  const match = raw.match(/^<!--(\{.*?\})-->\s*/s);
  if (!match) throw new Error(`${file}: missing front-matter comment`);
  const meta = JSON.parse(match[1]);
  let html = partial("layout").replace("{{>body}}", () => raw.slice(match[0].length).trim());
  for (let pass = 0; pass < 3; pass++) {
    html = html.replace(/\{\{>([\w-]+)\}\}/g, (_, name) => partial(name));
  }
  html = html.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (key in meta) return meta[key];
    if (key === "scripts" || key === "bodyClass" || key === "robots") return "";
    throw new Error(`${file}: unknown variable ${key}`);
  });
  const out = join(pub, meta.out);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html + "\n");
  console.log("built", meta.out);
}
