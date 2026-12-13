/* Ad Free Switches. Run: node tests/t_switches.js */
const { chromium } = require('playwright');
const path = require('path');
const ok=(n,c,x)=>console.log((c?"PASS":"FAIL")+"  "+n+(x?"  "+x:""));
const F='file://'+path.resolve(__dirname,'../out/switches.html');
const FREE=()=>{ localStorage.setItem("ul_profile",JSON.stringify({name:"Blue Tokai",created:1})); localStorage.setItem("ul_switches_tut","true"); };
const PRO=()=>{ localStorage.setItem("ul_profile",JSON.stringify({name:"Blue Tokai",created:1})); localStorage.setItem("ul_switches_tut","true"); localStorage.setItem("ul_pro","true"); };
(async () => {
  const b = await chromium.launch(); const errs=[], ext=[];
  const guard = async c => c.route('**', r=>{ const u=r.request().url(); if(!u.startsWith('file:')&&!u.startsWith('data:')){ext.push(u);return r.abort();} r.continue(); });
  const open = async (init, vp) => { const c = await b.newContext({viewport:vp||{width:412,height:860}, offline:true}); await guard(c); if(init) await c.addInitScript(init);
    const p = await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept()); await p.goto(F); await p.waitForTimeout(400);
    if(init) await p.evaluate(()=>document.querySelectorAll('.veil.show').forEach(v=>v.classList.remove('show'))); return {c, p}; };
  /* a real finger tap on cell i */
  const tap = async (p, i) => { const r = await p.evaluate(i=>GAME.cells[i].getBoundingClientRect().toJSON(), i); await p.mouse.click(r.x+r.width/2, r.y+r.height/2); };
  const solution = p => p.evaluate(()=>{ const s=GAME.st, x=GAME.solve(s.g, s.n, s.k), out=[]; x.forEach((v,i)=>{ for(let k=0;k<v;k++) out.push(i); }); return out; });

  // ---- first run ----
  const ctx = await b.newContext({viewport:{width:412,height:860}, offline:true}); await guard(ctx);
  const p = await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept()); await p.goto(F); await p.waitForTimeout(500);
  ok("first run shows the name picker", await p.evaluate(()=>document.getElementById('nameVeil').classList.contains('show')));
  await p.click('#nameChips .chip'); await p.click('#nameSave');
  ok("then the tutorial", await p.evaluate(()=>document.getElementById('tutVeil').classList.contains('show')), await p.evaluate(()=>document.getElementById('tutStep').textContent));
  for(let i=0;i<6;i++) await p.click('#tutNext').catch(()=>{});
  ok("then the level picker: Small and Medium open, Large and Three-state locked", await p.evaluate(()=>{ const r=[...document.querySelectorAll('#lvlList .lvl')], l=r.filter(x=>x.classList.contains('locked'));
    return l.length===2 && l.every(x=>/Large|Three/.test(x.textContent)) && r.some(x=>/Small/.test(x.textContent) && !x.classList.contains('locked')); }));
  await p.evaluate(()=>[...document.querySelectorAll('#lvlList .lvl')].find(x=>x.textContent.includes('Large')).click());
  ok("a Pro level opens the paywall, not the game", await p.evaluate(()=>document.getElementById('proVeil').classList.contains('show') && UL.cur===null));
  await p.click('#proClose');
  await p.evaluate(()=>{ UL.newGame(); [...document.querySelectorAll('#lvlList .lvl')].find(x=>x.textContent.includes('Small')).click(); });
  await p.waitForTimeout(300);
  ok("Small starts a 3×3 board with some lights on", await p.evaluate(()=>GAME.cells.length===9 && GAME.lit(GAME.st.g)>0 && document.querySelectorAll('.sw-cell.on').length===GAME.lit(GAME.st.g)));

  // ---- a tap flips the cell and its four neighbours ----
  { await p.evaluate(()=>UL.start("medium",{seed:21})); const before = await p.evaluate(()=>GAME.st.g.slice());
    await tap(p, 12); await p.waitForTimeout(150);
    const r = await p.evaluate(b=>{ const g=GAME.st.g, changed=g.map((v,i)=>v!==b[i]?i:-1).filter(i=>i>=0); return {changed, taps:GAME.st.taps, dom:GAME.cells.every((c,i)=>c.classList.contains('on')===(g[i]>0))}; }, before);
    ok("a tap in the middle flips exactly it and its four neighbours, and the screen matches", JSON.stringify(r.changed)===JSON.stringify([7,11,12,13,17]) && r.taps===1 && r.dom, JSON.stringify(r.changed));
    const corner = await p.evaluate(()=>{ const b=GAME.st.g.slice(); GAME.tap(0); return GAME.st.g.map((v,i)=>v!==b[i]?i:-1).filter(i=>i>=0); });
    ok("a corner tap flips three", JSON.stringify(corner)===JSON.stringify([0,1,5]));
    ok("tapping the same light twice puts the board back", await p.evaluate(()=>{ const b=JSON.stringify(GAME.st.g); GAME.tap(6); GAME.tap(6); return JSON.stringify(GAME.st.g)===b; }));
  }

  // ---- undo ----
  { const u = await p.evaluate(()=>{ UL.start("medium",{seed:22}); const s=GAME.st, b0=JSON.stringify(s.g); const seq=[3,8,14,20,1,9,16,23,4,10,18,2];
      for(const i of seq){ if(!GAME.lit(s.g)) break; GAME.tap(i); } const t=s.taps; for(let k=0;k<seq.length;k++) GAME.undoMove();
      return {back:JSON.stringify(s.g)===b0, taps:s.taps, t, wall:document.getElementById('proVeil').classList.contains('show')}; });
    ok("undo is free and unlimited: 12 undos take the board back exactly, no paywall", u.back && !u.wall);
    ok("undone taps still count (par can't be beaten by undoing)", u.taps===u.t && u.t===12);
  }

  // ---- hints ----
  { const h = await p.evaluate(()=>{ UL.start("medium",{seed:23}); const s=GAME.st, out=[];
      for(let k=0;k<2;k++){ const need=GAME.cost(GAME.solve(s.g,s.n,s.k)); GAME.hint(); const i=GAME.hinted; const g=s.g.slice(); GAME.tapOn(g,i,s.n,s.k);
        out.push(i!=null && GAME.cells[i].classList.contains('sw-hint') && GAME.cost(GAME.solve(g,s.n,s.k))===need-1); GAME.tap(i); }
      GAME.hint(); return {good:out.every(Boolean), used:s.hints, wall:document.getElementById('proVeil').classList.contains('show'), label:GAME.hintBtn.textContent}; });
    ok("a hint lights up a tap that is part of a shortest way to finish", h.good);
    ok("two free hints, the third opens the paywall", h.used===2 && h.wall, h.label.trim());
    await p.click('#proClose'); await p.click('#resumeBtn').catch(()=>{});
  }

  // ---- restart and Daily ----
  { const d1 = await p.evaluate(()=>{ UL.start("medium",{seed:24}); GAME.tap(5); UL.cur.sec=0; UL.restart(); return JSON.stringify(GAME.st.g)+GAME.st.taps; });
    const d2 = await p.evaluate(()=>{ UL.restart(); return JSON.stringify(GAME.st.g)+GAME.st.taps; });
    ok("restart replays the identical starting board", d1===d2 && d1.endsWith("0"));
    const daily = pg => pg.evaluate(()=>{ UL.start(GAME.daily,{daily:UL.dailyNum()}); return JSON.stringify([GAME.st.g, GAME.st.par, GAME.st.n]); });
    const a = await daily(p); const o = await open(FREE); const bb = await daily(o.p); await o.c.close();
    ok("the Daily is identical on two devices (a 5×5)", a===bb && JSON.parse(a)[2]===5);
  }

  // ---- save and reload ----
  { await p.evaluate(()=>{ UL.start("small",{seed:25}); GAME.tap(0); GAME.hint(); UL.cur.sec=17; UL.setScore(0); UL.save(); });
    const snap = await p.evaluate(()=>JSON.stringify(GAME.serialize())); const mark=String(Math.random()); await p.evaluate(m=>localStorage.setItem("ul_probe",m), mark);
    await p.waitForTimeout(300); await p.reload(); await p.waitForTimeout(600);
    if(!await p.evaluate(m=>localStorage.getItem("ul_probe")===m, mark)) console.log("      (the test browser dropped its storage on that reload; the restore check below will fail for that reason)");
    const back = await p.evaluate(()=>({st:JSON.stringify(GAME.serialize()), sec:UL.cur.sec, paused:UL.cur.paused}));
    ok("reload restores the exact board, taps, hints and time (the clock may have ticked once), paused", snap===back.st && (back.sec===17 || back.sec===18) && back.paused, back.sec+"s");
    ok("restored lights are drawn as they were", await p.evaluate(()=>GAME.cells.every((c,i)=>c.classList.contains('on')===(GAME.st.g[i]>0))));
    await p.click('#resumeBtn');
  }

  // ---- the pause screen sits above the board ----
  { await p.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); document.dispatchEvent(new Event('visibilitychange')); });
    ok("pause: the pause screen covers the whole board, nothing shows through", await p.evaluate(()=>{ const v=document.getElementById('pauseVeil'), R=document.getElementById('stage').getBoundingClientRect();
      for(let x=R.left+4;x<R.right;x+=12) for(let y=R.top+4;y<R.bottom;y+=12){ const e=document.elementFromPoint(x,y); if(e && !v.contains(e)) return false; } return v.classList.contains('show'); }));
    ok("a paused board ignores taps", await p.evaluate(()=>{ const b=JSON.stringify(GAME.st.g); GAME.tap(4); return JSON.stringify(GAME.st.g)===b; }));
    await p.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}); }); await p.click('#resumeBtn');
  }

  // ---- a full win by real taps, at par ----
  { await p.evaluate(()=>{ UL.start("medium",{seed:26}); UL.cur.sec=40; });
    const sol = await solution(p); const par = await p.evaluate(()=>GAME.st.par);
    for(const i of sol) await tap(p, i);
    await p.waitForTimeout(1900);
    const w = await p.evaluate(()=>({over:UL.cur.over, veil:document.getElementById('endVeil').classList.contains('show'), title:document.getElementById('endTitle').textContent,
      detail:document.getElementById('endDetail').textContent, score:UL.cur.score, sec:UL.cur.sec, recs:UL.kv("records",[]), share:UL.cur.shareTxt}));
    ok("tapping a shortest solution turns every light off", sol.length===par && w.over);
    ok("the win card shows; the line gives taps and par", w.veil && w.title==="All dark" && w.detail.includes(par+" taps (par "+par+")"), w.detail);
    ok("score at par = 200 + seconds under 90 (to the second)", Math.abs(w.score-(200+Math.max(0,90-w.sec)))<=1, w.score+" at "+w.sec+"s");
    ok("the win is recorded", w.recs.length===1 && w.recs[0].w===1 && w.recs[0].sc===w.score);
    console.log("      share text: "+String(w.share).replace(/\n/g," / "));
    await p.click('#endClose').catch(()=>{}); await p.click('#tabTrends'); await p.waitForTimeout(200);
    ok("Trends shows the record", await p.evaluate(()=>!!document.querySelector('.rank-card .rating')));
    await p.click('#tabPlay').catch(()=>{});
  }
  // over par: fewer points, never below 10
  { const s = await p.evaluate(()=>{ UL.start("small",{seed:27}); UL.cur.sec=500; const st=GAME.st, x=GAME.solve(st.g,st.n,st.k); GAME.tap(0); GAME.tap(0);
      x.forEach((v,i)=>{ for(let k=0;k<v;k++) GAME.tap(i); }); return {taps:st.taps, par:st.par, score:UL.cur.score}; });
    ok("two taps over par cost 20 points; slow play earns no time bonus", s.taps===s.par+2 && s.score===Math.max(10,100-20), s.taps+" taps, par "+s.par+", score "+s.score);
    await p.waitForTimeout(700); await p.click('#endClose').catch(()=>{});
  }
  // there is no losing in Switches: a game left unfinished records nothing
  ok("no way to lose: starting a new game mid-puzzle records nothing", await p.evaluate(()=>{ const n=UL.kv("records",[]).length; UL.start("medium",{seed:28}); GAME.tap(3); UL.start("small",{seed:29}); return UL.kv("records",[]).length===n; }));

  // ---- leaving in the half second between the last tap and the result ----
  { const n0 = await p.evaluate(()=>{ UL.start("small",{seed:30}); return UL.kv("records",[]).length; });
    const sol = await solution(p); await p.evaluate(sol=>{ sol.forEach(i=>GAME.tap(i)); }, sol);
    const mark=String(Math.random()); await p.evaluate(m=>localStorage.setItem("ul_probe",m), mark); await p.reload();
    for(let i=0;i<60;i++){ if(await p.evaluate(()=>!!(window.UL && UL.cur && UL.cur.over))) break; await p.waitForTimeout(50); }
    const kept = await p.evaluate(m=>localStorage.getItem("ul_probe")===m, mark);
    if(!kept) console.log("      (the test browser dropped its storage on that reload; this check is skipped)");
    else { await p.waitForTimeout(1400); ok("left right after the last tap: on return the win is recorded once and shown", await p.evaluate(n0=>UL.cur.over && UL.kv("records",[]).length===n0+1 && document.getElementById('endVeil').classList.contains('show'), n0)); }
    await p.click('#endClose').catch(()=>{});
  }

  // ---- Pro ----
  { const o = await open(PRO);
    ok("with Pro, Large deals a 7×7", await o.p.evaluate(()=>{ UL.start("large",{seed:31}); return GAME.cells.length===49 && GAME.st.par>=8; }));
    ok("with Pro, Three-state has dim and bright lights, and three taps put a light back", await o.p.evaluate(()=>{ UL.start("tri",{seed:32}); const s=GAME.st, b=JSON.stringify(s.g);
      const kinds=new Set(s.g); GAME.tap(7); GAME.tap(7); const two=JSON.stringify(s.g)!==b; GAME.tap(7); return kinds.has(1)&&kinds.has(2) && two && JSON.stringify(s.g)===b &&
        document.querySelectorAll('.sw-cell.dim').length===s.g.filter(v=>v===1).length; }));
    ok("with Pro, hints are unlimited", await o.p.evaluate(()=>{ UL.start("large",{seed:33}); for(let k=0;k<6;k++){ GAME.hint(); GAME.tap(GAME.hinted); } return GAME.st.hints===6 && !document.getElementById('proVeil').classList.contains('show') && /∞/.test(GAME.hintBtn.textContent); }));
    const t = await o.p.evaluate(async()=>{ UL.start("tri",{seed:34}); UL.cur.sec=10; const s=GAME.st, x=GAME.solve(s.g,s.n,s.k); x.forEach((v,i)=>{ for(let k=0;k<v;k++) GAME.tap(i); });
      await new Promise(r=>setTimeout(r,900)); return {over:UL.cur.over, taps:s.taps, par:s.par, score:UL.cur.score, praise:[...document.querySelectorAll('.praise')].map(e=>e.textContent).join("|")}; });
    ok("with Pro, a three-state game won at par without hints scores 300 + time and earns top praise", t.over && t.taps===t.par && t.score===300+140 && t.praise.length>0, t.praise);
    await o.c.close(); }

  // ---- the logic over many seeded puzzles ----
  const logic = await p.evaluate(()=>{ const out={}, bad=[];
    for(const L of GAME.levels){ let parSum=0, ms=0;
      for(let k=0;k<500;k++){ UL.rng.s=1000+k*7919; const t0=performance.now(); const m=GAME.make(L); ms=Math.max(ms, performance.now()-t0);
        if(m.g.length!==L.n*L.n || m.g.some(v=>v<0||v>=L.k)) { bad.push(L.id+": board values"); continue; }
        if(!GAME.lit(m.g)) bad.push(L.id+": already dark");
        if(m.par<Math.max(3,L.min)) bad.push(L.id+": par below minimum");
        const x=GAME.solve(m.g,L.n,L.k), g=m.g.slice(); x.forEach((v,i)=>{ for(let j=0;j<v;j++) GAME.tapOn(g,i,L.n,L.k); });
        if(GAME.lit(g)) bad.push(L.id+": the solution does not clear the board");
        if(GAME.cost(x)!==m.par) bad.push(L.id+": par is not the solution length");
        parSum+=m.par; }
      out[L.id]="par avg "+(parSum/500).toFixed(1)+", slowest "+ms.toFixed(1)+"ms"; }
    // brute force on every 3×3 board (two-state: 512 boards; three-state: 19683 boards): the solver's count is the true minimum
    for(const k of [2,3]){ const N=9, combos=Math.pow(k,N), best=new Map();
      for(let m=0;m<combos;m++){ const x=[]; let t=m; for(let i=0;i<N;i++){ x.push(t%k); t=Math.floor(t/k); } const g=new Array(N).fill(0); x.forEach((v,i)=>{ for(let j=0;j<v;j++) GAME.tapOn(g,i,3,k); });
        const key=g.map(v=>(k-v)%k).join(""), c=GAME.cost(x);  /* x clears the opposite of the board it would make */ if(!best.has(key) || best.get(key)>c) best.set(key,c); }
      let wrong=0; for(const [key,c] of best){ const g=key.split("").map(Number); const x=GAME.solve(g,3,k); if(!x || GAME.cost(x)!==c) wrong++; }
      out["brute"+k]=best.size+" boards, "+wrong+" wrong"; if(wrong) bad.push("3×3 k="+k+": solver not minimal on "+wrong); }
    return {out, bad:[...new Set(bad)]}; });
  ok("500 seeded puzzles per level: lit, solvable, par = the solver's tap count, solution clears the board", logic.bad.length===0, logic.bad.join(", ")||JSON.stringify(logic.out));
  ok("on every possible 3×3 board (two- and three-state) the solver finds the true fewest taps", !logic.bad.some(x=>x.startsWith("3×3")), logic.out.brute2+"; "+logic.out.brute3);

  // ---- fits a small phone ----
  { const o = await open(PRO, {width:360,height:640});
    for(const id of ["small","medium","large","tri"]){
      const f = await o.p.evaluate(id=>{ UL.start(id,{seed:40}); const st=document.getElementById('stage').getBoundingClientRect(), cs=GAME.cells.map(c=>c.getBoundingClientRect());
        return {out:cs.filter(r=>r.left<st.left-1||r.right>st.right+1||r.top<st.top-1||r.bottom>st.bottom+1).length, min:Math.round(Math.min(...cs.map(r=>r.width))),
          scroll:document.documentElement.scrollHeight>innerHeight+1, wide:document.documentElement.scrollWidth>innerWidth}; }, id);
      ok("360×640, "+id+": board inside the stage, no scrolling, lights at least 36px", f.out===0 && !f.scroll && !f.wide && f.min>=36, "lights "+f.min+"px"); }
    await o.c.close(); }

  ok("nothing fetched from the network", ext.length===0, ext.join(","));
  ok("no page errors", errs.length===0, errs.join(" | "));
  await b.close();
})();
