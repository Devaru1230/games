/* Ad Free Pipes. Run: node tests/t_pipes.js */
const { chromium } = require('playwright');
const path = require('path');
const ok=(n,c,x)=>console.log((c?"PASS":"FAIL")+"  "+n+(x?"  "+x:""));
const F='file://'+path.resolve(__dirname,'../out/pipes.html');
const FREE=()=>{ localStorage.setItem("ul_profile",JSON.stringify({name:"Blue Tokai",created:1})); localStorage.setItem("ul_pipes_tut","true"); };
const PRO=()=>{ localStorage.setItem("ul_profile",JSON.stringify({name:"Blue Tokai",created:1})); localStorage.setItem("ul_pipes_tut","true"); localStorage.setItem("ul_pro","true"); };
(async () => {
  const b = await chromium.launch(); const errs=[], ext=[];
  const guard = async c => c.route('**', r=>{ const u=r.request().url(); if(!u.startsWith('file:')&&!u.startsWith('data:')){ext.push(u);return r.abort();} r.continue(); });
  const open = async (init, vp) => { const c = await b.newContext({viewport:vp||{width:412,height:860}, offline:true}); await guard(c); if(init) await c.addInitScript(init);
    const p = await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept()); await p.goto(F); await p.waitForTimeout(400);
    if(init) await p.evaluate(()=>document.querySelectorAll('.veil.show').forEach(v=>v.classList.remove('show'))); return {c, p}; };
  /* a real finger tap on piece i */
  const tap = async (p, i) => { const r = await p.evaluate(i=>GAME.tiles[i].getBoundingClientRect().toJSON(), i); await p.mouse.click(r.x+r.width/2, r.y+r.height/2); };
  const solution = p => p.evaluate(()=>{ const s=GAME.st, out=[]; s.b.forEach((m,i)=>{ for(let k=0;k<GAME.need(m,s.r[i]);k++) out.push(i); }); return out; });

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
  ok("Small starts a 5×5 board with the spring in the middle and water in it", await p.evaluate(()=>GAME.tiles.length===25 && GAME.st.src===12 && GAME.tiles[12].classList.contains('wet') && !GAME.flow(GAME.st).done));

  // ---- a tap turns one piece a quarter turn ----
  { await p.evaluate(()=>UL.start("medium",{seed:21})); const before = await p.evaluate(()=>GAME.st.r.slice());
    await tap(p, 7); await p.waitForTimeout(250);
    const r = await p.evaluate(b=>{ const s=GAME.st, changed=s.r.map((v,i)=>v!==b[i]?i:-1).filter(i=>i>=0);
      return {changed, r:s.r[7], was:b[7], rots:s.rots, tf:GAME.tiles[7].firstChild.style.transform, dom:GAME.tiles.every((t,i)=>t.classList.contains('wet')===(GAME.flow(s).depth[i]>=0))}; }, before);
    ok("a tap turns exactly that piece one quarter clockwise, and the water shown matches", JSON.stringify(r.changed)==="[7]" && r.r===(r.was+1)%4 && r.rots===1 && r.dom, r.tf);
    ok("four taps bring a piece back where it was", await p.evaluate(()=>{ const b=GAME.st.r[9]; for(let k=0;k<4;k++) GAME.tapTile(9); return GAME.st.r[9]===b; }));
  }

  // ---- lock ----
  { const l = await p.evaluate(()=>{ UL.start("medium",{seed:22}); GAME.toggleLock(); GAME.tapTile(3); const locked=GAME.st.lock[3]===1 && GAME.tiles[3].classList.contains('locked');
      GAME.toggleLock(); const r=GAME.st.r[3], rots=GAME.st.rots; GAME.tapTile(3); const stay=GAME.st.r[3]===r && GAME.st.rots===rots;
      GAME.toggleLock(); GAME.tapTile(3); GAME.toggleLock(); GAME.tapTile(3); return {locked, stay, free:GAME.st.r[3]===(r+1)%4}; });
    ok("Lock: a locked piece shows a pin and won't turn; unlocking frees it", l.locked && l.stay && l.free, JSON.stringify(l)); }

  // ---- undo ----
  { const u = await p.evaluate(()=>{ UL.start("medium",{seed:23}); const s=GAME.st, r0=JSON.stringify(s.r); const seq=[1,4,8,8,15,22,30,2,2,2,9,11];
      for(const i of seq){ if(GAME.flow(s).done) break; GAME.tapTile(i); } const t=s.rots; for(let k=0;k<seq.length;k++) GAME.undoMove();
      return {back:JSON.stringify(s.r)===r0, rots:s.rots, t, wall:document.getElementById('proVeil').classList.contains('show')}; });
    ok("undo is free and unlimited: 12 undos take the board back exactly, no paywall", u.back && !u.wall);
    ok("undone turns still count (par can't be beaten by undoing)", u.rots===u.t && u.t===12);
  }

  // ---- hints ----
  { const h = await p.evaluate(()=>{ UL.start("large",{seed:24}); const s=GAME.st, out=[];
      for(let k=0;k<3;k++){ const wrongBefore=s.b.filter((m,i)=>GAME.need(m,s.r[i])).length; GAME.hint();
        const fixed=s.b.filter((m,i)=>GAME.need(m,s.r[i])).length===wrongBefore-1, lockedOne=s.lock.filter(Boolean).length===k+1; out.push(fixed && lockedOne); }
      GAME.hint(); return {good:out.every(Boolean), used:s.hints, wall:document.getElementById('proVeil').classList.contains('show'), label:GAME.hintBtn.textContent, rots:s.rots}; });
    ok("a hint turns one wrong piece to its solved shape and locks it (no turns charged)", h.good && h.rots===0);
    ok("three free hints, the fourth opens the paywall", h.used===3 && h.wall, h.label.trim());
    await p.click('#proClose'); await p.click('#resumeBtn').catch(()=>{});
  }

  // ---- restart and Daily ----
  { const d1 = await p.evaluate(()=>{ UL.start("medium",{seed:25}); GAME.tapTile(5); UL.cur.sec=0; UL.restart(); return JSON.stringify([GAME.st.b,GAME.st.r])+GAME.st.rots; });
    const d2 = await p.evaluate(()=>{ UL.restart(); return JSON.stringify([GAME.st.b,GAME.st.r])+GAME.st.rots; });
    ok("restart replays the identical starting board", d1===d2 && d1.endsWith("0"));
    const daily = pg => pg.evaluate(()=>{ UL.start(GAME.daily,{daily:UL.dailyNum()}); return JSON.stringify([GAME.st.b, GAME.st.r, GAME.st.par, GAME.st.n]); });
    const a = await daily(p); const o = await open(FREE); const bb = await daily(o.p); await o.c.close();
    ok("the Daily is identical on two devices (a 6×6)", a===bb && JSON.parse(a)[3]===6);
  }

  // ---- save and reload ----
  { await p.evaluate(()=>{ UL.start("small",{seed:26}); GAME.tapTile(0); GAME.tapTile(6); GAME.hint(); GAME.toggleLock(); GAME.tapTile(24); GAME.toggleLock(); UL.cur.sec=17; UL.setScore(0); UL.save(); });
    const snap = await p.evaluate(()=>JSON.stringify(GAME.serialize())); const mark=String(Math.random()); await p.evaluate(m=>localStorage.setItem("ul_probe",m), mark);
    await p.waitForTimeout(300); await p.reload(); await p.waitForTimeout(600);
    if(!await p.evaluate(m=>localStorage.getItem("ul_probe")===m, mark)) console.log("      (the test browser dropped its storage on that reload; the restore check below will fail for that reason)");
    const back = await p.evaluate(()=>({st:JSON.stringify(GAME.serialize()), sec:UL.cur.sec, paused:UL.cur.paused}));
    ok("reload restores the exact pieces, locks, turns, hints and time (the clock may have ticked once), paused", snap===back.st && (back.sec===17 || back.sec===18) && back.paused, back.sec+"s");
    ok("restored pieces are drawn at their angles, with water and pins", await p.evaluate(()=>{ const s=GAME.st, f=GAME.flow(s);
      return GAME.tiles.every((t,i)=>t.firstChild.style.transform==="rotate("+(s.r[i]*90)+"deg)" && t.classList.contains('wet')===(f.depth[i]>=0) && t.classList.contains('locked')===!!s.lock[i]); }));
    await p.click('#resumeBtn');
  }

  // ---- the pause screen sits above the board ----
  { await p.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); document.dispatchEvent(new Event('visibilitychange')); });
    ok("pause: the pause screen covers the whole board, nothing shows through", await p.evaluate(()=>{ const v=document.getElementById('pauseVeil'), R=document.getElementById('stage').getBoundingClientRect();
      for(let x=R.left+1;x<R.right;x+=6) for(let y=R.top+1;y<R.bottom;y+=6){ const e=document.elementFromPoint(x,y); if(e && !v.contains(e)) return false; } return v.classList.contains('show'); }));
    ok("a paused board ignores taps", await p.evaluate(()=>{ const b=JSON.stringify(GAME.st.r); GAME.tapTile(4); return JSON.stringify(GAME.st.r)===b; }));
    await p.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}); }); await p.click('#resumeBtn');
  }

  // ---- a full win by real taps, at par ----
  { await p.evaluate(()=>{ UL.start("medium",{seed:27}); UL.cur.sec=40; });
    const sol = await solution(p); const par = await p.evaluate(()=>GAME.st.par);
    for(const i of sol) await tap(p, i);
    await p.waitForTimeout(1900);
    const w = await p.evaluate(()=>({over:UL.cur.over, veil:document.getElementById('endVeil').classList.contains('show'), title:document.getElementById('endTitle').textContent,
      detail:document.getElementById('endDetail').textContent, score:UL.cur.score, sec:UL.cur.sec, recs:UL.kv("records",[]), share:UL.cur.shareTxt,
      flowers:document.querySelectorAll('.pp-tile.wet .pp-flower').length, leaks:document.querySelectorAll('.pp-lk.on').length}));
    ok("turning each piece back to the solution fills every pipe, opens every flower, no spills", sol.length===par && w.over && w.flowers>0 && w.leaks===0, w.flowers+" flowers");
    ok("the win card shows; the line gives turns and par", w.veil && w.title==="All flowing" && w.detail.includes(par+" turns (par "+par+")"), w.detail);
    ok("score at par = 160 + seconds under 90 (to the second)", Math.abs(w.score-(160+Math.max(0,90-w.sec)))<=1, w.score+" at "+w.sec+"s");
    ok("the win is recorded", w.recs.length===1 && w.recs[0].w===1 && w.recs[0].sc===w.score);
    console.log("      share text: "+String(w.share).replace(/\n/g," / "));
    await p.click('#endClose').catch(()=>{}); await p.click('#tabTrends'); await p.waitForTimeout(200);
    ok("Trends shows the record", await p.evaluate(()=>!!document.querySelector('.rank-card .rating')));
    await p.click('#tabPlay').catch(()=>{});
  }
  // over par and hints: fewer points, never below 10
  { const s = await p.evaluate(()=>{ UL.start("small",{seed:28}); UL.cur.sec=500; const st=GAME.st; const i=st.b.findIndex((m,j)=>j!==st.src && !st.lock[j]);
      for(let k=0;k<4;k++) GAME.tapTile(i); GAME.hint(); st.b.forEach((m,j)=>{ for(let k=GAME.need(m,st.r[j]);k>0;k--) GAME.tapTile(j); });
      return {rots:st.rots, par:st.par, hints:st.hints, score:UL.cur.score}; });
    ok("four extra turns cost 20, a hint costs 25; slow play earns no time bonus", s.score===Math.max(10, 100-5*Math.max(0,s.rots-s.par)-25*s.hints) && s.rots>=s.par, JSON.stringify(s));
    await p.waitForTimeout(800); await p.click('#endClose').catch(()=>{});
  }
  ok("no way to lose: starting a new game mid-puzzle records nothing", await p.evaluate(()=>{ const n=UL.kv("records",[]).length; UL.start("medium",{seed:29}); GAME.tapTile(3); UL.start("small",{seed:30}); return UL.kv("records",[]).length===n; }));

  // ---- leaving in the half second between the last turn and the result ----
  { const n0 = await p.evaluate(()=>{ UL.start("small",{seed:31}); return UL.kv("records",[]).length; });
    const sol = await solution(p); await p.evaluate(sol=>{ sol.forEach(i=>GAME.tapTile(i)); }, sol);
    const mark=String(Math.random()); await p.evaluate(m=>localStorage.setItem("ul_probe",m), mark); await p.reload();
    for(let i=0;i<60;i++){ if(await p.evaluate(()=>!!(window.UL && UL.cur && UL.cur.over))) break; await p.waitForTimeout(50); }
    const kept = await p.evaluate(m=>localStorage.getItem("ul_probe")===m, mark);
    if(!kept) console.log("      (the test browser dropped its storage on that reload; this check is skipped)");
    else { await p.waitForTimeout(1400); ok("left right after the last turn: on return the win is recorded once and shown", await p.evaluate(n0=>UL.cur.over && UL.kv("records",[]).length===n0+1 && document.getElementById('endVeil').classList.contains('show'), n0)); }
    await p.click('#endClose').catch(()=>{});
  }

  // ---- Pro ----
  { const o = await open(PRO);
    ok("with Pro, Huge deals an 8×8", await o.p.evaluate(()=>{ UL.start("huge",{seed:32}); return GAME.tiles.length===64 && GAME.st.par>=30; }));
    ok("with Pro, hints are unlimited", await o.p.evaluate(()=>{ UL.start("huge",{seed:33}); for(let k=0;k<8;k++) GAME.hint(); return GAME.st.hints===8 && !document.getElementById('proVeil').classList.contains('show') && /∞/.test(GAME.hintBtn.textContent); }));
    const t = await o.p.evaluate(async()=>{ UL.start("huge",{seed:34}); UL.cur.sec=10; const s=GAME.st; s.b.forEach((m,i)=>{ for(let k=GAME.need(m,s.r[i]);k>0;k--) GAME.tapTile(i); });
      await new Promise(r=>setTimeout(r,900)); return {over:UL.cur.over, rots:s.rots, par:s.par, score:UL.cur.score, praise:[...document.querySelectorAll('.praise')].map(e=>e.textContent).join("|")}; });
    ok("with Pro, a Huge game won at par, no hints or undo, scores 320 + time and earns top praise", t.over && t.rots===t.par && t.score===320+230 && t.praise.length>0, t.praise);
    await o.c.close(); }

  // ---- the logic over many seeded puzzles ----
  const logic = await p.evaluate(()=>{ const out={}, bad=[];
    for(const L of GAME.levels){ let parSum=0, ms=0, wrongPct=0;
      for(let k=0;k<300;k++){ UL.rng.s=1000+k*7919; const t0=performance.now(); const m=GAME.make(L); ms=Math.max(ms, performance.now()-t0);
        const n=L.n, N=n*n;
        if(m.b.length!==N || m.r.length!==N) { bad.push(L.id+": size"); continue; }
        // every piece has 1 to 3 openings, openings match their neighbour, the pipes form one tree covering every square
        let edges=0; for(let i=0;i<N;i++){ const c=GAME.bits(m.b[i]); if(c<1||c>3) bad.push(L.id+": a piece with "+c+" openings");
          for(let d=0;d<4;d++) if(m.b[i]&(1<<d)){ const j=GAME.nb(i,d,n); if(j<0 || !(m.b[j]&(1<<((d+2)%4)))) bad.push(L.id+": an opening that doesn't match"); else edges++; } }
        if(edges/2!==N-1) bad.push(L.id+": not a tree");
        const solved=GAME.flow({n, src:m.src, b:m.b, r:m.b.map(()=>0)});
        if(!solved.done) bad.push(L.id+": the solution doesn't flow");
        if(GAME.flow({n, src:m.src, b:m.b, r:m.r}).done) bad.push(L.id+": already solved");
        const par=m.b.reduce((a,b,i)=>a+GAME.need(b,m.r[i]),0); if(par!==m.par) bad.push(L.id+": par mismatch");
        const r=m.r.slice(); m.b.forEach((b,i)=>{ r[i]=(r[i]+GAME.need(b,r[i]))%4; }); if(!GAME.flow({n, src:m.src, b:m.b, r}).done) bad.push(L.id+": par turns don't solve it");
        wrongPct+=m.b.filter((b,i)=>GAME.need(b,m.r[i])).length/N;
        parSum+=m.par; }
      out[L.id]="par avg "+(parSum/300).toFixed(1)+", "+Math.round(100*wrongPct/300)+"% of pieces start wrong, slowest "+ms.toFixed(1)+"ms"; }
    return {out, bad:[...new Set(bad)]}; });
  ok("300 seeded puzzles per level: one connected tree, no crosses, not pre-solved, par turns solve it", logic.bad.length===0, logic.bad.join(", ")||JSON.stringify(logic.out));

  // ---- fits a small phone ----
  { const o = await open(PRO, {width:360,height:640});
    for(const id of ["small","medium","large","huge"]){
      const f = await o.p.evaluate(id=>{ UL.start(id,{seed:40}); for(let k=0;k<30;k++) GAME.tapTile(k%GAME.tiles.length); const st=document.getElementById('stage').getBoundingClientRect(), cs=GAME.tiles.map(c=>c.getBoundingClientRect());
        const sb=document.querySelector('.statusbar').getBoundingClientRect();
        return {out:cs.filter(r=>r.left<st.left-1||r.right>st.right+1||r.top<st.top-1||r.bottom>st.bottom+1).length, min:Math.round(Math.min(...cs.map(r=>r.width))),
          scroll:document.documentElement.scrollHeight>innerHeight+1, wide:document.documentElement.scrollWidth>innerWidth, row:Math.round(sb.height)}; }, id);
      ok("360×640, "+id+": board inside the stage, no scrolling, pieces at least 40px, status on one row", f.out===0 && !f.scroll && !f.wide && f.min>=40 && f.row<=34, "pieces "+f.min+"px, status "+f.row+"px"); }
    await o.c.close(); }

  ok("nothing fetched from the network", ext.length===0, ext.join(","));
  ok("no page errors", errs.length===0, errs.join(" | "));
  await b.close();
})();
