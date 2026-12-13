/* ===================== AD FREE PIPES ===================== */
/* A grid of pipe pieces. Tap a piece to turn it a quarter turn. Connect every piece so water from the spring
   reaches all of them, with no open pipe end spilling.
   Puzzles are made as a random tree of pipes (built with the seeded random functions), then every piece is
   turned a random amount, so every puzzle has a solution. Par is the fewest quarter turns back to that solution. */
const GAME = {
  id: "pipes",
  name: "Ad Free Pipes",
  title: ["PI","PES"],
  icon: "🚰",
  version: "1.0",
  changelog: [["1.0","First release: 5×5, 6×6 and 7×7 boards free, 8×8 in Pro, a Daily, locks, free undo and hints."]],
  blurb: "Turn the pipes so water reaches every flower.",
  timer: true,
  daily: "medium",
  levels: [
    {id:"small",  name:"Small 5×5",  note:"a quick warm-up",   n:5, base:100, parSec:45},
    {id:"medium", name:"Medium 6×6", note:"the everyday size", n:6, base:160, parSec:90},
    {id:"large",  name:"Large 7×7",  note:"lots of branches",  n:7, base:240, parSec:150},
    {id:"huge",   name:"Huge 8×8",   note:"a real plumbing job", pro:1, n:8, base:320, parSec:240}
  ],
  proPerks: ["Huge 8×8 boards","Unlimited hints","Three extra themes","Score chart and level breakdown"],
  tutorial: [
    {icon:"🔄", title:"Tap to turn", body:"Each tap turns a pipe piece a quarter turn clockwise."},
    {icon:"💧", title:"Water starts at the spring", body:"Join every piece to the glowing spring in the middle. Pipes light up as water reaches them. Open ends spill, shown by a red drop."},
    {icon:"🌸", title:"Make every flower bloom", body:"Flowers open when water reaches them. Sure of a piece? Turn on Lock and tap it, so a stray tap can't turn it."}
  ],
  FREE_HINTS: 3,
  DIRS: [[-1,0],[0,1],[1,0],[0,-1]],          // N E S W, bits 1 2 4 8
  st: null, lvl: null, tiles: [], board: null, ang: [], lockMode: false, ending: false, timers: [],
  later(fn, ms){ const id = setTimeout(()=>{ this.timers = this.timers.filter(t=>t !== id); fn(); }, ms); this.timers.push(id); },

  /* ---------- pure logic (also used by the tests) ---------- */
  rot(m, k){ k = ((k % 4) + 4) % 4; for(let i=0;i<k;i++) m = ((m << 1) | (m >> 3)) & 15; return m; },
  bits(m){ let c = 0; for(let d=0;d<4;d++) if(m & (1<<d)) c++; return c; },
  /* quarter turns needed to bring a piece showing rot(b, r) back to its solution shape b */
  need(b, r){ for(let k=0;k<4;k++) if(this.rot(b, r+k) === b) return k; return 0; },
  cur(s, i){ return this.rot(s.b[i], s.r[i]); },
  nb(i, d, n){ const r = Math.floor(i/n) + this.DIRS[d][0], c = i%n + this.DIRS[d][1]; return (r < 0 || c < 0 || r >= n || c >= n) ? -1 : r*n + c; },
  /* water: which pieces the spring reaches, their depth, and every open end that spills */
  flow(s){
    const n = s.n, N = n*n, depth = new Array(N).fill(-1), q = [s.src], leaks = []; depth[s.src] = 0;
    while(q.length){ const i = q.shift(), m = this.cur(s, i);
      for(let d=0;d<4;d++){ if(!(m & (1<<d))) continue;
        const j = this.nb(i, d, n);
        if(j < 0 || !(this.cur(s, j) & (1 << ((d+2)%4)))){ leaks.push([i, d]); continue; }
        if(depth[j] < 0){ depth[j] = depth[i] + 1; q.push(j); } } }
    const wet = depth.filter(v=>v >= 0).length;
    return {depth, wet, leaks, done: wet === N && !leaks.length};
  },
  /* a random tree of pipes covering the whole grid, no four-way crosses; b[i] is each piece's solved shape */
  tree(n){
    const N = n*n, src = Math.floor(n/2)*n + Math.floor((n-1)/2);
    for(let t=0;t<400;t++){
      const b = new Array(N).fill(0), seen = new Array(N).fill(false), edges = [];
      const add = i => { seen[i] = true; for(let d=0;d<4;d++){ const j = this.nb(i, d, n); if(j >= 0 && !seen[j]) edges.push([i, d, j]); } };
      add(src); let count = 1;
      while(edges.length){
        const [i, d, j] = edges.splice(UL.rnd(edges.length), 1)[0];
        if(seen[j] || this.bits(b[i]) >= 3) continue;
        b[i] |= 1<<d; b[j] |= 1 << ((d+2)%4); add(j); count++;
      }
      if(count < N) continue;
      // not too many straight runs: they make dull puzzles
      const straight = b.filter(m=>m === 5 || m === 10).length;
      if(straight > N*0.34) continue;
      return {b, src};
    }
    throw new Error("Pipes could not build a puzzle");
  },
  make(level){
    const n = level.n, {b, src} = this.tree(n), r = b.map(()=>UL.rnd(4));
    // most pieces start the wrong way round
    for(let i=0;i<r.length;i++){ const bad = [1,2,3].map(k=>(r[i]+k)%4).filter(x=>this.need(b[i], x));
      if(!this.need(b[i], r[i]) && bad.length && UL.random() < 0.85) r[i] = UL.pick(bad); }
    if(this.flow({n, src, b, r}).done) r[src] = (r[src] + 1) % 4;
    const par = b.reduce((a, m, i)=>a + this.need(m, r[i]), 0);
    return {b, r, src, par};
  },

  /* ---------- drawing ---------- */
  svg(m, i, s){
    const arm = d => { const p = [[50,50,50,-4],[50,50,104,50],[50,50,50,104],[50,50,-4,50]][d]; return '<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+p[2]+'" y2="'+p[3]+'"/>'; };
    let a = ""; for(let d=0;d<4;d++) if(m & (1<<d)) a += arm(d);
    const leaf = this.bits(m) === 1 && i !== s.src;
    return '<svg viewBox="0 0 100 100" aria-hidden="true">'+
      '<g class="pp-wall">'+a+'</g><g class="pp-glass">'+a+'</g><g class="pp-water">'+a+'</g><g class="pp-shine">'+a+'</g>'+
      (i === s.src ? '<circle class="pp-src" cx="50" cy="50" r="27"/><circle class="pp-src2" cx="50" cy="50" r="15"/><circle class="pp-src3" cx="43" cy="43" r="5"/>'
       : leaf ? '<g class="pp-flower">'+[0,72,144,216,288].map(t=>'<ellipse cx="50" cy="33" rx="10" ry="15" transform="rotate('+t+' 50 50)"/>').join("")+'<circle cx="50" cy="50" r="9" class="pp-heart"/></g><circle class="pp-bud" cx="50" cy="50" r="15"/>'
       : '<circle class="pp-hub" cx="50" cy="50" r="17"/>')+
      '</svg>';
  },

  /* ---------- game ---------- */
  start({level, restore}){
    this.lvl = level; this.ending = false; this.lockMode = false; this.timers.forEach(clearTimeout); this.timers = [];
    let st = restore ? JSON.parse(JSON.stringify(restore)) : null;
    if(!st){ const m = this.make(level); st = {n:level.n, src:m.src, b:m.b, r:m.r, lock:m.b.map(()=>0), par:m.par, rots:0, hints:0, undos:0, undo:[]}; }
    this.st = st;
    const stage = document.getElementById("stage"), S = Math.min(stage.clientWidth, stage.clientHeight) || 320, n = st.n;
    const b = this.board = document.createElement("div"); b.className = "pp-board";
    const pad = 8, cs = Math.floor((S - 2*pad) / n); b.style.setProperty("--n", n); b.style.setProperty("--cs", cs+"px");
    this.tiles = []; this.ang = [];
    for(let i=0;i<n*n;i++){
      const t = document.createElement("button"); t.className = "pp-tile"+(i === st.src ? " pp-spring" : ""); t.dataset.i = i;
      t.innerHTML = '<span class="pp-rot">'+this.svg(st.b[i], i, st)+'</span><span class="pp-lk n"></span><span class="pp-lk e"></span><span class="pp-lk s"></span><span class="pp-lk w"></span><span class="pp-pin"></span>';
      t.addEventListener("pointerdown", e=>{ e.preventDefault(); this.tapTile(i); });
      t.addEventListener("keydown", e=>this.key(e, i));
      b.appendChild(t); this.tiles.push(t); this.ang.push(st.r[i]*90);
      t.firstChild.style.transform = "rotate("+this.ang[i]+"deg)";
    }
    stage.appendChild(b);
    this.undoBtn = UL.ctrl({icon:"undo", label:"Undo", onTap:()=>this.undoMove()});
    this.lockBtn = UL.ctrl({icon:"flag", label:"Lock", onTap:()=>this.toggleLock()});
    this.hintBtn = UL.ctrl({icon:"hint", label:"Hint", onTap:()=>this.hint()});
    this.paint(); this.hud();
    if(restore && this.flow(st).done) setTimeout(()=>{ if(this.st !== st || this.ending || !UL.cur || UL.cur.over) return;
      if(UL.cur.paused){ const r = document.getElementById("resumeBtn"); if(r) r.click(); } this.win(); }, 0);
  },
  serialize(){ const s = this.st; return {n:s.n, src:s.src, b:s.b.slice(), r:s.r.slice(), lock:s.lock.slice(), par:s.par, rots:s.rots, hints:s.hints, undos:s.undos, undo:s.undo.slice(-120)}; },
  paint(){
    const s = this.st, f = this.flow(s); this.lastFlow = f;
    const leak = new Map(); f.leaks.forEach(([i, d])=>{ if(!leak.has(i)) leak.set(i, []); leak.get(i).push(d); });
    this.tiles.forEach((t, i)=>{
      const wet = f.depth[i] >= 0;
      t.classList.toggle("wet", wet); t.classList.toggle("locked", !!s.lock[i]);
      const ls = leak.get(i) || []; t.querySelectorAll(".pp-lk").forEach((el, d)=>el.classList.toggle("on", ls.includes(d)));
      t.setAttribute("aria-label", "Pipe "+(i+1)+(i === s.src ? ", the spring" : "")+(wet ? ", has water" : ", dry")+(s.lock[i] ? ", locked" : ""));
    });
    return f;
  },
  hud(){
    const s = this.st, f = this.lastFlow || this.flow(s), cap = UL.isPro() ? Infinity : this.FREE_HINTS, left = cap - s.hints;
    UL.setStat("Turns <b>"+s.rots+"</b>/"+s.par+" · 💧<b>"+Math.round(100*f.wet/(s.n*s.n))+"%</b>");
    this.undoBtn.classList.toggle("dim", !s.undo.length);
    this.lockBtn.classList.toggle("on", this.lockMode); this.lockBtn.setLabel(this.lockMode ? "Lock on" : "Lock");
    this.hintBtn.setLabel(UL.isPro() ? "Hint ∞" : "Hint "+Math.max(0, left)); this.hintBtn.classList.toggle("dim", !UL.isPro() && left <= 0);
  },
  spin(i, k){ this.ang[i] += 90*k; const el = this.tiles[i].firstChild; el.style.transform = "rotate("+this.ang[i]+"deg)"; },
  tapTile(i){
    if(UL.paused() || this.ending || (UL.cur && UL.cur.over)) return;
    const s = this.st, t = this.tiles[i];
    if(this.lockMode){ s.lock[i] = s.lock[i] ? 0 : 1; UL.buzz("tap"); UL.sfx("place"); this.paint(); this.hud(); UL.save(); return; }
    if(s.lock[i]){ UL.shake(t); UL.buzz("err"); return; }
    const before = this.lastFlow ? this.lastFlow.wet : this.flow(s).wet, bloomBefore = this.blooms();
    s.r[i] = (s.r[i] + 1) % 4; s.rots++; s.undo.push(i); if(s.undo.length > 300) s.undo.shift();
    this.spin(i, 1); UL.buzz("tap");
    const f = this.paint(), gained = f.wet - before, bloomed = this.blooms() - bloomBefore;
    if(f.done){ this.hud(); UL.save(); return this.win(i); }
    if(gained > 0){ UL.sfx("pour"); t.classList.remove("pp-gush"); void t.offsetWidth; t.classList.add("pp-gush"); }
    if(gained >= 8 || bloomed >= 3) UL.praise(t, 2);
    else if(gained >= 4) UL.praise(t, 1);
    this.hud(); UL.save();
  },
  blooms(){ const s = this.st, f = this.lastFlow || this.flow(s); let c = 0; for(let i=0;i<s.b.length;i++) if(i !== s.src && this.bits(s.b[i]) === 1 && f.depth[i] >= 0) c++; return c; },
  key(e, i){
    const n = this.st.n, mv = {ArrowUp:-n, ArrowDown:n, ArrowLeft:-1, ArrowRight:1}[e.key];
    if(e.key === "Enter" || e.key === " "){ e.preventDefault(); this.tapTile(i); return; }
    if(mv == null) return; e.preventDefault();
    const j = i + mv; if(j < 0 || j >= n*n || (Math.abs(mv) === 1 && Math.floor(j/n) !== Math.floor(i/n))) return; this.tiles[j].focus();
  },
  toggleLock(){ if(UL.paused() || this.ending) return; this.lockMode = !this.lockMode; UL.buzz("tap");
    if(this.lockMode) UL.toast("Lock is on: tap pieces you're sure of. Tap Lock again to turn pipes."); this.hud(); },
  undoMove(){
    if(UL.paused() || this.ending) return; const s = this.st; if(!s.undo.length) return;
    const i = s.undo.pop(); s.r[i] = (s.r[i] + 3) % 4; s.undos++; this.spin(i, -1);       // turns already made stay counted
    this.paint(); this.hud(); UL.buzz("tap"); UL.save();
  },
  /* Hint: turn one wrong piece to its solved shape (preferring one next to the water) and lock it */
  hint(){
    if(UL.paused() || this.ending) return;
    const s = this.st, n = s.n;
    if(!UL.isPro() && s.hints >= this.FREE_HINTS){ UL.requirePro("Free games include "+this.FREE_HINTS+" hints. Pro is unlimited."); return; }
    const f = this.lastFlow || this.flow(s), wrong = [];
    for(let i=0;i<s.b.length;i++) if(this.need(s.b[i], s.r[i])) wrong.push(i);
    if(!wrong.length) return;
    const near = i => f.depth[i] >= 0 || [0,1,2,3].some(d=>{ const j = this.nb(i, d, n); return j >= 0 && f.depth[j] >= 0; });
    const i = wrong.find(near) ?? wrong[0], k = this.need(s.b[i], s.r[i]);
    s.r[i] = (s.r[i] + k) % 4; s.lock[i] = 1; s.hints++; this.spin(i, k);
    this.tiles[i].classList.remove("pp-hinted"); void this.tiles[i].offsetWidth; this.tiles[i].classList.add("pp-hinted");
    UL.buzz("act"); const g = this.paint(); this.hud(); UL.save();
    if(g.done) this.win(i);
  },
  score(){ const s = this.st, l = this.lvl, sec = UL.cur ? UL.cur.sec : 0;
    return Math.max(10, l.base + Math.max(0, l.parSec - sec) - 5*Math.max(0, s.rots - s.par) - 25*s.hints); },
  win(last){
    if(this.ending) return; this.ending = true;
    const s = this.st, lvl = this.lvl, f = this.flow(s);
    UL.setScore(this.score());
    this.board.classList.add("pp-done");
    this.tiles.forEach((t, j)=>{ t.style.animationDelay = (f.depth[j]*40)+"ms"; t.classList.add("pp-rush"); });
    UL.sfx("pour"); UL.burst(this.tiles[s.src], ["#7FF3FF", "#FFFFFF", "#FF8FC8", "#FFE36E"], 24);
    const atPar = s.rots <= s.par, big = lvl.n >= 7, clean = !s.hints && !s.undos;
    const mid = this.tiles[s.src];
    if(atPar && big && clean) UL.praise(mid, 4); else if(atPar && !s.hints) UL.praise(mid, 3); else UL.milestone(mid, "All flowing!");
    this.later(()=>UL.end({won:true, title:"All flowing", line:lvl.name+" in "+s.rots+" turns (par "+s.par+")"+(s.hints ? ", "+s.hints+" hint"+(s.hints===1?"":"s") : "")}), 600);
  },
  onPro(){ if(this.st) this.hud(); }
};
