/* ---------- our own small chess engine: legal moves, check, mate search ----------
   Board: 64 squares, index r*8+f with r 0 = the 8th rank (top, Black's side). Pieces: "PNBRQK" White, "pnbrqk" Black, "." empty.
   No castling (puzzle positions never allow it). En passant is supported, because a defender may push a pawn two squares. */
const CHESS = {
  N8:[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]],
  K8:[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]],
  RD:[[-1,0],[1,0],[0,-1],[0,1]], BD:[[-1,-1],[-1,1],[1,-1],[1,1]],
  white(p){ return p >= "A" && p <= "Z"; },
  /* is square sq attacked by side byW (true = White)? */
  attacked(b, sq, byW){
    const r = sq >> 3, f = sq & 7;
    const P = byW ? "P" : "p", N = byW ? "N" : "n", B = byW ? "B" : "b", R = byW ? "R" : "r", Q = byW ? "Q" : "q", K = byW ? "K" : "k";
    const pr = byW ? r + 1 : r - 1;                     // a White pawn attacks upward (towards r-1), so it sits at r+1
    if(pr >= 0 && pr < 8){ if(f > 0 && b[pr*8 + f-1] === P) return true; if(f < 7 && b[pr*8 + f+1] === P) return true; }
    for(const [dr, df] of this.N8){ const y = r+dr, x = f+df; if(y >= 0 && y < 8 && x >= 0 && x < 8 && b[y*8+x] === N) return true; }
    for(const [dr, df] of this.K8){ const y = r+dr, x = f+df; if(y >= 0 && y < 8 && x >= 0 && x < 8 && b[y*8+x] === K) return true; }
    for(const [dr, df] of this.RD){ let y = r+dr, x = f+df; while(y >= 0 && y < 8 && x >= 0 && x < 8){ const p = b[y*8+x]; if(p !== "."){ if(p === R || p === Q) return true; break; } y += dr; x += df; } }
    for(const [dr, df] of this.BD){ let y = r+dr, x = f+df; while(y >= 0 && y < 8 && x >= 0 && x < 8){ const p = b[y*8+x]; if(p !== "."){ if(p === B || p === Q) return true; break; } y += dr; x += df; } }
    return false;
  },
  king(b, w){ return b.indexOf(w ? "K" : "k"); },
  inCheck(pos, w){ const k = this.king(pos.b, w); return k >= 0 && this.attacked(pos.b, k, !w); },
  /* every legal move for the side to move: {f, t, pr (promotion piece or ""), ep (true for en passant)} */
  moves(pos){
    const b = pos.b, w = pos.w, out = [];
    const own = p => p !== "." && this.white(p) === w, foe = p => p !== "." && this.white(p) !== w;
    for(let s=0;s<64;s++){ const p = b[s]; if(p === "." || this.white(p) !== w) continue;
      const r = s >> 3, f = s & 7, u = p.toUpperCase();
      if(u === "P"){ const dir = w ? -1 : 1, start = w ? 6 : 1, last = w ? 0 : 7, y = r + dir;
        const push = (t, ep)=>{ if((t >> 3) === last) for(const q of (w ? "QRBN" : "qrbn")) out.push({f:s, t, pr:q, ep:false}); else out.push({f:s, t, pr:"", ep:!!ep}); };
        if(y >= 0 && y < 8){
          if(b[y*8+f] === "."){ push(y*8+f); if(r === start && b[(y+dir)*8+f] === ".") out.push({f:s, t:(y+dir)*8+f, pr:"", ep:false}); }
          for(const dx of [-1, 1]){ const x = f+dx; if(x < 0 || x > 7) continue; const t = y*8+x;
            if(foe(b[t])) push(t); else if(t === pos.ep) push(t, true); } }
        continue; }
      const dirs = u === "N" ? this.N8 : u === "K" ? this.K8 : u === "R" ? this.RD : u === "B" ? this.BD : this.K8;
      const slide = u === "R" || u === "B" || u === "Q";
      for(const [dr, df] of dirs){ let y = r+dr, x = f+df;
        while(y >= 0 && y < 8 && x >= 0 && x < 8){ const t = y*8+x; if(own(b[t])) break; out.push({f:s, t, pr:"", ep:false}); if(b[t] !== "." || !slide) break; y += dr; x += df; } }
    }
    return out.filter(m=>{ const u = this.make(pos, m), bad = this.inCheck(pos, w); this.unmake(pos, u); return !bad; });
  },
  make(pos, m){
    const b = pos.b, u = {m, cap:b[m.t], ep:pos.ep, epSq:-1, epCap:"."};
    const p = b[m.f];
    if(m.ep){ const cs = (m.f & ~7) | (m.t & 7); u.epSq = cs; u.epCap = b[cs]; b[cs] = "."; }
    b[m.t] = m.pr || p; b[m.f] = ".";
    pos.ep = (p === "P" || p === "p") && Math.abs(m.t - m.f) === 16 ? (m.t + m.f) >> 1 : -1;
    pos.w = !pos.w; return u;
  },
  unmake(pos, u){
    const b = pos.b, m = u.m; pos.w = !pos.w;
    b[m.f] = m.pr ? (pos.w ? "P" : "p") : b[m.t]; b[m.t] = u.cap;
    if(u.epSq >= 0) b[u.epSq] = u.epCap; pos.ep = u.ep;
  },
  mated(pos){ return this.inCheck(pos, pos.w) && !this.moves(pos).length; },
  /* can the side to move force mate within n of its own moves? (counts nodes; gives up past budget.max) */
  mateIn(pos, n, budget){
    const ms = this.moves(pos);
    // try checks first: they finish most mates sooner
    if(n === 1){ for(const m of ms){ const u = this.make(pos, m); const ok = this.inCheck(pos, pos.w) && !this.moves(pos).length; this.unmake(pos, u); if(ok) return m; } return null; }
    const ord = this.order(pos, ms);
    for(const m of ord){ if(budget && ++budget.n > budget.max) throw "budget";
      const u = this.make(pos, m); const ok = this.allLose(pos, n - 1, budget); this.unmake(pos, u); if(ok) return m; }
    return null;
  },
  /* side to move (the defender) loses to mate within n attacker moves whatever it plays */
  allLose(pos, n, budget){
    const rs = this.moves(pos);
    if(!rs.length) return this.inCheck(pos, pos.w);          // mate yes, stalemate no
    for(const r of rs){ if(budget && ++budget.n > budget.max) throw "budget";
      const u = this.make(pos, r); const ok = !!this.mateIn(pos, n, budget); this.unmake(pos, u); if(!ok) return false; }
    return true;
  },
  order(pos, ms){
    const sc = ms.map(m=>{ const u = this.make(pos, m); const chk = this.inCheck(pos, pos.w) ? 2 : 0; this.unmake(pos, u); return [chk + (u.cap !== "." ? 1 : 0), m]; });
    return sc.sort((a, b)=>b[0] - a[0]).map(x=>x[1]);
  },
  /* every first move that forces mate in n (stop after `stop` found) */
  keys(pos, n, budget, stop){
    const out = [];
    for(const m of this.order(pos, this.moves(pos))){
      const u = this.make(pos, m); const ok = n === 1 ? (this.inCheck(pos, pos.w) && !this.moves(pos).length) : this.allLose(pos, n - 1, budget); this.unmake(pos, u);
      if(ok){ out.push(m); if(out.length >= (stop || 99)) break; } }
    return out;
  },
  /* fewest attacker moves to mate from here (up to max), or 0 if none */
  dist(pos, max, budget){ for(let k=1;k<=max;k++) if(this.mateIn(pos, k, budget)) return k; return 0; },
  /* the defender's most stubborn reply: the one that holds out longest (ties: the first) */
  defend(pos, n, budget){
    let best = null, bd = -1;
    for(const r of this.moves(pos)){ const u = this.make(pos, r); const d = this.dist(pos, n, budget) || 99; this.unmake(pos, u); if(d > bd){ bd = d; best = r; } }
    return best;
  },
  /* ----- a small searching engine (alpha-beta with captures searched to the end) for when the forced mate is gone ----- */
  VAL:{p:100, n:320, b:330, r:500, q:900, k:0},
  /* score for the side to move: material, centralised pieces, advanced pawns, a safe king */
  evalPos(pos){ let s = 0;
    for(let i = 0; i < 64; i++){ const p = pos.b[i]; if(p === ".") continue; const l = p.toLowerCase(), r = i >> 3, f = i & 7, w = this.white(p);
      const centre = (3.5 - Math.abs(3.5 - r)) + (3.5 - Math.abs(3.5 - f));
      let x = this.VAL[l] + (l === "p" ? (w ? 6 - r : r - 1)*10 : l === "k" ? -centre*2 : centre*4);
      s += w ? x : -x; }
    if(this.inCheck(pos, pos.w)) s += pos.w ? -25 : 25;
    return pos.w ? s : -s; },
  orderAB(pos, ms){ return ms.map(m=>{ const c = pos.b[m.t]; return [(c !== "." ? 10*this.VAL[c.toLowerCase()] - this.VAL[pos.b[m.f].toLowerCase()]/10 : 0) + (m.pr ? 800 : 0), m]; }).sort((a, b)=>b[0] - a[0]).map(x=>x[1]); },
  quiesce(pos, alpha, beta, qd, budget){
    if(budget && ++budget.n > budget.max) throw "budget";
    const stand = this.evalPos(pos); if(stand >= beta) return stand; if(stand > alpha) alpha = stand; if(qd > 5) return alpha;
    for(const m of this.orderAB(pos, this.moves(pos))){ if(pos.b[m.t] === "." && !m.ep && !m.pr) continue;
      const u = this.make(pos, m); const v = -this.quiesce(pos, -beta, -alpha, qd + 1, budget); this.unmake(pos, u);
      if(v >= beta) return v; if(v > alpha) alpha = v; }
    return alpha; },
  search(pos, depth, alpha, beta, ply, budget){
    if(budget && ++budget.n > budget.max) throw "budget";
    const ms = this.moves(pos);
    if(!ms.length) return this.inCheck(pos, pos.w) ? -100000 + ply : 0;
    if(depth <= 0) return this.quiesce(pos, alpha, beta, 0, budget);
    for(const m of this.orderAB(pos, ms)){ const u = this.make(pos, m); const v = -this.search(pos, depth - 1, -beta, -alpha, ply + 1, budget); this.unmake(pos, u);
      if(v >= beta) return v; if(v > alpha) alpha = v; }
    return alpha; },
  /* the best of `pool` for the side to move: deeper and deeper until the work budget runs out */
  bestOf(pos, pool, maxDepth, nodes){
    let best = pool[0], order = this.orderAB(pos, pool);
    for(let d = 1; d <= (maxDepth || 4); d++){
      const budget = {n:0, max:nodes || 150000}; let bd = null, bv = -1e9, scores = [];
      try{ for(const m of order){ const u = this.make(pos, m); const v = -this.search(pos, d - 1, -1e9, -bv, 1, budget); this.unmake(pos, u); scores.push([v, m]); if(v > bv){ bv = v; bd = m; } } }
      catch(e){ break; }
      best = bd || best; order = scores.sort((a, b)=>b[0] - a[0]).map(x=>x[1]); }
    return best; },
  /* the defender's reply once the attacker has slipped: first any move that escapes the mate within `left`
     attacker moves; among those, the strongest by search. If every move still loses, hold out the longest. */
  reply(pos, left){
    const ms = this.moves(pos); if(!ms.length) return null;
    const esc = [];
    for(const r of ms){ const u = this.make(pos, r); let mated = false;
      try{ mated = left > 0 && !!this.mateIn(pos, left, {n:0, max:80000}); }catch(e){ mated = false; }
      this.unmake(pos, u); if(!mated) esc.push(r); }
    if(!esc.length){ try{ return this.defend(pos, left, {n:0, max:400000}) || ms[0]; }catch(e){ return ms[0]; } }
    return this.bestOf(pos, esc, 4, 120000); },
  same(a, b){ return a && b && a.f === b.f && a.t === b.t && (a.pr || "").toUpperCase() === (b.pr || "").toUpperCase(); },
  /* compact text for a position: 64 board chars + side */
  pack(pos){ return pos.b.join("") + (pos.w ? "w" : "b"); },
  unpack(s){ return {b:s.slice(0, 64).split(""), w:s[64] !== "b", ep:-1}; },
  sq(s){ return "abcdefgh"[s & 7] + (8 - (s >> 3)); },
  mstr(m){ return this.sq(m.f) + this.sq(m.t) + (m.pr ? m.pr.toLowerCase() : ""); },
  mparse(pos, s){ return this.moves(pos).find(m=>this.mstr(m) === s) || null; }
};
/* ---------- end of engine ---------- */
/* ---------- puzzle bank (written by tools/chess_bank.js from tools/chess_gen.js output; do not edit by hand) ---------- */
const CHESS_BANK = {
  1:`3k6p1R8K99995R|h1h8
9991Q91r2K3bk96N|e5g3
6Nk5Q1p7P5p1K997r6|f7g7
99n94k1Kn6R7R94|c2a2
6k1Q95K96P8n96|a7g7
94R999p8k1K4q2Q3|e1d2
2K4k7B6Qb1p994n96|g6g8
1b1kN4P7p2K93Q9993|b4e7
4Q98R94K2k96b8|e8h8
k1N5p7Q2K99p95p91|a6a7
k7n7Q998nK5R94|c2c8
4k5p3Q1K2P1p997p97|g7e7
6kN3K3p3p1P995r4R94|c2c8
1k4K92Q99994b3B|c6b7
994P4b95K2Q5p1p4N1k3|f3e2
1kb9999K4B3Q96|a2a7
1b6Pk9QK95p9991|a7b8q
4k7pq2Q5N9998K5|a6c8
r1Q5k96pK3B99p96|c8c7
6bk5p1N5n1P98K93Q9|g2g7
7k6pr6K3N999Q9|g2a8
94Pk6R9R97K96|f7f8q
kbQ3N9P1p991n93K93|c8b7
992Q1pk96N93p7b2K|e6g6
1RQ5k9n993K995|c8b7
98K5k995b6Q8R|h1h3
k7p7R1P4R993K99|h6h8
8k1p5P3n4Q2K998p8|b5b7
96k7P4Q4p93K5p1b9|e5g7
7b6p9994QP5Kp1N6k|g3g2
995pR4R7K1k992r3|f5h5
7k1Q5N7P98K991r2|b7g7
r6Rk9Q995K993|h8a8
1n991R9991r1R3K1k5|f6f1
94n93R92p93KQ9k1|c5c1
9N91R992K93p7rk|e6h6
5QBk3p9K99996|f8g7
k3K3r1R9998n4R93|d2d8
8k7P1Q4K8p1p96r94|c6b7
7k7p1N3p7K91Q995|a3f8
2k2N2Kn93P9Q5n997|a4d7
4N99k7p1p1Q991K8|d4g7
B5K2b2Q3k7p7p9994|e7b7
N995p95K7p5Q1p7k|f2f1
4Q1nk5p1p1P5N992K991|e8g8
93K96p3pN6k9Q94|c2c3
2k1q4Np7P96K997Q3|e1e8
5k8R9995Q9K6|h3h8
k1K96b3p93N91Q98|g3b8
3r1k6b7K991P96Q7|a1h8
4kB8p4Q7p993p92K2|d6e7
k7p7R1P8R8K9p1b96|d5d8
kb8R992K95N3B94|c2e4
4k9R3p7q6R995K6|b4b8
1k6p5Q91K99p99R|h1h8
2Q5k7Ppp991K93n93|c8b7
92pp2k93p6R6K991R1|d4h4
Bk1r995Q9998K|d5b7
91p2P1p5K1k95p96N6R2|f1h1
7k2R6p994K9Q94|c2h7
1N1k8b4p2Q996P2K96|e6d7
3K5p6kp95p3R3N995|e4a4
7kP6p94p3QK995b5|b4f8
6bk7P7N92r994K1Q3|h7g8q
kB2R1K1rpp999998|b8c7
kb6p99P4Q9993K|a4c6
k9K5b96R8P92R91|a4a6
5nk6R1R993K998|f7g7
4KN1k7P7n99993Q|h1a1
4N1k4Q995K94P95|d7g7
5k5n91QN9996K6|g6f7
7k6nN6nR3K9999|h7f6
bk6p1pB4Q8K99992|a6c8
4N1k7P5n1K9R9994|e8f6
k92p997p7K91R1Q4|d1a4
98Q6P7k1K996n4|b6b4
7k96n1K4R996R8|h2h6
4k1K6RR6P99p995|f7f8
6k4R4P1R9994K94|c6c8
1k9R2R7q991K993|d7d8
2k5n3R4K1P9R6n999|f5f8
7k5K92R999p8N1|b5h5
994R91p1p4k2r6Q91K2|g6a6
K6k6np5PQp99994|g6g7
6k5p9KQ94p94P93|h6g7
7Qrk7p9p994R6K6|h8c8
8K99p1p8p2Q1N93k7|b3b2
5K996n6B8nk5Q91|f2g3
6kB96Q98K994|h6g7
3kB4Q91r3K991pp99|b7d7
Kb94Qk1N96p9992|h7b7
7k3Q92P92p998K1|d7g7
1r5k5Q5K1P1N99994|f7g7
7k1p3QNr1K9996P93|f7f8
92K991N96k95Q1|g1g3
B1k97K999b95R1|g1g8
QNk5p2p8P95p3K996|b8a6
95R8p96k92K9R1r|f1h1
7k6pp94K98R4R92|e2e8
2K4k97R94R993r3|a5h5
7k6bp5B3R9996K4|b5b8
96k2p3R3Q991b7K9|c5h5
n7k97RN9991P4K3|b5b7
91B5k9Q9996K3|c5b6
3nk95Q1p7K91Bb994|d6e7
k7pp4K95p992R93N|c2c8
k8p8Q8r99K6B91|c6c8
5k6R4p2K92R9994|a4a8
2Q3B4p7k1r92K99p92|c8c5
r1bk5R94R7P4K999|h6h8
1k1N7Q9P2q9991K91|d7b7
6kr95K1R6R99P94|a5a8
993K1k4P6R3p95R9|d4h4
2n4k5P96Q991K95|f7f8q
5k92R1pRK98P996|b6b8
B7k7n1Q91p9p991K4|c6b7
7k8P6K5N2Q9994|a4e8
4k4R5bR2Pp995K1n98|a6a8
1K5B6pk997n992Q1|g1g7
kbB4r4Q999994K1|e7b7
rk96P8Q9997K2|c5c7
7k7p91Q1q97K92N6|c5f8
r6Rk1K6N92b9997|h8a8
1K4n6N1k5Q7p1p9995|f7g5
7k5R3p7K2R9993n4|e5e8
k96K993N991R5|c1c8
1k8n7K993p2RQ991|d3d8
kNQ5P99999pK8|b8c6
1k6p6K1N2Q99p93p92|e6c8
5n1k95P6Qr2K992N9|f5f8
3k4p4R2K93p9996R|h1h8
k7p2Q4b1p9K6B9991|d7a7
kB97p96K99Q91|f2a7
7kR2pR4K5p9998r4|a7a8
96k95R9K2p94Q6|b1h1
5N5Q6P4k7q5K95p92|d7h7
k1b6p95N96Q1K5P96|a5c6
4kr96p6N99Q1K2P92|h3d7
1B5k3b1KRp9995p93N2|g7g8
3K1k7P9995Q98|g3g8
k9RK998R98b7|g4g8
4K2Q95k6Np9996|f5e7
8P9991N3K2p8R1r7k|f2f1
1B3Knk7p6bB9997N5|h6g7
1k6r7P9R5K994p5R2|f1f8
5k1b6R3K4Q99994|h6h8
k8N2Q3K1b4p2p99991|e7d8
k8N7PQ993K994r|c6c8
4k7pp6P1b9993K3Q6|b1b8
2Kn91Q9996kp1N93|g7a7
3kn9R9996R6K8|a2a8
6R6P1p5K1k97R995|a3h3
3RQqk8p9999K92|e8f8
4R4pK5kP996N95b6|e8a8
2Nnk94p992Q2K6P4p9|h4e7
R91K9P9991R4r6kb|a8a1
1KR94k94Qbp6n996|c8c6
k7p7Qp1p91NP9993K1|a6c8
7k5R9995K94R3|e1e8
6k6R4RP1K4n98n991|c6c8
4K3k96NQ3p9997|b5b7
4R5n4K96k4R97P91|e8e5
6Q7b4K1k1B3n993p95|g8e6
2kN2K8Qp2P92q9995|h7c7
bk6p1p992R4B4K994|h5h8
7k6Np5PQp994K98|g6e8
99Q1p992N2K2p7p5k2|c6h1
1Q4K9kr6P3n9998|b8b6
k1r6p2N4PR9993p2K92|c6c8
7k1R3p1p7P5K2Nn9993|b7b8
93K994r9R4Q5k7|f3a3
k7pp3p4R3P7R5K999|c6c8
5B1k2p4b993K95p1Q9|g2g7
q9Q5k6KP1p992N97|c7b6
6qk7p7N92K2Q997|g4g8
k7P3b4Q9995p91K2|b6b8
3k3NK92P4Q93r995n1|b5d7
4k96K1P4R993R95|b2b8
nk8p5K3R1B2p99992|e6e8
6kr95nQ97B9K94|h6g6
1k6b2K96Q992nB3p91|b2e5
94Q9k5P5p1p99K7|f7g6
2Q996K92k7P3b1N9r|c8g4
7k6ppR5r3B998K91|a6a8
2K2k3R4p995p7n4R93|d2d8
k8nQ5N1r996K992|c7b8
6k7pp4b92Q93K3R95|a4e8
995r97Kpk1N6p9Q2|f1c4
kBr5pp93K997Q96|a2a7
rk92Rp1p1K996R992|d3d8
k1N5B5pK997B994|b3d5
k7np2R3N91B95K993|d5b7
99991KPk93Q2n8|e2h2
2K5k92R4B99992|e6a6
2k6R6RpP99K998|a6a8
3k5Q1p5K3p7B8p997|b7d7
4Qnkr95P4K992N96|e8f7
7k2p2Q8pp2B994K95|c5d4
kbR5p1B96p995K94|c8b8
1Q3q1k7p7P997K95|b8f8
k7p7P1p1Q6r9995K3|e6c8
6kB1K3p1p7p9991Q92|e2e8
5r1k1R97b1K9Q997|g4g7
96k95R3R94K96|c4h4
k7r8KN9992R96|a2a7
8krBpK94p994R95|b2a2
7n95Bk5K1p8BN7p95|a3f8
2r1k3K5R3R2p5P99p98|c6c8
4K1k5R2R4p2p998r4P8|e7g7
4k7np5PQ7pN9995K1|e6e7
7k7p1p1r99R2K7P4R9|g4g8
k7p4B2pR8K99991|f7d5
1R92K2k9991R9n7n|f3a3
6kB1Q4b3p95K95p96|b7g7
k91n3p1R4P98p6R8K7|h3a3
4k7N5b1QK996p98|e6c8
k1r5p7PQ4K5p9998|b6b7
4b1kB5p1pK9995Q95|b2g7
92K1R6Q9kp6p7r98|e6f6
7k7p7R3pb1K95Q99|f3f8
k6Npp992K94p6Q93|d2d8
q3Q7K1p8k96N996|e8g6
7r7kQ93K95P5p94|a6g6
5k5R3q1K99992R7|a1a8
6k5p7p2P99Q6p92K2|c3g7
7k5p1p6R5p7K91Q97|h3c8
91K4p7k5b1p7N95R9|h4f5
1k7r6QpK5P9997N4|a6b7
7k4Q2b2K4P99994|e7g7
5n1Kk3P5Q5N99993|c6b7
7k7p4P6R2R93K992|d5d8
3k96pQ93b8R2K98n|c3c8
98Q2P3p2k1K92N96r6|b6c5
k7p9b94B6pK92N2B8|a4c6
4N1k95r1QP1p5p94K98|h6g7
9p7K93R9P9R5k7|g5g1
kNR5pp6P1r98K999|b8c6
n1k6p7P4Q991K93p8|g6e8
5q1k3N91Kp5R9997|f5f8
2N996K97B9R5nkr1|g2f2
K6k5Qr8P99994|f7g7
k3N3p91P6K95Q3b8p9|e8c7
1kB8n7p7Q4b995K7|d5b7
96kq6P92Q94pK94|d4g7
2R5k5r3K6P97R993|c3a3
k7p1p5B1K3n93Q9991|d4d8
96r4Q991k5K1B96|e6b3
4N1k3n9Pb1Q991Kp991|e8f6
k9R6p4K997p92Q3|e1e8
98QK9993p7k1N4|b6b2
7k7n6Q2P5N96p1K95|g6g7
k4N2p7p1K9993P2Qp91|e2e8
7k1nR4p94p2K9993Q|h1h7
1k1N4pn1Q99995K91|d7b7
6k8q7P9RK99R91|b4b8
2K4k1Q94P4p8b93p94|b7g7
2k91r3K7p9RR2P7p97|e4e8
k7r9R9993R7K6|c6c8
7k2K2b2R992p2P993R1|a6h6
k7n7PRp93K98R95|b6b8
7k3Q7n99R4K992|d7g7
4k9Q97RK9994|h5h8
6Q98K7Bp6k9p94|g8b3
7k5R1p6R2K9994n6|f7f8
6k4Q91b6N997K8|d7g7
k7p2K3B9Q99992|h7e4
kNQ6p94p997K95|b8c6
991r3p95QK95R8k|g4h3
1k6R1p1Q4p96K9993|e7c7
992K8R992R5k7|f5f1
998p91K6p3Q2p1R5k4|a2b1
k9R2RK2br99999|f7f8
1rQ5k1P94p995K2p93|c7b8q
n4KQ92P4k96N996|g8g6
k993K2R2q995Q92|e2a2
7k3R92p9R7K95b7|b4b8
5R2p2k91q5K9997Q|h1b7
k8N6K993P93R93|d2d8
5Qrk93n994K6B94|f8h6
1k6r2R4P92R999K7|e5e8
7k6pp6Bp999R6K5|d2d8
7k1R5p3p3K92r92R97|b7b8
3k5K3p98Rr92R991|h5d5
7k3R3p5pRP96K94p91|d7d8
1rknK3R97Q99992|b5d7
k1q93QpP99995K4|h7a7
1k6qp5K2R1R94P9992|e6e8
5k96K1p96Q3R992|d3d8
Nn1n6Q5k95K9995|c7b6
2K4k5PR8r92b999N|f7f8q
5Bk5Q99p94r7pK9|e7g7
1nk6p8NK93p993Q9|g2g8
6rk96N95Q91K95|g4g8
b4R3k92R3K9991P9|f6f7
5k1n3R2p4Kp2Q99994|h6h8
N1k5Q8PK1p9p994p91|a7c7
krQ94p998K5P95|c8a6
995k96r993KRR|h1h4
4Q7p3k1K92p5N999|e8a8
7N96k5p9p6Q6p9K|g3g6`,
  2:`91p999pR3K3p7k2Q5|h4g4 c7c6 c1g1
5k9b2B1Q9K5pp998|e6f6 f8g8 c6d5
94K1kb6p7N3R9991|h5f6 h7h8 d4d8
6k96pR4K3R9994|e5f6 g8f8 h6h8
nk1K93PB6Q9p9992|a5d5 a8c7 a6a7
2k96Kp992N3r9Q9|g2g8 e3e8 g8e8
6K5p96p1R8pP2R4k96|g5g2 a2a1 d3d1
6k92p1N6p91K4r9Q91|f2f8 g8h7 f8g7
1k7Bp5rpP9996K6Q4|d1d8 b8a7 d8a8
4r993K91Q9k7pB7|f4f3 h3h4 a1f6
k9Q3K1P1q999N98|c7c6 a8b8 c6b7
k97Q9992Bb4K91|h3g2 a2d5 g2d5
7k6pB6rp96Q7K97|h7g6 h8g8 h4d8
9994p7k7p91K2R1R|f1g1 h3h2 h1h2
6k95KBp3p992p7Q7|a1a2 g8f8 a2a8
2kr7pQ1p1K8N99992|e7d6 d8e8 d6c7
6k2R2Q91q991K992|b7b8 h6f8 b8f8
k7qp91R99K91R94|e6e8 a7b8 c2a2
2k95RK2P2p2B9994b4|d5e6 c8d8 b6b8
8k1P91p7B96K92R6|c7c8r a7a6 c8a8
2Q5k1p9999B93K3|c8c7 a7a8 h3g2
n2K4rk997N6Q2P99|c3c6 b7b8 c6c8
k92p91Q91R5n92K92|h6a6 a8b8 c4c8
9R91N96N1k96K9|e4g3 g4h4 b7b4
k91R93K5N993B92|a5b6 a8b8 d7d8
7k6pN6p7K6Q3P994|g5g6 h8g8 f4b8
996K91k5R6P3R92|a5b5 d4d5 b3d3
8p93R3K2p7kp2Q995|b5c4 a7a6 a3d3
4k93KP2RR99995|g6g7 e8d8 f6f8
92pp2Q2pk96K997R2|h7h2 e7e5 h2e5
k9998K92B4p4Q5|c1c7 f2f1q a2d5
1k93R3qR98K998|d6c6 b8a8 c6c8
3b8k1pp6P4K991Q7N8|h3e6 e7f8 e6f7
95K98r7k6b2Q8R4|c2c3 a3a2 d1a1
1K2k96p2p97Qp4R98|g3g7 e8d8 a3e7
K9p6k93B3Q9992|g5d8 b6a5 d8c7
6N6p1k2P4b6R92K993|g8f6 h7h8 g5g8
kB96p98Q9K4p94|d4b6 c2c1q b6a7
7kpp94p4K7P6R5R95|b2b7 h8g8 d3d8
93B6Q93P96k91K4|d1c2 a2a1 d6a3
97P1R3p1kN6p1K7p993|a6a7 g6g5 a7a8q
1R91pBk7P97K996|h4g5 e7e6 b8g8
1k99Q5K996B93|c5b6 b8a8 e6c8
9k6p5R92K4n7Q7p8|h3d7 b7a8 g6g8
5k97Q99nB991K1|c3b4 b3c5 b4c5
8K94Q994qR8p7k|g6b1 f3d1 b1d1
4NkbQ2P99991p93K2|h8g7 f8e8 c7c8q
7k7N1K5p93p94N3R9|h7f6 h6h5 g2g8
k7N2R1b9p93N993K5|a7c6 f7e8 d7a7
nk7p1Q98R92Kp993|d7d8 b8a7 f5a5
3b1k5K92n5p9991Q3R1|c1h6 f8f7 h6g7
k2r4p996K3B1Q996|h4h1 d8d5 h1d5
k4n1R995K8P993R1|g1g7 a8b8 h8f8
95k3Q5p5p94b2K92R4|d1d7 g7f8 c6a8
2b1k4Q1p2pK98B9993|b7e4 e8d8 b4a5
k97P3R8K999R5|c1c7 a8b8 f6f8
8k1N7K8R98n96N2|d5a5 a7b8 a5a8
4q94Q993p1KR94k6|d3d1 b1a2 c6c4
4N91k6R8K9995|e8f6 h7h8 g6g8
2R2K4Q5k7b99993|c7c6 a6a7 c8a8
k7p7RP92R995p4K5|a6a7 a8b8 f5f8
7k1p6Q4K995N6p92|a6b7 h8g8 b7g7
95b991R3R93PK2k6r1|g4h4 h2g3 c4g4
1Q8b4K7P5B1k9995|b8g8 c7b8 g8g4
6Nk1Q993K94n99|h5h6 h8g8 b7g7
1k4K4Q97N998n5n2|e5c6 b8a8 d7c8
2k5Q1p5K1bR993p994|a7b8 c8b8 d6d8
7R9B9K994P5kb6|b6d4 a1a2 h8a8
93p1kB96Q2r6p94K8|h5g6 g7f8 g6g8
3b1k5R6R94K5p8P97|c6c8 f8e8 c8d8
1k6p5B1Q92K9998|e5d6 b8a8 a6c8
6k5QNp4K1P1b99994|f7h6 g8h8 e7g7
3kn2R5p96R91P3K991|f5f7 d8c8 h8e8
1k96B93K993Q92|e2e7 b8a8 e7a7
6k96B7P91p2K5q91Q2|f1f7 g8h8 f7f8
2b6kBp9995Q91K8|e3b6 b7a8 b6b8
2B5k7P6Qp9994K7|h6c6 a7b8 c6b7
k1N992Q2K98n991|h6b6 e3d5 b6a7
7k4KR2p94R992p93|e7f8 a6a5 g5g8
91P7R1pB93q99K9k|c6c4 e6e5 c4h4
2K2Nnk7B993B99r7|f4e5 g8f6 e5f6
6k997Q93R8p3K5|a4g4 g8h8 f3h3
k1KQ4p2p4Pr995N994|c8c7 b6b8 d8b8
4B1Q5k5K3p992P3n97|g8f7 e7d8 f7d7
6kB4p99K2R97N93|h5g6 g8f8 c4c8
k1B7K3B996N8r96|c8b7 a8a7 g7d4
7kp5R8p1p9995K3R1|g7g8 h8h7 g1g7
2k1N95R6K99991|c5b6 c8b8 d6d8
7k3N7N2Rr9993K9|d6f7 h8h7 d7f8
97k4p5K4pQ98pR92|d5c6 a6a7 b4b7
1k98N92p4K2Q994b1|h4e7 b8a8 e7b7
91Q9997p4R1pp3K2k3|c2c1 e1d2 c7c3
3N1kN1R5n999991K2|g8f6 g7e8 d8e6
8p1PK5kp993p1Q1N991|c3b4 b6a6 c7c8q
7kR93r999K1R93|d2d8 f6f8 d8f8
7k4Kn1N7R996n3N92|e7f7 a2b4 h7f8
6k4R91P5K993N94|e5f6 g8f8 d7d8
4K9k9991p7B9Q2|f1f7 g7h8 d2c3
8k2K97R996r7Q2|e5a5 a7b8 f1b5
2n1NK5kN5R95n9993|e8f6 d7d8 c6c8
5RNk6nb7p91K9991N|g8f6 h7g8 f8g8
1K991p99kPQ94Bb6|c3c4 f6f5 c4a4
b96k7P7Q1K3B94r92|a4b5 a6a7 b5b6
k94p1rQ93B993K92|b6a6 a8b8 g5f4
5N1k3r1b8PK991Q992|g6g7 h8g8 d3h7
k92Q5n7K92N997|c5c6 a8b8 e7b7
k7p8Pr3Q7p92B6K95|g6c6 a8b8 c3e5
6k95R8K992P92R|g5h6 g8h8 f6f8
4QR1rk98p7K991p9|f8f7 a7a6 e8b5
k1K5r9p1Q96N92p96|e6c6 a7b7 c6b7
7k5pb6N1p93K99Q8|h2b8 g7f8 b8f8
5KBk5pr9992R96N3|e3h3 g7h7 h3h7
7k4K94N7N1R999|e7f7 h8h7 e4h4
k2K95N9p98P8Qb7|d8c7 e5e4 h2a2
2k95pnKR92R992p91|d6c6 c8b8 e6e8
6kr3K2p1R5p98R995|a6a8 g8f7 a3f3
3Q9k1Pb9992B8K8|h7h8q f7e6 h8f6
5Kbk3B2n6pP6Q9997|f5f6 g8f7 f6g7
2Brk6p3P7Q997pK94|h7h8q e8e7 h6f6
k91R4p97b4RK94pP9|g4g8 b4f8 g8f8
995p4K91k5QpN7p8|e5f4 h6h5 f3g3
91R8r91R96pk96K|c7h7 d6h6 h7h6
kN6p93K7Q9997|f5c8 a7a6 b8c6
6k94K2Q993b96B2|e6f6 f3e4 h6g7
1K92QBk96p7P94r91|g7f6 h7h6 f7g7
8k8R3K4P2p3N9993|b4c6 a7a8 b6b8
k7p1r3R1K95P9B4p98|g7g8 c7c8 g8c8
7K9k92b2Q1R4p996|a4b3 b6a7 c4a4
5Q2Pk5N8K96p9b94|a7a8q b7c7 a8c8
krR5p7P1p97R95K94|d4d8 b8c8 d8c8
k7p7n3Q9992K8R4|e6c6 a8b8 d1d8
2R8k1K95R92p995|c8c5 d7d8 e5d5
8k2K93p8Q1R9991|b4a5 a7b8 d4b4
Bk94P2p2R6K9998|f6f7 b8a8 h7h8q
K5Nk96B9991R2n8|g8f6 h2g4 e2e8
7k2K4p92b997Q6B3|f2f8 d5g8 f8f6
4Qbk99K2N6p97p92|e8f7 g8h8 e5g6
3R91Bk7P93K99p8|e4f5 h2h1q d8h8
3rk8R8B7K3p2N93p94|f7g7 e8f8 f4e6
4R4Pkp3R3p96K991r8|b7b8q c7c6 e8c8
1k97R993K92P6R4|d1d7 b8a8 c6c8
k96b1K2R999Q95|f6f8 a8a7 b2b6
3N1N2k92R9999K6|f8d7 a7a8 e6a6
kN6p9N93R999K4|h5h7 a7a6 h7a7
8b1k9R96Q993K5|e4c6 c7b8 e6e8
1k6p5p1P1p4R2K4R9995|h6c6 b8a8 c6c8
k7N1p1K6Q5p99992|d6a6 a8b8 a7c6
8k7N2N4n91r5R93K9|d6c8 a7a8 a6c7
K1k94pQ3p1n996P1B94|c2a4 a6a5 b6b8
1Q97P995b2K97kB|b8g3 g1f1 g3f2
6rk2BQ91b9992K92|c7e5 g8g7 d7g7
98K92k5Q5B2P2p97|b3f7 f5g5 d4f4
4N2K6r8k5Q1p7p996|e8g7 h4h3 f5f6
4k97p7K7R993Q4|f5f6 e8f8 d1d8
4n5p5k95KP98Q93B|c2c6 a6a7 c6b7
95K1k96rP7Q3B99|b3a4 a6b6 a4a5
96k7P2K4pp998N1Q2|f1f6 h7g8 f6g7
2K1k5n99Q8B997|f5f6 c7a8 g4d7
k7N1b5pP99994QK4|c1c7 a6a5 c7c8
1b6k2K9p6Q995R92|e5a5 a7b7 e2b2
k5K3n92Q4PB9998|g6b6 c7e8 b6b8
8Bk9Q4p1Kp96p992|d6b8 b7a6 b8b6
2Q9R4k91p2Kr96p96|e7b7 b6a6 c8a8
7k94p1n6Q4p2B7K98|g5h6 h8g8 g4e6
4k1r93n3K6B3Q9992|c4e6 e8f8 e6e7
6k2RN4r3N91K9996|b7b8 g8g7 c7e6
8k97R97P3KR97|h3h6 a7a8 h6a6
6kq91B4P7K997Q6|b1g6 g8f8 g6e8
8k95Rp1p2p8Q4K992|g4g7 a7a8 h6h8
Bk1bQ8K999995|e8c6 b8a7 c6b7
1K4Nk5R5p1pp9993B91|g8f6 d6d5 f7h7
rk993R91Q4K996|h6b6 b8a7 c4a6
Q9p9992p1K3B91k6|a8a3 c7c6 a3b2
2r93k1p1K95Q9B991|c4f7 h7h8 e3d4
992p98p5Bk4K4Q8|c2d3 e6e5 h2f2
5Rnk992NK98p97|f5g6 h3h2 e5f7
6k6R1p4p2P95N8K97|g4e5 g8h8 f7f8
7kQ4p1b5P6N91K996|a7f7 h7g8 f7g7
2n5k96K99B6Q2p91|c2c7 a7a8 d3e4
94R9k7P91R6K95|c3g3 h6h5 f7h7
r9B5k8R3N2p1K9992|f5d6 a8a7 b5a5
6k991N3K92P97Q4|g5g6 g8f8 d1d8
997Q5b93KB1k7p8|b5h5 h3g3 h5g4
6k92N93K92Q992|h5g6 g8f8 d3d8
91PK8Q3p7N2k9p99|c7c8q d4d3 c8c3
r7k91Q7K994R94|c2c7 a7b8 d6d8
k91p6R96p6p5K92Q4|d1d7 a8b8 c6c8
7k92P1KRq98R994|g6h6 h8g8 b3b8
95k92K99R92Q6|b1g1 g7h8 f3h3
1k7B6nQn996P98K2|b7a6 b8a8 b6b7
3Q4kP4K1B1p6p98r992|b7b8q a7a6 b8a8
98k991K7R4Q94|f3b3 b6a7 c2a2
kbN99993p2KP7n6Q2|f1a6 b8a7 a6a7
4n2b5Bk5K2p8R9994|a4g4 g7f8 g4g8
6k5P4K5R9992R91|e7e8q g8g7 e8f8
7k4Kp3P1B2Q99b94p8|d6e5 f7f6 e5f6
5RNk7p3n7K2P991p94|g8h6 h8g7 f8g8
4k6R5Kn5R99993|b6c6 e8f8 a5a8
6k5Q2n4R93r998K3|e6g6 g8h8 e7g7
k96n9B99K2Q96|a2a6 a8b8 c5d6
6Q3P1k999N3b2K97|c7c8q e7d6 g8e6
8p7k7p7p93BK3R94|c2b2 a4a3 f3b7
k96P1b7Q95K97N5|c5c6 a8b8 c6b7
97p1N7b5k1K7B5B96|c3b2 a6a5 a2b3
9k9RK95Q5np993|d4b6 b7a8 d6d8
k1N5n4R3K99996n3|c8a7 a8b8 f7f8
96NN96K6Rpp95k7|a4b3 a3a2 h4h1
K4k8R5b91Q8p995|h5h8 e6g8 h8g8
2N1K1k99p99Q1p6p91|e3h6 b5b4 c8e7
2K2krR992Q9998|e5f6 f8e8 h8g8
1kN3Q91P91q91K996|c8d6 e5e8 g8e8
7k4BK8n3b1p994R93|d2h2 g6h4 h2h4
94Q3p2K2k3B1n9997|e6f5 b6b5 f7g6
9R994k6p5R5p3K8|f3f8 a4a5 f8a8
3k7p7N1P4b5Q3K999|a4a5 c5b6 a5b6
1k7pN8Q1p9991K4p8|c7b5 b8a8 d6d8
5k9P2rN2R95pp1K995|h7h8q f8e7 h8e8
95pN97K96p2R4k6B|a4b3 g7g6 d2d1
9k4K1rB991Q991b6|f4c7 b7a8 c7c8
4q1k94pP4K93Q98B6|h4h7 g8f8 h7g7
5Q9k9998nB1K9|e2d3 d2e4 d3e4
2bk95QB99991K6|c6c7 d8e8 c7e7
5KBk91P4p96q993Q2|f1a1 h4f6 a1f6
2k6p4p2pP4N991Q98K2|d3d7 c8b8 d7b7
k5n3K3Q998r3N99|g7a1 b3a3 a1a3
6k4K993Q998R1b1|e1g1 g8h8 b4h4
2Q93p7k9991R2K8|e2g2 h6h5 c8h3
7k97K9R96n8Q4|d1d7 h8g8 c4c8
8kpR5p1p5N1P4K9995|a5c6 a7a8 c7c8
Q7pp6k1n94K9R993|c3c6 b7b6 a8c8
2K3nk5P7p1p92RB999|d4d8 h8g7 f7g8q
94R8pp7k5p4K98Q3|f7f4 g6g5 e1e8
1K5N5P1k96p98R95|f7f8q h5h4 b2b7
N7rk6p7Q94K95p91|a5c7 b7a8 c7c8
bn6k1K7R996R5p95|d3a3 b8a6 c6a6
1k1b2R9K4p99993R2|f1c1 b8a8 g8d8
k97B91Q98p91K6|e5c7 g3g2 c7c8
5Q7R7bk6p95pK99|f7f6 g6h7 f6h6
R7n7k9994K95R|h1b1 a6a5 a8a7
2k6N8K3R8p8q2N992|g6g8 a3f8 g8f8
1k9p4B6Q95p7K98|h6b6 b8a8 b6b7
7k4K4q99R98R9|e4h4 b6h6 h4h6
k2K4B2R993N99p2p8|b4d5 e2e1q d5b6
7k5n992R9n9R7K1|c4h4 f7h6 h4h6
1B96k7P4n1Q8K994|b8d6 b6b7 a4a6
1k94KR95Q9995|h5f7 b8c8 a6a8
3K96pk6r6p1B9Q7P9|g3g7 d5d4 g7e7
k1NK94p2R9N9996|d8c7 b6b5 e6a6
6kn4R2R7P99993K|e7g7 g8f8 h7h8
k93R7p97q4K2R98|g3g4 a8b8 g4g8
4R4P2nk6R2p91K95b95|e8e7 f7f8 b7b8q
92k4R998K9p9R|h1h7 d7c8 a6a8
2k991P5K4R95B96|e5d6 c8d8 b4b8
k7p93Q9B97p1K94|h5f3 a8b8 f6d8
1k4b1p2p5B9992K2Q94|c2c7 b8a8 c7c8
2R9997N6N3K94k1|e3g4 g1f1 c8c1
6k6N6n1P7Q3p999K1|g5h6 e6d8 h6h8
4N1k994K6NR998|f5g6 g8h8 f4f8
5k5p1pN8Q7p9992K2|g7f5 f8e8 h6h8
6k8n6BP7K993Q2r7|f2f7 g8h8 f7g7
8k6K2Q6q97R993|c6b5 a7a8 c3a3
k9P9R7pnK96N98|c7c8q a8a7 e6a6
1R91K1k3Q91b9997|c6f6 g7h7 b8h8
1R6k1K93Rn1p999P9|b8a8 a7a8 h6a6
4Qn1n5B1k5P99992K3|e8f8 h8f7 f8g7
1qk6Rp1Q93K99992|e7e6 c8d8 b7b8
1k9R4R1r996P96K4|a6c6 b8a8 c6c8
6k5Qr1p4p3K998R93|d2d8 g8g7 e7g5
96k8Q8n7K7B95|a5g5 b4a6 g5g7
93B1kp4Q94K92q98|e6f6 g7g8 f6f8
k7p2N4p4K991N5R97|b3c5 a6a5 h3h8
6k97p5R1K2N992N8|h5h6 g8h8 f5f8
6k6pB8R99991K2|g7f6 g8f8 h6h8
8k3n99R91Q92r4K4|c3c7 a7a8 h5a5
Bk7n7P3R5K991p97|f6f8 b7d8 f8d8
9994K7P5Q4N1p9k1|c2e1 g1h2 f3g2
92K5P6k96B7Q96|d7c6 a5a6 a3b4
94p1k98p8R99Q1K|c3g3 f7f6 f1h3
4Nk9993K1Q2P994|g4d7 f8g8 d7g7
k94K1p93Q2p9p8B93|f5c8 a8a7 d2e3
K2Q3B1n5k3P3p99994|d8f6 b7d8 f6g7
4k1r6p7B7p7Q2K995|f4a4 e8f8 a4a8
8k1K4R9993B98|h7h6 a7a8 h6a6
7k93R6N1N8K997|d5e7 h8h7 e6h6
7k6p1Q97R95K96|a6g6 h8g8 b4b8
1k3K96Q991B7b95|f6b6 b8a8 b3d5
6k98K1Q2PN5p9p98|f5f6 g8h8 c5c8
2k8b2pR1K9R9993n5|h7h8 d7e8 h8e8
96K1k993Rp9Q5r7|h4b4 b6a7 c2a4
k1K2B2N97B93p997|f8c5 g4g3 b5c6
6kr91K98R97Q91|e4g4 g8h7 f2h4
6bk94N1B4R9K2p994|e5e8 b3b2 e8g8
8k91R4r1p8p94K5R8|h2h7 a7a8 d6d8
3B1Q5k5K9991n9n7|f8e7 d7c8 e7c7
3QK8B4k94pPp99r91|f7d5 c6b5 d8a5
6Q6b9k9B98pPK4n5|b4d2 h6h5 g8g5
5Qnk991K92N996|h4f5 h8h7 f8g7
1k1K2n5Q8p91P996B6|e7c7 b8a8 b1e4
4knR6N94N97K991|f7e5 e8d8 g8f8
9k9Q5r92K92R95|b2b5 b7a8 d6b8
93p1kp93p7KR994R3|e1g1 g7h8 f4f8
5k3R2p2p94K8Q92p94|b7b8 f8f7 g4g8
1k999p91K2Q92p4R3|d3d7 b8a8 e1e8
k7p8Q5B996b5K9|b6c6 a8b8 h6f4
6R1k1B5pN4p1p98K993|g8b8 g6g5 b6c8
5B1k94RP93K9991|f8h6 h8g8 f6f8
1kb1K4p5QR3p99997|h7h2 e6e5 h2e5
6kB5pP8r93p96K3R7|a1a8 g8h7 g7g8q
2N5Pk9p6Q2r6K999|a7a8q b7a8 c5a7
k96p1N6p91p6R2K98|d3d7 a6a5 d7a7
1kr2Q4p5P996N8K1p92|f8b4 b8a8 b4b7
1k1b6p2K95Q99Rp96|h3b3 b8a8 e5a5
4k9K3p1Pp9992pQ1B9|e2d2 e8e7 d2d7
7k3K99R991b3R9|g2c2 h8h7 c2h2
3R91K9995k3Q1p9r|d2g5 h3h2 d8h8
998QB3P92K92k8|c5f2 h2h3 d5e6
9993rp2pK3k1Q1R992|d3h3 h4g4 b3f3
4kr8R5b99K98Q6|b1b8 e6c8 b8c8
3K2kr93P2R1n6R9994|a4g4 g8f8 h6h8
1k92p2P4p3p93Q99K2N3|g4d7 b8a8 d7b7
7k5p1pR2K1p1R4P9998|e5f6 h8g8 a6a8
6k3K2pbp5QN99995|f6d8 g7f8 d8f8
1k9Q8n8K3P9991B1|f5e6 b8a8 d7c8
2k2K92R999R99|f3f7 c8d8 b6b8
6n3R2b1kK6p4N91B996|c7f7 h7h8 e5g6
5R8k5p7n8Q96p2K7|f4f6 g7h7 f8h8
kNR96N93p9994K|c8c7 h5h4 c7a7
5B9k7P6pp96K4rQ91|f2f7 h7h8 f7g7
6k6p1pK4b1P96N993Q2|f1f6 g8f8 f6d8
7k5P7n93B95KQ8r4|f7f8q f6g8 f8g8
2k94p5Q6K94R992|g6b6 a6a5 d3d8
r1b97B995Q4k1P2K91|d3b3 a2a1 d6e5
995Kk1B6rp5P5p2Q95|b2b4 a5a6 b4b6
96K95k5R991R7|a1f1 g5h5 f1f5
4R9k94p2K5q91Q96|a2g8 g7f6 g8f8
2B91P5k95Q2n98K7n|f7f8q d6e5 f8f4
92pKB1k5Q9b99p2P91|e7f8 d7d6 f7g8
1k1K6p4QP93N9991n5|h7c7 b8a8 c7b7
992P3b2Q93k1B97K4|d1c2 a5b6 d5b3
1k8p8Q7N9994K4|d6c7 b8a8 d5b6
3k5P6KR8R8b991r8|b7b8q d8d7 c5c7
7k7pB6p5K996R9|a6c4 h6h5 g2g8
5Bk9991KQ999|e4e7 g8h8 e7g7
4kb4P1p5p5R4K999B6|f5e6 f8g7 c7c8q
6k8p1K5B9997r4Q|h1d5 g8h8 d5d8
97k8b8P4K98R4R1|b1b5 a6a7 g1a1
1k8N7r6K999Q91|b5c6 b8c8 f2f8
7k7N4KprPp94Q997|g4g6 f6f5 g6g7
2R92k4K9998Q8|d6e6 g7g6 c8g8
2K4k5r98N9Q3n99|b3f7 f3e5 f7g7
1K4k5B7p2n7Q4p7P991|h5g6 g8h8 e7f6
5K1B1p5k6R99995|g6b6 h7h8 b6h6
2k5K4N2p1p97B997B2|f1h3 c8c7 d4b6
2k5Qp1b6P95K99B6n4|a7b7 c8d8 b7d7
93p2k7p6pQ9K91R92|e2e7 h7g8 h5e8
k7B3n3Q991r991K7|a7c5 a8b8 c5d6
6kN4R3B7K999p7n3|h8g6 e1d3 a6c4
1k8b7P3K991B99Q2|f1a6 c7d8 a6b7
7b3K2k1Q4p8Pp97B96|a6f6 g7h7 f6h6
6k3p2r1p6PB96Q91K94|h4d8 f7f8 d8f8
96p1K5k96p3B98Q2|f1f6 h6h5 d3e2
5NkB95K2B98p1p93b5|h8g7 d3d2 b5c4
1k3N2p7p3Q3K7p9994|e6c6 a4a3 f8d7
995Q7K91P5p7Nk6|h6d2 b1a1 d2c1
k9B8K98Q4p2p99|d6c6 a8a7 f4a4
2K5p96n2N94k1P4p7Q7|a1c3 b3a4 c3b4
3K3k96b5N7Q998|f4h6 h8g8 h6g7
7k2n3rN7R2K2N9997|h7f6 g7h7 h6h7
k99993K1R1p3R96|c3b3 a8a7 a3b2
k97r9R98B8K9|d5d8 a8a7 d8a8
97K7N4Q91k7P8b6|f5b1 a3a4 b1b3
Q92r8K1kp4R1p9995|a8f8 e7g7 f8g7
1Rn1k996K93RP992|c3c7 e8d8 b8c8
4k1n6R4K9993Q95|b2b7 e8d8 b7a8
k2K2n994R4B2N998|d8c7 a8a7 f5a5
6rk5Kb6P93B6Q994|b3h3 g7h6 h3h6
k5n93P6Q9991B5K2|c5c8 a8a7 h2g1
95k5p9991K3Q9R|h1g1 g7h8 f2h4
3k9p7R5p2K9Q92p92|f6f7 d8c8 a3a8
7B7kK6p91n99Q91|f2f6 h7g8 f6g7
7k94pRP92KR999|g6g7 f6f5 e4e8
6k97P93N7K97Qn1|f1f6 g8h7 f6g7
9994k3pK8N1N4p3b6R|h3f4 h5g4 h1g1
3k97B92KN7R994|b4d5 d8e8 b3b8
n96p98R9K98Nk|e3f2 a8c7 c4h4
98r8N2P1p8k7p92Q1K1|e1c3 b6b3 c3b3
7K5k1B2Q99999|c6d6 f7e8 h7g6
96k5P1r91Q9N93K6|c4f7 h7h8 f7g7
k99Q3R9K5n4p991|h6h7 h4g6 d6d8
1k96p93P4KB993Q5|c1c6 b8a7 c6b7
5N1k6pr991B7B96K4|f8g6 h8g8 d3c4
k2K4ppp5B4P9997Q7|d8c7 b7b6 a6b7
1K94k4P2b98R94R8|b3g3 h7h8 h2h6
5KBk3Rr2p6p991P993|d7e7 h7h6 e7h7
2Q91Bk2r3pp992K992|c8g8 g7h6 g8g6
k1b3R92R98K999|c6c7 a8b8 g8c8
k97B3P6Q995K7n3|e5c7 e1d3 c7c8
k3K3n7P7Q1B997pp91|a5d8 a7c8 d8c8
k7B8p7p92K1p91Q94|c2c7 b5b4 c7b8
8k7P1b96Q996B2K1|c4c6 a7b8 c6b7`,
  3:`991Q92P92K5N8kn4|b2d1 c1b1 d6a6 b1c1 a6a1
k1r5N1p5R1P94K7p995|a7c8 a8b8 a4a3 b8c8 a6a8
1k91K8P994B6R93|d2d7 b8a8 f6f7 a8b8 f7f8q
6B5k1K93p2p1Q9994|a4c6 e7d8 g8e6 d8e7 c6d7
1Q3Bk4b3p3Kn1P99995|f8h6 d7c8 b8c8 e6d8 c8d8
N92K91k9R5N996|e7f6 h6h7 b4b8 h7h6 b8h8
7k3p994p4NK91R2B9|d2d7 h8g8 h4g6 c4c3 g2d5
95p2R6K93R1P96k8|b6g6 h2h3 f4f2 h3h4 f2h2
6k8p94K5q96Q8R3|d2d4 g8f8 d4f6 f8g8 e1e8
1k999Q9B2K993|f5d7 b8a8 d7c8 a8a7 h4f2
1N1k992p1K9993Q6|c5d6 d8c8 b8d7 c8d8 b1b8
4k97p8N6K3Q6r96|b3f7 e8d8 g5e6 d8c8 f7c7
Nk9b7K98p96Q91|f2b6 b8a8 d6c7 d7c8 b6b8
3b9p94NK93k8pQ93|d2b4 b3a2 d5c3 a2a1 b4a3
4R9992P4K1B992k1|h4g3 g1f1 e8e7 f1g1 e7e1
5n1k6R94Kp97pP93Q3|e1g3 f8d7 g7d7 f5f4 g3g7
7kQ6p2N95P7p91b2K8|a7f7 h7h6 c6e7 h6h5 e7g6
9k1p95QP1N97p3K94|f5d6 b7a8 c5c8 a8a7 c8b7
6kN1b92K1p9R9P992|b4b7 g8h8 f6g6 h8g8 b7b8
1N1k95n2P9K2Q991n9|c4c6 g2f4 h5h6 f4e6 c6d7
r7k3K3n8Q94R996|h4a4 a8e8 e7e8 a7a8 a4a6
96k4R9p7P1K94R9|e6e7 h7g8 g2f2 g8h8 f2f8
5rk1B93Q2K99993|f6g6 g8h8 a7d4 f8f6 d4f6
8k98R92K92n4P4R3|c5c2 a7a8 c2b2 a8a7 e1a1
1Nk97Q94K95p2P93|b8a6 c8b7 b4b5 b7a8 d6b8
8k97Qn7K97N93|c4c5 a7a8 c5b6 a8b8 b5e8
2n3k9B5pp97K93Q91|a6c4 g8h8 f2f8 h8h7 f8g8
4Rrk8b996K5P4Q93|d2g5 g8h8 e8f8 h7g8 g5g8
3N98p1k6R98B94K1|d8f7 h6h7 a2b1 f6f5 b1f5
2kN93P998p2K8Q8|h2h7 c8d8 a6a7 d8c8 a7a8q
k9b5p1K5N1p97R5B95|c6c7 a8a7 a5c6 a7a8 d3d8
1k1B96KQ1n3p99991|e6b3 b8a8 d6c7 a8a7 b3a4
4B3P93k5K94Q994|b3g3 f6e7 g3c7 e7e8 a7a8q
6k5Q9p8BK92n991|h5g6 e3d5 e7f7 g8h8 f7f8
7kr6b3R991Q994K1|h4d8 h8g7 d8f6 g7g8 d6d8
3k96PK6R97Np99|d5c5 f3f2 d6d7 f2f1q c5c8
2K93k7N7p993Q91|f2f6 h5h4 h6f5 h7g8 f6g7
6k2Q5b3p997R96K2|b7f7 g8h8 f7f8 h7g8 f3h3
96k3NrQ5P9991K7|d5e6 h7g8 f6g6 g8f8 g6f7
91p4k96N2R9N99K|c4g4 c7c6 h5f6 h7h8 g4g8
3k9p5b1R1Q993K2P96|f6f7 d8c8 h6h8 d6f8 h8f8
2r1B1k4P92Q6K9996|e8f7 g8f7 d7c8q f7e7 h6f8
5b1k99995K92RQ1|f1f8 h8h7 f8f6 h7h8 f6h6
6Bk96B5K8N997|f5g6 h8g8 g4f6 g8h8 h6g7
4K4k96N992P94Q3|e1e6 b7b8 e6b6 b8a8 b6a7
k2N2R1r4B3p9994K95|f7d5 a7b7 d8c6 b7b8 g8b8
2k8p1r99Q1K2R998|f4f7 c8b8 a4d7 b8a8 d7c8
7k6p1BQ5pK99993|a6d3 h8g8 d3g6 g8f8 b6d8
Bk3K6p3b1Q998P99|c6a6 b8c7 f8e7 c7b8 a6b7
1R92K2k9p7P3p3b3R98|g3c3 a6a7 b8b5 a7a8 c3a3
1k91Q6P91N93Kp991|e7c7 b8a8 d6d7 e3e2 d7d8q
99R4N993K9B6bk|h2g1 h1g1 h6g4 g1f1 c6c1
93R2Qp4K3P94p9k95|h7d3 a6a5 e7e2 b2a1 d3d1
6NkK2Q998b997|d7g4 h8h7 g8e7 h7h8 g4g8
3k2K6p7p8bQR993P9|h5f7 g5f4 a4a8 f4b8 a8b8
n7kP996p1N9K6pQ9|b7a8q a7a8 e4d6 a8b8 g2b7
7N94p1k5Q1P6r2K994|f5g4 h6h7 h8f7 f6f5 g4g6
1kq6p1Q5P3K5N9999|d7d6 b8a8 d6a3 a8b8 a3a7
b9R5k3K4n1Q99p98|d5a8 b5a7 c7b7 a6a5 a8a7
5QR991K94k4n1bp96|f8b8 a2a1q b8b4 a3a2 g8a8
94B1k6p5N1K9B995|a3f8 h7h8 g5h6 g6g5 f8g7
2k1K996N95R98B1|e3c3 c8b8 f5d6 b8a8 c3c8
krN3B91R1p9p9995K1|g8d5 b8b7 b6b7 f5f4 c8b6
k3K4p6BpP99p97R9|c6c7 a8a7 a6b5 a7a8 g2a2
97k7prB2Q4K97p93|f5c8 b5b7 c8a8 b7a7 a8a7
1k9q8Q9PB99K94|e6d7 b8a8 h5f3 a8b8 d7b7
k7p2p4R999R91K8|e3b3 d7d6 a6d6 a7a6 d6a6
94q1Q95k94R9K9|h7f7 g5h6 f7g8 h6h5 e3h3
8k6pP2R4pp96R6K96|b3b5 a7a8 b5b7 h7h6 d6d8
n7k2P4r8B2Q1K9996|d7d8q a6b6 e5a1 a7b7 a1a8
7k2p992q7QK6R97|h4f6 h8g8 h3h5 c7c6 h5h8
97N2K2R1k1r9996N3|d6c5 a5a4 g6g3 a4a5 g3a3
5n2k8R1K1R997P97|d6c7 f8e6 b6e6 a7a8 e6a6
1k94Rp4B5K93p4p93N5|d5c6 b8a8 h7h8 a8a7 f6d4
3k9K998p5N2Q95|b2b7 a3a2 f7e6 d8e8 b7a8
3K3R6k3R9995P93|h8h6 g7f8 h6g6 f8f7 c6f6
96n7k96P4K94R2Q2|c1c7 h7f8 f1f4 h6g6 f4g5
6k5p94RK3R9995|d5e6 g8f8 c5g5 f8e8 g5g8
knQ993B98K993|a5c7 a8a7 c8b8 a7a6 b8b6
1K5k7p5p1R3P96R992|d3g3 f6f5 h6f6 h7h6 f6h6
4n3K5k7p7QR7P996|g5e7 g7g8 h5h7 e8c7 e7f7
91R94K97P4k6R91|f2f8 g3g4 c7g7 g4h5 f8h8
B6k6R7r8K97n96|h5g6 a2b4 g7e7 h8g8 e7e8
6R5k3R91P9996K2|g8g7 e7f8 g7c7 f8e8 a6a8
94R1Q95kb96r2K94|h7f5 g5h4 f5f4 h5g4 f7h7
R5n9991KN9p1pk6N7|e4c3 g8e7 a8a2 b2c1 a2c2
4r995Q94b5K6R3k4|e5e8 c3b4 e8e2 d1c1 e2c2
5k9p4P9N2b994Q4K1n|a1f6 f8e8 f6f7 e8d8 f7d7
1K3k6p1b3QP9N997p8|d6e7 f8g8 c6g6 g8h8 g6g7
8k7P8K96R6R96|b3c3 a7a8 a6a7 a8b7 a7a8q
5k5r1P6Q94K95p8N5|e6e8 f8g7 f7f8q g7h7 e8e4
k3N5K5p1p99R998|c7b6 a8b8 e8d6 b8a8 f4f8
k7B1K5b1nQ8p95P992|d6c6 a8a7 c6b6 a7a8 b6b8
94k3r1P4KQ993R97|b5f5 f7g8 f5g6 g8f8 h3h8
7k91p2R7P93n7R7K5|f6g6 c3a2 c2a2 h8h7 a2h2
9k1P5B995R1K992|d7d8q b7c6 b6c7 c6c5 d8d6
3n1k3Q91R99995K1|b7e7 f8g8 e6g6 g8h8 e7g7
1knQ996R96r5K94|e5b5 b8a8 d8c8 a8a7 c8b7
996p9QK6p6k1B93|c4c3 b2a2 d2c1 a5a4 c3b2
1kN97R5K96P994|b5b6 b8a8 c8a7 a8b8 d6d8
8k96b6K1R97R94|c2a2 a7a6 h5g6 a6a7 a2a5
2Q1q5K1k996R998|c8e8 e7e8 c7d6 e8d8 f4f8
1k1N5rp8R999p2K94|d8c6 b8a8 d6d8 b7b8 d8b8
95k5Q9pK9p3B7r91|e6e7 g7g8 h5g6 g8h8 e7d8
N7k7np1p5K95Q995|a3a6 a7b8 b5b6 d6d5 a6b7
4n9991K91R2b1Q4pk8|b2e5 h2g1 e3e1 g1f2 e5e3
95Pk5K6p2b996RN6|a1a8 h5e8 a8e8 h7h6 e8h8
8Bk5Kp7p97n9Q93|d2d7 b7a8 d7c7 a5a4 c7b8
5Rbk99P6R93p7K9|b4g4 h8h7 f8g8 h7h6 g8h8
7K2k9997Q1R97|f3f6 c7b8 h3h7 b8a8 f6d8
1R99K2kB997P94|e6f6 h6h7 b8a8 h7h6 a8h8
9k7P6R994R93K3|h3h6 b7b8 h6h7 b8c8 a5a8
krB94N97R4K997|a6b8 a8a7 b8c6 a7a8 c8b7
5R9n92K3k95R98|f8h8 h5h6 d5c6 h6h5 h8h7
1K6p5p1k999R4pP4Q8|e3b3 g7g6 h2d6 a6a5 d6a3
1k98R92Q3b2K97r8|h5e8 b8a7 e8e7 a7a8 d6d8
5R7p1k5P1b7R9991K3|f8g8 h7g8 h5h6 g8f8 h6h8
4R9kP1n7p5R93b4K95|h7h8q g7f7 h8g8 f7f6 e8e6
k7b4p2R2P9993K7R5|c1b1 f7f6 d6d7 f6f5 d7d8q
4R6k8R9K9996|e8e7 d7c8 e6d6 c8b8 d6d8
98k91Q98n8K5R2|f1f6 b6a7 e5c7 a7a8 f6f8
1Rn6n7k97Q9K6P93|c4c8 b6a6 c8b7 a6a5 b8a8
997K6p5Q1NP7k95|b5b4 a4b3 g4d1 b2a2 d1b1
1k6p9993P1N93Q3K5|g2c6 a7a6 b3a5 b8a7 c6b7
k3K4p6P8R92R998|a6b7 a8b8 b5b6 b8a7 b7b8q
94P7Q95k9K7b4N4|f6d6 e4f5 f7f8q f5g5 d6h6
4K2k95n3R92N996N|e8f7 g6f8 c5g5 f8d7 g5h5
k7p8Q3P9991N92K1|b6c7 a7a6 f6f7 a6a5 f7f8q
8k7pp991B9K93Q3|e1e7 a7a8 e7c7 a6a5 c7b8
95k5Q2n7p1K1R5p994|d4d7 g7f8 e6e7 f8g8 d7d8
K1k5p2R4NPp99999|d7c7 c8d8 b6b7 d8e8 b7b8q
97k8p2K3rB4p991Q5|c1c8 a6b6 b4c5 b6a5 c8a8
9KQ3pk94p3R3P998|c7f7 h7h8 b4b3 h8h7 b3h3
91Q9992K1b1Bp6p7k3|c7h7 c3b4 a3b4 f3f2 h7b1
6R91K98P6k7p7Q5|b6c5 c3b3 g8g3 b3a4 g3a3
8k9R2r3P93R5p91K8|c6f6 a7a8 f6f7 a8b8 g4g8
995k94K2p3Q95B4|e3e7 h6g6 d1c2 g6h6 e7h7
3B4k98P98Q4K2n92|c5c6 a7a8 d8b6 a8b8 e3e8
4B1k7p1R5b5K995N92|e8g6 g8f8 a6a7 f8g8 a7a8
99pQ5N93K7P8b6k1|g4f3 h2g3 d6g3 g1f1 g3f2
R8k6R99997K3|a8a7 b7b8 a7e7 b8c8 a6a8
1k6p3K5B1N97p92B95|b2e5 b8c8 e6d8 a7a6 c6b7
R3b3p4k6R97K998|a8e8 a7a6 f4g5 f7g7 e6e7
98k98R6R991K1|d4b4 b6a5 c3b3 a5a6 b4a4
998K7R99n4Q2n1k|c1f1 h1h2 f1f2 h2h3 c4h4
k7p3q1Q1N6K998P94|g7g2 e7b7 g2g8 b7b8 g8b8
94k3R1K8r92R995|d6e5 f7e8 b6b7 e8d8 a3a8
B9K5k5p3P9997R2|a8c6 a6a5 f1f4 g6g5 f4a4
7k1K93Q3N9997b2|c5e6 f1a6 b7b8 a6b7 g6g7
1k94B3K1Q93P97p93|f6b2 b8a8 h7e4 a8a7 b2b7
k2K5p8Q5B9p9992|c6c7 a8a7 d8c8 a7a8 c7b8
Bk7B4n2K99998N1|g1f3 g7e8 f3e5 e8c7 e5d7
91Q5pN6k95K1pn993|c7c5 c3b5 b6d5 a5a4 c5b4
2B7k5Kn2pQ2P992p99|f6e7 c7c8 a6b6 c8b8 e7d8
6q7k7p7P4K1RQ997|g4d7 g8f7 d7f7 g7h8 f4h4
7Q9k991R95K92|h8c3 b6a7 f4b4 a7a8 c3a3
5B1K9P4k5Q9998|b6b7 g6f7 e5f5 f7e8 b7b8q
94n91k1nK8N996Q2|d5c5 a5a4 e4d2 f7d8 f1a6
8B3p2p7k7p3Q5KP993|d4g1 h5h4 a7e3 h6h5 g1g5
7k9Q5b96P3Br94K5|b6h6 h8g8 d3c4 e3e6 c4e6
bk95Ppp94R7Q5K98|a3d6 b8c8 a4d4 a8b7 d6d8
4k6r1p4K3Q997B96|g6g8 e8e7 g8f7 e7d8 f7f8
3k6R1N7P2K98p994|c7d7 d8e8 e7c6 e8f8 d7d8
k996BQ4K92p96r4|c5c8 a8a7 c8c7 a7a8 b5c6
6k5P9rR6p993BK91|e7e8q g8g7 h6g6 g7h7 e8g8
7k7N6Pp9K92R99|f3f7 h8g8 h7f6 g8h8 f7h7
k1b5p7pR94B93K991|h5f3 c8b7 b6b7 a6a5 b7b6
k2r93P99993Q1KR1n2|d1d8 a8a7 a1b2 a7a6 d8a8
8P995k91R1K5R4r7|a7a8q a4b5 d3b3 b5c5 a8c8
8k96n5Q8K991R4|g5b5 a7a8 d1d7 a5b7 b5b7
4Q92k7p7Kn8PN992|e8b5 a6a7 d3c5 a7a8 b5b7
6kN1p1N92R9994K8|h6g6 g8h8 d7f6 b7b6 g6g8
6B7k1p1Q4p5p993K93|c6e6 g7h8 e6f7 a6a5 f7h7
1N3N1k6pp7p91R6K994|f8e6 h8g8 c4f4 g8h8 f4f8
k6bp8P6K1R9991B8|a5a6 h8e5 b6b7 a8b8 c5c8
1Q1n1N7k9P6p7K997|b8d8 f7g8 d8e7 g8h8 e7g7
6k5KN9p2R98P991|e7f6 g8h7 c5c8 h6h5 c8h8
1k94R2R6K92p7b91n7|b5b6 f3d5 h7h8 d5g8 h8g8
98kp5R8K4p1R6p7P8|a5a7 c6c5 b4c4 b6c6 a3a6
k7n3p9B992K6Q94|c2c7 a7c6 g6e4 e7e6 e4c6
1r6pk1p2P991K992Q3R4|d1d7 b7a8 h2b8 a8b8 g7g8q
6k93B2K4q2R9996|g5d5 g8h8 d6e5 h8g8 d5d8
2k7p6P3Q7N91p993K1|f6c6 c8b8 c6c7 b8a8 c7c8
1kB8P991R1K9993|d7d8q b8a8 d8d5 a8b8 d5b7
5k2K4P1R6R1b994p97|g6e6 a5b6 a7b6 h3h2 e6e8
3K91Pk5B1b995r93Q3|e1e4 h7g8 e4d5 g8h7 g7g8q
6k95P1B992K7Q92|e2h5 g8h8 f6f7 h8h7 h6f8
2k4K2n1R1R999994|e7c7 c8b8 h8g8 b8a8 c7c8
Q3K91p7k9B5p5b8P9|a8f3 h6g7 f3f7 g7h8 f7f8
k9b9r4R995R6K7|b2a2 c7a5 a2a5 e6a6 a5a6
5R97k8R5K8P98|h5g5 g6h7 f8f6 h7h8 f6h6
4k6r8P9997K3RR3|d1d7 e8f8 e1c1 f8e8 c1c8
k7p99b3Q6K91p5R8|h5d5 a8b8 d5d7 b8a8 d7c8
3Q8rpk2K3p99992R3|e1g1 g7h7 d8g8 h7h6 g8h8
91R5k92N2b91K1B7p92|c3c4 h5f7 c7f7 a6a5 f7a7
k994n1B5K92p97Q3|e1e7 a8b8 b5a6 b8a8 e7b7
k996P2Q91pK98N5|e5c7 h4h3 b5b6 h3h2 c7c8
7k1K5N5p1pb3R2N9995|h7f6 a5b4 e5e8 b4f8 e8f8
995Kp93P2k6p2Rp2Q9|c2c3 a3a4 g2c6 a4b4 c6c4
9Q2P93q1p4N8k9K93|b7b5 b3a3 e7e8q d5d4 b5b2
8p7k7N9pK91R91N6|d4c5 c4c3 g3c3 a6a5 c3a3
3R4k1BN4p99p999K|d7c5 a6a5 d8d6 a7a8 d6a6
993P92kB4Q92K93|h4d4 b4a5 d2c3 a5a4 d4a7
2kN4Q1P9998Kp8n7|a7b7 c8d7 c7c8q d7e8 d8f7
5n1k998Q4n6B97K|g3e5 h8h7 c4f7 h7h6 e5f4
9N99992R6N3K3k|d1e1 h1g1 h2f3 g1h1 a2h2
Q4r6P2b4Nk9992K93|e7f8q f6e6 a8c6 e6e5 f8f6
3R8n5p2Q91p96k5K9|d8b8 a4a3 f6f1 e7c8 f1b1
1B2K2k5n7R99994n1|e8f7 h8h7 b8f4 h7h8 f6h6
6k9B4n1K998Q94|c2g6 g8f8 g6f6 f8e8 a6b5
6kr8K6QP2R7n9991|d5g5 g8f7 g5g7 f7e8 h6h8
2R5k7p95p1rQ8P91K9|c4b4 a6a5 c8c7 a7a8 b4b7
5k9r3pRKp6B9997|f5g6 h7f7 g6f7 d6d5 e6e8
7kR6p6pR93p4P4K98|h6h7 h8g8 h7d7 g8f8 a7a8
91Kp1k95Q91N996|c7d7 f7f8 h4f5 f8g8 e5g7
98k96K6R2R992|d3d7 b6c6 a3d3 c6b6 d3d6
997P6k2K4B7Qnp94|a2b2 a4a5 a3c5 a5a4 b2b4
6k94R1p95R993K4|e6g6 g8h7 g6g3 h7h8 f4h4
6k5P93R93Kp3R4r96|e7e8q g8g7 e8d7 g7f8 b5b8
91k8p7Q2R5b996K2|g5g7 c7b6 g7b7 b6a6 d5b5
995kQ5n6B92nK94|a5g5 h6h7 f4e5 b2a4 g5g7
4R9n2P5kK6p7Q996|h4f6 h6h7 e8e7 h7g8 f6g7
3nN2k7p5p995K94Q4|d1d8 h8g8 d8f6 h7h6 f6g7
96kK3BQ99992n3|e6f7 e1d3 f6g6 h7h8 g6g8
5k5QpnpP997N4K98|d7c8 f7d8 c8f5 d8f7 h7h8q
R8k6r8K8P99p7Q2|f1g2 b7c7 g2g7 c7d6 a8a6
9P7k6p95N5K5Q8b3|b7b8q b6c5 d2d3 a5a4 b8b5
993k3Q4R94KPp98|b5e5 f6f7 g5g7 f7f8 e5e7
N1K5k8R1r5p9p9991|b6d6 b5b4 a8c7 b4b3 d6a6
k6r95R8Q994K9|h5h8 a8a7 h8h7 a7a8 g6g8
96k91R4p5K92rR94|c5c7 h7g8 c2b2 g8f8 b2b8
9k6p2P3pK992N1Qb96|h3d7 b7a8 a5b6 a8b8 d7d8
Q97kBp92p8K995|a3b4 b6c7 a8b7 c7d8 b7d7
5rk95Rb991K91Q91|f6f8 g8g7 f2f6 g7h7 f8h8
1kB3R1p7n3K99N996|e6d6 a6c7 c8a6 c7e8 g8e8
6n8k5R1p7P999QK3|f6f7 h7h8 d1g4 g8e7 g4g7
k8n2n4K3R995N7P91|f6f8 b7d8 f8d8 e7c8 d8c8
97rk1B4b2PK97Q99|f3b3 a5b4 b3b4 b6a7 b4b8
2K5b5Q1k91R94r994|g7a1 b3a3 a1a3 a6b6 a3d6
kN5N1R6p95K98n95|b7b2 a8a7 b8c6 a7a8 b2b8
91k91B3p1K93Q3p2bP96|a3a7 c7c8 d5d6 b5b4 a7a8
8k1P96R7p7n3K94Q3|e1c3 a7a8 c7c8q a8a7 c3a5
1k7p8P9991RnK7Q6|b1h7 b8c8 h7b7 c8d8 b7d7
8k98R99p8RK8|g2b2 a7a6 c5c3 a6a7 c3a3
96k8K6P4R8R99|e4e7 h7g8 e7d7 g8h8 f3f8
3R4P1k994p5K6R98|g3g6 c7d8 g6g7 d8c8 a7a8q
1k9rp3pNK6R9993B7|b6d7 b8a8 b5b8 a8a7 a1d4
K9p91p97r5R8k9Q|h1f3 f2g1 e3e1 g1h2 e1h1
4k4p1N2R7N996K97|d7b6 e8d8 g7f7 d8e8 f7f8
91k92r1PK1R991Q4n92|h3d7 c7b8 d7d8 b8a7 d5d7
92K4kp4R9pR9993|g6b6 a6a7 d7c7 a7a8 b6a6
93b1k2p2R91P99K4Q8|e6e7 g7f8 e7b7 f8e8 h2b8
6K4pk96N7Q99p7n|e5f7 e7f6 e4e5 f6g6 e5g5
96Rp7k1N1p2K999N4|h7b7 e5e4 d1c3 e4e3 c5b3
k91K6R92n6B995n2|d7c8 a8a7 f4b8 a7a8 c6a6
2k6Rp1K999p95p4R3|e1b1 c7c6 b7b8 c8c7 b1b7
4Q1K997p92p2B7b6k1|e8e3 g1h1 e3e4 h1g1 e4e1
1krb98P5K991B2Q94|c2c8 b8a7 d5c6 d8c7 c8b7
94K3P995k1b3r8Q1R5|c1c3 b3b4 a1b2 b4a5 c3a3
97K1Q98P91B7k8|c6c3 h2g1 c3g3 g1h1 g3g2
2n1K92k95P1R5Q99n5|h4c4 a6a7 c4c8 c1b3 c8b7
96k9K5n97R6R8|a2g2 h7h6 b5a6 h6h7 h2h5
92k5P4Q999K3B9|g6f6 d7c8 f6e7 c8b8 e7d8
1r6k96PQ7B9991K1|b4c5 b8b6 b5b6 a7a8 b6a7
91r1P8p2N2k5K1p996R3|e7e8q c7c4 a5c4 f6f5 e8a8
2Rn7bkP5R9p91K995|f7f8q e7f8 d6d7 f8e8 c8d8
2b1k93K1R998Q98|g3g7 c8b7 d6e6 e8d8 g7c7
k3n991p8R92R1K4P92|f3a3 e8c7 a3a5 c7a6 a5a6
97kP2Q91Kp1p95p1R93|e6c8 a6b6 d2b2 b6a7 c8b7
3k7P4R5R2b5r5K998|g6g8 d8c7 d7d8q c7b7 d8c8
4k3r95K8R92p2Pp1R94|a4a7 e8d8 c2g2 d8c8 g2g8
4B7p1k5p1r7Q98K96|g5g6 g7h8 e8f7 e6e5 g6g8
9k6R1r5Q3K9998|a6a7 b7b8 a7a8 b8b7 a5a7
2b1R3k96K94Q994r2|g4d4 a7a8 e8c8 a8b7 d4d7
kN1K6B9994R9p92|d8c8 e2e1q c3a3 e1a5 a3a5
kb9998QB996K|f4b4 a8a7 g4c8 b8c7 b4b7
8k9Kp4r7R8P92p3R6|a4a5 a7b8 b1a1 b8c8 a5a8
5R9b1Q991K4k993|f8c8 c3d2 b6e3 d2d1 c8c1
92K9pqP4NQ9k996|f5g6 f6f5 h6h7 f5f4 h7h8q
4K1Bk7p7r993Q7p91|f3f8 h6g6 g8f7 g6g8 f8g8
8k6K8P9RN99n9|c4b4 a7a8 d4c6 g2f4 b4b8
8B99K4qk93Q98|a7c5 b4a5 g3c7 a5a6 c7b6
9K1p1k8N7pP9p5Q97|h3f5 f7g8 f5f8 g8h7 f8h8
7R1k5N1N8K99991|h8c8 b7a7 c5c6 a7a6 c8a8
7k3b3p6nQ96P1K4R98|g3g6 d7a4 b3b4 a4b5 h6g7
8Q999994K1kB2|f1g2 e1e2 a7d4 e2e1 d4d2
k99KR992N4p7N9|d6c7 a8a7 c7c8 a7a8 e6a6
98k8b2R995Q8K1|f2c5 b6b7 f5f7 b7a8 c5a7
5N1k7p5b1p997Q93K1|b2f6 h8g8 f8d7 h6h5 f6f8
95k3n7P2R95R4K95|e3g3 g7h6 f5f2 c6b8 f2h2
7k7r7p3Q9N96p7K2|d5e5 h8g8 e5e8 g8g7 f4h5
Nk91Q995K999|e4d5 b8a8 d5c6 a8b8 e7b7
1k7p1R3R7p991p98K2|d7b7 b8a8 b7d7 a8b8 d7d8
K93Pp4N2kp98Q994|f7f8q g6h7 b3g8 h7g6 f8f5
92B5k94p2K992Q8|h2b8 b6a6 d7c8 a6a5 b8a7
993K9P4p6r2R4p2Q5k3|g2g1 e1e2 g3g2 e2f3 g1f2
R97k97R2p98K8|a8b8 b6a7 b8b3 a7a8 c4a4
5b1rK4k95R9Q997|g4e6 f7g7 e5g5 g7h7 e6g6
2k97p91p6R995QK1|f4f7 c8b8 f1b5 b8a8 b5b7
6kN1K5N5p1p5p5R9991|d4d7 g8h8 h7f6 h6h5 d7h7`,
  4:`4Q4k2r9P6R8p6p92K6|e8e7 b7b6 e7d6 b6a7 d6c7 a7a8 f5f8
6R3p1k8p996K9Q7|a1d4 c7c6 g8g7 e7e8 d4d7 e8f8 d7e7
Nk9p91K94B3R995|a3b3 b8c8 g6f7 d7d6 e4f5 c8d8 b3b8
5B94P9K4k97Q93|d6d7 c4b5 d2d5 b5a6 d7d8q a6a7 d5a8
999K3p7b6k3R1p8Q2|c2c3 g3g4 f1g2 h4g3 c3g3 g4f5 g3f3
R1b6k3K999991Q3|e1a5 c8d7 a8a7 b7c6 a7c7 c6d6 a5c5
kbR5p7p5P4K96N992|g6g7 a8b7 c8b8 b7b8 d5c6 b8a8 g7g8q
2Q996kp1K6p996B1|g5f5 d5d6 g1c5 d6d5 c5b6 d5d6 c8e6
96k94PB4KQ1p6r7p91|f5f6 h7h8 e4e8 h8h7 e8f7 h7h8 f7g7
4k5p1P6R4R93K998|d6e6 e8f7 e7e8q f7g7 e8d7 g7f8 e6e8
9k1N4p1R96K4p92N93|c4d5 b7a8 c6c7 a6a5 d2c4 a5a4 c4b6
k96b5Q7K93N992|g6a6 a8b8 a6c6 b8a7 d3c5 a7b8 c6b7
2B992kR93K1P996|a5a7 h6g6 f4e5 g6h6 c8f5 h6h5 a7h7
5RR8k92K92p2p91p91|d5e6 h7h6 f8f4 h6h7 g8g2 h7h8 f4h4
997N6r97n1K5k4BR|b5c3 b1a1 g1c5 b2d1 h1d1 a1b2 d1b1
9992k2n92K2Rn7Q7|h3h6 a4c3 a1f1 f5e5 f1f4 e5d5 f4d4
4Bk7p7pP97Kn96Q7|a1f6 f8e8 f6f7 e8d8 g6g7 d8c8 g7g8q
97n96R94R2k91K3|a4a6 b2c1 a6a7 c1b2 e1d2 b2b1 g3b3
1R6k9B3p1b1p4P9N991K2|b8b7 a7a8 b3a5 g6g5 a5c4 g5g4 c4b6
7k5b9n7Q6p4R9K91|h5h6 h8g8 d3d8 f7e8 h6g6 g8f8 d8e8
2R6kp998Qr99K6|f4c7 b7a6 c8a8 a6b5 a8b8 b5a6 c7b6
5Q1r7k93K999B7|f8f7 h7h6 e5f5 h8g8 f7g8 h6h5 g8h8
2R3nk97Q9K96n94|a5g5 h8h7 c8c7 g8e7 c7e7 h7h8 g5g7
2K92PQ1kp97r3p2R993|g7g8q b6a6 g8a2 d4a4 a2a4 a6b6 h7c7
2k95n93Q91K991R2|f1f7 c8b8 g5d8 b6c8 d8c7 b8a8 c7c8
93k6p2p92K6R92b4Q5|b3b7 e7d8 c1a3 d6d5 c4d5 d8c8 a3a8
6Q2kpN3p92Kn9998|g8b8 b7a6 d7e5 c7c6 d5c6 h7h6 b8a8
n96k1p93R5p5K1Q99|f3c6 a8b6 h5b5 a6a7 c6b6 a7a8 b6b7
92B5k8p5Q2p93p1K94|a4c6 b6a7 d7c8 d4d3 c2d2 a7b8 c6b7
8kP2n999K4R3N5B8|b7b8q a7a6 f3f6 e7c6 f6c6 a6a5 b8b6
6k3K7Rr9995R92|c7d6 g8f7 d6d7 f7f8 e2e7 f8g8 c6c8
9k8N9K1R5B92P96|e5d6 b7a8 g5g8 a8b7 g8b8 b7a6 e4d3
1n1Q5k95n91R95K94|d4b4 b7c6 b4b6 c6c5 d8d6 c5c4 b6b4
6k5n1N4Q91K7n997|d6e7 g4f6 e7f6 g8h8 g7e8 h8g8 f6g7
5N8k6nPp1R4B91K994|b5b7 g7f8 g5f6 f8e8 g6g7 h6h5 g7g8q
6N5r2p3K2k92Q9992|c4g4 g6f7 g8e7 f7f6 g4g8 h7h6 g8g6
2krR6pP91K97N995|e7d8q c8b7 d8d7 b7a6 e8e6 a6a5 d7b5
7kb6N1Rp98N1p94K92|b6b7 h8g8 h7f6 g8f8 e4d6 a7b8 b7f7
3Kn1k9P2RR997n98|e6e8 g8f7 e8e7 f7f8 d6d7 f8g8 e7e8
6k3Q2p3r6B7P995K7|c7b6 g8f8 b6f6 f8g8 a5c3 g8f8 f6d8
5k9994K7p92Q2B3|b1h7 f8e8 e1h4 e8f8 f4f3 f8e8 h7e7
Nk3B97R91K9993|b4b5 b8a8 b5a6 a8b8 g6c6 b8a8 c6c8
6R995K9993Bk1|g5f4 g1f2 f1d3 f2e1 f4e3 e1d1 g8g1
kn6p1p5P3K8R996N9|f5f8 c7c6 e6d6 c6c5 d6c7 c5c4 f8b8
3Nk7B99995K4R4|e7f6 e8f8 d1e1 f8g8 e1h1 g8f8 h1h8
93B2k9Q3r98K97|b5f5 h7h8 f5f6 h8g8 f6g6 g8h8 e7f6
7Q95k1K3p5R92p98|h8e5 g6f7 c4c7 f7g6 c7g7 g6h6 e5g5
2BQ999P2K5k5p7p1n7|c4c3 a3a2 c8e6 a1b3 e6b3 a2a3 d8a8
1k6p2r4R1P1R99995K1|c6d7 b8a8 d7d8q a8b7 d8d7 b7a8 d7c8
nk93K991R8R992|d3b3 a8b6 b3b6 b8a7 b6b3 a7a8 c4a4
1k2K5p5p3p91N3Q9991|e8d7 b8a8 d7c7 a6a5 d4e4 a8a7 e4b7
995k9K4B95Q91|f2f6 h6h7 g4f5 h7g8 f6e7 g8h8 e7f8
1k6ppR3K1p1B2N99996|c7b7 b8c8 b7e7 c8b8 f6d5 b8c8 e7e8
8k7n996K6P2R5R6|b3c4 a7a8 d2d3 a8a7 d3a3 a7a8 a3a6
6b8p6Pk2K9997RR1|g6g7 g8f7 f1f7 h6h5 g1h1 h5g6 g7g8q
4R1rk91p97p96K1P2Q7|e8e7 g8g6 a1d4 g6f6 d4f6 h8g8 f6g7
1K3k93p8Q93bP3p98R|d5f5 f8e8 h1h8 e8e7 h8h7 e7d8 f5d7
n3Q5k97R9996n1K|e8d7 c7b8 d5b5 a8b6 b5b6 b8a8 d7b7
7k5p1p3K96R992bQ6|b1a1 f7f6 a1a8 h8g7 d4g4 g7f7 a8g8
95K1p95R1k94Qp96|h3g4 b4a3 h5h3 a3b2 g4e2 b2a1 h3h1
1k8N6pP91p96K3R95|c7b5 b8c8 f3f4 c8b8 b2a2 b8c8 a2a8
1K4Nk7N6p991R993|h7f6 h8g7 c3c7 g7f8 g8h6 g6g5 c7f7
93n1k5K1N4P992R96|g6e7 g7h6 e6f6 h6h5 a2a4 h5h6 a4h4
2b5k98R2p994R3K7|c5c8 a7b7 c8c3 b7a8 c3b3 a8a7 e2a2
4bBk91N2PR7K8p6p99|b6d5 e8f7 f6f7 g8h8 f8g7 h8g8 d5f6
3R9996K92k6R7|a1a7 b2b3 d8c8 b3b4 a7b7 b4a5 c8a8
K4kn4p8R92p1P96Q94|c2f5 f8g7 e6g6 g7h8 f5h5 g8h6 h5h6
3kn991KnQ991P95B2|f1b5 e8c7 c5f8 c7e8 a5b6 d8c8 f8e8
k1n5p991Q4K8B993|e5c7 c8e7 b4a5 a7a6 a5a6 e7c8 c7c8
4N6k7P1p2B1K9R4q994|e4e7 d7c8 d6d7 c8b7 d7d8q b7a6 d8a8
94N1k5Q1n93K999|f7g5 h7g8 f6e7 h6f7 e7f7 g8h8 f7f8
R8k1N2P9997K95|g7g8q b7c7 a8a6 c7b7 g8b8 b7a6 b8b6
95k5Q91pp2P993B5K|e6e7 g7g8 e7h7 g8f8 b1g6 h5h4 h7f7
B6k5pp8p9996QK5|a8d5 h8g8 b1g6 g8h8 d5f7 h6h5 g6h5
95k8p5p1K93r94Q2B2|c1e3 g7f8 h5g6 h6h5 e3e6 f5f4 e6f7
2k1K3B9p7N5Rq9993|a4b4 c8c7 a7b8 c7c8 c5e4 c6c5 e4d6
8p5K6p2kN96R4PB97|b5c3 a7a6 h3d7 f6f5 c3d5 f5f4 b3a3
4r94k5K94R94Q92|e2e8 c6d6 g4d4 d6c7 d4d7 c7c6 e8c8
95qk2N4P6R94K6B93|h6g7 h7h6 g7g8r h6h7 g8g6 h7h8 g6h6
3N91k5K1b5p2Q9995|h5g5 g7h7 d8f7 h7g8 g5d8 g8g7 d8h8
4K93k1B95r2Q998|f4c4 b6b7 c4b5 b7a7 e8d8 a7a8 b5a6
4b8k5p8R6Q998K1|d4d6 e8d7 d6e7 f7g8 e5g5 g8h8 e7g7
k6K91n2N7Q93p993|f5c8 a8a7 f6d7 c6b8 c8b8 a7a6 b8b6
5R99K92kp3pPr2Q98|g3f4 e4d5 f8f6 d5c5 f4e5 c5c4 f6c6
4KQ9994B2p2P94k6|f8c5 b1b2 f4e5 b2b1 c5c3 a3a2 c3b2
7kR4b9995R94K3|a7a4 f7g8 a4a8 h8h7 a8g8 h7h6 g8h8`
};
/* ---------- end of bank ---------- */
/* ===================== AD FREE CHESS MATES ===================== */
/* Find the checkmate. White to move and force mate in 1, 2, 3 or 4 moves; the computer defends as stubbornly as it can.
   Every puzzle was made by our own engine above from random positions (tools/chess_gen.js), and kept only if the mate is
   forced in exactly that many moves and only ONE first move works. The shell's seeded random picks the puzzle, so Restart
   and the Daily give everyone the same one. */
