/* Ad Free Crowns. Run: node tests/t_crowns.js */
const { chromium } = require('playwright');
const path = require('path');
const ok=(n,c,x)=>console.log((c?"PASS":"FAIL")+"  "+n+(x?"  "+x:""));
const F='file://'+path.resolve(__dirname,'../out/crowns.html');
const FREE=()=>{ localStorage.setItem("ul_profile",JSON.stringify({name:"Blue Tokai",created:1})); localStorage.setItem("ul_crowns_tut","true"); };
const PRO=()=>{ localStorage.setItem("ul_profile",JSON.stringify({name:"Blue Tokai",created:1})); localStorage.setItem("ul_crowns_tut","true"); localStorage.setItem("ul_pro","true"); };
(async () => {
  const b = await chromium.launch(); const errs=[], ext=[];
  const guard = async c => c.route('**', r=>{ const u=r.request().url(); if(!u.startsWith('file:')&&!u.startsWith('data:')){ext.push(u);return r.abort();} r.continue(); });
  const open = async (init, vp) => { const c = await b.newContext({viewport:vp||{width:412,height:860}, offline:true}); await guard(c); if(init) await c.addInitScript(init);
    const p = await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept()); await p.goto(F); await p.waitForTimeout(400);
    if(init) await p.evaluate(()=>document.querySelectorAll('.veil.show').forEach(v=>v.classList.remove('show'))); return {c, p}; };
  const cellXY = (p, i) => p.evaluate(i=>{ const r=GAME.cells[i].getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]; }, i);
  const tap = async (p, i, times=1) => { for(let k=0;k<times;k++){ const [x,y]=await cellXY(p,i); await p.mouse.click(x,y); await p.waitForTimeout(20); } };
  const marks = p => p.evaluate(()=>GAME.st.marks.join(""));

  // ---- first run ----
  const ctx = await b.newContext({viewport:{width:412,height:860}, offline:true}); await guard(ctx);
  const p = await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept()); await p.goto(F); await p.waitForTimeout(500);
  ok("first run shows the name picker", await p.evaluate(()=>document.getElementById('nameVeil').classList.contains('show')));
  await p.click('#nameChips .chip'); await p.click('#nameSave');
  ok("then the tutorial", await p.evaluate(()=>document.getElementById('tutVeil').classList.contains('show')), await p.evaluate(()=>document.getElementById('tutStep').textContent));
  for(let i=0;i<6;i++) await p.click('#tutNext').catch(()=>{});
  ok("then the level picker: four sizes open, Expert and Master locked", await p.evaluate(()=>{ const r=[...document.querySelectorAll('#lvlList .lvl')], l=r.filter(x=>x.classList.contains('locked'));
    return l.length===2 && l.some(x=>/Expert/.test(x.textContent)) && l.some(x=>/Master/.test(x.textContent)) && ["Warm-up","Easy","Medium","Hard"].every(n=>r.some(x=>x.textContent.includes(n) && !x.classList.contains('locked'))); }));
  await p.evaluate(()=>[...document.querySelectorAll('#lvlList .lvl')].find(x=>x.textContent.includes('Master')).click());
  ok("a Pro level opens the paywall, not the game", await p.evaluate(()=>document.getElementById('proVeil').classList.contains('show') && UL.cur===null));
  await p.click('#proClose');
  await p.evaluate(()=>{ UL.newGame(); [...document.querySelectorAll('#lvlList .lvl')].find(x=>x.textContent.includes('Easy')).click(); });
  await p.waitForTimeout(300);
  ok("Easy starts a 6×6 board with 6 joined colour areas", await p.evaluate(()=>{ const s=GAME.st, n=s.n; if(n!==6 || document.querySelectorAll('.cr-cell').length!==36) return false;
    for(let a=0;a<n;a++){ const cells=s.reg.map((x,i)=>x===a?i:-1).filter(i=>i>=0); if(!cells.length) return false; const seen=new Set([cells[0]]), st=[cells[0]];
      while(st.length){ const i=st.pop(); for(const j of CR.nbrs(n,i)) if(s.reg[j]===a && !seen.has(j)){ seen.add(j); st.push(j); } } if(seen.size!==cells.length) return false; }
    return true; }));
  ok("areas are outlined by thick borders, so shape never relies on colour alone", await p.evaluate(()=>{ const s=GAME.st, n=s.n; return GAME.cells.every((c,i)=>{ const k=i%n; const edge=k<n-1 && s.reg[i+1]!==s.reg[i]; return !edge || getComputedStyle(c).borderRightWidth==="3px"; }); }));

  // ---- taps ----
  { await p.evaluate(()=>UL.start("medium",{seed:21}));
    await tap(p, 0); const a1 = await p.evaluate(()=>GAME.st.marks[0]);
    await tap(p, 0); const a2 = await p.evaluate(()=>({m:GAME.st.marks[0], svg:!!GAME.cells[0].querySelector('svg.cr-crown')}));
    await tap(p, 0); const a3 = await p.evaluate(()=>GAME.st.marks[0]);
    ok("tap cycles a square: ✕, then a crown, then empty", a1===1 && a2.m===2 && a2.svg && a3===0, JSON.stringify([a1,a2,a3]));
    // a drag rules out a whole row
    const [x1,y1]=await cellXY(p, 7), [x2,y2]=await cellXY(p, 13);
    await p.mouse.move(x1,y1); await p.mouse.down(); await p.mouse.move(x2,y2,{steps:8}); await p.mouse.up(); await p.waitForTimeout(40);
    ok("dragging across squares marks them all ✕ in one go", await p.evaluate(()=>GAME.st.marks.slice(7,14).every(m=>m===1)), await marks(p));
    await p.click('#controls .ctrl >> nth=0'); await p.waitForTimeout(40);
    ok("one undo takes back the whole drag", await p.evaluate(()=>GAME.st.marks.slice(7,14).every(m=>m===0)));
    // two crowns that clash are shown
    await tap(p, 0, 2); await tap(p, 8, 2);
    ok("two touching crowns are both marked as clashing (stripes and a red crown)", await p.evaluate(()=>GAME.cells[0].classList.contains('cr-bad') && GAME.cells[8].classList.contains('cr-bad')));
    await tap(p, 8);
    ok("taking one away clears the clash", await p.evaluate(()=>!GAME.cells[0].classList.contains('cr-bad')));
    await p.evaluate(()=>{ GAME.st.marks[3]=1; GAME.st.marks[20]=1; GAME.paint(); });
    await p.click('#controls .ctrl >> nth=1'); await p.waitForTimeout(40);
    ok("Clear ✕ removes every ✕ and keeps the crowns", await p.evaluate(()=>!GAME.st.marks.includes(1) && GAME.st.marks[0]===2));
  }

  // ---- restart and Daily ----
  { const d1 = await p.evaluate(()=>{ UL.start("medium",{seed:26}); const r0=GAME.st.reg.join(); GAME.st.marks[5]=2; UL.cur.sec=0; UL.restart(); return [r0, GAME.st.reg.join(), GAME.st.marks.join("")]; });
    ok("restart replays the identical board, empty", d1[0]===d1[1] && !/[12]/.test(d1[2]));
    const daily = pg => pg.evaluate(()=>{ UL.start(GAME.daily,{daily:UL.dailyNum()}); return GAME.st.reg.join(); });
    const a = await daily(p); const o = await open(FREE); const bb = await daily(o.p); await o.c.close();
    ok("the Daily is identical on two devices (7×7)", a===bb && a.split(",").length===49);
  }

  // ---- save and reload ----
  { await p.evaluate(()=>{ UL.start("large",{seed:27}); const s=GAME.st; s.marks[s.sol[0]]=2; s.marks[8+s.sol[1]]=2; s.marks[20]=s.marks[20]||1; GAME.paint(); UL.cur.sec=17; UL.save(); });
    await p.waitForTimeout(300);
    const snap = await p.evaluate(()=>JSON.stringify(GAME.serialize())); await p.reload(); await p.waitForTimeout(700);
    const back = await p.evaluate(()=>({st:JSON.stringify(GAME.serialize()), sec:UL.cur.sec, paused:UL.cur.paused, crowns:document.querySelectorAll('.cr-crown').length}));
    ok("reload restores the exact board, crowns, ✕ marks and time, paused", snap===back.st && (back.sec===17 || back.sec===18) && back.paused && back.crowns===2, back.sec+"s");
    await p.click('#resumeBtn');
  }

  // ---- pause ----
  { await p.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); document.dispatchEvent(new Event('visibilitychange')); });
    ok("pause: the pause screen covers the whole board", await p.evaluate(()=>{ const v=document.getElementById('pauseVeil'), R=document.getElementById('stage').getBoundingClientRect();
      for(let x=R.left+1;x<R.right;x+=6) for(let y=R.top+1;y<R.bottom;y+=6){ const e=document.elementFromPoint(x,y); if(e && !v.contains(e)) return false; } return v.classList.contains('show'); }));
    ok("a paused board ignores taps and hints", await p.evaluate(()=>{ const m=GAME.st.marks.join(""); GAME.down({clientX:200,clientY:400,preventDefault(){}}); GAME.up(); GAME.hint(); return GAME.st.marks.join("")===m; }));
    await p.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}); }); await p.click('#resumeBtn');
  }

  // ---- a full win by real finger taps ----
  { await p.evaluate(()=>{ UL.start("small",{seed:28}); UL.cur.sec=40; });
    const sol = await p.evaluate(()=>GAME.st.sol.map((c,r)=>r*GAME.st.n+c));
    for(const i of sol) await tap(p, i, 2);
    await p.waitForTimeout(2400);
    const w = await p.evaluate(()=>({over:UL.cur.over, veil:document.getElementById('endVeil').classList.contains('show'), title:document.getElementById('endTitle').textContent,
      score:UL.cur.score, sec:UL.cur.sec, recs:UL.kv("records",[]), share:UL.cur.shareTxt}));
    ok("placing every crown by finger solves it and shows the win card", w.over && w.veil && /All crowned/.test(w.title), JSON.stringify({over:w.over, veil:w.veil, title:w.title}));
    ok("score = 100 + seconds under 100", Math.abs(w.score-(100+Math.max(0,100-w.sec)))<=1, w.score+" at "+w.sec+"s");
    ok("the win is recorded", w.recs.length===1 && w.recs[0].w===1 && w.recs[0].sc===w.score);
    console.log("      share text: "+String(w.share).replace(/\n/g," / "));
    await p.click('#endClose').catch(()=>{}); await p.click('#tabTrends'); await p.waitForTimeout(200);
    ok("Trends shows the record", await p.evaluate(()=>!!document.querySelector('.rank-card .rating')));
    await p.click('#tabPlay').catch(()=>{});
  }
  // ---- a wrong full board doesn't win ----
  { const r = await p.evaluate(()=>{ UL.start("tiny",{seed:29}); const s=GAME.st, n=s.n; for(let r=0;r<n;r++) s.marks[r*n+((s.sol[r]+1)%n)]=2; GAME.paint(); GAME.check(); return {over:UL.cur.over, bad:document.querySelectorAll('.cr-bad').length}; });
    ok("a full board that breaks the rules doesn't end the game and shows the clashes", !r.over && r.bad>0, JSON.stringify(r)); }
  // ---- giving up: New game on an unfinished board records a loss (shell) ----
  { await p.evaluate(()=>UL.start("tiny",{seed:30}));
    const l = await p.evaluate(async()=>{ UL.end({won:false, title:"Not this time", line:"Warm-up unfinished"}); await new Promise(r=>setTimeout(r,300)); return {over:UL.cur.over, recs:UL.kv("records",[]), title:document.getElementById('endTitle').textContent, party:getComputedStyle(document.getElementById('endTitle'),'::before').content}; });
    ok("a loss reaches the end card and is recorded, with no party emoji", l.over && l.recs.length===2 && l.recs[1].w===0 && !/🎉/.test(l.party), JSON.stringify({n:l.recs.length, party:l.party}));
    await p.click('#endClose').catch(()=>{}); }

  // ---- hints: right, 3 free, then the paywall ----
  { const h = await p.evaluate(()=>{ UL.start("medium",{seed:31}); const s=GAME.st, n=s.n, got=[]; const T=UL.toast; const msgs=[]; UL.toast=m=>msgs.push(m);
      // a wrong crown first
      const wrong=(s.sol[0]+2)%n; s.marks[wrong]=2; GAME.paint(); GAME.hint(); got.push(GAME.cells[wrong].classList.contains('cr-hint'));
      s.marks[wrong]=0; GAME.paint(); GAME.cells.forEach(c=>c.classList.remove('cr-hint'));
      // then a square pointed at must hold a crown
      for(let k=0;k<2;k++){ GAME.hint(); const i=GAME.cells.findIndex(c=>c.classList.contains('cr-hint') && !GAME.st.marks[GAME.cells.indexOf(c)]); got.push(i>=0 && s.sol[(i/n)|0]===i%n); if(i>=0){ s.marks[i]=2; GAME.paint(); GAME.cells[i].classList.remove('cr-hint'); } }
      const pro0=document.getElementById('proVeil').classList.contains('show'); GAME.hint(); UL.toast=T;
      return {got, msgs, hints:s.hints, pro0, pro:document.getElementById('proVeil').classList.contains('show'), label:GAME.hintBtn.textContent}; });
    ok("a hint first points at a wrong crown, then shows squares where a crown belongs", h.got.every(Boolean) && h.hints===3 && !h.pro0, JSON.stringify(h.got)+" "+h.msgs.join(" | "));
    ok("a fourth hint opens the Pro paywall", h.pro && /0/.test(h.label), h.label);
    await p.click('#proClose');
  }
  { const s = await p.evaluate(async()=>{ UL.start("tiny",{seed:32}); UL.cur.sec=500; GAME.hint(); const st=GAME.st; st.sol.forEach((c,r)=>st.marks[r*st.n+c]=2); GAME.paint(); GAME.check(); await new Promise(r=>setTimeout(r,1100)); return {score:UL.cur.score, hints:st.hints, over:UL.cur.over}; });
    ok("a hint costs 25 points; slow play earns no time bonus", s.over && s.score===Math.max(10, 60-25*s.hints), JSON.stringify(s));
    await p.click('#endClose').catch(()=>{}); }

  // ---- Pro ----
  { const o = await open(PRO);
    ok("with Pro, Master is a 10×10 board", await o.p.evaluate(()=>{ UL.start("giant",{seed:33}); return GAME.st.n===10 && document.querySelectorAll('.cr-cell').length===100; }));
    ok("with Pro, hints are unlimited", await o.p.evaluate(()=>{ UL.start("large",{seed:34}); for(let k=0;k<5;k++) GAME.hint(); return GAME.st.hints===5 && !document.getElementById('proVeil').classList.contains('show') && /∞/.test(GAME.hintBtn.textContent); }));
    const t = await o.p.evaluate(async()=>{ UL.start("large",{seed:35}); UL.cur.sec=60; const tiers=[]; const orig=UL.praise; UL.praise=(el,tier)=>{ tiers.push(tier); return orig(el,tier); };
      const s=GAME.st; s.sol.forEach((c,r)=>s.marks[r*s.n+c]=2); GAME.paint(); GAME.check(); await new Promise(r=>setTimeout(r,1100)); UL.praise=orig; return {over:UL.cur.over, tiers}; });
    ok("with Pro, a Hard board solved fast with no help or undo earns top praise", t.over && t.tiers.includes(4), JSON.stringify(t.tiers));
    const t2 = await o.p.evaluate(async()=>{ UL.start("small",{seed:36}); UL.cur.sec=95; const tiers=[]; const orig=UL.praise; UL.praise=(el,tier)=>{ tiers.push(tier); return orig(el,tier); };
      const s=GAME.st; GAME.hint(); s.sol.forEach((c,r)=>s.marks[r*s.n+c]=2); GAME.paint(); GAME.check(); await new Promise(r=>setTimeout(r,1100)); UL.praise=orig; return tiers; });
    ok("a small board finished with a hint gets no superlative", !t2.includes(4) && !t2.includes(3), JSON.stringify(t2));
    await o.c.close(); }

  // ---- the logic over many seeded boards ----
  const logic = await p.evaluate(()=>{ const out={}, bad=[];
    for(const L of GAME.levels){ let ms=0;
      for(let k=0;k<(L.n>=10?60:200);k++){ UL.rng.s=5000+k*7919; const t0=performance.now(); const m=CR.make(L.n); ms=Math.max(ms, performance.now()-t0);
        const n=L.n; if(m.reg.length!==n*n) bad.push(L.id+": size");
        const cnt=new Array(n).fill(0); m.reg.forEach(a=>cnt[a]++); if(cnt.some(c=>!c)) bad.push(L.id+": an empty area");
        if(cnt.filter(c=>c===1).length>1) bad.push(L.id+": more than one single-square area");
        for(let a=0;a<n;a++){ const cells=m.reg.map((x,i)=>x===a?i:-1).filter(i=>i>=0), seen=new Set([cells[0]]), st=[cells[0]]; while(st.length){ const i=st.pop(); for(const j of CR.nbrs(n,i)) if(m.reg[j]===a && !seen.has(j)){ seen.add(j); st.push(j); } } if(seen.size!==cells.length) bad.push(L.id+": an area in pieces"); }
        const crowns=m.sol.map((c,r)=>r*n+c); if(CR.clash(n,m.reg,crowns).size) bad.push(L.id+": the answer breaks a rule");
        const sols=CR.solve(n,m.reg,2); if(sols.length!==1 || sols[0].join()!==m.sol.join()) bad.push(L.id+": not exactly one answer");
        if(!CR.logical(n,m.reg).ok) bad.push(L.id+": needs guessing"); }
      out[L.id]="slowest "+ms.toFixed(0)+"ms"; }
    return {out, bad:[...new Set(bad)]}; });
  ok("200 seeded boards per size (60 at 10×10): areas joined, the answer keeps every rule, it is the only answer, and it can be reached by reasoning without guessing", logic.bad.length===0, logic.bad.join(", ")||JSON.stringify(logic.out));

  // ---- fits a small phone ----
  { const o = await open(PRO, {width:360,height:640});
    for(const id of ["tiny","medium","large","giant"]){
      const f = await o.p.evaluate(id=>{ UL.start(id,{seed:40}); const st=document.getElementById('stage').getBoundingClientRect(), bd=document.querySelector('.cr-board').getBoundingClientRect(),
          cs=GAME.cells.map(e=>e.getBoundingClientRect()); const sb=document.querySelector('.statusbar').getBoundingClientRect();
        return {out:bd.left<st.left-1||bd.right>st.right+1||bd.top<st.top-1||bd.bottom>st.bottom+1, cell:Math.round(Math.min(...cs.map(r=>Math.min(r.width,r.height)))),
          scroll:document.documentElement.scrollHeight>innerHeight+1, wide:document.documentElement.scrollWidth>innerWidth, row:Math.round(sb.height)}; }, id);
      ok("360×640, "+id+": board inside the stage, no scrolling, squares at least 30px, status on one row", !f.out && !f.scroll && !f.wide && f.cell>=30 && f.row<=34, "smallest square "+f.cell+"px, status "+f.row+"px"); }
    await o.c.close(); }
  ok("nothing fetched from the network", ext.length===0, ext.join(","));
  ok("no page errors", errs.length===0, errs.join(" | "));
  await b.close();
})();
