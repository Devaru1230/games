// Builds the Ad Free Chess Mates puzzle bank with our own engine (games/chess/game.js).
// Every puzzle: White to move, a forced mate in exactly N (no faster mate), and only ONE first move that works.
// Run:  node tools/chess_gen.js N COUNT SEED [budget]   -> prints JSON lines {p: packed position, line: [moves...], n}
const fs=require('fs'), path=require('path');
const src=fs.readFileSync(path.resolve(__dirname,'../games/chess/game.js'),'utf8');
const CHESS=new Function(src.slice(src.indexOf('const CHESS'), src.indexOf('/* ---------- end of engine'))+'\nreturn CHESS;')();
const [N, COUNT, SEED, BUD] = process.argv.slice(2).map(Number);
let s = (SEED || 1) >>> 0; const rnd = n => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return Math.floor(((t ^ t >>> 14) >>> 0) / 4294967296 * n); };
const pick = a => a[rnd(a.length)];
const VAL = {Q:9,R:5,B:3,N:3,P:1};
const W_SETS = { 1:["QR","QB","QN","RR","RB","RN","QP","RBN","QNP","RRP","BBN","RNP"], 2:["QR","QB","QN","RR","RB","RN","RBN","QNP","RRP","BBN","RNP","QBP","RBP","RNN"],
  3:["QR","QB","QN","RR","RB","RN","RBN","QNP","RRP","BBN","RNP","QBP","RBP","RNN","QRP"], 4:["QR","QB","QN","RR","RB","RN","RBN","RRP","BBN","RNP","QBP","RBP","RNN","QRP","RBNP"] };
const B_SETS = ["", "P","PP","PPP","N","B","R","Q","NP","BP","RP","PPN","PPB","PPR","RN","RB","QP","NN","RPP","BNP"];
function position(){
  const b = new Array(64).fill(".");
  // Black's king mostly near an edge, where mates live
  const kr = rnd(10) < 7 ? pick([0,0,0,1,1,2]) : rnd(8), kf = rnd(10) < 4 ? pick([0,7,1,6]) : rnd(8);
  const bk = kr*8+kf; b[bk] = "k";
  let wk; do { wk = rnd(64); } while(Math.abs((wk>>3)-kr) <= 1 && Math.abs((wk&7)-kf) <= 1 || b[wk] !== ".");
  b[wk] = "K";
  const put = (ch, near) => { for(let t=0;t<60;t++){ let q;
      if(near){ const r = Math.min(7, Math.max(0, kr + rnd(5) - 2)), f = Math.min(7, Math.max(0, kf + rnd(5) - 2)); q = r*8+f; } else q = rnd(64);
      const r = q >> 3; if(b[q] !== ".") continue; if((ch === "P" || ch === "p") && (r === 0 || r === 7)) continue;
      if(ch === "P" && r === 1 && rnd(3)) continue;              // keep most White pawns off the 7th rank
      b[q] = ch; return true; } return false; };
  for(const c of pick(W_SETS[N])) if(!put(c, rnd(3) === 0)) return null;
  for(const c of pick(B_SETS)) if(!put(c.toLowerCase(), rnd(2) === 0)) return null;
  const pos = {b, w:true, ep:-1};
  if(CHESS.inCheck(pos, false) || CHESS.inCheck(pos, true)) return null;
  return pos;
}
function line(pos, n, budget){                               // main line: key, best defence, ... mate
  const out = []; const p = {b:pos.b.slice(), w:true, ep:-1};
  for(let k=n;k>=1;k--){ const m = CHESS.mateIn(p, k, budget); if(!m) return null; out.push(CHESS.mstr(m)); CHESS.make(p, m);
    if(k > 1){ const r = CHESS.defend(p, k-1, budget); if(!r) return null; out.push(CHESS.mstr(r)); CHESS.make(p, r); } }
  return CHESS.mated(p) ? out : null;
}
const seen = new Set(); let made = 0, tries = 0; const t0 = Date.now();
while(made < COUNT){
  tries++; const pos = position(); if(!pos) continue; const key = CHESS.pack(pos); if(seen.has(key)) continue; seen.add(key);
  if(!CHESS.moves({b:pos.b.slice(), w:false, ep:-1}).length) continue;     // Black must have moves of its own (no dead positions)
  const budget = {n:0, max:BUD || 400000};
  try{
    if(N > 1 && CHESS.dist(pos, N-1, budget)) continue;      // a faster mate exists: not a mate in N
    const keys = CHESS.keys(pos, N, budget, 2); if(keys.length !== 1) continue;
    const ln = line(pos, N, {n:0, max:2000000}); if(!ln || ln[0] !== CHESS.mstr(keys[0])) continue;
    // material sanity: White not hugely ahead (keeps puzzles from looking silly)
    let wm = 0, bm = 0; pos.b.forEach(c=>{ if(c !== "." && c.toUpperCase() !== "K"){ if(CHESS.white(c)) wm += VAL[c]; else bm += VAL[c.toUpperCase()]; } });
    if(wm - bm > 14) continue;
    console.log(JSON.stringify({p:key, line:ln, n:N})); made++;
  }catch(e){ if(e !== "budget") throw e; }
}
console.error("N="+N+" made "+made+" from "+tries+" tries in "+((Date.now()-t0)/1000).toFixed(1)+"s");
