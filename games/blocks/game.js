/* ===================== AD FREE BLOCKS ===================== */
/* A drop puzzle: tap a column and the shape drops straight down. Full rows clear and the rows above fall. */
const BK_FAM = ["single","line","square","corner","bend"];
const BK_SHAPES = (()=>{          // every shape in its fixed orientation, with a weight for the bag and a family for its shade
  const norm = cs => { const mx = Math.min(...cs.map(c=>c[0])), my = Math.min(...cs.map(c=>c[1]));
    return cs.map(c=>[c[0]-mx, c[1]-my]).sort((a,b)=>a[1]-b[1] || a[0]-b[0]); };
  const key = cs => norm(cs).map(c=>c.join(",")).join(";");
  const rots = cs => { const out = [], seen = new Set(); let cur = cs;
    for(let r=0;r<4;r++){ const k = key(cur); if(!seen.has(k)){ seen.add(k); out.push(norm(cur)); } cur = cur.map(([x,y])=>[-y, x]); } return out; };
  const base = [
    ["single",0,[[0,0]],4], ["domino",1,[[0,0],[1,0]],3], ["line3",1,[[0,0],[1,0],[2,0]],3], ["line4",1,[[0,0],[1,0],[2,0],[3,0]],2.5],
    ["line5",1,[[0,0],[1,0],[2,0],[3,0],[4,0]],1.5], ["sq2",2,[[0,0],[1,0],[0,1],[1,1]],5], ["sq3",2,[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2]],1.6],
    ["l3",3,[[0,0],[0,1],[1,1]],1.5], ["l5",3,[[0,0],[0,1],[0,2],[1,2],[2,2]],0.8],
    ["t4",4,[[0,0],[1,0],[2,0],[1,1]],1], ["s4",4,[[1,0],[2,0],[0,1],[1,1]],1], ["z4",4,[[0,0],[1,0],[1,1],[2,1]],1]
  ];
  const out = [];
  for(const [name, fam, cells, w] of base){ const rs = rots(cells); rs.forEach(c=>out.push({key:key(c), name, fam, cells:c, w:w/rs.length*2})); }
  return out;
})();
const BK_BYKEY = Object.fromEntries(BK_SHAPES.map(s=>[s.key, s]));

