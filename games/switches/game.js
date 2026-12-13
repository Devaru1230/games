/* ===================== AD FREE SWITCHES ===================== */
/* A grid of lights. A tap flips the light and its four neighbours. Turn every light off.
   Puzzles are made by tapping an all-dark board with the seeded random functions, so every one can be solved.
   The solver works the board as a system of equations (mod 2, or mod 3 for three-state lights) and
   searches the free choices for the fewest taps; that shortest count is the par. */
const GAME = {
  id: "switches",
  name: "Ad Free Switches",
  title: ["SWIT","CHES"],
  icon: "💡",
  version: "1.0",
  changelog: [["1.0","First release: 3×3, 5×5 and 7×7 boards, three-state lights, a Daily, unlimited undo and hints."]],
  blurb: "Tap a light to flip it and its neighbours. Turn them all off.",
  timer: true,
  daily: "medium",
  levels: [
    {id:"small",  name:"Small 3×3",  note:"a quick warm-up",                  n:3, k:2, taps:[3,5],  min:3, base:100, parSec:30},
    {id:"medium", name:"Medium 5×5", note:"the classic size",                 n:5, k:2, taps:[6,10], min:5, base:200, parSec:90},
    {id:"large",  name:"Large 7×7",  note:"a big board",            pro:1,    n:7, k:2, taps:[10,16],min:8, base:350, parSec:240},
    {id:"tri",    name:"Three-state 5×5", note:"off, dim, bright",  pro:1,    n:5, k:3, taps:[6,10], min:5, base:300, parSec:150}
  ],
  proPerks: ["7×7 boards","Three-state lights","Unlimited hints","Three extra themes","Score chart and level breakdown"],
  tutorial: [
    {icon:"💡", title:"A tap flips five lights", body:"Tap any square: it and the squares directly above, below, left and right all switch. On ones go off, off ones come on."},
    {icon:"🌑", title:"Make it all dark", body:"Turn every light off in as few taps as you can. Par is the fewest taps that can do it. Undo is always free."}
  ],
  FREE_HINTS: 2,
  st: null, lvl: null, cells: [], board: null, undoBtn: null, hintBtn: null, ending: false, timers: [],
  later(fn, ms){ const id = setTimeout(()=>{ this.timers = this.timers.filter(t=>t !== id); fn(); }, ms); this.timers.push(id); },

  /* ---------- pure logic (also used by the tests) ---------- */
  hit(i, n){ const r = Math.floor(i/n), c = i%n, out = [i];          // the tapped cell first, then its neighbours
    if(r > 0) out.push(i-n); if(r < n-1) out.push(i+n); if(c > 0) out.push(i-1); if(c < n-1) out.push(i+1); return out; },
  tapOn(g, i, n, k){ for(const j of this.hit(i, n)) g[j] = (g[j] + 1) % k; return g; },
  /* fewest taps that turn board g dark: returns an array of tap counts per cell (0..k-1) */
  solve(g, n, k){
    const N = n*n, A = [];
    for(let r=0;r<N;r++){ const row = new Array(N+1).fill(0); for(const j of this.hit(r, n)) row[j] = 1; row[N] = (k - g[r]) % k; A.push(row); }
    const inv = k === 3 ? [0,1,2] : [0,1];                            // 1*1 = 1, 2*2 = 4 = 1 (mod 3)
    const piv = []; let row = 0;
    for(let col=0; col<N && row<N; col++){
      let p = -1; for(let r=row;r<N;r++) if(A[r][col]){ p = r; break; } if(p < 0) continue;
      [A[row], A[p]] = [A[p], A[row]];
      const f = inv[A[row][col]]; for(let c=col;c<=N;c++) A[row][c] = (A[row][c]*f) % k;
      for(let r=0;r<N;r++){ if(r === row || !A[r][col]) continue; const m = A[r][col]; for(let c=col;c<=N;c++) A[r][c] = ((A[r][c] - m*A[row][c]) % k + k) % k; }
      piv.push(col); row++;
    }
    for(let r=row;r<N;r++) if(A[r][N]) return null;                    // no solution (never happens for generated boards)
    const isPiv = new Set(piv), free = []; for(let c=0;c<N;c++) if(!isPiv.has(c)) free.push(c);
    let best = null, bestCost = Infinity; const combos = Math.pow(k, free.length);
    for(let m=0;m<combos;m++){
      const x = new Array(N).fill(0); let t = m; for(const fc of free){ x[fc] = t % k; t = Math.floor(t/k); }
      for(let r=0;r<piv.length;r++){ let v = A[r][N]; for(const fc of free) v -= A[r][fc]*x[fc]; x[piv[r]] = ((v % k) + k) % k; }
      const cost = x.reduce((a,b)=>a+b, 0); if(cost < bestCost){ bestCost = cost; best = x; }
    }
    return best;
  },
  cost(x){ return x.reduce((a,b)=>a+b, 0); },
  lit(g){ return g.filter(v=>v).length; },
  make(level){
    const {n, k} = level, N = n*n;
    for(let t=0;t<300;t++){
      const g = new Array(N).fill(0), m = level.taps[0] + UL.rnd(level.taps[1] - level.taps[0] + 1);
      const cells = UL.shuffle([...Array(N).keys()]).slice(0, m);
      for(const i of cells){ this.tapOn(g, i, n, k); if(k === 3 && UL.random() < 0.3) this.tapOn(g, i, n, k); }
      if(!this.lit(g)) continue;
      const x = this.solve(g, n, k); if(!x) continue;
      const par = this.cost(x); if(par < Math.max(3, level.min)) continue;
      return {g, par};
    }
    throw new Error("Switches could not build a puzzle");
  },

  /* ---------- game ---------- */
  start({level, restore}){
    this.lvl = level; this.ending = false; this.timers.forEach(clearTimeout); this.timers = [];
    let st = restore ? JSON.parse(JSON.stringify(restore)) : null;
    if(!st){ const m = this.make(level); st = {n:level.n, k:level.k, g:m.g, par:m.par, taps:0, hints:0, usedHint:false, undo:[], last:-1}; }
    this.st = st;
    const stage = document.getElementById("stage"), S = Math.min(stage.clientWidth, stage.clientHeight) || 320, n = st.n;
    const b = this.board = document.createElement("div"); b.className = "sw-board"+(st.k === 3 ? " sw-tri" : ""); b.style.setProperty("--n", n);
    const gap = n >= 7 ? 5 : 7, cs = Math.floor((S - 2*12 - (n-1)*gap) / n); b.style.setProperty("--cs", cs+"px"); b.style.setProperty("--gap", gap+"px");
    this.cells = [];
    for(let i=0;i<n*n;i++){ const c = document.createElement("button"); c.className = "sw-cell"; c.dataset.i = i; c.innerHTML = "<i></i>";
      c.addEventListener("pointerdown", e=>{ e.preventDefault(); this.tap(i); }); b.appendChild(c); this.cells.push(c); }
    stage.appendChild(b);
    this.undoBtn = UL.ctrl({icon:"undo", label:"Undo", onTap:()=>this.undoMove()});
    this.hintBtn = UL.ctrl({icon:"hint", label:"Hint", onTap:()=>this.hint()});
    this.paint(); this.hud();
    // left in the half second between the last tap and the result: finish it on return
    if(restore && !this.lit(st.g)) setTimeout(()=>{ if(this.st !== st || this.ending || !UL.cur || UL.cur.over) return;
      if(UL.cur.paused){ const b = document.getElementById("resumeBtn"); if(b) b.click(); } this.win(st.last >= 0 ? st.last : 0); }, 0);
  },
  serialize(){ const s = this.st; return {n:s.n, k:s.k, g:s.g.slice(), par:s.par, taps:s.taps, hints:s.hints, usedHint:s.usedHint, undo:s.undo.slice(-80), last:s.last}; },
  paint(){ const s = this.st; this.cells.forEach((c, i)=>{ c.classList.toggle("on", s.g[i] > 0); c.classList.toggle("dim", s.k === 3 && s.g[i] === 1); c.classList.toggle("bright", s.k === 3 ? s.g[i] === 2 : s.g[i] === 1);
    c.setAttribute("aria-label", "Light "+(i+1)+", "+(s.g[i] === 0 ? "off" : s.k === 3 ? (s.g[i] === 1 ? "dim" : "bright") : "on")); }); },
  hud(){ const s = this.st, cap = UL.isPro() ? Infinity : this.FREE_HINTS, left = cap - s.hints;
    UL.setStat("Taps <b>"+s.taps+"</b> · par <b>"+s.par+"</b>");
    this.undoBtn.classList.toggle("dim", !s.undo.length);
    this.hintBtn.setLabel(UL.isPro() ? "Hint ∞" : "Hint "+Math.max(0, left)); this.hintBtn.classList.toggle("dim", !UL.isPro() && left <= 0); },
  tap(i){
    if(UL.paused() || this.ending || (UL.cur && UL.cur.over)) return;
    const s = this.st, n = s.n, before = s.g.slice(), litBefore = this.lit(before);
    s.undo.push(before); if(s.undo.length > 200) s.undo.shift();
    this.tapOn(s.g, i, n, s.k); s.taps++; s.last = i;
    this.clearHint();
    this.hit(i, n).forEach((j, d)=>{ const c = this.cells[j]; c.style.animationDelay = (d ? 20 : 0)+"ms"; c.classList.remove("sw-flip"); void c.offsetWidth; c.classList.add("sw-flip"); });
    this.paint(); UL.buzz("tap");
    if(!this.lit(s.g)){ this.hud(); UL.save(); return this.win(i); }
    // rows and columns that this tap turned fully dark
    const r = Math.floor(i/n), c = i%n, lines = [];
    const dark = (g, idx) => idx.every(j=>g[j] === 0), rowIdx = R => [...Array(n).keys()].map(x=>R*n+x), colIdx = C => [...Array(n).keys()].map(x=>x*n+C);
    for(const R of [r-1, r, r+1]) if(R >= 0 && R < n && !dark(before, rowIdx(R)) && dark(s.g, rowIdx(R))) lines.push(rowIdx(R));
    for(const C of [c-1, c, c+1]) if(C >= 0 && C < n && !dark(before, colIdx(C)) && dark(s.g, colIdx(C))) lines.push(colIdx(C));
    lines.forEach(idx=>UL.sweep(idx.map(j=>this.cells[j]), 18));
    if(lines.length || litBefore - this.lit(s.g) >= 3) UL.praise(this.cells[i], 1);
    this.hud(); UL.save();
  },
  undoMove(){ if(UL.paused() || this.ending) return; const s = this.st; if(!s.undo.length) return;
    s.g = s.undo.pop(); this.clearHint(); this.paint(); this.hud(); UL.buzz("tap"); UL.save(); },   // taps already made stay counted
  /* Hint: pulse one cell that is part of a shortest solution from here */
  hint(){
    if(UL.paused() || this.ending) return;
    const s = this.st;
    if(!UL.isPro() && s.hints >= this.FREE_HINTS){ UL.requirePro("Free games include "+this.FREE_HINTS+" hints. Pro is unlimited."); return; }
    const x = this.solve(s.g, s.n, s.k); if(!x) return;
    const i = x.findIndex(v=>v > 0); if(i < 0) return;
    s.hints++; s.usedHint = true; this.clearHint(); this.hinted = i; this.cells[i].classList.add("sw-hint"); UL.buzz("tap"); this.hud(); UL.save();
  },
  clearHint(){ if(this.hinted != null && this.cells[this.hinted]) this.cells[this.hinted].classList.remove("sw-hint"); this.hinted = null; },
  win(last){
    if(this.ending) return; this.ending = true;
    const s = this.st, lvl = this.lvl, n = s.n, sec = UL.cur.sec, over = Math.max(0, s.taps - s.par);
    UL.setScore(Math.max(10, lvl.base - 10*over + Math.max(0, lvl.parSec - sec)));
    const lr = Math.floor(last/n), lc = last%n;                        // the board ripples dark from the last tap
    this.board.classList.add("sw-done");
    this.cells.forEach((c, j)=>{ const d = Math.abs(Math.floor(j/n) - lr) + Math.abs(j%n - lc); c.style.animationDelay = (d*45)+"ms"; c.classList.remove("sw-flip"); void c.offsetWidth; c.classList.add("sw-ripple"); });
    UL.burst(this.cells[last], ["#FFD86A", "#FFFFFF", "#B98BFF"], 22);
    const mid = this.cells[Math.floor(n/2)*n + Math.floor(n/2)];
    const atPar = s.taps <= s.par, big = lvl.id === "large" || lvl.id === "tri";
    if(atPar && big && !s.usedHint) UL.praise(mid, 4); else if(atPar) UL.praise(mid, 3); else UL.milestone(mid, "All dark!");
    this.later(()=>UL.end({won:true, title:"All dark", line:lvl.name+" in "+s.taps+" taps (par "+s.par+")"+(s.hints ? ", "+s.hints+" hint"+(s.hints===1?"":"s") : "")}), 500);
  },
  onPro(){ if(this.st) this.hud(); }
};
