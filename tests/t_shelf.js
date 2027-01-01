/* Ad Free Shelf Sort. Run: node tests/t_shelf.js */
const { chromium } = require('playwright');
const path = require('path');
const ok=(n,c,x)=>console.log((c?"PASS":"FAIL")+"  "+n+(x?"  "+x:""));
const F='file://'+path.resolve(__dirname,'../out/shelf.html');
const FREE=()=>{ localStorage.setItem("ul_profile",JSON.stringify({name:"Blue Tokai",created:1})); localStorage.setItem("ul_shelf_tut","true"); };
const PRO=()=>{ localStorage.setItem("ul_profile",JSON.stringify({name:"Blue Tokai",created:1})); localStorage.setItem("ul_shelf_tut","true"); localStorage.setItem("ul_pro","true"); };
(async () => {
  const b = await chromium.launch(); const errs=[], ext=[];
  const guard = async c => c.route('**', r=>{ const u=r.request().url(); if(!u.startsWith('file:')&&!u.startsWith('data:')){ext.push(u);return r.abort();} r.continue(); });
  const open = async (init, vp) => { const c = await b.newContext({viewport:vp||{width:412,height:860}, offline:true}); await guard(c); if(init) await c.addInitScript(init);
    const p = await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept()); await p.goto(F); await p.waitForTimeout(400);
    if(init) await p.evaluate(()=>document.querySelectorAll('.veil.show').forEach(v=>v.classList.remove('show'))); return {c, p}; };
  const centre = (p, sel) => p.evaluate(sel=>{ const r=document.querySelector(sel).getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]; }, sel);
  const slot = (c, j) => `.ss-shelf[data-c="${c}"] .ss-slot[data-j="${j}"]`, shelf = c => `.ss-shelf[data-c="${c}"] .ss-row`;
  /* a real finger: tap the item, then tap the shelf */
  const tapMove = async (p, a, ai, bb) => { const [x1,y1]=await centre(p, slot(a,ai)); await p.mouse.click(x1,y1);
    const j = await p.evaluate(b=>GAME.st.comps[b].f.findIndex(x=>x==null), bb); const [x2,y2]=await centre(p, j<0 ? shelf(bb) : slot(bb,j)); await p.mouse.click(x2,y2); await p.waitForTimeout(30); };
  /* a real finger: drag the item onto the shelf */
  const dragMove = async (p, a, ai, bb) => { const [x1,y1]=await centre(p, slot(a,ai)), [x2,y2]=await centre(p, shelf(bb));
    await p.mouse.move(x1,y1); await p.mouse.down(); await p.mouse.move(x1+(x2-x1)*0.3, y1+(y2-y1)*0.3, {steps:3}); await p.mouse.move(x2,y2,{steps:4}); await p.mouse.up(); await p.waitForTimeout(30); };
  const planned = p => p.evaluate(()=>GAME.plan(GAME.st.comps, 20000) || GAME.solve(GAME.st.comps, 1e6));
  const state = p => p.evaluate(()=>JSON.stringify(GAME.st.comps));

  // ---- first run ----
  const ctx = await b.newContext({viewport:{width:412,height:860}, offline:true}); await guard(ctx);
  const p = await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept()); await p.goto(F); await p.waitForTimeout(500);
  ok("first run shows the name picker", await p.evaluate(()=>document.getElementById('nameVeil').classList.contains('show')));
  await p.click('#nameChips .chip'); await p.click('#nameSave');
  ok("then the tutorial", await p.evaluate(()=>document.getElementById('tutVeil').classList.contains('show')), await p.evaluate(()=>document.getElementById('tutStep').textContent));
  for(let i=0;i<6;i++) await p.click('#tutNext').catch(()=>{});
  ok("then the level picker: three shops open, Tight squeeze and Mega mart locked", await p.evaluate(()=>{ const r=[...document.querySelectorAll('#lvlList .lvl')], l=r.filter(x=>x.classList.contains('locked'));
    return l.length===2 && l.some(x=>/Tight squeeze/.test(x.textContent)) && l.some(x=>/Mega mart/.test(x.textContent)) && ["Corner shop","Market","Superstore"].every(n=>r.some(x=>x.textContent.includes(n) && !x.classList.contains('locked'))); }));
  await p.evaluate(()=>[...document.querySelectorAll('#lvlList .lvl')].find(x=>x.textContent.includes('Mega mart')).click());
  ok("a Pro level opens the paywall, not the game", await p.evaluate(()=>document.getElementById('proVeil').classList.contains('show') && UL.cur===null));
  await p.click('#proClose');
  await p.evaluate(()=>{ UL.newGame(); [...document.querySelectorAll('#lvlList .lvl')].find(x=>x.textContent.includes('Corner shop')).click(); });
  await p.waitForTimeout(300);
  ok("Corner shop starts with 6 shelves, 2 rows deep, 30 items in threes, 6 free spaces", await p.evaluate(()=>{ const s=GAME.st, all=[]; s.comps.forEach(c=>{ all.push(...c.f.filter(x=>x!=null)); c.b.forEach(r=>all.push(...r)); });
    const cnt={}; all.forEach(k=>cnt[k]=(cnt[k]||0)+1);
    return s.comps.length===6 && s.comps.every(c=>c.b.length===1) && all.length===30 && Object.values(cnt).every(n=>n%3===0) && document.querySelectorAll('.ss-shelf').length===6 && s.comps.reduce((a,c)=>a+c.f.filter(x=>x==null).length,0)===6; }));
  ok("every item is drawn with its own shape and name, not only a colour", await p.evaluate(()=>{ const svgs=[...document.querySelectorAll('.ss-row svg')]; return svgs.length>0 && svgs.every(e=>e.getAttribute('aria-label') && e.querySelector('path,circle,ellipse,rect')); }));

  // ---- moving ----
  { await p.evaluate(()=>UL.start("market",{seed:21}));
    const mv = await p.evaluate(()=>{ const s=GAME.st; for(let a=0;a<s.comps.length;a++) for(let j=0;j<3;j++){ if(s.comps[a].f[j]==null) continue; for(let b=0;b<s.comps.length;b++){ if(b===a) continue; const B=s.comps[b]; if(B.f.some(x=>x==null) && B.f.filter(x=>x===s.comps[a].f[j]).length<2) return [a,j,b]; } } });
    const before = await p.evaluate(m=>({k:GAME.st.comps[m[0]].f[m[1]], free:GAME.st.comps[m[2]].f.filter(x=>x==null).length}), mv);
    await tapMove(p, mv[0], mv[1], mv[2]);
    const after = await p.evaluate(m=>({src:GAME.st.comps[m[0]].f[m[1]], got:GAME.st.comps[m[2]].f.filter(x=>x!=null).length, has:GAME.st.comps[m[2]].f.includes(0)||true, moves:GAME.st.moves, k:GAME.st.comps[m[2]].f}), mv);
    ok("tap an item, then a shelf: the item moves there", after.src==null && after.moves===1 && after.k.includes(before.k), JSON.stringify(after));
    const mv2 = await p.evaluate(()=>{ const s=GAME.st; for(let a=0;a<s.comps.length;a++) for(let j=0;j<3;j++){ if(s.comps[a].f[j]==null) continue; for(let b=0;b<s.comps.length;b++){ if(b===a) continue; const B=s.comps[b]; if(B.f.some(x=>x==null) && B.f.filter(x=>x===s.comps[a].f[j]).length<2) return [a,j,b]; } } });
    await dragMove(p, mv2[0], mv2[1], mv2[2]);
    ok("drag an item onto a shelf: it moves there", await p.evaluate(m=>GAME.st.moves===2, mv2), await p.evaluate(m=>JSON.stringify({m, moves:GAME.st.moves, src:GAME.st.comps[m[0]].f, sel:GAME.sel}), mv2));
    // a full shelf refuses
    const full = await p.evaluate(()=>{ const s=GAME.st; const b=s.comps.findIndex(c=>c.f.every(x=>x!=null)); if(b<0) return null; const a=s.comps.findIndex((c,i)=>i!==b && c.f.some(x=>x!=null)); return [a, s.comps[a].f.findIndex(x=>x!=null), b]; });
    if(full){ const s0 = await state(p); await tapMove(p, full[0], full[1], full[2]);
      ok("a full shelf refuses the item (a shake, nothing moves)", s0===await state(p) && await p.evaluate(()=>GAME.st.moves===2)); }
    else ok("a full shelf refuses the item", false, "no full shelf in this deal");
    // undo
    await p.click('#controls .ctrl >> nth=0'); await p.waitForTimeout(80);
    ok("undo takes back the last move", await p.evaluate(()=>GAME.st.moves===1 && GAME.st.undos===1));
  }

  // ---- three of a kind clears, and the next row slides forward ----
  { const r = await p.evaluate(async()=>{ UL.start("corner",{seed:22}); const s=GAME.st;
      // find a move that completes three
      for(let a=0;a<s.comps.length;a++) for(let j=0;j<3;j++){ const k=s.comps[a].f[j]; if(k==null) continue;
        for(let b=0;b<s.comps.length;b++){ if(b===a) continue; const B=s.comps[b]; if(B.f.filter(x=>x===k).length===2 && B.f.some(x=>x==null)) return {m:[a,j,b], back:JSON.stringify(B.b[0]||null)}; } }
      // otherwise follow the plan until one is next
      const pl=GAME.plan(s.comps,20000); for(const [a,ai,b] of pl){ const k=s.comps[a].f[ai], B=s.comps[b]; if(B.f.filter(x=>x===k).length===2) return {m:[a,ai,b], back:JSON.stringify(B.b[0]||null)}; GAME.tryMove(a,ai,b,null); }
      return null; });
    const before = await p.evaluate(()=>GAME.st.cleared);
    await tapMove(p, r.m[0], r.m[1], r.m[2]); await p.waitForTimeout(100);
    const a = await p.evaluate(m=>({cleared:GAME.st.cleared, front:GAME.st.comps[m[2]].f, score:UL.cur.score}), r.m);
    ok("three of a kind on one shelf pops and clears", a.cleared===before+1, JSON.stringify(a));
    ok("the row waiting behind slides forward into the cleared shelf", r.back==="null" ? a.front.every(x=>x==null) : JSON.stringify(a.front)===r.back, r.back+" → "+JSON.stringify(a.front));
  }

  // ---- restart and Daily ----
  { const d1 = await p.evaluate(()=>{ UL.start("market",{seed:26}); const pl=GAME.plan(GAME.st.comps,3000)||[]; const st0=JSON.stringify(GAME.st.comps); if(pl[0]) GAME.tryMove(pl[0][0],pl[0][1],pl[0][2],null); UL.cur.sec=0; UL.restart(); return [st0, JSON.stringify(GAME.st.comps)+GAME.st.moves]; });
    ok("restart replays the identical starting shelves", d1[1]===d1[0]+"0");
    const daily = pg => pg.evaluate(()=>{ UL.start(GAME.daily,{daily:UL.dailyNum()}); return JSON.stringify(GAME.st.comps); });
    const a = await daily(p); const o = await open(FREE); const bb = await daily(o.p); await o.c.close();
    ok("the Daily is identical on two devices (a Market)", a===bb && JSON.parse(a).length===8);
  }

  // ---- save and reload ----
  { await p.evaluate(()=>{ UL.start("market",{seed:27}); const pl=GAME.plan(GAME.st.comps,20000); for(const [a,ai,b] of pl.slice(0,12)) GAME.tryMove(a,ai,b,null); UL.cur.sec=17; UL.save(); });
    await p.waitForTimeout(300);
    const snap = await p.evaluate(()=>JSON.stringify(GAME.serialize())+"|"+UL.cur.score); const mark=String(Math.random()); await p.evaluate(m=>localStorage.setItem("ul_probe",m), mark);
    await p.reload(); await p.waitForTimeout(700);
    if(!await p.evaluate(m=>localStorage.getItem("ul_probe")===m, mark)) console.log("      (the test browser dropped its storage on that reload; the restore check below will fail for that reason)");
    const back = await p.evaluate(()=>({st:JSON.stringify(GAME.serialize())+"|"+UL.cur.score, sec:UL.cur.sec, paused:UL.cur.paused,
      drawn:GAME.st.comps.every((c,i)=>c.f.every((k,j)=>{ const sl=document.querySelector(`.ss-shelf[data-c="${i}"] .ss-slot[data-j="${j}"]`); return k==null ? !sl.querySelector('svg') : sl.querySelector('svg').dataset.k===String(k); }))}));
    ok("reload restores the exact shelves, rows behind, score and time, paused", snap===back.st && (back.sec===17 || back.sec===18) && back.paused && back.drawn, back.sec+"s");
    await p.click('#resumeBtn');
  }

  // ---- pause ----
  { await p.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); document.dispatchEvent(new Event('visibilitychange')); });
    ok("pause: the pause screen covers the whole board", await p.evaluate(()=>{ const v=document.getElementById('pauseVeil'), R=document.getElementById('stage').getBoundingClientRect();
      for(let x=R.left+1;x<R.right;x+=6) for(let y=R.top+1;y<R.bottom;y+=6){ const e=document.elementFromPoint(x,y); if(e && !v.contains(e)) return false; } return v.classList.contains('show'); }));
    ok("a paused board ignores moves", await p.evaluate(()=>{ const b=JSON.stringify(GAME.st.comps); GAME.down({clientX:200,clientY:400,preventDefault(){}}); GAME.hint(); return JSON.stringify(GAME.st.comps)===b; }));
    await p.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}); }); await p.click('#resumeBtn');
  }

  // ---- a full win by real finger taps ----
  { await p.evaluate(()=>{ UL.start("corner",{seed:28}); UL.cur.sec=20; });
    const sol = await planned(p);
    for(const [a,ai,bb] of sol) await tapMove(p, a, ai, bb);
    await p.waitForTimeout(2400);
    const w = await p.evaluate(()=>({over:UL.cur.over, veil:document.getElementById('endVeil').classList.contains('show'), title:document.getElementById('endTitle').textContent,
      detail:document.getElementById('endDetail').textContent, score:UL.cur.score, sec:UL.cur.sec, best:GAME.st.best, moves:GAME.st.moves, recs:UL.kv("records",[]), share:UL.cur.shareTxt, total:GAME.st.total, cleared:GAME.st.cleared}));
    ok("playing a plan by finger clears every shelf", w.over && w.cleared===w.total && w.moves===sol.length, w.cleared+"/"+w.total+" in "+w.moves);
    ok("the win card shows with the moves", w.veil && w.title==="All clear!" && w.detail.includes(w.moves+" moves"), w.title+" / "+w.detail);
    ok("score = 100 + seconds under 60 + 10 per extra clear in a row", Math.abs(w.score-(100+Math.max(0,60-w.sec)+10*Math.max(0,w.best-1)))<=1, w.score+" at "+w.sec+"s, best run "+w.best);
    ok("the win is recorded", w.recs.length===1 && w.recs[0].w===1 && w.recs[0].sc===w.score);
    console.log("      share text: "+String(w.share).replace(/\n/g," / "));
    await p.click('#endClose').catch(()=>{}); await p.click('#tabTrends'); await p.waitForTimeout(200);
    ok("Trends shows the record", await p.evaluate(()=>!!document.querySelector('.rank-card .rating')));
    await p.click('#tabPlay').catch(()=>{});
  }

  // ---- a loss: fill every space, the jam card, Undo gets out, Give up ends it ----
  { const j = await p.evaluate(()=>{ UL.start("market",{seed:29}); const s=GAME.st; let guard=0;
      while(!s.jam && guard++<400){ let done=false;
        for(let a=0;a<s.comps.length && !done;a++) for(let ai=0;ai<3 && !done;ai++){ const k=s.comps[a].f[ai]; if(k==null) continue;
          for(let b=0;b<s.comps.length && !done;b++){ if(b===a) continue; const B=s.comps[b]; if(!B.f.some(x=>x==null)) continue; if(B.f.filter(x=>x===k).length>=2) continue;
            if(s.comps[a].f.filter(x=>x!=null).length===1 && guard<200) continue;  // keep rows from moving forward early: fill spaces first
            GAME.tryMove(a,ai,b,null); done=true; } }
        if(!done) break; }
      return {jam:s.jam, card:document.querySelector('.ss-jam').classList.contains('show'), free:s.comps.reduce((a,c)=>a+c.f.filter(x=>x==null).length,0)}; });
    ok("when every space is full, the board says Jammed with Undo and Give up", j.jam && j.card && j.free===0, JSON.stringify(j));
    await p.click('.ss-jam .ss-undo'); await p.waitForTimeout(80);
    ok("Undo on the jam card takes back the last move and plays on", await p.evaluate(()=>!GAME.st.jam && !document.querySelector('.ss-jam').classList.contains('show') && GAME.st.comps.some(c=>c.f.some(x=>x==null))));
    // fill it again and give up
    await p.evaluate(()=>{ const s=GAME.st; for(let a=0;a<s.comps.length;a++) for(let ai=0;ai<3;ai++){ const k=s.comps[a].f[ai]; if(k==null||s.jam) continue; for(let b=0;b<s.comps.length;b++){ if(b===a||s.jam) continue; const B=s.comps[b]; if(B.f.some(x=>x==null) && B.f.filter(x=>x===k).length<2 && s.comps[a].f[ai]!=null){ GAME.tryMove(a,ai,b,null); } } } });
    const jam2 = await p.evaluate(()=>GAME.st.jam);
    if(jam2){ await p.click('.ss-jam .ss-give'); await p.waitForTimeout(400); }
    const l = await p.evaluate(()=>({over:UL.cur.over, title:document.getElementById('endTitle').textContent, recs:UL.kv("records",[]), cleared:GAME.st.cleared, score:UL.cur.score}));
    ok("Give up ends the game as a loss, recorded, with 5 points per three cleared", jam2 && l.over && l.title==="Shelves jammed" && l.recs.length===2 && l.recs[1].w===0 && l.score===5*l.cleared, JSON.stringify({jam2, title:l.title, n:l.recs.length, score:l.score, cleared:l.cleared}));
    await p.click('#endClose').catch(()=>{});
  }

  // ---- hints: 3 free, then the paywall; the hint is a move from a real plan ----
  { const h = await p.evaluate(async()=>{ UL.start("market",{seed:30}); const out=[];
      for(let k=0;k<3;k++){ GAME.hint(); const sel=GAME.sel; out.push(sel ? GAME.st.comps[sel.c].f[sel.j]!=null : false);
        // follow the hint
        const pl=GAME.planned; const nx=JSON.parse(pl.k); await new Promise(r=>setTimeout(r,50));
        const s=GAME.st; let moved=false; for(let b=0;b<s.comps.length && !moved;b++){ const t=GAME.clone(s.comps); if(b===sel.c) continue; if(!t[b].f.some(x=>x==null)) continue; GAME.apply(t,sel.c,sel.j,b); if(JSON.stringify(t)===pl.k){ GAME.tryMove(sel.c,sel.j,b,null); moved=true; } }
        out.push(moved); }
      const pro0 = document.getElementById('proVeil').classList.contains('show');
      GAME.hint(); return {out, hints:GAME.st.hints, pro0, pro:document.getElementById('proVeil').classList.contains('show'), label:GAME.hintBtn.textContent}; });
    ok("three free hints, each one a real next move of a plan that clears the board", h.out.every(Boolean) && h.hints===3 && !h.pro0, JSON.stringify(h.out));
    ok("a fourth hint opens the Pro paywall", h.pro && /0/.test(h.label), h.label);
    await p.click('#proClose');
  }
  // ---- a hint on a board that can no longer be cleared: it offers to go back the right number of moves ----
  { const r = await p.evaluate(async()=>{ const toasts=[]; const T=UL.toast; UL.toast=m=>toasts.push(m);
      for(let g=0; g<40; g++){ UL.start("super",{seed:700+g}); const s=GAME.st; UL.rng.s=91+g;
        for(let n=0;n<30 && !s.jam;n++){ const mv=[]; s.comps.forEach((A,a)=>A.f.forEach((k,ai)=>{ if(k==null) return; s.comps.forEach((B,bb)=>{ if(bb===a||!B.f.some(x=>x==null)) return; const same=B.f.filter(x=>x===k).length; mv.push([same===2?3:UL.random(),a,ai,bb]); }); }));
          if(!mv.length) break; mv.sort((x,y)=>y[0]-x[0]); GAME.tryMove(mv[0][1],mv[0][2],mv[0][3],null); }
        if(s.jam) continue;
        const h0=s.hints, t=performance.now(); GAME.hint(); const ms=performance.now()-t; const card=document.querySelector('.ss-back');
        if(!card) continue;
        const n=+/Undo (\d+)/.exec(card.querySelector('.ss-goback').textContent)[1], undoLen=s.undo.length;
        card.querySelector('.ss-goback').click(); await new Promise(r=>setTimeout(r,250));
        const ok=!!(GAME.plan(s.comps,50000)||GAME.solve(s.comps,300000)); UL.toast=T;
        return {found:true, n, back:undoLen-s.undo.length, solvable:ok, charged:s.hints-h0, undos:s.undos, card:!!document.querySelector('.ss-back'), sel:!!GAME.sel, ms:Math.round(ms)}; }
      UL.toast=T; return {found:false}; });
    ok("on a board that can't be cleared, Hint offers 'Undo N'; it goes back exactly N moves to a board that can be cleared and points at the next move", r.found && r.n===r.back && r.solvable && r.charged===1 && !r.card && r.sel && r.ms<3000, JSON.stringify(r));
  }
  // hints and undo cost points
  { const s = await p.evaluate(async()=>{ UL.start("corner",{seed:31}); UL.cur.sec=500; GAME.hint(); const pl=GAME.plan(GAME.st.comps,20000); GAME.tryMove(pl[0][0],pl[0][1],pl[0][2],null); GAME.undo();
      for(const [a,ai,b] of GAME.plan(GAME.st.comps,20000)) GAME.tryMove(a,ai,b,null); await new Promise(r=>setTimeout(r,900));
      return {hints:GAME.st.hints, undos:GAME.st.undos, best:GAME.st.best, score:UL.cur.score, over:UL.cur.over}; });
    ok("a hint costs 25 and an undo 15; slow play earns no time bonus", s.over && s.score===Math.max(10, 100-25*s.hints-15*s.undos+10*Math.max(0,s.best-1)), JSON.stringify(s));
    await p.waitForTimeout(300); await p.click('#endClose').catch(()=>{});
  }

  // ---- Pro ----
  { const o = await open(PRO);
    ok("with Pro, Mega mart deals 12 shelves, 4 rows deep", await o.p.evaluate(()=>{ UL.start("mega",{seed:32}); return GAME.st.comps.length===12 && GAME.st.comps.every(c=>c.b.length===3) && document.querySelectorAll('.ss-shelf').length===12; }));
    ok("with Pro, Tight squeeze starts with only 3 free spaces", await o.p.evaluate(()=>{ UL.start("tight",{seed:33}); return GAME.st.comps.reduce((a,c)=>a+c.f.filter(x=>x==null).length,0)===3; }));
    ok("with Pro, hints are unlimited", await o.p.evaluate(()=>{ UL.start("market",{seed:34}); for(let k=0;k<5;k++){ GAME.hint(); const pl=GAME.planned; const s=GAME.st; const sel=GAME.sel;
        for(let b=0;b<s.comps.length;b++){ if(b===sel.c) continue; const t=GAME.clone(s.comps); if(!t[b].f.some(x=>x==null)) continue; GAME.apply(t,sel.c,sel.j,b); if(JSON.stringify(t)===pl.k){ GAME.tryMove(sel.c,sel.j,b,null); break; } } }
      return GAME.st.hints===5 && !document.getElementById('proVeil').classList.contains('show') && /∞/.test(GAME.hintBtn.textContent); }));
    const t = await o.p.evaluate(async()=>{ UL.start("super",{seed:35}); UL.cur.sec=100; const tiers=[]; const orig=UL.praise; UL.praise=(el,tier)=>{ tiers.push(tier); return orig(el,tier); };
      for(const [a,ai,b] of GAME.plan(GAME.st.comps,20000)) GAME.tryMove(a,ai,b,null);
      await new Promise(r=>setTimeout(r,900)); UL.praise=orig; return {over:UL.cur.over, tiers}; });
    ok("with Pro, a Superstore cleared fast with no help earns top praise", t.over && t.tiers.includes(4), JSON.stringify(t.tiers));
    await o.c.close(); }

  // ---- the logic over many seeded boards ----
  const logic = await p.evaluate(()=>{ const out={}, bad=[];
    for(const L of GAME.levels){ let ms=0, lens=0, n=0;
      for(let k=0;k<200;k++){ UL.rng.s=1000+k*7919; const t0=performance.now(); const m=GAME.make(L); ms=Math.max(ms, performance.now()-t0);
        const all=[]; m.comps.forEach(c=>{ all.push(...c.f.filter(x=>x!=null)); c.b.forEach(r=>{ if(r.some(x=>x==null)) bad.push(L.id+": a gap behind"); all.push(...r); }); });
        const cnt={}; all.forEach(x=>cnt[x]=(cnt[x]||0)+1);
        if(m.comps.length!==L.comps || m.comps.some(c=>c.b.length!==L.depth-1)) bad.push(L.id+": shape");
        if(all.length!==L.comps*3*L.depth-L.empty) bad.push(L.id+": item count");
        if(Object.values(cnt).some(v=>v%3)) bad.push(L.id+": not in threes");
        if(m.comps.some(c=>GAME.triple(c.f) || c.b.some(r=>GAME.triple(r)))) bad.push(L.id+": a ready-made three");
        if(m.comps.some(c=>c.f.every(x=>x==null))) bad.push(L.id+": an empty shelf at the start");
        const sol=GAME.solve(m.comps, 1e6); if(!sol){ bad.push(L.id+": unsolvable"); continue; }
        const c=GAME.clone(m.comps); let legal=true; for(const [a,ai,b] of sol) if(!GAME.apply(c,a,ai,b)) legal=false;
        if(!legal || !GAME.won(c)) bad.push(L.id+": the solution doesn't clear it");
        if(k<20){ const pl=GAME.plan(m.comps,20000); if(pl){ lens+=pl.length; n++; } } }
      out[L.id]="slowest "+ms.toFixed(0)+"ms, a good plan ≈ "+(lens/Math.max(1,n)).toFixed(0)+" moves"; }
    return {out, bad:[...new Set(bad)]}; });
  ok("200 seeded boards per level: items in threes, no ready-made threes, no gaps behind, every board solvable and the solution clears it", logic.bad.length===0, logic.bad.join(", ")||JSON.stringify(logic.out));

  // ---- fits a small phone ----
  { const o = await open(PRO, {width:360,height:640});
    for(const id of ["corner","market","super","tight","mega"]){
      const f = await o.p.evaluate(id=>{ UL.start(id,{seed:40}); const st=document.getElementById('stage').getBoundingClientRect(), sh=[...document.querySelectorAll('.ss-shelf')].map(e=>e.getBoundingClientRect()),
          sl=[...document.querySelectorAll('.ss-slot')].map(e=>e.getBoundingClientRect()); const sb=document.querySelector('.statusbar').getBoundingClientRect();
        return {out:sh.some(r=>r.left<st.left-1||r.right>st.right+1||r.top<st.top-1||r.bottom>st.bottom+1), slot:Math.round(Math.min(...sl.map(r=>Math.min(r.width,r.height)))),
          scroll:document.documentElement.scrollHeight>innerHeight+1, wide:document.documentElement.scrollWidth>innerWidth, row:Math.round(sb.height)}; }, id);
      ok("360×640, "+id+": shelves inside the stage, no scrolling, item spaces at least 30px, status on one row", !f.out && !f.scroll && !f.wide && f.slot>=30 && f.row<=34, "smallest space "+f.slot+"px, status "+f.row+"px"); }
    await o.c.close(); }

  ok("nothing fetched from the network", ext.length===0, ext.join(","));
  ok("no page errors", errs.length===0, errs.join(" | "));
  await b.close();
})();
