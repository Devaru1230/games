/* ===================== AD FREE CROWNS ===================== */
/* A square grid split into coloured areas. Place one crown in every row, every column and every area;
   no two crowns may touch, not even corner to corner. Every puzzle is made here and has exactly one answer. */

const CR = (()=>{
  /* every answer, up to `cap`: rows in order, one crown each, columns and areas unused, not touching the row above */
  const solve = (n, reg, cap, fixed)=>{
    const out = [], col = new Array(n).fill(false), area = new Array(n).fill(false), pick = new Array(n);
    const go = r =>{
      if(out.length >= cap) return;
      if(r === n){ out.push(pick.slice()); return; }
      for(let c = 0; c < n; c++){
        if(col[c] || area[reg[r*n + c]]) continue;
        if(r && Math.abs(pick[r-1] - c) < 2) continue;
        if(fixed && fixed[r*n + c] === 1) continue;          // ruled out
        col[c] = area[reg[r*n + c]] = true; pick[r] = c; go(r + 1); col[c] = area[reg[r*n + c]] = false;
      }
    };
    go(0); return out;
  };
  /* a random answer: a crown per row and column, none touching */
  const answer = n =>{
    const pick = [], used = new Array(n).fill(false);
    const go = r =>{ if(r === n) return true;
      for(const c of UL.shuffle([...Array(n).keys()])){ if(used[c] || (r && Math.abs(pick[r-1] - c) < 2)) continue; used[c] = true; pick[r] = c; if(go(r + 1)) return true; used[c] = false; }
      return false; };
    return go(0) ? pick : null;
  };
  const nbrs = (n, i)=>{ const r = (i / n) | 0, c = i % n, o = []; if(r) o.push(i - n); if(r < n - 1) o.push(i + n); if(c) o.push(i - 1); if(c < n - 1) o.push(i + 1); return o; };
  const connected = (n, reg, a, skip)=>{ const cells = []; for(let i = 0; i < n*n; i++) if(reg[i] === a && i !== skip) cells.push(i);
    if(!cells.length) return false; const seen = new Set([cells[0]]), st = [cells[0]];
    while(st.length){ const i = st.pop(); for(const j of nbrs(n, i)) if(j !== skip && reg[j] === a && !seen.has(j)){ seen.add(j); st.push(j); } }
    return seen.size === cells.length; };
  /* grow areas from the answer's crowns, then reshape until only one answer remains */
  const make = n =>{
    for(let t = 0; t < 400; t++){
      const pick = answer(n), reg = new Array(n*n).fill(-1), seeds = pick.map((c, r)=>r*n + c);
      seeds.forEach((i, a)=>reg[i] = a);
      let left = n*n - n;
      while(left){ const a = UL.rnd(n), fr = []; for(let i = 0; i < n*n; i++) if(reg[i] === a) for(const j of nbrs(n, i)) if(reg[j] < 0) fr.push(j);
        if(!fr.length) continue; reg[UL.pick(fr)] = a; left--; }
      const seedSet = new Set(seeds);
      let ok = false;
      for(let k = 0; k < 300; k++){
        const sols = solve(n, reg, 2); if(sols.length === 1){ ok = true; break; }
        // a second answer exists: move one of its crown squares into a neighbouring area, so that answer breaks
        const other = sols.find(s=>s.some((c, r)=>c !== pick[r])), cand = [], sure = [];
        other.forEach((c, r)=>{ const i = r*n + c; if(c === pick[r] || seedSet.has(i)) return;
          for(const j of nbrs(n, i)) if(reg[j] !== reg[i]){ cand.push([i, reg[j]]);
            // moving this square into an area that already holds another crown of the second answer breaks it for sure
            if(other.some((c2, r2)=>r2*n + c2 !== i && reg[r2*n + c2] === reg[j])) sure.push([i, reg[j]]); } });
        const pool = (sure.length ? sure : cand).filter(([i])=>connected(n, reg, reg[i], i));
        if(!pool.length) break;
        const [i, to] = UL.pick(pool);
        reg[i] = to; }
      // keep it fair and interesting: at most one single-square area
      if(ok && !logical(n, reg).ok) ok = false;
      if(ok){ const cnt = new Array(n).fill(0); reg.forEach(a=>cnt[a]++); if(cnt.filter(x=>x === 1).length > 1) ok = false; }
      if(ok) return {n, reg, sol:pick};
    }
    throw new Error("Crowns could not make a puzzle");
  };
  /* can a person finish it by reasoning alone? (one square left in a row, column or area; a square that would leave a group no room;
     k areas that fit inside k rows or columns). Puzzles that need guessing are thrown away. */
  const logical = (n, reg)=>{
  const open=new Array(n*n).fill(true), crown=new Array(n*n).fill(false);
  const groups=[]; for(let a=0;a<n;a++) groups.push({k:'a',c:[...Array(n*n).keys()].filter(i=>reg[i]===a)});
  for(let r=0;r<n;r++) groups.push({k:'r',c:[...Array(n).keys()].map(c=>r*n+c)}); for(let c=0;c<n;c++) groups.push({k:'c',c:[...Array(n).keys()].map(r=>r*n+c)});
  const hits=(i,j)=>{ const ri=(i/n)|0,ci=i%n,rj=(j/n)|0,cj=j%n; return ri===rj||ci===cj||reg[i]===reg[j]||(Math.abs(ri-rj)<2&&Math.abs(ci-cj)<2); };
  const place=i=>{ crown[i]=true; for(let j=0;j<n*n;j++) if(j!==i && hits(i,j)) open[j]=false; };
  let prog=true, steps=0;
  while(prog){ prog=false; steps++;
    for(const g of groups){ if(g.c.some(i=>crown[i])) continue; const o=g.c.filter(i=>open[i]&&!crown[i]); if(o.length===0) return {ok:false}; if(o.length===1){ place(o[0]); prog=true; } }
    if(prog) continue;
    for(let i=0;i<n*n;i++){ if(!open[i]||crown[i]) continue;
      for(const g of groups){ if(g.c.some(j=>crown[j])||g.c.includes(i)) continue; if(g.c.every(j=>!open[j]||crown[j]||hits(i,j))){ open[i]=false; prog=true; break; } } }
    if(prog) continue;
    // pigeonhole: k areas whose open cells all lie in the same k rows (or cols) => other cells in those rows are out
    const areas=groups.filter(g=>g.k==='a'&&!g.c.some(i=>crown[i]));
    for(const dim of ['r','c']){ const line=i=>dim==='r'?(i/n)|0:i%n;
      for(let mask=1; mask<(1<<areas.length); mask++){ const pick=areas.filter((_,k)=>mask>>k&1); if(pick.length>4) continue;
        const lines=new Set(); pick.forEach(g=>g.c.forEach(i=>{ if(open[i]&&!crown[i]) lines.add(line(i)); }));
        if(lines.size!==pick.length) continue; const inPick=new Set(pick.flatMap(g=>g.c));
        for(let i=0;i<n*n;i++) if(open[i]&&!crown[i]&&lines.has(line(i))&&!inPick.has(i)){ open[i]=false; prog=true; } }
      // and lines inside areas: k rows whose open cells lie in k areas
      }
  }
  return {ok: crown.filter(Boolean).length===n};
};
  /* is placing a crown at i legal next to the crowns already placed? */
  const clash = (n, reg, crowns)=>{ const bad = new Set();
    for(let x = 0; x < crowns.length; x++) for(let y = x + 1; y < crowns.length; y++){ const a = crowns[x], b = crowns[y];
      const ra = (a / n) | 0, ca = a % n, rb = (b / n) | 0, cb = b % n;
      if(ra === rb || ca === cb || reg[a] === reg[b] || (Math.abs(ra - rb) < 2 && Math.abs(ca - cb) < 2)){ bad.add(a); bad.add(b); } }
    return bad; };
  return {solve, answer, make, clash, nbrs, logical};
})();

