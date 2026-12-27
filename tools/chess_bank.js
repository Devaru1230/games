// Writes the puzzle bank into games/chess/game.js.  Run: node tools/chess_bank.js m1.jsonl m2.jsonl ...  (files from tools/chess_gen.js)
// tests/t_chess.js re-checks every puzzle in the bank with the engine: forced mate in exactly N, and ONE first move.
const fs=require('fs'), path=require('path');
const G=path.resolve(__dirname,'../games/chess/game.js'); let src=fs.readFileSync(G,'utf8');
const CHESS=new Function(src.slice(src.indexOf('const CHESS'), src.indexOf('/* ---------- end of engine'))+'\nreturn CHESS;')();
const rle=p=>p.replace(/\.+/g,m=>{ let o=''; let n=m.length; while(n>0){ const k=Math.min(9,n); o+=k; n-=k; } return o; });
const byN={}, seen=new Set();
for(const f of process.argv.slice(2)) for(const l of fs.readFileSync(f,'utf8').split('\n').filter(Boolean)){
  const z=JSON.parse(l); if(seen.has(z.p)) continue; seen.add(z.p);
  (byN[z.n]=byN[z.n]||[]).push(rle(z.p.slice(0,64))+'|'+z.line.join(' ')); }
const body='const CHESS_BANK = {\n'+Object.keys(byN).sort().map(n=>'  '+n+':`'+byN[n].join('\n')+'`').join(',\n')+'\n};';
src=src.replace(/const CHESS_BANK = \{[\s\S]*?\};/, body);
fs.writeFileSync(G, src);
console.log(Object.keys(byN).map(n=>'mate in '+n+': '+byN[n].length).join(', '));
