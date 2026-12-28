// Puts the Word Tiles word list into games/tiles/game.js.
// Input: a packed list (each word = shared-prefix digit + the rest, sorted) and a space-separated "computer avoids" list.
// The packed list is made from the public-domain ENABLE word list with rude words removed (tests/t_tiles.js re-checks it).
// Run:  node tools/tiles_words.js packed.txt soft.txt
const fs=require('fs'), path=require('path');
const [packed, soft]=process.argv.slice(2).map(f=>fs.readFileSync(f,'utf8').trim());
if(!/^[0-9a-z]+$/.test(packed) || !/^[a-z ]*$/.test(soft)) throw new Error("unexpected characters in the word files");
const p=path.resolve(__dirname,'../games/tiles/game.js'); let s=fs.readFileSync(p,'utf8');
const a=s.indexOf('/* ---------- word list ---------- */'), b=s.indexOf('/* ---------- end of word list ---------- */');
s=s.slice(0,a)+'/* ---------- word list ---------- */\nconst WT_DICT = "'+packed+'";\nconst WT_SOFT = "'+soft+'";\n'+s.slice(b);
fs.writeFileSync(p,s); console.log("words packed:", packed.length, "chars; computer avoids", soft.split(" ").length);
