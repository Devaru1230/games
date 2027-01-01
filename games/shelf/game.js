/* ===================== AD FREE SHELF SORT ===================== */
/* Shelves of little goods, three spaces each. Move items between shelves; three of a kind on one shelf pop,
   and the row waiting behind slides forward. Clear every shelf. Every board is checked solvable before it is shown. */

/* our own item drawings: each has its own shape and its own colour (never colour alone) */
const SS_ITEMS = [
  {n:"apple",    svg:'<path d="M20 12c-5-4-13-1-13 8 0 8 6 15 10 15 2 0 2-1 3-1s1 1 3 1c4 0 10-7 10-15 0-9-8-12-13-8z" fill="#E5484D"/><path d="M20 12c0-4 2-6 5-7" stroke="#6B3A1E" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M21 9c3-3 7-3 8-1-2 3-6 3-8 1z" fill="#3FA34D"/><ellipse cx="13" cy="19" rx="2.5" ry="4" fill="#fff" opacity=".45"/>'},
  {n:"lemon",    svg:'<ellipse cx="20" cy="21" rx="14" ry="10" fill="#FFD43B"/><circle cx="6" cy="21" r="2.6" fill="#F2B705"/><circle cx="34" cy="21" r="2.6" fill="#F2B705"/><ellipse cx="15" cy="17" rx="5" ry="2.4" fill="#fff" opacity=".5"/>'},
  {n:"grapes",   svg:'<g fill="#8E4EC6"><circle cx="14" cy="15" r="5"/><circle cx="24" cy="15" r="5"/><circle cx="19" cy="23" r="5"/><circle cx="11" cy="23" r="4.4"/><circle cx="27" cy="23" r="4.4"/><circle cx="19" cy="31" r="4.6"/></g><path d="M19 10c0-3 1-5 4-6" stroke="#3FA34D" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="12.5" cy="13.5" r="1.6" fill="#fff" opacity=".55"/>'},
  {n:"mug",      svg:'<path d="M8 11h19v17a6 6 0 0 1-6 6h-7a6 6 0 0 1-6-6z" fill="#12A594"/><path d="M27 15h3a5 5 0 0 1 0 10h-3" stroke="#0D7F72" stroke-width="3.4" fill="none"/><rect x="8" y="11" width="19" height="4" fill="#0D7F72"/><rect x="11" y="18" width="3" height="10" rx="1.5" fill="#fff" opacity=".4"/>'},
  {n:"star",     svg:'<path d="M20 4l4.7 10 10.8 1.2-8 7.4 2.3 10.7L20 27.8l-9.8 5.5 2.3-10.7-8-7.4L15.3 14z" fill="#FFB224" stroke="#E08A00" stroke-width="1.5" stroke-linejoin="round"/><path d="M16 15l2-4" stroke="#fff" stroke-width="2" opacity=".6" stroke-linecap="round"/>'},
  {n:"heart",    svg:'<path d="M20 34S5 25 5 15a7.5 7.5 0 0 1 15-2 7.5 7.5 0 0 1 15 2c0 10-15 19-15 19z" fill="#E93D82"/><ellipse cx="12" cy="14" rx="2.6" ry="3.6" fill="#fff" opacity=".45"/>'},
  {n:"gem",      svg:'<path d="M11 8h18l7 9-16 17L4 17z" fill="#3E63DD"/><path d="M4 17h32M11 8l5 9 4-9 4 9 5-9M16 17l4 17 4-17" stroke="#C9D7FF" stroke-width="1.3" fill="none"/>'},
  {n:"ball",     svg:'<circle cx="20" cy="20" r="14" fill="#F76B15"/><path d="M6.5 16c9 3 18 3 27 0M6.5 24c9-3 18-3 27 0" stroke="#fff" stroke-width="2.6" fill="none"/><circle cx="14" cy="12" r="2.4" fill="#fff" opacity=".5"/>'},
  {n:"leaf",     svg:'<path d="M7 33C7 17 17 7 34 6c0 17-10 27-27 27z" fill="#30A46C"/><path d="M8 32L28 12" stroke="#B9F0D0" stroke-width="2" stroke-linecap="round"/>'},
  {n:"fish",     svg:'<path d="M5 20c5-8 17-10 25 0-8 10-20 8-25 0z" fill="#0090FF"/><path d="M29 20l7-7v14z" fill="#0070CC"/><circle cx="12" cy="18" r="2" fill="#fff"/><circle cx="12" cy="18" r="1" fill="#123"/>'},
  {n:"moon",     svg:'<path d="M27 6a15 15 0 1 0 7 22A12 12 0 0 1 27 6z" fill="#F5D90A" stroke="#C9A800" stroke-width="1.4"/><circle cx="14" cy="17" r="2" fill="#C9A800" opacity=".6"/><circle cx="18" cy="27" r="1.6" fill="#C9A800" opacity=".6"/>'},
  {n:"mushroom", svg:'<path d="M5 20a15 13 0 0 1 30 0z" fill="#DC3E42"/><rect x="15" y="20" width="10" height="13" rx="4" fill="#F1E7D8"/><circle cx="13" cy="14" r="2.4" fill="#fff"/><circle cx="23" cy="11" r="2" fill="#fff"/><circle cx="28" cy="17" r="1.8" fill="#fff"/>'},
  {n:"carrot",   svg:'<path d="M14 13l12 2-9 21z" fill="#F76808" stroke="#D45500" stroke-width="1.2" stroke-linejoin="round"/><path d="M17 18l4 1M18 24l3 1" stroke="#D45500" stroke-width="1.4"/><path d="M20 13c-2-5 0-8 2-9 0 3 1 5 4 6-1-3 3-6 6-5-2 3-4 6-9 9" fill="#46A758"/>'},
  {n:"bell",     svg:'<path d="M20 6c-7 0-10 6-10 12v8l-4 4h28l-4-4v-8c0-6-3-12-10-12z" fill="#E2A336"/><circle cx="20" cy="33" r="3" fill="#B07A16"/><rect x="18.5" y="3" width="3" height="4" rx="1.5" fill="#B07A16"/><path d="M15 12c-1 2-1.5 5-1.5 8" stroke="#fff" stroke-width="2" opacity=".5" fill="none" stroke-linecap="round"/>'},
  {n:"crown",    svg:'<path d="M5 30l-1-18 9 7 7-11 7 11 9-7-1 18z" fill="#FFC53D" stroke="#D99A00" stroke-width="1.4" stroke-linejoin="round"/><rect x="5" y="30" width="30" height="5" rx="1.5" fill="#D99A00"/><circle cx="20" cy="22" r="2.6" fill="#E5484D"/>'},
  {n:"drop",     svg:'<path d="M20 4C14 13 9 19 9 25a11 11 0 0 0 22 0c0-6-5-12-11-21z" fill="#00A2C7"/><path d="M15 24a5 5 0 0 0 4 6" stroke="#fff" stroke-width="2.4" opacity=".6" fill="none" stroke-linecap="round"/>'}
];