const GAME = {
  id: "blocks",
  name: "Ad Free Blocks",
  title: ["BLO","CKS"],
  icon: "🟨",
  version: "2.2",
  changelog: [["2.2","Rotate is now free for everyone. Upcoming shapes no longer change to fit the space, and shapes get bigger as you go, so every game has a real ending. Master mode keeps Hold."],["2.1","A brighter look: glossy jewel pieces on a deep board, sparkles when rows clear, combo calls, and sound (tap the speaker to mute)."],["2.0","A new way to play: the board fills the screen and each shape drops straight down where you tap. Full rows clear and everything above falls."],
    ["1.0","First release: Classic, Quick, Big and Master boards, a Daily, line streaks."]],
  blurb: "Tap a column and the shape drops in. Fill a row to clear it.",
  timer: false,
  daily: "classic",
  levels: [
    {id:"classic", name:"Classic 8×8", note:"play until a shape won't fit",  n:8},
    {id:"quick",   name:"Quick 6×6",   note:"up to 30 shapes, highest score",     n:6, limit:30},
    {id:"big",     name:"Big 10×10",   note:"more room to plan",     pro:1, n:10},
    {id:"master",  name:"Master 8×8",  note:"hold a shape aside for later", pro:1, n:8, master:1}
  ],
  proPerks: ["Big 10×10 board","Master mode with Hold","Three extra themes","Score chart and level breakdown"],
  tutorial: [
    {icon:"👆", title:"Tap to drop", body:"Touch the board: a shadow shows where the shape will land. Slide left or right to choose the column, then let go and it drops straight down."},
    {icon:"➖", title:"Fill a row to clear it", body:"A full row clears and everything above falls down. Clearing two rows at once, or one after another, scores much more."},
    {icon:"🔄", title:"Turn it to fit", body:"Tap Rotate to turn the shape a quarter turn before you drop it."},
    {icon:"👀", title:"Plan ahead", body:"The next shapes wait under the board, and they never change. Shapes get bigger as you go. The game ends when the shape you have can't fit anywhere, even turned."}
  ],
  st: null, lvl: null, cells: [], board: null, tray: null, aim: null,

  /* ---------- pure logic (also used by the tests) ---------- */
  fits(b, n, sh, x, y){ for(const [dx,dy] of sh.cells){ const X = x+dx, Y = y+dy; if(X<0||Y<0||X>=n||Y>=n||b[Y*n+X]) return false; } return true; },
  width(sh){ return Math.max(...sh.cells.map(c=>c[0]))+1; },
  height(sh){ return Math.max(...sh.cells.map(c=>c[1]))+1; },
  /* where a shape dropped in column x comes to rest; -1 if it cannot enter */
  landing(b, n, sh, x){ if(x < 0 || x + this.width(sh) > n || !this.fits(b, n, sh, x, 0)) return -1; let y = 0; while(this.fits(b, n, sh, x, y+1)) y++; return y; },
  rotate(sh){ const c = sh.cells.map(([x,y])=>[-y, x]), mx = Math.min(...c.map(p=>p[0])), my = Math.min(...c.map(p=>p[1]));
    const k = c.map(p=>[p[0]-mx, p[1]-my]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]).map(p=>p.join(",")).join(";"); return BK_BYKEY[k]; },
  forms(sh){ const out = [sh]; let c = sh; for(let i=0;i<3;i++){ c = this.rotate(c); if(!out.includes(c)) out.push(c); } return out; },
  dropsAnywhere(b, n, sh){ for(let x=0;x+this.width(sh)<=n;x++) if(this.landing(b, n, sh, x) >= 0) return true; return false; },
  canPlay(st){
    const list = [st.queue[0]].concat(st.master && st.hold ? [st.hold] : []).map(k=>BK_BYKEY[k]);
    return list.some(sh=>this.forms(sh).some(f=>this.dropsAnywhere(st.board, st.n, f)));
  },
  /* drop the current shape into column x. Full rows clear and the rows above fall. */
  drop(st, x){
    const key = st.queue[0], sh = BK_BYKEY[key], n = st.n, b = st.board, y = this.landing(b, n, sh, x);
    if(y < 0) return null;
    const placed = sh.cells.map(([dx,dy])=>(y+dy)*n + x+dx); placed.forEach(i=>b[i] = sh.fam+1);
    const rows = []; for(let r=0;r<n;r++){ let f = true; for(let c=0;c<n;c++) if(!b[r*n+c]){ f = false; break; } if(f) rows.push(r); }
    if(rows.length){ const keep = []; for(let r=0;r<n;r++) if(!rows.includes(r)) keep.push(b.slice(r*n, r*n+n));
      const fresh = []; for(let k=0;k<rows.length;k++) fresh.push(new Array(n).fill(0));
      const nb = fresh.concat(keep).flat(); for(let i=0;i<n*n;i++) b[i] = nb[i]; }
    const lines = rows.length;
    st.streak = lines ? st.streak + 1 : 0;
    const points = sh.cells.length + 10*lines*lines + (lines ? st.streak*5 : 0);
    st.placed++; st.lines += lines;
    st.queue.shift(); this.refill(st);
    return {placed, y, rows, lines, points, empty: b.every(v=>!v), streak: st.streak};
  },
  bag(n){ return n <= 6 ? BK_SHAPES.filter(s=>!["sq3","line5","l5"].includes(s.name)) : BK_SHAPES; },
  /* honest random shapes; as the game goes on, big shapes come more often, so every game reaches an end */
  drawShape(n, placed){ const bag = this.bag(n||8), ramp = 1 + Math.min(3, (placed||0)/30), wt = s=>s.cells.length >= 4 ? s.w*ramp : s.w;
    const tot = bag.reduce((a,s)=>a+wt(s), 0); let r = UL.random()*tot; for(const s of bag){ r -= wt(s); if(r <= 0) return s; } return bag[0]; },
  /* keep three shapes waiting. Shapes are never swapped to fit the free space: what you see coming is what you get */
  refill(st){
    while(st.queue.length < 3) st.queue.push(this.drawShape(st.n, st.placed).key);
  },

  /* ---------- game ---------- */
  start({level, restore}){
    this.lvl = level; this.aim = null; this.ending = false;
    let st = restore ? JSON.parse(JSON.stringify(restore)) : null;
    if(!st || !st.queue) st = {n:level.n, board:new Array(level.n*level.n).fill(0), queue:[], hold:null, placed:0, lines:0, streak:0, master:!!level.master, limit:level.limit||0};
    this.st = st; if(!st.queue.length) this.refill(st);
    const stage = document.getElementById("stage"), wrap = document.createElement("div"); wrap.className = "bk-wrap";
    const b = this.board = document.createElement("div"); b.className = "bk-board"; b.style.setProperty("--n", st.n);
    this.cells = [];
    for(let i=0;i<st.n*st.n;i++){ const c = document.createElement("div"); c.className = "bk-cell"; b.appendChild(c); this.cells.push(c); }
    wrap.appendChild(b); stage.appendChild(wrap);
    UL.ctrl({icon:"fresh", label:"Rotate", onTap:()=>this.rotateCur()});
    if(st.master) UL.ctrl({icon:"shuffle", label:"Hold", onTap:()=>this.hold()});
    const tray = this.tray = document.createElement("div"); tray.className = "bk-queue"; document.getElementById("below").appendChild(tray);
    this.paintBoard(); this.paintQueue(); this.hud(); this.bind();
  },
  serialize(){ return JSON.parse(JSON.stringify(this.st)); },
  best(){ return UL.kv("best_"+this.lvl.id, 0); },
  hud(){ const s = this.st;
    UL.setStat((s.limit ? "Shape <b>"+Math.min(s.placed+1, s.limit)+"/"+s.limit+"</b> · " : "")+"Best <b>"+this.best()+"</b>"+(s.streak >= 2 ? " · streak <b>"+s.streak+"</b>" : "")); },
  paintBoard(){ const s = this.st; this.cells.forEach((c, i)=>{ const v = s.board[i]; c.className = "bk-cell"+(v ? " on f"+(v-1) : ""); }); this.paintAim(); },
  piece(key){
    const sh = BK_BYKEY[key], el = document.createElement("div"); el.className = "bk-piece f"+sh.fam; el.style.setProperty("--w", this.width(sh)); el.style.setProperty("--h", this.height(sh));
    sh.cells.forEach(([x,y])=>{ const c = document.createElement("i"); c.style.gridColumn = (x+1); c.style.gridRow = (y+1); el.appendChild(c); });
    return el;
  },
  paintQueue(){
    const s = this.st, t = this.tray; t.innerHTML = "";
    const slot = (k, cls, label) => { const d = document.createElement("div"); d.className = "bk-q "+cls; const l = document.createElement("small"); l.textContent = label; d.appendChild(l); if(k) d.appendChild(this.piece(k)); t.appendChild(d); return d; };
    slot(s.queue[0], "now", "Now"); slot(s.queue[1], "next", "Next"); slot(s.queue[2], "next", "Then");
    if(s.master) slot(s.hold, "next hold", "Hold");
  },
  cellSize(){ return this.board.getBoundingClientRect().width / this.st.n; },
  /* the shadow: where the current shape lands in the aimed column */
  paintAim(){
    this.cells.forEach(c=>c.classList.remove("ghost","clearing"));
    if(this.aim == null) return;
    const s = this.st, n = s.n, sh = BK_BYKEY[s.queue[0]], y = this.landing(s.board, n, sh, this.aim);
    if(y < 0) return;
    const b = s.board.slice(), gc = getComputedStyle(this.board).getPropertyValue("--bk-"+sh.fam).trim();
    sh.cells.forEach(([dx,dy])=>{ const i = (y+dy)*n + this.aim+dx; this.cells[i].classList.add("ghost"); this.cells[i].style.setProperty("--gc", gc); b[i] = 9; });
    for(let r=0;r<n;r++){ let f = true; for(let c=0;c<n;c++) if(!b[r*n+c]){ f = false; break; } if(f) for(let c=0;c<n;c++) this.cells[r*n+c].classList.add("clearing"); }
  },
  colAt(clientX){ const s = this.st, sh = BK_BYKEY[s.queue[0]], r = this.board.getBoundingClientRect(), cs = r.width/s.n, w = this.width(sh);
    return Math.max(0, Math.min(s.n - w, Math.round((clientX - r.left)/cs - w/2))); },
  bind(){
    const b = this.board;
    b.addEventListener("pointerdown", e=>{ if(UL.paused() || this.ending) return; e.preventDefault(); try{ b.setPointerCapture(e.pointerId); }catch(err){}
      this.pid = e.pointerId; this.aim = this.colAt(e.clientX); this.paintAim(); });
    b.addEventListener("pointermove", e=>{ if(this.pid !== e.pointerId || this.aim == null) return; const c = this.colAt(e.clientX); if(c !== this.aim){ this.aim = c; this.paintAim(); UL.buzz("tap"); } });
    b.addEventListener("pointerup", e=>{ if(this.pid !== e.pointerId || this.aim == null) return; this.pid = null; const c = this.aim; this.aim = null; this.play(c); });
    b.addEventListener("pointercancel", ()=>{ this.pid = null; this.aim = null; this.paintAim(); });
    if(this.bound) return; this.bound = true;
    document.addEventListener("keydown", e=>{ if(!this.st || !this.board || UL.paused() || document.activeElement.tagName === "INPUT") return;
      const s = this.st, w = this.width(BK_BYKEY[s.queue[0]]);
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){ e.preventDefault(); this.aim = Math.max(0, Math.min(s.n - w, (this.aim == null ? Math.floor((s.n - w)/2) : this.aim) + (e.key==="ArrowLeft" ? -1 : 1))); this.paintAim(); }
      else if((e.key===" "||e.key==="ArrowDown"||e.key==="Enter") && this.aim != null){ e.preventDefault(); const c = this.aim; this.aim = null; this.play(c); }
      else if((e.key==="r"||e.key==="ArrowUp")){ e.preventDefault(); this.rotateCur(); } });
  },
  rotateCur(){ if(UL.paused() || this.ending) return; const s = this.st; s.queue[0] = this.rotate(BK_BYKEY[s.queue[0]]).key; UL.buzz("tap"); this.paintQueue(); this.paintAim(); UL.pop(this.tray.querySelector(".now .bk-piece")); UL.save(); },
  hold(){ if(UL.paused() || this.ending) return; const s = this.st, k = s.queue[0];
    if(s.hold){ s.queue[0] = s.hold; } else { s.queue.shift(); this.refill(s); } s.hold = k; UL.buzz("tap"); this.paintQueue(); this.paintAim(); UL.save(); this.checkEnd(); },
  /* drop the current shape into column x: it falls, lands with a bounce, and full rows burst into sparkles */
  play(x){
    if(UL.paused() || this.ending) return false;
    const s = this.st, key = s.queue[0], sh = BK_BYKEY[key], prev = s.board.slice(), n = s.n;
    const res = this.drop(s, x);
    if(!res){ UL.shake(this.board); UL.buzz("err"); this.paintAim(); return false; }
    UL.addScore(res.points);
    const css = getComputedStyle(this.board), col = f => css.getPropertyValue("--bk-"+f).trim();
    const anchor = this.cells[res.y*n + x], cw = anchor.offsetWidth, step = (this.cells[1].offsetLeft - this.cells[0].offsetLeft) || cw;
    const fall = this.piece(key); fall.classList.add("bk-fall"); fall.style.setProperty("--cs", cw+"px"); fall.style.gap = (step - cw)+"px";
    fall.style.left = anchor.offsetLeft+"px"; fall.style.top = anchor.offsetTop+"px"; fall.style.setProperty("--from", (-(res.y + this.height(sh))*step)+"px");
    const fallMs = Math.min(240, 90 + res.y*18); fall.style.animationDuration = fallMs+"ms"; this.board.appendChild(fall);
    this.cells.forEach(c=>c.classList.remove("ghost","clearing"));
    this.paintQueue(); this.hud(); UL.save();
    setTimeout(()=>{
      fall.remove(); UL.sfx("place"); if(navigator.vibrate){ try{ navigator.vibrate(12); }catch(e){} }
      if(!res.lines){ this.paintBoard(); res.placed.forEach(i=>{ const c = this.cells[i]; c.classList.remove("bk-land"); void c.offsetWidth; c.classList.add("bk-land"); });
        setTimeout(()=>this.checkEnd(), 60); return; }
      // show the full rows as they were, flash them white, burst each square in its own colour, then clear
      const full = prev.slice(); res.placed.forEach(i=>full[i] = sh.fam+1);
      this.cells.forEach((c, i)=>{ const v = full[i]; c.className = "bk-cell"+(v ? " on f"+(v-1) : ""); });
      const rowCells = res.rows.flatMap(r=>[...Array(n).keys()].map(c=>r*n+c));
      rowCells.forEach(i=>this.cells[i].classList.add("bk-gone"));
      rowCells.forEach((i, k)=>{ if(k % 2 === 0) UL.burst(this.cells[i], [col(full[i]-1), "#FFFFFF", col(full[i]-1)], 5); });
      const mid = this.cells[res.rows[0]*n + Math.floor(n/2)];
      UL.floatText(mid, "+"+res.points);
      const big = res.lines >= 2 || res.streak >= 2 || res.empty;
      if(res.empty){ UL.shout("Board clear!", true); UL.burst(this.board, [col(0),col(1),col(2),col(3),col(4)], 60); }
      else if(res.lines >= 4) UL.shout("Mega!", true);
      else if(res.lines === 3) UL.shout("Triple!", true);
      else if(res.lines === 2) UL.shout("Double!");
      else if(res.streak >= 2) UL.shout("Combo ×"+res.streak);
      if(big){ UL.sfx("combo", res.lines + res.streak); UL.quake(res.lines >= 3 || res.empty ? 7 : 4); } else UL.sfx("clear");
      const tier = (res.streak >= 5 || res.lines >= 4 || res.empty) ? 4 : res.lines >= 3 ? 3 : res.lines === 2 ? 2 : 1;
      if(!big) UL.praise(mid, tier); else if(tier >= 3) setTimeout(()=>UL.praise(mid, tier), 500);
      setTimeout(()=>{ this.paintBoard(); this.cells.forEach(c=>c.classList.remove("bk-gone")); this.checkEnd(); }, 300);
    }, fallMs);
    return true;
  },
  checkEnd(){
    const s = this.st; if(this.ending) return;
    if(s.limit && s.placed >= s.limit) return this.finish("30 shapes placed");
    if(!this.canPlay(s)) return this.finish("No room for the next shape");
    if(!this.dropsAnywhere(s.board, s.n, BK_BYKEY[s.queue[0]]) && !s.toldTurn){ s.toldTurn = 1; UL.toast("This shape only fits turned. Tap Rotate."); }
  },
  finish(why){
    if(this.ending) return; this.ending = true;
    const s = this.st, sc = UL.cur.score, best = this.best(), pb = sc > best;
    if(pb){ UL.setKv("best_"+this.lvl.id, sc); UL.milestone(this.board, "New best!"); }
    this.hud();
    setTimeout(()=>UL.end({won:true, title: pb ? "New best" : "Well played", line: why+" · "+s.lines+" row"+(s.lines===1?"":"s")+" cleared"}), 450);
  },
  onPause(){ this.aim = null; this.pid = null; if(this.board) this.paintAim(); },
  onPro(){ if(this.tray) this.paintQueue(); }
};