const GAME = {
  id: "chess",
  name: "Ad Free Chess Mates",
  title: ["CHESS","MATES"],
  icon: "♟️",
  version: "1.2",
  changelog: [["1.2","Any legal move is played. If it misses the mate, Black defends with a real search and the puzzle is lost when your moves run out, then Try this puzzle again."],["1.1","A wrong move is now played out: Black shows its escape, then the board steps back. Three misses and the answer is shown, and any miss loses the time bonus."],["1.0","First release: mate in 1, 2 and 3 free, mate in 4 in Pro, a Daily, hints and Show answer."]],
  blurb: "White to move. Find the forced checkmate.",
  timer: true,
  daily: "m2",
  levels: [
    {id:"m1", name:"Mate in 1", note:"one killer move",        n:1, base:60,  parSec:30},
    {id:"m2", name:"Mate in 2", note:"the classic puzzle",     n:2, base:120, parSec:90},
    {id:"m3", name:"Mate in 3", note:"think three moves ahead", n:3, base:200, parSec:180},
    {id:"m4", name:"Mate in 4", note:"for real tacticians",    pro:1, n:4, base:300, parSec:300}
  ],
  proPerks: ["Mate in 4 puzzles","Unlimited hints","Three extra themes","Score chart and level breakdown"],
  tutorial: [
    {icon:"♔", title:"White to move", body:"You play White, from the bottom of the board. Find the moves that force checkmate in the number of moves shown. The computer plays Black and defends as well as it can."},
    {icon:"👆", title:"Tap, then tap", body:"Tap a piece to see where it can go, then tap a square. You can also drag it. Any legal move is allowed. If it doesn't force mate, Black fights back for real, and you can try the same puzzle again."},
    {icon:"💡", title:"Stuck?", body:"A hint lights up the piece to move; a second hint shows where it goes. Show answer plays the whole solution, but the puzzle won't count as solved."}
  ],
  FREE_HINTS: 3,
  st: null, lvl: null, sel: -1, busy: false, timers: [], drag: null, flip: false,
  later(fn, ms){ const id = setTimeout(()=>{ this.timers = this.timers.filter(t=>t !== id); fn(); }, ms); this.timers.push(id); },

  /* ---------- the puzzle bank ---------- */
  bank(n){ if(!this._bank) this._bank = {}; if(!this._bank[n]) this._bank[n] = CHESS_BANK[n].split("\n").filter(Boolean).map(l=>{ const [p, ln] = l.split("|"); return {p:this.unrle(p), line:ln.split(" ")}; }); return this._bank[n]; },
  unrle(s){ return s.replace(/\d/g, d=>".".repeat(+d)); },
  pos(){ return CHESS.unpack(this.st.cur); },
  left(){ return this.st.n - (this.st.ply >> 1); },          // White moves still to make, counting the next one

  /* ---------- pieces: our own drawings ---------- */
  PIECE: {
    P:'<circle cx="50" cy="30" r="12"/><path d="M38 44 h24 l6 30 h-36 z"/><rect x="26" y="74" width="48" height="12" rx="5"/>',
    R:'<path d="M28 22 h10 v8 h7 v-8 h10 v8 h7 v-8 h10 v18 l-6 5 v24 l6 5 v6 h-50 v-6 l6 -5 v-24 l-6 -5 z"/><rect x="24" y="80" width="52" height="8" rx="4"/>',
    N:'<path d="M34 82 c0-16 6-24 14-30 c-8 2-14 6-18 4 c-6-3-4-10 2-14 c8-6 12-14 22-20 l4-8 l4 8 c12 6 18 20 16 38 c-1 10-4 16-4 22 z"/><circle cx="52" cy="34" r="3.5" class="cp-eye"/><rect x="26" y="80" width="50" height="8" rx="4"/>',
    B:'<circle cx="50" cy="17" r="6"/><path d="M50 22 c-14 10-18 22-14 34 c2 6 6 9 14 10 c8-1 12-4 14-10 c4-12 0-24-14-34 z"/><path d="M53 33 l-8 12" class="cp-cut"/><path d="M38 68 h24 l4 10 h-32 z"/><rect x="24" y="78" width="52" height="10" rx="5"/>',
    Q:'<circle cx="18" cy="26" r="6"/><circle cx="34" cy="18" r="6"/><circle cx="50" cy="14" r="6"/><circle cx="66" cy="18" r="6"/><circle cx="82" cy="26" r="6"/><path d="M20 32 l12 34 h36 l12-34 l-14 16 l-6-26 l-10 22 l-10-22 l-6 26 z"/><rect x="28" y="66" width="44" height="10" rx="4"/><rect x="22" y="78" width="56" height="10" rx="5"/>',
    K:'<path d="M46 8 h8 v8 h8 v8 h-8 v8 h-8 v-8 h-8 v-8 h8 z"/><path d="M50 36 c-10-10-34-8-30 12 c2 10 10 14 12 20 h36 c2-6 10-10 12-20 c4-20-20-22-30-12 z"/><rect x="28" y="66" width="44" height="10" rx="4"/><rect x="22" y="78" width="56" height="10" rx="5"/>'
  },
  svg(p){ const w = CHESS.white(p); return '<svg viewBox="0 0 100 100" class="cp-pc '+(w ? "cp-w" : "cp-b")+'" aria-hidden="true"><g>'+this.PIECE[p.toUpperCase()]+'</g></svg>'; },
  NAME: {P:"pawn", N:"knight", B:"bishop", R:"rook", Q:"queen", K:"king"},

  /* ---------- game ---------- */
  start({level, restore}){
    this.lvl = level; this.sel = -1; this.busy = false; this.drag = null; this.timers.forEach(clearTimeout); this.timers = [];
    const again = document.getElementById("cpAgain"); if(again) again.remove();
    let st = restore ? JSON.parse(JSON.stringify(restore)) : null;
    if(!st){ const bank = this.bank(level.n), i = UL.rnd(bank.length), pz = bank[i];
      st = {n:level.n, idx:i, start:pz.p, line:pz.line.slice(), cur:pz.p, ply:0, off:false, last:null, played:[], miss:0, hints:0, hintStep:0, shown:false}; }
    this.st = st;
    const stage = document.getElementById("stage"), S = Math.min(stage.clientWidth, stage.clientHeight) || 320;
    const cs = Math.floor((S - 12) / 8); this.cs = cs;
    const b = this.board = document.createElement("div"); b.className = "cp-board"; b.style.setProperty("--cs", cs+"px");
    this.cells = [];
    for(let s=0;s<64;s++){ const c = document.createElement("button"); const r = s >> 3, f = s & 7;
      c.className = "cp-sq "+((r + f) % 2 ? "cp-dk" : "cp-lt"); c.dataset.s = s;
      if(f === 0) c.insertAdjacentHTML("beforeend", '<span class="cp-rank">'+(8 - r)+'</span>');
      if(r === 7) c.insertAdjacentHTML("beforeend", '<span class="cp-file">'+"abcdefgh"[f]+'</span>');
      c.insertAdjacentHTML("beforeend", '<span class="cp-pi"></span><span class="cp-dot"></span>');
      c.addEventListener("pointerdown", e=>this.down(e, s));
      b.appendChild(c); this.cells.push(c); }
    b.addEventListener("pointermove", e=>this.dmove(e)); b.addEventListener("pointerup", e=>this.up(e)); b.addEventListener("pointercancel", ()=>this.cancelDrag());
    const pick = this.picker = document.createElement("div"); pick.className = "cp-pick"; pick.hidden = true; b.appendChild(pick);
    stage.appendChild(b);
    this.hintBtn = UL.ctrl({icon:"hint", label:"Hint", onTap:()=>this.hint()});
    this.ansBtn = UL.ctrl({icon:"flag", label:"Show answer", onTap:()=>this.answer()});
    this.paint(); this.hud();
  },
  serialize(){ const s = this.st; return {failed:!!s.failed, n:s.n, idx:s.idx, start:s.start, line:s.line.slice(), cur:s.cur, ply:s.ply, off:s.off, last:s.last, played:s.played.slice(), miss:s.miss, hints:s.hints, hintStep:s.hintStep, shown:s.shown}; },
  paint(){
    const pos = this.pos(), s = this.st, chk = CHESS.inCheck(pos, pos.w) ? CHESS.king(pos.b, pos.w) : -1;
    const targets = this.sel >= 0 ? CHESS.moves(pos).filter(m=>m.f === this.sel).map(m=>m.t) : [];
    this.cells.forEach((c, sq)=>{ const p = pos.b[sq];
      c.querySelector(".cp-pi").innerHTML = p === "." ? "" : this.svg(p);
      c.classList.toggle("cp-sel", sq === this.sel);
      c.classList.toggle("cp-tgt", targets.includes(sq)); c.classList.toggle("cp-cap", targets.includes(sq) && p !== ".");
      c.classList.toggle("cp-last", !!s.last && (s.last[0] === sq || s.last[1] === sq));
      c.classList.toggle("cp-chk", sq === chk);
      c.setAttribute("aria-label", CHESS.sq(sq)+(p === "." ? "" : ", "+(CHESS.white(p) ? "white " : "black ")+this.NAME[p.toUpperCase()]));
    });
  },
  hud(){
    const s = this.st, cap = UL.isPro() ? Infinity : this.FREE_HINTS, hl = cap - s.hints, k = this.left();
    UL.setStat(s.shown ? "Answer shown" : "Mate in <b>"+k+"</b>"+(s.n > 1 ? " · move "+((s.ply >> 1) + 1)+"/"+s.n : "")+(s.failed ? " · <b>Black can escape</b>" : ""));
    this.hintBtn.setLabel(UL.isPro() ? "Hint ∞" : "Hint "+Math.max(0, hl)); this.hintBtn.classList.toggle("dim", !UL.isPro() && hl <= 0);
  },

  /* ---------- input: tap a piece then a square, or drag ---------- */
  locked(){ return UL.paused() || this.busy || (UL.cur && UL.cur.over); },
  down(e, sq){
    if(this.locked()) return; e.preventDefault();
    const pos = this.pos(), p = pos.b[sq];
    if(this.sel >= 0 && sq !== this.sel && !(p !== "." && CHESS.white(p))){ this.tryMove(this.sel, sq); return; }
    if(p !== "." && CHESS.white(p)){
      if(!CHESS.moves(pos).some(m=>m.f === sq)){ UL.shake(this.cells[sq]); UL.buzz("err"); return; }
      this.sel = sq === this.sel ? -1 : sq; UL.buzz("tap"); this.paint();
      if(this.sel >= 0){ this.drag = {from:sq, id:e.pointerId, moved:false}; try{ this.board.setPointerCapture(e.pointerId); }catch(_){} }
    } else if(this.sel >= 0){ this.sel = -1; this.paint(); }
  },
  sqAt(e){ const R = this.board.getBoundingClientRect(), x = e.clientX - R.left - 6, y = e.clientY - R.top - 6, f = Math.floor(x / this.cs), r = Math.floor(y / this.cs);
    return (f < 0 || f > 7 || r < 0 || r > 7) ? -1 : r*8+f; },
  dmove(e){ const d = this.drag; if(!d || e.pointerId !== d.id) return; const sq = this.sqAt(e); if(sq !== d.from) d.moved = true; },
  up(e){ const d = this.drag; if(!d || e.pointerId !== d.id) return; this.drag = null; if(!d.moved) return;
    const sq = this.sqAt(e); if(sq >= 0 && sq !== d.from) this.tryMove(d.from, sq); },
  cancelDrag(){ this.drag = null; },
  tryMove(f, t){
    const pos = this.pos(), cands = CHESS.moves(pos).filter(m=>m.f === f && m.t === t);
    if(!cands.length){ const p = pos.b[t]; this.sel = -1; this.paint(); if(p !== "." && CHESS.white(p) && CHESS.moves(pos).some(m=>m.f === t)){ this.sel = t; this.paint(); } return; }
    if(cands.length > 1){ return this.promote(cands); }
    this.play(cands[0]);
  },
  promote(cands){
    const pk = this.picker; pk.innerHTML = ""; pk.hidden = false; this.busy = true;
    for(const m of cands){ const b = document.createElement("button"); b.className = "cp-pk"; b.innerHTML = this.svg(m.pr); b.setAttribute("aria-label", "Promote to "+this.NAME[m.pr]);
      b.addEventListener("pointerdown", e=>{ e.preventDefault(); e.stopPropagation(); pk.hidden = true; this.busy = false; this.play(m); }); pk.appendChild(b); }
    const x = document.createElement("button"); x.className = "cp-pk cp-pkx"; x.textContent = "✕"; x.setAttribute("aria-label", "Cancel");
    x.addEventListener("pointerdown", e=>{ e.preventDefault(); e.stopPropagation(); pk.hidden = true; this.busy = false; this.sel = -1; this.paint(); }); pk.appendChild(x);
  },
  /* does White's move m keep a forced mate within the moves left? */
  good(m){
    const s = this.st, k = this.left(), pos = this.pos();
    if(!s.off && s.line[s.ply] === CHESS.mstr(m)) return true;
    if(s.ply === 0 && s.n > 1) return false;                 // the first move of every puzzle is unique, checked when it was made
    const u = CHESS.make(pos, m);
    let ok;
    if(k === 1) ok = CHESS.inCheck(pos, pos.w) && !CHESS.moves(pos).length;
    else { try{ ok = CHESS.allLose(pos, k - 1, {n:0, max:400000}); }catch(e){ ok = false; } }
    CHESS.unmake(pos, u); return ok;
  },
  play(m, fromHint){
    const s = this.st, from = m.f, pos = this.pos();
    this.sel = -1;
    if(!this.good(m) && !s.failed){ s.failed = true; s.miss++; UL.buzz("err");
      UL.toast(this.left() === 1 ? "That isn't checkmate. Watch how Black gets out." : "That lets Black off the hook. Play on and see how Black escapes."); }
    const onLine = !s.off && s.line[s.ply] === CHESS.mstr(m);
    const first = s.ply === 0, quiet = !CHESS.inCheck((()=>{ const q = this.pos(); CHESS.make(q, m); return q; })(), false) && pos.b[m.t] === ".";
    if(!onLine) s.off = true;
    CHESS.make(pos, m); s.cur = CHESS.pack(pos); s.last = [m.f, m.t]; s.played.push(CHESS.mstr(m)); s.ply++; s.hintStep = 0;
    this.paint(); this.pop(m.t); UL.sfx(pos.b[m.t] && CHESS.inCheck(pos, false) ? "pop" : "place");
    if(CHESS.mated(pos)) return this.win(m.t);
    if(s.ply >= 2*s.n - 1) return this.lose();                // White's moves are used up and Black is still free
    if(!s.failed) UL.buzz("act");
    // a strong, quiet first move in a longer puzzle earns a word (never for hinted moves)
    if(first && !fromHint && !s.failed && !s.hints && s.n >= 3 && quiet) UL.praise(this.cells[m.t], 2);
    else if(first && !fromHint && !s.failed && s.n >= 2) UL.praise(this.cells[m.t], 1);
    this.hud(); UL.save();
    // Black answers
    this.busy = true;
    this.later(()=>{ const p = this.pos(); let r = null;
      if(!s.off) r = CHESS.mparse(p, s.line[s.ply]);
      if(!r && s.failed) r = CHESS.reply(p, this.left());
      if(!r){ try{ r = CHESS.defend(p, this.left(), {n:0, max:600000}); }catch(e){ r = CHESS.moves(p)[0]; } }
      CHESS.make(p, r); s.cur = CHESS.pack(p); s.last = [r.f, r.t]; s.played.push(CHESS.mstr(r)); s.ply++;
      this.busy = false; this.paint(); this.pop(r.t); UL.sfx("tap"); this.hud(); UL.save(); }, 420);
  },
  pop(sq){ const el = this.cells[sq].querySelector(".cp-pi"); el.classList.remove("cp-in"); void el.offsetWidth; el.classList.add("cp-in"); },
  /* next White move: the stored line when on it, otherwise a fresh search */
  next(){ const s = this.st, p = this.pos();
    if(!s.off) return CHESS.mparse(p, s.line[s.ply]);
    try{ return CHESS.mateIn(p, this.left(), {n:0, max:800000}); }catch(e){ return null; } },
  hint(){
    if(this.locked()) return;
    const s = this.st;
    if(!UL.isPro() && s.hints >= this.FREE_HINTS){ UL.requirePro("Free puzzles include "+this.FREE_HINTS+" hints. Pro is unlimited."); return; }
    const m = this.next(); if(!m) return;
    s.hints++; UL.buzz("tap");
    if(s.hintStep === 0){ s.hintStep = 1; this.sel = m.f; this.paint(); const c = this.cells[m.f]; c.classList.remove("cp-hint"); void c.offsetWidth; c.classList.add("cp-hint"); UL.toast("Move this "+this.NAME[this.pos().b[m.f].toUpperCase()]+"."); }
    else { s.hintStep = 0; const c = this.cells[m.t]; c.classList.remove("cp-hint"); void c.offsetWidth; c.classList.add("cp-hint"); this.later(()=>this.play(m, true), 450); }
    this.hud(); UL.save();
  },
  /* plays out the rest of the solution; the puzzle then counts as not solved */
  answer(){
    if(this.locked()) return;
    if(!confirm("Show the answer? This puzzle won't count as solved.")) return;
    this.reveal("Answer shown");
  },
  reveal(title){
    const s = this.st; s.shown = true; s.endTitle = title; this.busy = true; this.sel = -1;
    // after a slip, the answer starts again from the puzzle's first position
    if(s.failed || s.off){ s.cur = s.start; s.ply = 0; s.off = false; s.played = []; s.last = null; this.paint(); }
    this.hud(); UL.save();
    const step = ()=>{ const p = this.pos();
      if(CHESS.mated(p)){ this.busy = false; UL.save(); return this.later(()=>{ UL.end({won:false, title, line:this.lvl.name+": answer shown"}); this.againBtn(); }, 700); }
      let m = p.w ? this.next() : (!s.off ? CHESS.mparse(p, s.line[s.ply]) : null);
      if(!m && !p.w){ try{ m = CHESS.defend(p, this.left(), {n:0, max:600000}); }catch(e){ m = CHESS.moves(p)[0]; } }
      if(!m){ this.busy = false; return; }
      CHESS.make(p, m); s.cur = CHESS.pack(p); s.last = [m.f, m.t]; s.played.push(CHESS.mstr(m)); s.ply++;
      this.paint(); this.pop(m.t); UL.sfx("tap"); this.hud();
      this.later(step, 650); };
    this.later(step, 200);
  },
  /* White's moves ran out: the puzzle is lost. The player can try the same puzzle again straight away. */
  lose(){
    const s = this.st; this.busy = true; UL.setScore(0); this.hud(); UL.save(); UL.buzz("err");
    this.later(()=>{ this.busy = false; UL.end({won:false, title:"Black got away", line:this.lvl.name+": not solved this time"}); this.againBtn(); }, 900);
  },
  againBtn(){
    const old = document.getElementById("cpAgain"); if(old) old.remove();
    const b = document.createElement("button"); b.className = "btn"; b.id = "cpAgain"; b.textContent = "Try this puzzle again";
    b.addEventListener("click", ()=>{ document.getElementById("endVeil").classList.remove("show"); b.remove(); UL.restart(); });
    const share = document.getElementById("waShare"); share.parentNode.insertBefore(b, share);
  },
  score(){ const s = this.st, l = this.lvl, sec = UL.cur ? UL.cur.sec : 0;
    return Math.max(10, l.base + Math.max(0, l.parSec - sec) - 25*s.hints); },
  win(sq){
    const s = this.st, l = this.lvl; this.busy = true;
    UL.setScore(this.score()); this.hud();
    this.cells[CHESS.king(this.pos().b, false)].classList.add("cp-mate");
    UL.sfx("win"); UL.burst(this.cells[sq], ["#FFD36E","#FFFFFF","#7FD8FF"], 22);
    const clean = !s.miss && !s.hints;
    if(clean && s.n >= 4) UL.praise(this.cells[sq], 4);
    else if(clean && s.n === 3) UL.praise(this.cells[sq], 3);
    else UL.milestone(this.cells[sq], "Checkmate!");
    this.later(()=>{ this.busy = false; UL.end({won:true, title:"Checkmate!", line:l.name+" solved"+(s.miss ? " with "+s.miss+" miss"+(s.miss === 1 ? "" : "es") : " first try")+(s.hints ? ", "+s.hints+" hint"+(s.hints === 1 ? "" : "s") : "")}); }, 650);
  },
  onPro(){ if(this.st) this.hud(); }
};
