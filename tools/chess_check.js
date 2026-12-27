// Engine correctness: move counts ("perft") for standard positions must match the published numbers exactly.
const fs=require('fs'), path=require('path');
const src=fs.readFileSync(path.resolve(__dirname,'../games/chess/game.js'),'utf8');
const CHESS=new Function(src.slice(src.indexOf('const CHESS'), src.indexOf('/* ---------- end of engine'))+'\nreturn CHESS;')();
function fen(f){ const [bd,side,,ep]=f.split(' '); const b=[]; for(const ch of bd.replace(/\//g,'')){ if(/\d/.test(ch)) for(let i=0;i<+ch;i++) b.push('.'); else b.push(ch);} 
  let e=-1; if(ep && ep!=='-'){ e=(8-+ep[1])*8+'abcdefgh'.indexOf(ep[0]); } return {b, w:side==='w', ep:e}; }
function perft(pos,d){ if(!d) return 1; let n=0; for(const m of CHESS.moves(pos)){ const u=CHESS.make(pos,m); n+=perft(pos,d-1); CHESS.unmake(pos,u);} return n; }
const cases=[
 ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1',[20,400,8902,197281]],
 ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1',[14,191,2812,43238,674624]],
 ['n1n5/PPPk4/8/8/8/8/4Kppp/5N1N b - - 0 1',[24,496,9483,182838]],
 ['8/8/8/2k5/2pP4/8/B7/4K3 b - d3 0 3',[8,72,492,5380]],
 ['8/8/3k4/8/2pPp3/8/8/4K3 b - d3 0 1',[10,52,461,2799]],
];
let bad=0; for(const [f,want] of cases){ const pos=fen(f); want.forEach((w,i)=>{ const got=perft(pos,i+1); if(got!==w){bad++; console.log('FAIL',f,'depth',i+1,'got',got,'want',w);} }); }
console.log(bad?('FAIL  engine move counts: '+bad+' wrong'):'PASS  engine move counts match the published numbers for 4 standard positions');
module.exports={CHESS,fen};
