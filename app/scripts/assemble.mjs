// Gathers the live website (games/docs) and Ad Free Sudoku into app/www so the Android app works fully offline.
// Layout keeps the website's own links working:  www/games/... (hub + games)  and  www/adfreesudoku/index.html
import fs from "node:fs";
import path from "node:path";
import url from "node:url";
const here = path.dirname(url.fileURLToPath(import.meta.url));
const app = path.resolve(here, ".."), www = path.join(app, "www");
const docs = path.resolve(app, "../docs");
const sudoku = path.resolve(process.env.SUDOKU_DIR || path.resolve(app, "../../adfreesudoku"));
const fail = m => { console.error("assemble: " + m); process.exit(1); };
if(!fs.existsSync(path.join(docs, "index.html"))) fail("no hub at " + docs);
if(!fs.existsSync(path.join(sudoku, "index.html"))) fail("no Sudoku at " + sudoku + " (set SUDOKU_DIR)");
fs.rmSync(www, {recursive:true, force:true});
fs.cpSync(docs, path.join(www, "games"), {recursive:true, filter: s => !/(^|\/)(CNAME|\.nojekyll|\.DS_Store)$/.test(s)});
fs.mkdirSync(path.join(www, "adfreesudoku"), {recursive:true});
fs.copyFileSync(path.join(sudoku, "index.html"), path.join(www, "adfreesudoku", "index.html"));
if(fs.existsSync(path.join(sudoku, "privacy"))) fs.cpSync(path.join(sudoku, "privacy"), path.join(www, "adfreesudoku", "privacy"), {recursive:true});
fs.writeFileSync(path.join(www, "index.html"),
  '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<meta http-equiv="refresh" content="0;url=games/index.html"><style>html,body{background:#101820;margin:0}</style></head>' +
  '<body><script>location.replace("games/index.html")</script></body></html>\n');
// The app's local server sends any folder address (like "twos/") to the start page, so point links at index.html.
const hub = path.join(www, "games", "index.html");
let hubHtml = fs.readFileSync(hub, "utf8");
hubHtml = hubHtml.replace(/url:"([^"]*\/)"/g, 'url:"$1index.html"').replace(/href="([\w-]+\/)"/g, 'href="$1index.html"');
if(/url:"[^"]*\/"/.test(hubHtml)) fail("a hub link still ends in a folder");
fs.writeFileSync(hub, hubHtml);
for(const f of walk(www)) if(f.endsWith(".html")){
  const h = fs.readFileSync(f, "utf8");
  for(const m of h.matchAll(/(?:url:|href=)"((?:\.\.\/)?[\w-]+\/index\.html)"/g))
    if(!fs.existsSync(path.resolve(path.dirname(f), m[1]))) fail("broken link " + m[1] + " in " + path.relative(www, f)); }
// every page in the app must be self-contained: no outside scripts, styles or fonts
let pages = 0;
for(const f of walk(www)) if(f.endsWith(".html")){ pages++;
  const h = fs.readFileSync(f, "utf8");
  if(/<script[^>]+src=["']https?:|<link[^>]+href=["']https?:[^"']*\.(css|js)/i.test(h)) fail("outside file referenced in " + path.relative(www, f)); }
console.log("assemble: " + pages + " pages into " + path.relative(process.cwd(), www));
function* walk(d){ for(const e of fs.readdirSync(d, {withFileTypes:true})){ const p = path.join(d, e.name); if(e.isDirectory()) yield* walk(p); else yield p; } }
