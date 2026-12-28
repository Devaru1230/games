/* Ad Free Block Jam. Run: node tests/t_jam.js */
const { chromium } = require('playwright');
const path = require('path');
const ok=(n,c,x)=>console.log((c?"PASS":"FAIL")+"  "+n+(x?"  "+x:""));
const F='file://'+path.resolve(__dirname,'../out/jam.html');
const FREE=()=>{ localStorage.setItem("ul_profile",JSON.stringify({name:"Blue Tokai",created:1})); localStorage.setItem("ul_jam_tut","true"); };
const PRO=()=>{ localStorage.setItem("ul_profile",JSON.stringify({name:"Blue Tokai",created:1})); localStorage.setItem("ul_jam_tut","true"); localStorage.setItem("ul_pro","true"); };
(async () => {
  const b = await chromium.launch(); const errs=[], ext=[];
  const guard = async c => c.route('**', r=>{ const u=r.request().url(); if(!u.startsWith('file:')&&!u.startsWith('data:')){ext.push(u);return r.abort();} r.continue(); });
  const open = async (init, vp) => { const c = await b.newContext({viewport:vp||{width:412,height:860}, offline:true}); await guard(c); if(init) await c.addInitScript(init);
    const p = await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept()); await p.goto(F); await p.waitForTimeout(400);
    if(init) await p.evaluate(()=>document.querySelectorAll('.veil.show').forEach(v=>v.classList.remove('show'))); return {c, p}; };
  /* screen points for a real finger drag of block bi to spot `to` ([r,c]) or out through a gate (to = null) */
  const route = (p, bi, to) => p.evaluate(([bi, to])=>{
    const s=GAME.st, R=GAME.reach(s, s.pos, bi), B=s.blocks[bi], cs=GAME.cs, box=GAME.board.getBoundingClientRect();
    let target=to, d=-1; if(!to){ const e=R.exits[0]; target=[e.r,e.c]; d=e.d; }
    const cells=[]; let k=target[0]*16+target[1]; while(k!=null){ const r=Math.floor(k/16), c=k%16; cells.unshift([r,c]); const pr=R.from.get(k); k=pr?pr[0]*16+pr[1]:null; }
    const pt=(r,c)=>{ const [x,y]=GAME.xy([r,c]); return [box.left+x+cs*0.5, box.top+y+cs*0.5]; };
    const pts=cells.map(([r,c])=>pt(r,c));
    if(d>=0){ const [x,y]=pts[pts.length-1], dr=GAME.DIRS[d][0], dc=GAME.DIRS[d][1]; pts.push([x+dc*cs*0.6, y+dr*cs*0.6]); pts.push([x+dc*cs*0.9, y+dr*cs*0.9]); }
    return pts; }, [bi, to]);
  const drag = async (p, bi, to) => { const pts = await route(p, bi, to); await p.mouse.move(pts[0][0], pts[0][1]); await p.mouse.down();
    for(const [x,y] of pts.slice(1)){ await p.mouse.move(x, y, {steps:3}); } await p.mouse.up(); await p.waitForTimeout(60); };
  const playSolution = async p => { const sol = await p.evaluate(()=>GAME.solve(GAME.st, GAME.st.pos).path);
    for(const [bi, to] of sol) await drag(p, bi, to); return sol.length; };

  // ---- first run ----
  const ctx = await b.newContext({viewport:{width:412,height:860}, offline:true}); await guard(ctx);
  const p = await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept()); await p.goto(F); await p.waitForTimeout(500);
  ok("first run shows the name picker", await p.evaluate(()=>document.getElementById('nameVeil').classList.contains('show')));
  await p.click('#nameChips .chip'); await p.click('#nameSave');
  ok("then the tutorial", await p.evaluate(()=>document.getElementById('tutVeil').classList.contains('show')), await p.evaluate(()=>document.getElementById('tutStep').textContent));
  for(let i=0;i<6;i++) await p.click('#tutNext').catch(()=>{});
  ok("then the level picker: Small, Medium, Large open, Huge locked", await p.evaluate(()=>{ const r=[...document.querySelectorAll('#lvlList .lvl')], l=r.filter(x=>x.classList.contains('locked'));
    return l.length===1 && /Huge/.test(l[0].textContent) && ["Small","Medium","Large"].every(n=>r.some(x=>x.textContent.includes(n) && !x.classList.contains('locked'))); }));
  await p.evaluate(()=>[...document.querySelectorAll('#lvlList .lvl')].find(x=>x.textContent.includes('Huge')).click());
  ok("a Pro level opens the paywall, not the game", await p.evaluate(()=>document.getElementById('proVeil').classList.contains('show') && UL.cur===null));
  await p.click('#proClose');
  await p.evaluate(()=>{ UL.newGame(); [...document.querySelectorAll('#lvlList .lvl')].find(x=>x.textContent.includes('Small')).click(); });
  await p.waitForTimeout(300);
  ok("Small starts a 5×5 box with 5 or 6 blocks and a gate for every colour", await p.evaluate(()=>{ const s=GAME.st; const cols=new Set(s.blocks.map(B=>B.col));
    return s.n===5 && s.blocks.length>=5 && s.blocks.length<=6 && [...cols].every(c=>s.gates.some(G=>G.col===c)) && document.querySelectorAll('.bj-block').length===s.blocks.length; }));

  // ---- dragging ----
  { await p.evaluate(()=>UL.start("medium",{seed:21}));
    const free = await p.evaluate(()=>{ const s=GAME.st; for(let i=0;i<s.blocks.length;i++){ const R=GAME.reach(s,s.pos,i); const sp=R.spots.find(q=>q[0]!==s.pos[i][0]||q[1]!==s.pos[i][1]); if(sp && !R.exits.length) return {i, sp, from:s.pos[i]}; } return null; });
    await drag(p, free.i, free.sp);
    const r = await p.evaluate(f=>{ const s=GAME.st, [x,y]=GAME.xy(s.pos[f.i]); return {pos:s.pos[f.i], moves:s.moves, undo:s.undo.length, drawn:GAME.els[f.i].style.transform.includes("translate("+x+"px, "+y+"px)")||GAME.els[f.i].style.transform.includes("translate("+x+"px,"+y+"px)")}; }, free);
    ok("a real finger drag moves a block through empty squares to where it is dropped, counted as one drag", JSON.stringify(r.pos)===JSON.stringify(free.sp) && r.moves===1 && r.undo===1 && r.drawn, JSON.stringify(r));
    const blocked = await p.evaluate(()=>{ const s=GAME.st; const g=GAME.occ(s.n,s.blocks,s.pos,-1); for(let i=0;i<s.blocks.length;i++){ if(!s.pos[i]) continue; const B=s.blocks[i];
        for(let d=0;d<4;d++){ const r=s.pos[i][0]+GAME.DIRS[d][0], c=s.pos[i][1]+GAME.DIRS[d][1]; if(!GAME.fits(i,r,c)){ const edge=d===0?s.pos[i][0]===0:d===1?s.pos[i][1]+B.w===s.n:d===2?s.pos[i][0]+B.h===s.n:s.pos[i][1]===0;
          if(edge && GAME.gateFor(s,B,d,s.pos[i][0],s.pos[i][1])>=0) continue; const before=JSON.stringify(s.pos);
          GAME.keyMove({key:["ArrowUp","ArrowRight","ArrowDown","ArrowLeft"][d], preventDefault(){}}, i); return JSON.stringify(s.pos)===before; } } } return null; });
    ok("a block can't move into a wall or another block", blocked===true);
    const ov = await p.evaluate(()=>{ const s=GAME.st, g=new Array(s.n*s.n).fill(0); let bad=0; s.pos.forEach((q,i)=>{ if(!q) return; const B=s.blocks[i]; for(let y=0;y<B.h;y++) for(let x=0;x<B.w;x++){ const r=q[0]+y, c=q[1]+x; if(r<0||c<0||r>=s.n||c>=s.n||g[r*s.n+c]++) bad++; } }); return bad; });
    ok("blocks never overlap or leave the box after dragging", ov===0);
  }

  // ---- leaving through a gate ----
  { await p.evaluate(()=>UL.start("medium",{seed:22}));
    const bi = await p.evaluate(()=>GAME.st.blocks.findIndex((B,i)=>GAME.reach(GAME.st,GAME.st.pos,i).exits.length));
    const left0 = await p.evaluate(()=>GAME.st.pos.filter(Boolean).length);
    await drag(p, bi, null); await p.waitForTimeout(300);
    const r = await p.evaluate(bi=>({gone:GAME.st.pos[bi]===null, left:GAME.st.pos.filter(Boolean).length, hidden:GAME.els[bi].style.display==="none", moves:GAME.st.moves}), bi);
    ok("dragging a block into its own colour gate sends it out (one drag)", r.gone && r.left===left0-1 && r.hidden && r.moves===1, JSON.stringify(r));
    const wrong = await p.evaluate(()=>{ // a block pushed against a gate of another colour stays in the box
      const s=GAME.st; for(let i=0;i<s.blocks.length;i++){ if(!s.pos[i]) continue; const B=s.blocks[i];
        for(const G of s.gates){ if(G.col===B.col) continue; const d=G.side; const R=GAME.reach(s,s.pos,i);
          const sp=R.spots.find(([r,c])=>{ const edge=d===0?r===0:d===1?c+B.w===s.n:d===2?r+B.h===s.n:c===0; const lo=(d%2===0)?c:r, span=(d%2===0)?B.w:B.h; return edge && G.at<=lo && lo+span<=G.at+G.len && GAME.gateFor(s,B,d,r,c)<0; });
          if(sp){ s.pos[i]=sp; GAME.place(true); GAME.keyMove({key:["ArrowUp","ArrowRight","ArrowDown","ArrowLeft"][d], preventDefault(){}}, i); return s.pos[i]!==null; } } } return "none"; });
    ok("a block pushed into a gate of a different colour does not leave", wrong===true || wrong==="none", String(wrong));
  }

  // ---- undo, start over ----
  { const u = await p.evaluate(()=>{ UL.start("large",{seed:23}); const s=GAME.st, p0=JSON.stringify(s.pos); const sol=GAME.solve(s,s.pos).path.slice(0,5);
      for(const [bi,to] of sol){ if(to){ s.undo.push([bi,s.pos[bi].slice(),s.streak]); s.pos[bi]=to; s.moves++; } else { const e=GAME.reach(s,s.pos,bi).exits[0], from=s.pos[bi].slice(); s.pos[bi]=[e.r,e.c]; GAME.leave(bi,e.d,from); } }
      const m=s.moves; for(let k=0;k<5;k++) GAME.undoMove();
      return {back:JSON.stringify(s.pos)===p0, moves:s.moves, m, shown:GAME.els.every(e=>e.style.display!=="none"), wall:document.getElementById('proVeil').classList.contains('show')}; });
    ok("undo is free and unlimited: undoing brings blocks back, even ones that left", u.back && u.shown && !u.wall);
    ok("undone drags still count (par can't be beaten by undoing)", u.moves===u.m && u.m===5);
    const so = await p.evaluate(()=>{ UL.start("medium",{seed:24}); const s=GAME.st, p0=JSON.stringify(s.pos); const bi=s.blocks.findIndex((B,i)=>GAME.reach(s,s.pos,i).exits.length);
      const e=GAME.reach(s,s.pos,bi).exits[0], from=s.pos[bi].slice(); s.pos[bi]=[e.r,e.c]; GAME.leave(bi,e.d,from); GAME.startOver(); return JSON.stringify(s.pos)===p0 && s.moves===1; });
    ok("Start over puts every block back; the drag count keeps going", so);
  }

  // ---- hints ----
  { const h = await p.evaluate(async()=>{ UL.start("large",{seed:25}); const s=GAME.st, out=[];
      for(let k=0;k<3;k++){ const before=GAME.solve(s,s.pos).par; const m0=s.moves; GAME.hint(); await new Promise(r=>setTimeout(r,700));
        const after=GAME.solve(s,s.pos); out.push(after && after.par===before-1 && s.moves===m0+1); }
      GAME.hint(); return {good:out, used:s.hints, wall:document.getElementById('proVeil').classList.contains('show'), label:GAME.hintBtn.textContent}; });
    ok("each hint makes one drag of a fewest-drags solution (one drag closer to clear)", h.good.every(Boolean), JSON.stringify(h.good));
    ok("three free hints, the fourth opens the paywall", h.used===3 && h.wall, h.label.trim());
    await p.click('#proClose'); await p.click('#resumeBtn').catch(()=>{});
  }

  // ---- restart and Daily ----
  { const d1 = await p.evaluate(()=>{ UL.start("medium",{seed:26}); GAME.keyMove({key:"ArrowUp",preventDefault(){}},0); UL.cur.sec=0; UL.restart(); return JSON.stringify([GAME.st.blocks,GAME.st.gates,GAME.st.pos])+GAME.st.moves; });
    const d2 = await p.evaluate(()=>{ UL.restart(); return JSON.stringify([GAME.st.blocks,GAME.st.gates,GAME.st.pos])+GAME.st.moves; });
    ok("restart replays the identical starting box", d1===d2 && d1.endsWith("0"));
    const daily = pg => pg.evaluate(()=>{ UL.start(GAME.daily,{daily:UL.dailyNum()}); return JSON.stringify([GAME.st.blocks, GAME.st.gates, GAME.st.pos, GAME.st.par, GAME.st.n]); });
    const a = await daily(p); const o = await open(FREE); const bb = await daily(o.p); await o.c.close();
    ok("the Daily is identical on two devices (a 6×6)", a===bb && JSON.parse(a)[4]===6);
  }

  // ---- save and reload ----
  { await p.evaluate(()=>{ UL.start("small",{seed:27}); const s=GAME.st; const bi=s.blocks.findIndex((B,i)=>GAME.reach(s,s.pos,i).exits.length);
      const e=GAME.reach(s,s.pos,bi).exits[0], from=s.pos[bi].slice(); s.pos[bi]=[e.r,e.c]; GAME.leave(bi,e.d,from); UL.cur.sec=17; UL.setScore(0); UL.save(); });
    await p.waitForTimeout(400);
    const snap = await p.evaluate(()=>JSON.stringify(GAME.serialize())); const mark=String(Math.random()); await p.evaluate(m=>localStorage.setItem("ul_probe",m), mark);
    await p.reload(); await p.waitForTimeout(600);
    if(!await p.evaluate(m=>localStorage.getItem("ul_probe")===m, mark)) console.log("      (the test browser dropped its storage on that reload; the restore check below will fail for that reason)");
    const back = await p.evaluate(()=>({st:JSON.stringify(GAME.serialize()), sec:UL.cur.sec, paused:UL.cur.paused,
      drawn:GAME.st.pos.every((q,i)=>q ? GAME.els[i].style.display!=="none" : GAME.els[i].style.display==="none")}));
    ok("reload restores the exact blocks, gates, drags and time, paused, with the gone block still gone", snap===back.st && (back.sec===17 || back.sec===18) && back.paused && back.drawn, back.sec+"s");
    await p.click('#resumeBtn');
  }

  // ---- pause ----
  { await p.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); document.dispatchEvent(new Event('visibilitychange')); });
    ok("pause: the pause screen covers the whole box", await p.evaluate(()=>{ const v=document.getElementById('pauseVeil'), R=document.getElementById('stage').getBoundingClientRect();
      for(let x=R.left+1;x<R.right;x+=6) for(let y=R.top+1;y<R.bottom;y+=6){ const e=document.elementFromPoint(x,y); if(e && !v.contains(e)) return false; } return v.classList.contains('show'); }));
    ok("a paused box ignores moves", await p.evaluate(()=>{ const b=JSON.stringify(GAME.st.pos); for(let i=0;i<GAME.st.blocks.length;i++) for(const k of ["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"]) GAME.keyMove({key:k,preventDefault(){}},i); return JSON.stringify(GAME.st.pos)===b; }));
    await p.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}); }); await p.click('#resumeBtn');
  }

  // ---- a full win by real finger drags, at par ----
  { await p.evaluate(()=>{ UL.start("medium",{seed:28}); UL.cur.sec=30; });
    const par = await p.evaluate(()=>GAME.st.par); const n = await playSolution(p);
    await p.waitForTimeout(2400);
    const w = await p.evaluate(()=>({over:UL.cur.over, veil:document.getElementById('endVeil').classList.contains('show'), title:document.getElementById('endTitle').textContent,
      detail:document.getElementById('endDetail').textContent, score:UL.cur.score, sec:UL.cur.sec, best:GAME.st.best, moves:GAME.st.moves, recs:UL.kv("records",[]), share:UL.cur.shareTxt}));
    ok("playing the solution by finger clears the box in exactly par drags", n===par && w.over && w.moves===par, w.moves+"/"+par);
    ok("the win card shows; the line gives drags and par", w.veil && w.title==="Box cleared" && w.detail.includes(par+" drags (par "+par+")"), w.title+" / "+w.detail+" / veil "+w.veil);
    ok("score at par = 170 + seconds under 90 + 10 per streak step", Math.abs(w.score-(170+Math.max(0,90-w.sec)+10*Math.max(0,w.best-1)))<=1, w.score+" at "+w.sec+"s, best streak "+w.best);
    ok("the win is recorded", w.recs.length===1 && w.recs[0].w===1 && w.recs[0].sc===w.score);
    console.log("      share text: "+String(w.share).replace(/\n/g," / "));
    await p.click('#endClose').catch(()=>{}); await p.click('#tabTrends'); await p.waitForTimeout(200);
    ok("Trends shows the record", await p.evaluate(()=>!!document.querySelector('.rank-card .rating')));
    await p.click('#tabPlay').catch(()=>{});
  }
  ok("no way to lose: starting a new game mid-puzzle records nothing", await p.evaluate(()=>{ const n=UL.kv("records",[]).length; UL.start("medium",{seed:29}); GAME.keyMove({key:"ArrowUp",preventDefault(){}},0); UL.start("small",{seed:30}); return UL.kv("records",[]).length===n; }));
  // over par and hints: fewer points, never below 10
  { const s = await p.evaluate(async()=>{ UL.start("small",{seed:31}); UL.cur.sec=500; const st=GAME.st;
      for(let k=0;k<4;k++){ const i=st.pos.findIndex((q,j)=>q && GAME.reach(st,st.pos,j).spots.length>1 && !GAME.reach(st,st.pos,j).exits.length); if(i<0) break; const R=GAME.reach(st,st.pos,i); st.undo.push([i,st.pos[i].slice(),0]); st.pos[i]=R.spots[1]; st.moves++; }
      GAME.hint(); await new Promise(r=>setTimeout(r,700));
      for(const [bi,to] of GAME.solve(st,st.pos).path){ if(to){ st.pos[bi]=to; st.moves++; } else { const e=GAME.reach(st,st.pos,bi).exits[0], from=st.pos[bi].slice(); st.pos[bi]=[e.r,e.c]; GAME.leave(bi,e.d,from,true); } }
      return {moves:st.moves, par:st.par, hints:st.hints, best:st.best, score:UL.cur.score}; });
    ok("extra drags cost 6 each, a hint costs 25; slow play earns no time bonus", s.score===Math.max(10, 100-6*Math.max(0,s.moves-s.par)-25*s.hints+10*Math.max(0,s.best-1)), JSON.stringify(s));
    await p.waitForTimeout(800); await p.click('#endClose').catch(()=>{});
  }

  // ---- Pro ----
  { const o = await open(PRO);
    ok("with Pro, Huge deals an 8×8 with 11 or 12 blocks", await o.p.evaluate(()=>{ UL.start("huge",{seed:32}); return GAME.st.n===8 && GAME.st.blocks.length>=11; }));
    ok("with Pro, hints are unlimited", await o.p.evaluate(async()=>{ UL.start("huge",{seed:33}); for(let k=0;k<5;k++){ GAME.hint(); await new Promise(r=>setTimeout(r,650)); } return GAME.st.hints===5 && !document.getElementById('proVeil').classList.contains('show') && /∞/.test(GAME.hintBtn.textContent); }));
    const t = await o.p.evaluate(async()=>{ UL.start("huge",{seed:34}); UL.cur.sec=10; const s=GAME.st;
      for(const [bi,to] of GAME.solve(s,s.pos).path){ if(to){ s.undo.push([bi,s.pos[bi].slice(),s.streak]); s.pos[bi]=to; s.moves++; s.streak=0; } else { const e=GAME.reach(s,s.pos,bi).exits[0], from=s.pos[bi].slice(); s.pos[bi]=[e.r,e.c]; GAME.leave(bi,e.d,from); } }
      await new Promise(r=>setTimeout(r,900)); return {over:UL.cur.over, moves:s.moves, par:s.par, praise:[...document.querySelectorAll('.praise')].map(e=>e.textContent).join("|")}; });
    ok("with Pro, a Huge box cleared at par with no hints earns praise", t.over && t.moves===t.par && t.praise.length>0, t.praise);
    await o.c.close(); }

  // ---- the logic over many seeded puzzles ----
  const logic = await p.evaluate(()=>{ const out={}, bad=[];
    for(const L of GAME.levels){ let parSum=0, ms=0, asides=[0,0,0,0];
      for(let k=0;k<250;k++){ UL.rng.s=1000+k*7919; const t0=performance.now(); const m=GAME.make(L); ms=Math.max(ms, performance.now()-t0);
        const n=L.n, s={n, blocks:m.blocks, gates:m.gates}, g=new Array(n*n).fill(0);
        m.pos.forEach((q,i)=>{ const B=m.blocks[i]; for(let y=0;y<B.h;y++) for(let x=0;x<B.w;x++){ const r=q[0]+y, c=q[1]+x; if(r<0||c<0||r>=n||c>=n) bad.push(L.id+": a block outside"); else if(g[r*n+c]++) bad.push(L.id+": overlap"); } });
        if(m.blocks.length<L.k[0] || m.blocks.length>L.k[1]) bad.push(L.id+": block count");
        if(new Set(m.gates.map(G=>G.col)).size!==m.gates.length || [...new Set(m.blocks.map(B=>B.col))].some(c=>!m.gates.some(G=>G.col===c))) bad.push(L.id+": gates");
        for(const side of [0,1,2,3]){ const gs=m.gates.filter(G=>G.side===side).sort((a,b)=>a.at-b.at); for(let i=1;i<gs.length;i++) if(gs[i].at<gs[i-1].at+gs[i-1].len+1) bad.push(L.id+": gates touching"); if(gs.some(G=>G.at<0||G.at+G.len>n)) bad.push(L.id+": gate outside"); }
        // replay the solution move by move with only legal drags, and check it clears the box in par
        const sol=GAME.solve(s, m.pos); if(!sol){ bad.push(L.id+": unsolvable"); continue; }
        if(sol.par!==m.par) bad.push(L.id+": par mismatch");
        const pos=m.pos.map(q=>q.slice());
        for(const [bi,to] of sol.path){ const R=GAME.reach(s,pos,bi); if(to){ if(!R.spots.some(q=>q[0]===to[0]&&q[1]===to[1])) bad.push(L.id+": illegal move"); pos[bi]=to; } else { if(!R.exits.length) bad.push(L.id+": illegal exit"); pos[bi]=null; } }
        if(pos.some(Boolean)) bad.push(L.id+": solution leaves blocks");
        if(sol.par < m.blocks.length) bad.push(L.id+": par below block count");
        if(sol.aside<L.aside[0] || sol.aside>L.aside[1]) bad.push(L.id+": too easy or too hard");
        asides[sol.aside]++; parSum+=m.par; }
      out[L.id]="par avg "+(parSum/250).toFixed(1)+", moved aside "+asides.join("/")+", slowest "+ms.toFixed(0)+"ms"; }
    return {out, bad:[...new Set(bad)]}; });
  ok("250 seeded boxes per level: every box needs blocks moved aside first (1-2 small, 2-3 bigger), no overlaps, one gate per colour, solvable, the solution is legal and clears it in par", logic.bad.length===0, logic.bad.join(", ")||JSON.stringify(logic.out));

  // ---- fits a small phone ----
  { const o = await open(PRO, {width:360,height:640});
    for(const id of ["small","medium","large","huge"]){
      const f = await o.p.evaluate(id=>{ UL.start(id,{seed:40}); const st=document.getElementById('stage').getBoundingClientRect(), box=GAME.board.getBoundingClientRect(), bs=GAME.els.map(c=>c.getBoundingClientRect());
        const sb=document.querySelector('.statusbar').getBoundingClientRect();
        return {out:(box.left<st.left-1||box.right>st.right+1||box.top<st.top-1||box.bottom>st.bottom+1), cell:GAME.cs, min:Math.round(Math.min(...bs.map(r=>Math.min(r.width,r.height)))),
          scroll:document.documentElement.scrollHeight>innerHeight+1, wide:document.documentElement.scrollWidth>innerWidth, row:Math.round(sb.height)}; }, id);
      ok("360×640, "+id+": box inside the stage, no scrolling, squares at least 36px, status on one row", !f.out && !f.scroll && !f.wide && f.cell>=36 && f.row<=34, "squares "+f.cell+"px, smallest block "+f.min+"px, status "+f.row+"px"); }
    await o.c.close(); }

  ok("nothing fetched from the network", ext.length===0, ext.join(","));
  ok("no page errors", errs.length===0, errs.join(" | "));
  await b.close();
})();
