/* ===================== AD FREE BLOCK JAM ===================== */
/* A box full of glossy blocks with coloured gates in its walls. Swipe a block: it slides as far as it can.
   A block that reaches a gate of its own colour, and fits through it, leaves the box. Clear every block.
   Every board is built with the seeded random functions and then solved by a search in code, so every
   puzzle is checked solvable, and par is the true fewest drags. */
const GAME = {
  id: "jam",
  name: "Ad Free Block Jam",
  title: ["BLOCK","JAM"],
  icon: "🧊",
  version: "1.1",
  changelog: [["1.1","Harder boxes: every box now needs blocks moved out of the way first (two or three on the bigger boxes), and the bigger boxes hold more blocks."],["1.0","First release: 5×5, 6×6 and 7×7 boxes free, 8×8 in Pro, a Daily, free undo and 3 hints a game."]],
  blurb: "Drag every block out through its own colour gate.",
  timer: true,
  daily: "medium",
  levels: [
    {id:"small",  name:"Small 5×5",  note:"a quick warm-up",    n:5, k:[5,6],   aside:[1,2], base:100, parSec:45},
    {id:"medium", name:"Medium 6×6", note:"the everyday box",   n:6, k:[7,8],   aside:[2,3], base:170, parSec:90},
    {id:"large",  name:"Large 7×7",  note:"a proper jam",       n:7, k:[10,11], aside:[2,3], base:260, parSec:150},
    {id:"huge",   name:"Huge 8×8",   note:"the rush-hour box",  pro:1, n:8, k:[12,13], aside:[2,3], base:340, parSec:210}
  ],
  proPerks: ["Huge 8×8 boxes","Unlimited hints","Three extra themes","Score chart and level breakdown"],
  tutorial: [
    {icon:"👆", title:"Drag a block", body:"Drag any block around the box. It moves through empty squares and stops at walls and other blocks."},
    {icon:"🚪", title:"Out through its own gate", body:"Each gate in the wall has a colour and a symbol. Drag a block into a gate with its own symbol, and it leaves the box. It has to fit through."},
    {icon:"🧹", title:"Clear the box", body:"Get every block out. Par is the fewest drags possible. Stuck? Undo is free, and a hint shows the next good swipe."}
  ],
  FREE_HINTS: 3,
  COLS: ["ruby","amber","lime","aqua","violet","pink"],
  DIRS: [[-1,0],[0,1],[1,0],[0,-1]],          // N E S W
  SHAPES: [[1,1],[1,2],[2,1],[1,2],[2,1],[1,3],[3,1],[2,2]],
  st: null, lvl: null, els: [], board: null, ending: false, timers: [], drag: null,
  later(fn, ms){ const id = setTimeout(()=>{ this.timers = this.timers.filter(t=>t !== id); fn(); }, ms); this.timers.push(id); },

  /* ---------- pure logic (also used by the tests) ---------- */
  /* blocks: [{r,c,h,w,col}] ; pos: array of [r,c] or null (gone) ; gates: [{side,at,len,col}] */
  occ(n, blocks, pos, skip){ const g = new Array(n*n).fill(-1);
    pos.forEach((p, b)=>{ if(!p || b === skip) return; const B = blocks[b]; for(let y=0;y<B.h;y++) for(let x=0;x<B.w;x++) g[(p[0]+y)*n + p[1]+x] = b; }); return g; },
  /* every top-left spot block b can be dragged to (through free cells), and the gates it can leave by */
  reach(s, pos, b){
    const n = s.n, B = s.blocks[b], p = pos[b], g = this.occ(n, s.blocks, pos, b);
    const fits = (r, c)=>{ if(r < 0 || c < 0 || r + B.h > n || c + B.w > n) return false;
      for(let y=0;y<B.h;y++) for(let x=0;x<B.w;x++) if(g[(r+y)*n + c+x] >= 0) return false; return true; };
    const seen = new Map([[p[0]*16 + p[1], null]]), q = [p], exits = [];
    for(let h=0; h<q.length; h++){ const [r, c] = q[h];
      for(let d=0; d<4; d++){
        const edge = d === 0 ? r === 0 : d === 1 ? c + B.w === n : d === 2 ? r + B.h === n : c === 0;
        if(edge && this.gateFor(s, B, d, r, c) >= 0 && !exits.some(e=>e.d === d && e.r === r && e.c === c)) exits.push({r, c, d});
        const nr = r + this.DIRS[d][0], nc = c + this.DIRS[d][1], k = nr*16 + nc;
        if(!seen.has(k) && fits(nr, nc)){ seen.set(k, [r, c]); q.push([nr, nc]); } } }
    return {spots:q, exits, from:seen};
  },
  gateFor(s, B, d, r, c){
    const lo = (d === 0 || d === 2) ? c : r, span = (d === 0 || d === 2) ? B.w : B.h;
    return s.gates.findIndex(G=>G.side === d && G.col === B.col && G.at <= lo && lo + span <= G.at + G.len);
  },
  key(pos){ return pos.map(p=>p ? p[0]*16 + p[1] : 255).join(","); },
  /* Leaving the box only ever makes room, so any block that can leave should leave: "close" does that
     until nothing more can go. The search then only branches on moving a block aside. */
  close(s, pos, path){
    let again = true;
    while(again){ again = false;
      for(let b=0;b<pos.length;b++){ if(!pos[b]) continue;
        if(this.reach(s, pos, b).exits.length){ pos[b] = null; path.push([b, null]); again = true; } } }
    return pos;
  },
  /* fewest drags to clear the box: {par, path:[[b, [r,c] | null(leave)], ...], aside} or null */
  solve(s, pos, cap){
    cap = cap || 30000;
    const p0 = []; const start = this.close(s, pos.map(p=>p && p.slice()), p0);
    let level = [{pos:start, path:p0}]; const seen = new Set([this.key(start)]);
    for(let aside=0; aside<=4; aside++){
      for(const st of level) if(st.pos.every(p=>!p)) return {par:st.path.length, path:st.path, aside};
      const next = [];
      for(const st of level){
        for(let b=0;b<st.pos.length;b++){ if(!st.pos[b]) continue;
          const R = this.reach(s, st.pos, b);
          for(const sp of R.spots){ if(sp[0] === st.pos[b][0] && sp[1] === st.pos[b][1]) continue;
            const nx = st.pos.slice(); nx[b] = sp; const path = st.path.concat([[b, sp]]);
            this.close(s, nx, path); const k = this.key(nx);
            if(seen.has(k)) continue; seen.add(k); next.push({pos:nx, path});
            if(seen.size > cap) return null; } } }
      if(!next.length) return null; level = next;
    }
    return null;
  },
  /* build a board: blocks placed at random, gates in the walls, then solved; keep it only if it is
     solvable and needs the right number of blocks moved aside first */
  make(level){
    const n = level.n;
    for(let t=0;t<400;t++){
      const k = level.k[0] + UL.rnd(level.k[1] - level.k[0] + 1), nc = Math.min(this.COLS.length, Math.max(3, Math.ceil(k/2)));
      const cols = UL.shuffle(this.COLS.slice()).slice(0, nc);
      const blocks = [], pos = [], g = new Array(n*n).fill(-1);
      for(let tries=0; blocks.length < k && tries < 400; tries++){
        const [h, w] = UL.pick(this.SHAPES), r = UL.rnd(n - h + 1), c = UL.rnd(n - w + 1);
        let ok = true; for(let y=0;y<h && ok;y++) for(let x=0;x<w;x++) if(g[(r+y)*n + c+x] >= 0){ ok = false; break; }
        if(!ok) continue;
        const col = blocks.length < nc ? cols[blocks.length] : UL.pick(cols);
        for(let y=0;y<h;y++) for(let x=0;x<w;x++) g[(r+y)*n + c+x] = blocks.length;
        blocks.push({h, w, col}); pos.push([r, c]);
      }
      if(blocks.length < k) continue;
      const gates = [], used = [[],[],[],[]]; let bad = false;
      for(const col of cols){
        const mine = blocks.filter(B=>B.col === col);
        let placed = false;
        for(const side of UL.shuffle([0,1,2,3])){
          const need = Math.max(...mine.map(B=>(side === 0 || side === 2) ? B.w : B.h));
          const len = Math.min(n, need + (UL.random() < 0.3 ? 1 : 0));
          const starts = UL.shuffle([...Array(n - len + 1).keys()]).filter(a=>!used[side].some(([u0, u1])=>a < u1 + 1 && u0 < a + len + 1));
          if(!starts.length) continue;
          const at = starts[0]; used[side].push([at, at + len]); gates.push({side, at, len, col}); placed = true; break;
        }
        if(!placed){ bad = true; break; }
      }
      if(bad) continue;
      const s = {n, blocks, gates};
      // the very first look should not let everything walk out: at most half the blocks free at the start
      const free0 = blocks.filter((B, b)=>this.reach(s, pos, b).exits.length).length;
      if(free0 > Math.ceil(k/2) || free0 === 0) continue;
      const sol = this.solve(s, pos, 8000);
      if(!sol || sol.aside < level.aside[0] || sol.aside > level.aside[1]) continue;
      return {blocks, gates, pos, par:sol.par};
    }
    throw new Error("Block Jam could not build a puzzle");
  },

  /* ---------- drawing ---------- */
  SYM: {
    ruby:'<circle cx="50" cy="50" r="17"/>',
    amber:'<path d="M50 30 L69 66 L31 66 Z"/>',
    lime:'<rect x="34" y="34" width="32" height="32" rx="4"/>',
    aqua:'<path d="M50 28 L72 50 L50 72 L28 50 Z"/>',
    violet:'<path d="M50 27 L56 43 L73 43 L59 53 L64 70 L50 60 L36 70 L41 53 L27 43 L44 43 Z"/>',
    pink:'<path d="M50 70 C30 56 27 45 33 38 C39 31 47 34 50 40 C53 34 61 31 67 38 C73 45 70 56 50 70 Z"/>'
  },
  sym(col, cls){ return '<svg class="'+(cls||"bj-sym")+'" viewBox="0 0 100 100" aria-hidden="true">'+this.SYM[col]+'</svg>'; },
  NAMES: {ruby:"red circle", amber:"amber triangle", lime:"green square", aqua:"blue diamond", violet:"purple star", pink:"pink heart"},

  start({level, restore}){
    this.lvl = level; this.ending = false; this.timers.forEach(clearTimeout); this.timers = []; this.drag = null;
    let st = restore ? JSON.parse(JSON.stringify(restore)) : null;
    if(!st){ const m = this.make(level); st = {n:level.n, blocks:m.blocks, gates:m.gates, pos:m.pos, par:m.par, moves:0, hints:0, undos:0, undo:[], streak:0, best:0}; }
    this.st = st;
    const stage = document.getElementById("stage"), S = Math.min(stage.clientWidth, stage.clientHeight) || 320, n = st.n;
    const wall = Math.max(12, Math.round(S * 0.058)), cs = Math.floor((S - 2*wall - 8) / n);
    this.cs = cs; this.wall = wall;
    const b = this.board = document.createElement("div"); b.className = "bj-board";
    b.style.setProperty("--cs", cs+"px"); b.style.setProperty("--wall", wall+"px");
    b.style.width = b.style.height = (cs*n + 2*wall)+"px";
    let cells = ""; for(let i=0;i<n*n;i++) cells += '<i style="left:'+(wall + (i%n)*cs)+'px;top:'+(wall + Math.floor(i/n)*cs)+'px"></i>';
    b.innerHTML = '<div class="bj-floor"></div><div class="bj-cells">'+cells+'</div>';
    st.gates.forEach(G=>{
      const el = document.createElement("div"); el.className = "bj-gate bj-"+G.col+" bj-side"+G.side;
      const along = wall + G.at*cs, span = G.len*cs;
      if(G.side === 0 || G.side === 2){ el.style.left = along+"px"; el.style.width = span+"px"; el.style.height = wall+"px"; el.style.top = G.side === 0 ? "0" : (wall + n*cs)+"px"; }
      else { el.style.top = along+"px"; el.style.height = span+"px"; el.style.width = wall+"px"; el.style.left = G.side === 3 ? "0" : (wall + n*cs)+"px"; }
      el.innerHTML = this.sym(G.col, "bj-gsym"); el.setAttribute("aria-label", this.NAMES[G.col]+" gate");
      b.appendChild(el);
    });
    this.els = st.blocks.map((B, i)=>{
      const el = document.createElement("button"); el.className = "bj-block bj-"+B.col; el.dataset.i = i;
      el.style.width = (B.w*cs - 6)+"px"; el.style.height = (B.h*cs - 6)+"px";
      el.innerHTML = '<span class="bj-shine"></span>'+this.sym(B.col);
      el.setAttribute("aria-label", this.NAMES[B.col]+" block, "+B.w+" by "+B.h);
      el.addEventListener("pointerdown", e=>this.down(e, i));
      el.addEventListener("keydown", e=>this.keyMove(e, i));
      b.appendChild(el); return el;
    });
    b.addEventListener("pointermove", e=>this.move(e));
    b.addEventListener("pointerup", e=>this.up(e));
    b.addEventListener("pointercancel", e=>this.up(e));
    stage.appendChild(b);
    this.place(true);
    this.undoBtn = UL.ctrl({icon:"undo", label:"Undo", onTap:()=>this.undoMove()});
    this.hintBtn = UL.ctrl({icon:"hint", label:"Hint", onTap:()=>this.hint()});
    this.freshBtn = UL.ctrl({icon:"fresh", label:"Start over", onTap:()=>this.startOver()});
    this.hud();
    if(restore && st.pos.every(p=>!p)) setTimeout(()=>{ if(this.st !== st || this.ending || !UL.cur || UL.cur.over) return;
      if(UL.cur.paused){ const r = document.getElementById("resumeBtn"); if(r) r.click(); } this.win(); }, 0);
  },
  xy(p){ return [this.wall + p[1]*this.cs + 3, this.wall + p[0]*this.cs + 3]; },
  place(instant){
    this.els.forEach((el, i)=>{ const p = this.st.pos[i];
      if(!p){ el.style.display = "none"; return; }
      el.style.display = ""; if(instant) el.style.transition = "none";
      const [x, y] = this.xy(p); el.style.transform = "translate("+x+"px,"+y+"px)";
      if(instant){ void el.offsetWidth; el.style.transition = ""; } });
  },
  serialize(){ const s = this.st; return {n:s.n, blocks:s.blocks, gates:s.gates, pos:s.pos.map(p=>p && p.slice()), par:s.par, moves:s.moves, hints:s.hints, undos:s.undos, undo:s.undo.slice(-150), streak:s.streak, best:s.best}; },
  hud(){
    const s = this.st, left = s.pos.filter(p=>p).length, cap = UL.isPro() ? Infinity : this.FREE_HINTS, hl = cap - s.hints;
    UL.setStat("Drags <b>"+s.moves+"</b>/"+s.par+" · 🧊<b>"+left+"</b> left");
    this.undoBtn.classList.toggle("dim", !s.undo.length);
    this.freshBtn.classList.toggle("dim", !s.moves);
    this.hintBtn.setLabel(UL.isPro() ? "Hint ∞" : "Hint "+Math.max(0, hl)); this.hintBtn.classList.toggle("dim", !UL.isPro() && hl <= 0);
  },

  /* ---------- input: drag a block cell by cell; push it into its own gate to send it out ---------- */
  busy(){ return UL.paused() || this.ending || (UL.cur && UL.cur.over); },
  down(e, i){
    if(this.busy() || !this.st.pos[i]) return; e.preventDefault();
    const R = this.board.getBoundingClientRect();
    this.drag = {i, id:e.pointerId, from:this.st.pos[i].slice(), ox:e.clientX - R.left - this.xy(this.st.pos[i])[0], oy:e.clientY - R.top - this.xy(this.st.pos[i])[1]};
    try{ this.board.setPointerCapture(e.pointerId); }catch(_){}
    this.els[i].classList.add("bj-held"); UL.buzz("tap");
  },
  fits(i, r, c){ const s = this.st, B = s.blocks[i], n = s.n; if(r < 0 || c < 0 || r + B.h > n || c + B.w > n) return false;
    const g = this.occ(n, s.blocks, s.pos, i); for(let y=0;y<B.h;y++) for(let x=0;x<B.w;x++) if(g[(r+y)*n + c+x] >= 0) return false; return true; },
  move(e){
    const d = this.drag; if(!d || e.pointerId !== d.id || this.busy()) return;
    const s = this.st, i = d.i, B = s.blocks[i], R = this.board.getBoundingClientRect(), cs = this.cs;
    const fx = (e.clientX - R.left - d.ox - this.wall - 3) / cs, fy = (e.clientY - R.top - d.oy - this.wall - 3) / cs;
    // step toward the finger one cell at a time, so blocks never jump over each other
    for(let guard=0; guard<40; guard++){
      const p = s.pos[i], dx = Math.round(fx) - p[1], dy = Math.round(fy) - p[0];
      if(!dx && !dy) break;
      const tries = Math.abs(dx) >= Math.abs(dy) ? [[0, Math.sign(dx)], [Math.sign(dy), 0]] : [[Math.sign(dy), 0], [0, Math.sign(dx)]];
      let stepped = false;
      for(const [sy, sx] of tries){ if(!sy && !sx) continue; if(this.fits(i, p[0]+sy, p[1]+sx)){ s.pos[i] = [p[0]+sy, p[1]+sx]; stepped = true; break; } }
      if(!stepped) break;
    }
    const p = s.pos[i], [x, y] = this.xy(p); this.els[i].style.transform = "translate("+x+"px,"+y+"px) scale(1.04)";
    // pushing past the wall into a gate of its own colour sends it out
    const n = s.n, push = [fy < -0.35 && p[0] === 0, fx + B.w > n + 0.35 && p[1] + B.w === n, fy + B.h > n + 0.35 && p[0] + B.h === n, fx < -0.35 && p[1] === 0];
    for(let dd=0; dd<4; dd++) if(push[dd] && this.gateFor(s, B, dd, p[0], p[1]) >= 0){ this.drag = null; return this.leave(i, dd, d.from); }
  },
  up(e){
    const d = this.drag; if(!d || (e && e.pointerId !== d.id)) return; this.drag = null;
    const s = this.st, i = d.i, el = this.els[i]; el.classList.remove("bj-held");
    const [x, y] = this.xy(s.pos[i]); el.style.transform = "translate("+x+"px,"+y+"px)";
    if(s.pos[i][0] === d.from[0] && s.pos[i][1] === d.from[1]) return;
    s.undo.push([i, d.from, s.streak]); if(s.undo.length > 300) s.undo.shift();
    s.moves++; s.streak = 0; UL.sfx("place"); this.hud(); UL.save();
  },
  keyMove(e, i){
    const d = {ArrowUp:0, ArrowRight:1, ArrowDown:2, ArrowLeft:3}[e.key]; if(d == null || this.busy()) return; e.preventDefault();
    const s = this.st, p = s.pos[i], B = s.blocks[i];
    const edge = d === 0 ? p[0] === 0 : d === 1 ? p[1] + B.w === s.n : d === 2 ? p[0] + B.h === s.n : p[1] === 0;
    if(edge && this.gateFor(s, B, d, p[0], p[1]) >= 0) return this.leave(i, d, p.slice());
    const r = p[0] + this.DIRS[d][0], c = p[1] + this.DIRS[d][1];
    if(!this.fits(i, r, c)){ UL.shake(this.els[i]); UL.buzz("err"); return; }
    s.undo.push([i, p.slice(), s.streak]); s.pos[i] = [r, c]; s.moves++; s.streak = 0;
    const [x, y] = this.xy(s.pos[i]); this.els[i].style.transform = "translate("+x+"px,"+y+"px)"; UL.buzz("tap"); this.hud(); UL.save();
  },
  /* block i leaves through the gate on side d; from = where this drag started (for undo) */
  leave(i, d, from, fromHint){
    const s = this.st, el = this.els[i], B = s.blocks[i], p = s.pos[i];
    const gi = this.gateFor(s, B, d, p[0], p[1]), gate = this.board.querySelectorAll(".bj-gate")[gi];
    s.undo.push([i, from, s.streak]); if(s.undo.length > 300) s.undo.shift();
    s.moves++; s.pos[i] = null; s.streak++; s.best = Math.max(s.best, s.streak);
    const [x, y] = this.xy(p), [dr, dc] = this.DIRS[d], far = (d % 2 ? B.w : B.h) * this.cs + this.wall + 6;
    el.classList.remove("bj-held"); el.classList.add("bj-out");
    el.style.transform = "translate("+(x + dc*far)+"px,"+(y + dr*far)+"px) scale(.8)";
    if(gate){ gate.classList.remove("bj-gulp"); void gate.offsetWidth; gate.classList.add("bj-gulp"); UL.burst(gate, this.burstCols(B.col), 12); }
    UL.buzz("act"); UL.sfx(s.streak >= 3 ? "combo" : "clear", s.streak);
    this.later(()=>{ if(!this.st.pos[i]){ el.style.display = "none"; } el.classList.remove("bj-out"); }, 240);
    if(s.pos.every(q=>!q)){ this.hud(); UL.save(); return this.win(); }
    if(!fromHint){
      const at = gate || el;
      // runs of blocks leaving one after another; long runs come naturally once the box opens, so words stay modest
      if(s.streak === 5) UL.praise(at, 2); else if(s.streak === 3) UL.praise(at, 1);
      if(s.streak >= 2) UL.floatText(at, "×"+s.streak);
    }
    this.hud(); UL.save();
  },
  burstCols(col){ return {ruby:["#FF4D6D","#FFC2CE","#fff"], amber:["#FFB020","#FFE6A8","#fff"], lime:["#5ED66B","#D6FFC9","#fff"],
    aqua:["#2EC5F5","#C8F3FF","#fff"], violet:["#9B6BFF","#E3D6FF","#fff"], pink:["#FF6FD0","#FFD3F1","#fff"]}[col]; },
  undoMove(){
    if(this.busy()) return; const s = this.st; if(!s.undo.length) return;
    const [i, p, streak] = s.undo.pop(); s.pos[i] = p; s.streak = streak; s.undos++;     // drags already made stay counted
    this.els[i].style.display = ""; this.place(false); UL.buzz("tap"); this.hud(); UL.save();
  },
  startOver(){
    if(this.busy()) return; const s = this.st; if(!s.undo.length) return;
    while(s.undo.length){ const [i, p] = s.undo.pop(); s.pos[i] = p; }
    s.streak = 0; s.undos++; this.place(false); UL.buzz("tap"); UL.toast("Back to the start. Your drag count keeps going."); this.hud(); UL.save();
  },
  /* Hint: make the next drag of a fewest-drags solution from here (leaving first when a block can) */
  hint(){
    if(this.busy()) return;
    const s = this.st;
    if(!UL.isPro() && s.hints >= this.FREE_HINTS){ UL.requirePro("Free games include "+this.FREE_HINTS+" hints. Pro is unlimited."); return; }
    const sol = this.solve(s, s.pos, 60000);
    if(!sol){ UL.toast("No way out from here. Tap Undo or Start over."); UL.buzz("err"); return; }
    const [b, to] = sol.path[0]; s.hints++;
    const el = this.els[b]; el.classList.remove("bj-hinted"); void el.offsetWidth; el.classList.add("bj-hinted");
    this.hud();
    this.later(()=>{
      if(to){ s.undo.push([b, s.pos[b].slice(), s.streak]); s.pos[b] = to; s.moves++; s.streak = 0; this.place(false); UL.buzz("tap"); this.hud(); UL.save(); return; }
      const ex = this.reach(s, s.pos, b).exits[0], from = s.pos[b].slice();
      s.pos[b] = [ex.r, ex.c]; this.place(false); this.later(()=>this.leave(b, ex.d, from, true), 170);
    }, 280);
  },
  score(){ const s = this.st, l = this.lvl, sec = UL.cur ? UL.cur.sec : 0;
    return Math.max(10, l.base + Math.max(0, l.parSec - sec) - 6*Math.max(0, s.moves - s.par) - 25*s.hints + 10*Math.max(0, s.best - 1)); },
  win(){
    if(this.ending) return; this.ending = true;
    const s = this.st, lvl = this.lvl;
    UL.setScore(this.score());
    this.board.classList.add("bj-done");
    UL.burst(this.board, ["#FF4D6D","#FFB020","#5ED66B","#2EC5F5","#9B6BFF","#FF6FD0"], 28);
    const atPar = s.moves <= s.par, clean = !s.hints && !s.undos, big = lvl.n >= 7;
    if(atPar && clean && big) UL.praise(this.board, 4);
    else if(atPar && !s.hints) UL.praise(this.board, 3);
    else UL.milestone(this.board, "Box cleared!");
    this.later(()=>UL.end({won:true, title:"Box cleared", line:lvl.name+" in "+s.moves+" drags (par "+s.par+")"+(s.hints ? ", "+s.hints+" hint"+(s.hints===1?"":"s") : "")}), 600);
  },
  onPro(){ if(this.st) this.hud(); }
};
