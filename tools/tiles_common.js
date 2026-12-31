// Marks the everyday words inside the Word Tiles list, for the friendly computer and the hints.
// Input: a plain list of common words, one per line. We use SCOWL (size 50, English/American/British),
// Copyright 2000-2018 Kevin Atkinson, used under its permissive licence (notice kept in game.js).
// Output: WT_COMMON in games/tiles/game.js, one bit per word of WT_DICT in its sorted order, base64.
// Run:  node tools/tiles_common.js common.txt
const fs=require('fs'), path=require('path');
const common=new Set(fs.readFileSync(process.argv[2],'utf8').split(/\s+/).filter(w=>/^[a-z]{2,11}$/.test(w)));
const p=path.resolve(__dirname,'../games/tiles/game.js'); let s=fs.readFileSync(p,'utf8');
const packed=/const WT_DICT = "([0-9a-z]+)";/.exec(s)[1];
const words=[]; let w="", i=0;
while(i<packed.length){ const k=packed.charCodeAt(i)-48; let j=++i; while(j<packed.length && packed.charCodeAt(j)>57) j++; w=w.slice(0,k)+packed.slice(i,j); words.push(w); i=j; }
const bits=new Uint8Array(Math.ceil(words.length/8)); let n=0;
words.forEach((w,k)=>{ if(common.has(w)){ bits[k>>3]|=1<<(k&7); n++; } });
const b64=Buffer.from(bits).toString('base64');
s=s.replace(/\n\/\* everyday words[^\n]*\*\/\nconst WT_COMMON = "[^"]*";/, "");
s=s.replace(/(\nconst WT_SOFT = "[^"]*";)/, '$1\n/* everyday words (SCOWL size 35, Copyright 2000-2018 Kevin Atkinson: permission to use, copy, modify, distribute and sell is granted provided this notice appears) */\nconst WT_COMMON = "'+b64+'";');
fs.writeFileSync(p,s); console.log("words", words.length, "everyday", n, "mask chars", b64.length);