/* our own area palette: soft jewel pastels; borders between areas carry the shape, so colour is never the only clue */
const CR_COLS = ["#FF8F7E","#FFC94D","#86D977","#5FCBE3","#A994FF","#FF86BE","#E9D45B","#52D3A8","#FFA65E","#86A8FF"];

const GAME = {
  id: "crowns",
  name: "Ad Free Crowns",
  title: ["CROWNS",""],
  icon: "👑",
  version: "1.0",
  changelog: [["1.0","First release: six grid sizes from 5×5 to 10×10, a Daily, free undo and 3 hints a game. Every puzzle has exactly one answer."]],
  blurb: "One crown per row, column and colour. No touching.",
  timer: true,
  daily: "medium",
  levels: [
    {id:"tiny",   name:"Warm-up",  note:"5×5",  n:5,  base:60,  parSec:60},
    {id:"small",  name:"Easy",     note:"6×6",  n:6,  base:100, parSec:100},
    {id:"medium", name:"Medium",   note:"7×7",  n:7,  base:160, parSec:160},
    {id:"large",  name:"Hard",     note:"8×8",  n:8,  base:240, parSec:240},
    {id:"huge",   name:"Expert",   note:"9×9",  n:9,  base:320, parSec:330, pro:1},
    {id:"giant",  name:"Master",   note:"10×10", n:10, base:420, parSec:440, pro:1}
  ],
  proPerks: ["Expert 9×9 and Master 10×10","Unlimited hints","Three extra themes","Score chart and level breakdown"],
  tutorial: [
    {icon:"👑", title:"One of each", body:"Place one crown in every row, every column and every coloured area."},
    {icon:"🚫", title:"No touching", body:"Crowns can't touch each other, not even corner to corner."},
    {icon:"👆", title:"Tap to play", body:"Tap once for ✕ (ruled out), twice for a crown, again to clear. Drag across squares to ✕ them quickly. Every puzzle has one answer you can reach by logic."}
  ],
  FREE_HINTS: 3,
  st: null, lvl: null, busy: false, timers: [],

  later(fn, ms){ const t = setTimeout(()=>{ this.timers = this.timers.filter(x=>x !== t); fn(); }, ms); this.timers.push(t); },

  start({level, restore}){
    this.timers.forEach(clearTimeout); this.timers = []; this.lvl = level; this.busy = false; this.drag = null;
    let st = restore ? JSON.parse(JSON.stringify(restore)) : null;
    if(!st || !st.reg){ const m = CR.make(level.n); st = {n:m.n, reg:m.reg, sol:m.sol, marks:new Array(m.n*m.n).fill(0), undo:[], hints:0, undos:0, taps:0}; }
    this.st = st;
    const n = st.n, stage = document.getElementById("stage"), wrap = document.createElement("div"); wrap.className = "cr-wrap";
    const board = this.board = document.createElement("div"); board.className = "cr-board"; board.style.setProperty("--n", n);
    this.cells = [];
    for(let i = 0; i < n*n; i++){ const c = document.createElement("div"), r = (i / n) | 0, k = i % n, a = st.reg[i];
      c.className = "cr-cell" + (a % 2 ? " cr-dot" : ""); c.dataset.i = i; c.style.setProperty("--a", CR_COLS[a % CR_COLS.length]);
      if(k < n - 1 && st.reg[i + 1] !== a) c.classList.add("cr-br");
      if(r < n - 1 && st.reg[i + n] !== a) c.classList.add("cr-bb");
      if(k === 0 || st.reg[i - 1] !== a) c.classList.add("cr-bl");
      if(r === 0 || st.reg[i - n] !== a) c.classList.add("cr-bt");
      board.appendChild(c); this.cells.push(c); }
    wrap.appendChild(board); stage.appendChild(wrap); this.wrap = wrap;
    this.undoBtn = UL.ctrl({icon:"undo", label:"Undo", onTap:()=>this.undo()});
    this.clearBtn = UL.ctrl({icon:"erase", label:"Clear ✕", onTap:()=>this.clearX()});
    this.hintBtn = UL.ctrl({icon:"hint", label:"Hint", onTap:()=>this.hint()});
    board.addEventListener("pointerdown", e=>this.down(e));
    if(this.onMove){ window.removeEventListener("pointermove", this.onMove); window.removeEventListener("pointerup", this.onUp); window.removeEventListener("pointercancel", this.onUp); }
    this.onMove = e=>this.move(e); this.onUp = e=>this.up(e);
    window.addEventListener("pointermove", this.onMove); window.addEventListener("pointerup", this.onUp); window.addEventListener("pointercancel", this.onUp);
    this.paint();
  },
  serialize(){ const s = this.st; return {n:s.n, reg:s.reg.slice(), sol:s.sol.slice(), marks:s.marks.slice(), undo:s.undo.slice(-200), hints:s.hints, undos:s.undos, taps:s.taps}; },

  crowns(){ const o = []; this.st.marks.forEach((m, i)=>{ if(m === 2) o.push(i); }); return o; },
  paint(){
    const s = this.st, bad = CR.clash(s.n, s.reg, this.crowns());
    this.cells.forEach((c, i)=>{ const m = s.marks[i];
      c.classList.toggle("cr-x", m === 1); c.classList.toggle("cr-k", m === 2); c.classList.toggle("cr-bad", m === 2 && bad.has(i));
      if(m === 2 && !c.firstChild) c.innerHTML = '<svg viewBox="0 0 40 40" class="cr-crown" aria-label="crown"><path d="M5 30 3 11l10 8 7-12 7 12 10-8-2 19z"/><rect x="5" y="30" width="30" height="5" rx="1.5"/><circle cx="20" cy="22" r="2.6" class="cr-gem"/></svg>';
      else if(m !== 2 && c.firstChild) c.innerHTML = ""; });
    this.hud();
  },
  hud(){
    const s = this.st, placed = this.crowns().length;
    UL.setStat("Crowns <b>" + placed + "</b>/" + s.n);
    if(this.hintBtn) this.hintBtn.setLabel(UL.isPro() ? "Hint ∞" : "Hint " + Math.max(0, this.FREE_HINTS - s.hints));
    UL.setScore(this.score());
  },
  score(){ const s = this.st, l = this.lvl; if(!s || !l || !UL.cur) return 0; if(!this.won()) return 0;
    return Math.max(10, l.base + Math.max(0, l.parSec - UL.cur.sec) - 25*s.hints); },
  won(){ const s = this.st, cr = this.crowns(); return cr.length === s.n && cr.every(i=>s.sol[(i / s.n) | 0] === i % s.n); },
  locked(){ return UL.paused() || this.busy || !this.st || (UL.cur && UL.cur.over); },

  /* ---------- touch: tap cycles ✕ → crown → empty; a drag paints ✕ over empty squares ---------- */
  cellAt(x, y){ const el = document.elementFromPoint(x, y); const c = el && el.closest && el.closest(".cr-cell"); return c && this.board.contains(c) ? +c.dataset.i : -1; },
  down(e){ if(this.locked()) return; const i = this.cellAt(e.clientX, e.clientY); if(i < 0) return; e.preventDefault();
    this.drag = {start:i, last:i, moved:false, snap:JSON.stringify(this.st.marks), paint:this.st.marks[i] === 0 ? 1 : (this.st.marks[i] === 1 ? 0 : -1)}; },
  move(e){ const d = this.drag; if(!d || d.paint < 0) return; const i = this.cellAt(e.clientX, e.clientY); if(i < 0 || i === d.last) return;
    const s = this.st;
    if(!d.moved){ d.moved = true; if(s.marks[d.start] !== 2) s.marks[d.start] = d.paint; }
    if(s.marks[i] !== 2) s.marks[i] = d.paint; d.last = i; this.paint(); },
  up(){ const d = this.drag; if(!d) return; this.drag = null; if(this.locked()) return;
    const s = this.st;
    if(d.moved){ if(JSON.stringify(s.marks) !== d.snap){ this.push(d.snap); UL.buzz("tap"); UL.save(); } return; }
    const i = d.start, before = s.marks[i]; this.push(d.snap); s.marks[i] = (before + 1) % 3; s.taps++;
    const c = this.cells[i];
    if(s.marks[i] === 2){ UL.sfx("place"); UL.buzz("tap"); this.paint(); const k = c.querySelector("svg"); if(k) UL.pop(k);
      if(c.classList.contains("cr-bad")){ UL.buzz("err"); UL.shake(c); } this.check(); }
    else { UL.buzz("tap"); this.paint(); }
    UL.save(); },
  push(snap){ const s = this.st; s.undo.push(snap); if(s.undo.length > 200) s.undo.shift(); },
  check(){ if(this.won()) this.win(); },
  undo(){ const s = this.st; if(this.locked()) return; if(!s.undo.length){ UL.toast("Nothing to undo."); return; }
    s.marks = JSON.parse(s.undo.pop()); s.undos++; UL.buzz("tap"); this.paint(); UL.save(); },
  clearX(){ const s = this.st; if(this.locked()) return; if(!s.marks.some(m=>m === 1)) return;
    this.push(JSON.stringify(s.marks)); s.marks = s.marks.map(m=>m === 1 ? 0 : m); UL.buzz("tap"); this.paint(); UL.save(); },

  /* ---------- hint: a wrong crown first; else a square that must be ✕; else where a crown must go ---------- */
  hint(){
    if(this.locked()) return;
    const s = this.st, n = s.n;
    if(!UL.isPro() && s.hints >= this.FREE_HINTS){ UL.requirePro("Free games include " + this.FREE_HINTS + " hints. Pro is unlimited."); return; }
    const isSol = i => s.sol[(i / n) | 0] === i % n;
    let target = -1, msg = "";
    const wrong = this.crowns().find(i=>!isSol(i));
    const wrongX = s.marks.findIndex((m, i)=>m === 1 && isSol(i));
    if(wrong != null){ target = wrong; msg = "This crown can't be right."; }
    else if(wrongX >= 0){ target = wrongX; msg = "This square shouldn't be ruled out."; }
    else {
      // an area, row or column with only one square left that isn't ruled out by the crowns placed: that square is the crown
      const blocked = new Array(n*n).fill(false), cr = this.crowns();
      for(const k of cr){ const rk = (k / n) | 0, ck = k % n; for(let i = 0; i < n*n; i++){ const r = (i / n) | 0, c = i % n;
        if(i !== k && (r === rk || c === ck || s.reg[i] === s.reg[k] || (Math.abs(r - rk) < 2 && Math.abs(c - ck) < 2))) blocked[i] = true; } }
      const open = i => !blocked[i] && s.marks[i] !== 1 && s.marks[i] !== 2;
      const groups = [];
      for(let a = 0; a < n; a++) groups.push([...Array(n*n).keys()].filter(i=>s.reg[i] === a));
      for(let r = 0; r < n; r++) groups.push([...Array(n).keys()].map(c=>r*n + c));
      for(let c = 0; c < n; c++) groups.push([...Array(n).keys()].map(r=>r*n + c));
      for(const g of groups){ if(g.some(i=>s.marks[i] === 2)) continue; const o = g.filter(open); if(o.length === 1){ target = o[0]; msg = "Only one square is left here: the crown goes in it."; break; } }
      if(target < 0){ // show an area's crown outright, choosing the area with fewest open squares
        let best = null; for(let a = 0; a < n; a++){ const g = groups[a]; if(g.some(i=>s.marks[i] === 2)) continue; const o = g.filter(open).length; if(!best || o < best.o) best = {a, o}; }
        if(best){ target = groups[best.a].find(isSol); msg = "The crown for this colour goes here."; } }
    }
    if(target < 0) return;
    s.hints++; this.hud();
    const c = this.cells[target]; c.classList.remove("cr-hint"); void c.offsetWidth; c.classList.add("cr-hint");
    this.later(()=>c.classList.remove("cr-hint"), 1800); UL.toast(msg); UL.buzz("tap"); UL.save();
  },

  win(){
    const s = this.st, l = this.lvl; this.busy = true;
    UL.setScore(this.score()); this.hud();
    UL.sweep(this.crowns().map(i=>this.cells[i]), 80);
    this.board.classList.add("cr-done");
    const clean = !s.hints && !s.undos, fast = UL.cur.sec <= l.parSec * 0.6, big = l.n >= 8;
    if(clean && fast && big) UL.praise(this.wrap, 4);
    else if(clean && (fast || big)) UL.praise(this.wrap, 3);
    else if(!s.hints && UL.cur.sec <= l.parSec) UL.praise(this.wrap, 2);
    else UL.milestone(this.wrap, "Solved!");
    UL.confetti();
    UL.save();
    this.later(()=>{ this.busy = false; UL.end({won:true, title:"All crowned!", line:l.name + " " + l.note + " solved" + (s.hints ? " with " + s.hints + " hint" + (s.hints > 1 ? "s" : "") : "")}); }, 900);
  },
  onPro(){ if(this.st) this.hud(); }
};