const GAME = {
  id: "shelf",
  name: "Ad Free Shelf Sort",
  title: ["SHELF","SORT"],
  icon: "🛒",
  version: "1.1",
  changelog: [["1.1","Hints answer within a second, and when the shelves can no longer be cleared the hint shows how many moves to go back, with a one-tap Undo."],["1.0","First release: sort the goods into threes, four shop sizes, a Daily, free undo and 3 hints a game."]],
  blurb: "Group three of a kind on a shelf to clear it.",
  timer: true,
  daily: "market",
  levels: [
    {id:"corner", name:"Corner shop", note:"6 shelves, 2 rows deep",        comps:6,  depth:2, empty:6, kinds:8,  base:100, parSec:60},
    {id:"market", name:"Market",      note:"8 shelves, 3 rows deep",        comps:8,  depth:3, empty:6, kinds:16, base:200, parSec:150},
    {id:"super",  name:"Superstore",  note:"9 shelves, 4 rows deep",        comps:9,  depth:4, empty:6, kinds:16, base:300, parSec:240},
    {id:"tight",  name:"Tight squeeze", note:"8 shelves, only 3 free spaces", comps:8, depth:3, empty:3, kinds:12, base:320, parSec:200, pro:1},
    {id:"mega",   name:"Mega mart",   note:"12 shelves, 4 rows deep",       comps:12, depth:4, empty:9, kinds:16, base:420, parSec:330, pro:1}
  ],
  proPerks: ["Tight squeeze and Mega mart","Unlimited hints","Three extra themes","Score chart and level breakdown"],
  tutorial: [
    {icon:"👆", title:"Move the goods", body:"Drag an item to another shelf, or tap it and then tap the shelf. Each shelf holds three."},
    {icon:"✨", title:"Three of a kind", body:"Three matching items on one shelf pop and clear. The row waiting behind then slides forward."},
    {icon:"🧠", title:"Plan ahead", body:"You can see the next row behind each shelf. If every space fills up, you're jammed. Undo is free, and a hint shows a good move."}
  ],
  FREE_HINTS: 3,
  st: null, lvl: null, sel: null, busy: false, timers: [],

  later(fn, ms){ const t = setTimeout(()=>{ this.timers = this.timers.filter(x=>x !== t); fn(); }, ms); this.timers.push(t); },

  /* ---------- rules (shared by the game, the solver and the tests) ---------- */
  /* a shelf: f = front row (3 spaces, null = empty), b = rows waiting behind (front first) */
  advance(c){ let n = 0; while(c.f.every(x=>x == null) && c.b.length){ c.f = c.b.shift().slice(); n++; } return n; },
  triple(f){ return f[0] != null && f[0] === f[1] && f[1] === f[2]; },
  empty(c){ return c.f.every(x=>x == null) && !c.b.length; },
  /* move the item in space (a, ai) to shelf b (space bi or the first free one). Returns {cleared, revealed} or null */
  apply(comps, a, ai, b, bi){
    const A = comps[a], B = comps[b]; if(a === b || A.f[ai] == null) return null;
    if(bi == null || B.f[bi] != null) bi = B.f.findIndex(x=>x == null);
    if(bi < 0) return null;
    B.f[bi] = A.f[ai]; A.f[ai] = null;
    const out = {cleared:false, revealed:[], to:bi};
    if(this.triple(B.f)){ out.cleared = true; out.kind = B.f[0]; B.f = [null, null, null]; if(this.advance(B)) out.revealed.push(b); }
    if(this.advance(A)) out.revealed.push(a);
    return out;
  },
  won(comps){ return comps.every(c=>this.empty(c)); },
  jammed(comps){ return !this.won(comps) && !comps.some(c=>c.f.some(x=>x == null)); },
  clone(comps){ return comps.map(c=>({f:c.f.slice(), b:c.b.map(r=>r.slice())})); },

  /* best-first planner: looks for a short way to clear everything (used for the hint and to measure par). Falls back to the depth-first solver */
  plan(comps, budget, W = 1.6, until = 0){
    const n = comps.length, key = s => s.map(c=>c.f.map(x=>x == null ? "" : x).sort().join(".") + "/" + c.b.map(r=>r.join(",")).join(";")).sort().join("|");
    const left = s => s.reduce((a, c)=>a + c.f.filter(x=>x != null).length + c.b.length*3, 0);
    const score = s =>{ let h = left(s); for(const c of s){ const cnt = {}; c.f.forEach(x=>{ if(x != null) cnt[x] = (cnt[x] || 0) + 1; }); for(const k in cnt) if(cnt[k] === 2) h -= 0.8; } return h; };
    const heap = [], push = e =>{ heap.push(e); let i = heap.length - 1; while(i){ const p = (i - 1) >> 1; if(heap[p].f <= e.f) break; heap[i] = heap[p]; i = p; } heap[i] = e; },
      pop = () =>{ const top = heap[0], last = heap.pop(); if(heap.length){ let i = 0; for(;;){ let c = 2*i + 1; if(c >= heap.length) break; if(c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if(heap[c].f >= last.f) break; heap[i] = heap[c]; i = c; } heap[i] = last; } return top; };
    const seen = new Map(); push({s:this.clone(comps), g:0, f:score(comps)*W, path:null}); let nodes = 0;
    while(heap.length && nodes++ < budget){
      if(until && !(nodes & 63) && performance.now() > until) return null;
      const e = pop(); if(this.won(e.s)){ const out = []; for(let p = e.path; p; p = p.prev) out.push(p.m); return out.reverse(); }
      for(let a = 0; a < n; a++){ const A = e.s[a], done = new Set();
        A.f.forEach((t, ai)=>{ if(t == null || done.has(t)) return; done.add(t); let emptyTried = false;
          for(let b = 0; b < n; b++){ if(b === a) continue; const B = e.s[b]; if(!B.f.some(x=>x == null)) continue;
            const isEmpty = B.f.every(x=>x == null); if(isEmpty){ if(emptyTried) continue; emptyTried = true; }
            const ns = this.clone(e.s); this.apply(ns, a, ai, b); const k = key(ns), g = e.g + 1;
            if(seen.has(k) && seen.get(k) <= g) continue; seen.set(k, g);
            push({s:ns, g, f:g + score(ns)*W, path:{m:[a, ai, b], prev:e.path}}); } }); }
    }
    return null;
  },
  /* depth-first solver: returns the list of moves [a, ai, b] that clears every shelf, or null */
  solve(comps, budget, until = 0){
    const n = comps.length, seen = new Set(); let nodes = 0;
    const key = s => s.map(c=>c.f.map(x=>x == null ? "" : x).sort().join(".") + "/" + c.b.map(r=>r.join(",")).join(";")).sort().join("|");
    const kids = s =>{
      const mv = [];
      for(let a = 0; a < n; a++){ const A = s[a], done = new Set();
        A.f.forEach((t, ai)=>{ if(t == null || done.has(t)) return; done.add(t);
          let emptyTried = false;
          for(let b = 0; b < n; b++){ if(b === a) continue; const B = s[b], free = B.f.filter(x=>x == null).length; if(!free) continue;
            const isEmpty = this.empty(B); if(isEmpty){ if(emptyTried) continue; emptyTried = true; }
            const same = B.f.filter(x=>x === t).length, mine = A.f.filter(x=>x === t).length;
            if(mine === 2 && same === 0 && A.f.filter(x=>x != null).length === 2) continue;   // pulling one of a ready pair out of a shelf never helps
            const frees = A.f.filter(x=>x != null).length === 1;                                   // this move empties the front row and brings the next row forward
            if(!same && !frees && !(isEmpty || B.f.every(x=>x == null))) continue;                  // pure shuffling: never needed
            mv.push([(same === 2 ? 100 : 0) + same*12 + (frees ? 6 : 0) - (isEmpty ? 4 : 0) - mine*3, a, ai, b]); } }); }
      mv.sort((x, y)=>y[0] - x[0]); return mv; };
    // depth-first with its own stack (no recursion, so very long solutions can't overflow)
    const root = this.clone(comps); if(this.won(root)) return [];
    seen.add(key(root)); const stack = [{s:root, mv:kids(root), i:0, m:null}];
    while(stack.length){
      const top = stack[stack.length - 1];
      if(top.i >= top.mv.length){ stack.pop(); continue; }
      const [, a, ai, b] = top.mv[top.i++];
      const ns = this.clone(top.s); this.apply(ns, a, ai, b);
      if(this.won(ns)) return stack.slice(1).map(f=>f.m).concat([[a, ai, b]]);
      const k = key(ns); if(seen.has(k)) continue; seen.add(k);
      if(++nodes > budget || (until && !(nodes & 127) && performance.now() > until)) return null;
      stack.push({s:ns, mv:kids(ns), i:0, m:[a, ai, b]});
    }
    return null;
  },
  /* a fresh board: items shuffled into rows, the free spaces in the front rows, kept only if the solver clears it */
  make(L){
    for(let t = 0; t < 80; t++){
      const slots = L.comps*3*L.depth, items = slots - L.empty, kinds = UL.shuffle([...Array(SS_ITEMS.length).keys()]).slice(0, L.kinds);
      let pool = []; for(let i = 0; i < items/3; i++){ const k = kinds[i % kinds.length]; pool.push(k, k, k); }
      pool = UL.shuffle(pool);
      // spread the free spaces over different shelves' front rows, never more than two on one shelf
      const holes = new Set(); const order = UL.shuffle([...Array(L.comps).keys()]); let h = 0;
      while(holes.size < L.empty){ const c = order[h % L.comps], j = UL.rnd(3); if([0,1,2].filter(q=>holes.has(c*3 + q)).length < (h < L.comps ? 1 : 2)) holes.add(c*3 + j); h++; }
      let p = 0; const comps = [];
      for(let c = 0; c < L.comps; c++){ const rows = [];
        for(let d = 0; d < L.depth; d++){ const r = []; for(let j = 0; j < 3; j++) r.push(d === 0 && holes.has(c*3 + j) ? null : pool[p++]); rows.push(r); }
        comps.push({f:rows[0], b:rows.slice(1)}); }
      // no ready-made threes anywhere, and the start must not be a jam
      if(comps.some(c=>this.triple(c.f) || c.b.some(r=>this.triple(r)))) continue;
      const sol = this.solve(comps, 4000);
      if(sol) return {comps};
    }
    throw new Error("Shelf Sort could not build a board");
  },

  /* ---------- the game ---------- */
  start({level, restore}){
    this.timers.forEach(clearTimeout); this.timers = []; this.backEl = null; this.lvl = level; this.sel = null; this.busy = false; this.drag = null;
    let st = restore ? JSON.parse(JSON.stringify(restore)) : null;
    if(!st || !st.comps){ const m = this.make(level); st = {comps:m.comps, total:m.comps.reduce((a, c)=>a + c.f.filter(x=>x != null).length + c.b.length*3, 0)/3, cleared:0, moves:0, undos:0, hints:0, undo:[], combo:0, best:0, jam:false}; }
    this.st = st;
    const stage = document.getElementById("stage"), wrap = document.createElement("div"); wrap.className = "ss-wrap";
    const cols = level.comps <= 8 ? 2 : 3, rows = Math.ceil(level.comps / cols);
    wrap.style.setProperty("--cols", cols); wrap.style.setProperty("--rows", rows);
    this.shelfEls = [];
    st.comps.forEach((c, i)=>{ const sh = document.createElement("div"); sh.className = "ss-shelf"; sh.dataset.c = i;
      sh.innerHTML = '<div class="ss-peek"></div><div class="ss-row"><div class="ss-slot" data-j="0"></div><div class="ss-slot" data-j="1"></div><div class="ss-slot" data-j="2"></div></div><div class="ss-plank"><span class="ss-left"></span></div>';
      wrap.appendChild(sh); this.shelfEls.push(sh); });
    this.jamEl = document.createElement("div"); this.jamEl.className = "ss-jam";
    this.jamEl.innerHTML = '<div class="ss-jamcard"><p class="ss-jamt">Jammed!</p><p class="ss-jams">Every space is full. Undo a move, or give up this board.</p><div class="ss-jamrow"><button class="btn ss-undo">Undo</button><button class="btn ghost ss-give">Give up</button></div></div>';
    this.jamEl.querySelector(".ss-undo").addEventListener("click", ()=>this.undo());
    this.jamEl.querySelector(".ss-give").addEventListener("click", ()=>this.giveUp());
    wrap.appendChild(this.jamEl);
    stage.appendChild(wrap); this.wrap = wrap;
    this.undoBtn = UL.ctrl({icon:"undo", label:"Undo", onTap:()=>this.undo()});
    this.hintBtn = UL.ctrl({icon:"hint", label:"Hint", onTap:()=>this.hint()});
    wrap.addEventListener("pointerdown", e=>this.down(e));
    if(this.onMove){ window.removeEventListener("pointermove", this.onMove); window.removeEventListener("pointerup", this.onUp); window.removeEventListener("pointercancel", this.onUp); }
    this.onMove = e=>this.move(e); this.onUp = e=>this.up(e);
    window.addEventListener("pointermove", this.onMove); window.addEventListener("pointerup", this.onUp); window.addEventListener("pointercancel", this.onUp);
    this.paint();
  },
  serialize(){ const s = this.st; return {comps:this.clone(s.comps), total:s.total, cleared:s.cleared, moves:s.moves, undos:s.undos, hints:s.hints, undo:s.undo.slice(-120), combo:s.combo, best:s.best, jam:s.jam}; },

  item(k, cls){ return '<svg viewBox="0 0 40 40" class="ss-it '+(cls || "")+'" data-k="'+k+'" aria-label="'+SS_ITEMS[k].n+'">'+SS_ITEMS[k].svg+'</svg>'; },
  paint(){
    const s = this.st;
    s.comps.forEach((c, i)=>{ const el = this.shelfEls[i];
      el.querySelectorAll(".ss-slot").forEach((sl, j)=>{ const k = c.f[j]; const want = k == null ? "" : String(k);
        if(sl.dataset.k !== want){ sl.dataset.k = want; sl.innerHTML = k == null ? "" : this.item(k); }
        sl.classList.toggle("ss-sel", !!this.sel && this.sel.c === i && this.sel.j === j); });
      const nx = c.b[0];
      el.querySelector(".ss-peek").innerHTML = nx ? nx.map(k=>k == null ? '<i></i>' : this.item(k, "ss-ghostit")).join("") : "";
      const left = c.b.length; const lb = el.querySelector(".ss-left"); lb.textContent = left ? "+" + left : ""; lb.style.display = left ? "" : "none";
      el.classList.toggle("ss-done", this.empty(c)); });
    this.jamEl.classList.toggle("show", !!s.jam && !(UL.cur && UL.cur.over));
    this.hud();
  },
  hud(){
    const s = this.st, cap = UL.isPro() ? "∞" : Math.max(0, this.FREE_HINTS - s.hints);
    UL.setStat("<b>"+s.cleared+"</b>/"+s.total+" cleared"+(s.combo > 1 ? " · 🔥<b>"+s.combo+"</b>" : ""));
    if(this.hintBtn) this.hintBtn.setLabel("Hint " + cap);
    UL.setScore(this.score());
  },
  score(){ const s = this.st, l = this.lvl, sec = UL.cur ? UL.cur.sec : 0;
    if(!s || !l) return 0;
    if(s.cleared < s.total) return s.cleared*5;
    return Math.max(10, l.base + Math.max(0, l.parSec - sec) + 10*Math.max(0, s.best - 1) - 15*s.undos - 25*s.hints); },
  locked(){ return UL.paused() || this.busy || !this.st || this.st.jam; },

  /* ---------- touch ---------- */
  at(x, y){ const el = document.elementFromPoint(x, y); if(!el) return null; const sh = el.closest(".ss-shelf"); if(!sh || !this.wrap.contains(sh)) return null;
    const sl = el.closest(".ss-slot"); return {c:+sh.dataset.c, j:sl ? +sl.dataset.j : null}; },
  down(e){
    if(this.locked()) return;
    const hit = this.at(e.clientX, e.clientY); if(!hit) return;
    const c = this.st.comps[hit.c];
    if(hit.j != null && c.f[hit.j] != null){ e.preventDefault(); this.drag = {c:hit.c, j:hit.j, x:e.clientX, y:e.clientY, moved:false, el:this.shelfEls[hit.c].querySelectorAll(".ss-slot")[hit.j]}; return; }
    if(this.sel){ e.preventDefault(); this.tryMove(this.sel.c, this.sel.j, hit.c, hit.j); }
  },
  move(e){
    const d = this.drag; if(!d) return;
    if(!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
    if(!d.moved){ d.moved = true; this.sel = null; const svg = d.el.querySelector("svg"); const g = this.ghost = svg.cloneNode(true); g.classList.add("ss-drag");
      const r = svg.getBoundingClientRect(); g.style.width = r.width + "px"; g.style.height = r.height + "px"; document.body.appendChild(g); svg.style.opacity = ".25"; this.paintSel(); }
    this.ghost.style.left = (e.clientX - this.ghost.offsetWidth/2) + "px"; this.ghost.style.top = (e.clientY - this.ghost.offsetHeight*0.75) + "px";
  },
  up(e){
    const d = this.drag; if(!d) return; this.drag = null;
    if(this.ghost){ this.ghost.remove(); this.ghost = null; const svg = d.el.querySelector("svg"); if(svg) svg.style.opacity = ""; }
    if(this.locked()) return;
    if(!d.moved){
      if(this.sel && this.sel.c === d.c && this.sel.j === d.j){ this.sel = null; this.paintSel(); return; }
      if(this.sel && this.sel.c !== d.c){ return this.tryMove(this.sel.c, this.sel.j, d.c, null); }
      this.sel = {c:d.c, j:d.j}; UL.buzz("tap"); this.paintSel(); return; }
    const hit = this.at(e.clientX, e.clientY);
    if(hit && hit.c !== d.c) this.tryMove(d.c, d.j, hit.c, hit.j); else this.paint();
  },
  paintSel(){ this.shelfEls.forEach((el, i)=>el.querySelectorAll(".ss-slot").forEach((sl, j)=>sl.classList.toggle("ss-sel", !!this.sel && this.sel.c === i && this.sel.j === j))); },
  tryMove(a, ai, b, bi){
    const s = this.st; this.sel = null;
    if(a === b){ this.paint(); return; }
    if(!s.comps[b].f.some(x=>x == null)){ UL.buzz("err"); UL.shake(this.shelfEls[b]); this.paint(); return; }
    const snap = JSON.stringify({comps:s.comps, cleared:s.cleared, combo:s.combo, best:s.best, moves:s.moves});
    const kind = s.comps[a].f[ai];
    const r = this.apply(s.comps, a, ai, b, bi); if(!r){ this.paint(); return; }
    s.undo.push(snap); if(s.undo.length > 120) s.undo.shift();
    s.moves++;
    if(r.cleared){ s.cleared++; s.combo++; s.best = Math.max(s.best, s.combo); }
    else s.combo = 0;
    this.feel(a, b, r, kind);
    this.paint();
    if(this.won(s.comps)) return this.win();
    if(this.jammed(s.comps)){ s.jam = true; UL.buzz("err"); this.paint(); }
    UL.save();
  },
  feel(a, b, r, kind){
    const s = this.st, el = this.shelfEls[b];
    if(!r.cleared){ UL.sfx("place"); UL.buzz("tap"); const sv = el.querySelectorAll(".ss-slot")[r.to]; this.later(()=>{ const it = sv.querySelector("svg"); if(it) UL.pop(it); }, 0); return; }
    // a clear: the three pop out, sparkles, points; words only for runs of clears
    const flash = document.createElement("div"); flash.className = "ss-flash"; flash.innerHTML = [0,1,2].map(()=>this.item(kind)).join(""); el.querySelector(".ss-row").appendChild(flash);
    this.later(()=>flash.remove(), 420);
    UL.sfx(s.combo >= 3 ? "combo" : "clear"); UL.buzz("act");
    UL.burst(el, ["#FFD36E","#FFFFFF","#7FE0C3"], s.combo >= 3 ? 18 : 10);
    UL.floatText(el, "+5");
    if(s.combo >= 6) UL.praise(el, 3); else if(s.combo === 4) UL.praise(el, 2); else if(s.combo === 3) UL.praise(el, 1);
    r.revealed.forEach(i=>{ const sh = this.shelfEls[i]; sh.classList.remove("ss-slide"); void sh.offsetWidth; sh.classList.add("ss-slide"); });
  },
  undo(){
    const s = this.st; if(UL.paused() || this.busy || !s.undo.length){ if(s && !s.undo.length) UL.toast("Nothing to undo."); return; }
    const p = JSON.parse(s.undo.pop()); Object.assign(s, p); s.undos++; s.jam = false; this.sel = null;
    UL.buzz("tap"); UL.sfx("tap"); this.paint(); UL.save();
  },
  hint(){
    if(this.locked()) return;
    const s = this.st;
    if(!UL.isPro() && s.hints >= this.FREE_HINTS){ UL.requirePro("Free games include " + this.FREE_HINTS + " hints. Pro is unlimited."); return; }
    const k = JSON.stringify(s.comps), t0 = performance.now();
    // a quick look for a clean plan (never more than about a second, even on a slow phone)
    let sol = this.planned && this.planned.k === k ? this.planned.moves : (this.plan(s.comps, 1e9, 1.6, t0 + 450) || this.solve(s.comps, 1e9, t0 + 900));
    if(!sol || !sol.length) return this.wayBack();
    s.hints++; const [a, ai, b] = sol[0];
    // remember the rest of the plan, so following the hint keeps the next hint instant
    const nx = this.clone(s.comps); this.apply(nx, a, ai, b); this.planned = {k:JSON.stringify(nx), moves:sol.slice(1)};
    this.sel = {c:a, j:ai}; this.paintSel();
    const from = this.shelfEls[a].querySelectorAll(".ss-slot")[ai], to = this.shelfEls[b];
    from.classList.remove("ss-hint"); to.classList.remove("ss-hint"); void from.offsetWidth; from.classList.add("ss-hint"); to.classList.add("ss-hint");
    this.later(()=>{ from.classList.remove("ss-hint"); to.classList.remove("ss-hint"); }, 1600);
    UL.buzz("tap"); this.hud(); UL.save();
  },
  /* no way forward from here: find how many moves back the board could still be cleared, and offer to go there */
  wayBack(){
    const s = this.st, t0 = performance.now(); let back = 0;
    for(let n = 1; n <= Math.min(s.undo.length, 15) && performance.now() - t0 < 1500; n++){
      const comps = JSON.parse(s.undo[s.undo.length - n]).comps;
      if(this.plan(comps, 1e9, 1.6, performance.now() + 120) || this.solve(comps, 1e9, performance.now() + 120)){ back = n; break; } }
    if(!back){ UL.toast(s.undo.length ? "No clear way out found. Try a few Undos." : "No clear way out found."); UL.buzz("err"); return; }
    s.hints++; this.hud(); UL.buzz("err");
    const el = this.backEl || (this.backEl = document.createElement("div")); el.className = "ss-jam show ss-back";
    el.innerHTML = '<div class="ss-jamcard"><p class="ss-jamt">Stuck ahead</p><p class="ss-jams">From here the shelves can’t all be cleared. Going back ' + back + ' move' + (back > 1 ? 's' : '') + ' puts you on track.</p><div class="ss-jamrow"><button class="btn ss-goback">Undo ' + back + '</button><button class="btn ghost ss-keep">Keep playing</button></div></div>';
    if(!el.parentNode) this.wrap.appendChild(el);
    el.querySelector(".ss-goback").onclick = ()=>{ el.remove(); for(let n = 0; n < back; n++){ const q = JSON.parse(s.undo.pop()); Object.assign(s, q); } s.undos++; s.jam = false; this.sel = null; this.planned = null;
      UL.sfx("tap"); this.paint(); UL.save(); this.later(()=>this.showPlan(), 150); };
    el.querySelector(".ss-keep").onclick = ()=>el.remove();
    UL.save();
  },
  /* after going back: point at the next move of the plan, without charging another hint */
  showPlan(){ const s = this.st, sol = this.plan(s.comps, 1e9, 1.6, performance.now() + 450) || this.solve(s.comps, 1e9, performance.now() + 900); if(!sol || !sol.length) return;
    const [a, ai, b] = sol[0], nx = this.clone(s.comps); this.apply(nx, a, ai, b); this.planned = {k:JSON.stringify(nx), moves:sol.slice(1)};
    this.sel = {c:a, j:ai}; this.paintSel(); const from = this.shelfEls[a].querySelectorAll(".ss-slot")[ai], to = this.shelfEls[b];
    from.classList.add("ss-hint"); to.classList.add("ss-hint"); this.later(()=>{ from.classList.remove("ss-hint"); to.classList.remove("ss-hint"); }, 1600); },
  giveUp(){
    const s = this.st; if(UL.paused() || this.busy) return;
    this.busy = true; s.jam = false; UL.setScore(this.score()); this.paint();
    UL.end({won:false, title:"Shelves jammed", line:this.lvl.name+": "+s.cleared+" of "+s.total+" cleared"});
  },
  win(){
    const s = this.st, l = this.lvl; this.busy = true;
    UL.setScore(this.score()); this.hud();
    const clean = !s.undos && !s.hints, fast = UL.cur.sec <= l.parSec, big = l.comps >= 9;
    if(clean && fast && big) UL.praise(this.wrap, 4);
    else if(clean && big) UL.praise(this.wrap, 3);
    else UL.milestone(this.wrap, "All shelves clear!");
    UL.save();
    this.later(()=>{ this.busy = false; UL.end({won:true, title:"All clear!", line:l.name+" cleared in "+s.moves+" moves"+(s.undos ? ", "+s.undos+" undo"+(s.undos > 1 ? "s" : "") : "")+(s.hints ? ", "+s.hints+" hint"+(s.hints > 1 ? "s" : "") : "")}); }, 650);
  },
  onPro(){ if(this.st) this.hud(); }
};
