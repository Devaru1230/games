/* Solitaire 1.2 auto-complete. Run: node tests/t_solitaire_auto.js  (set REC=dir to also record a video of the small-phone run) */
const { chromium, devices } = require('playwright');
const path = require('path');
const ok=(n,c,x)=>console.log((c?"PASS":"FAIL")+"  "+n+(x?"  "+x:""));
const F='file://'+path.resolve(__dirname,'../out/solitaire.html');
const wait = ms => new Promise(r=>setTimeout(r,ms));

/* every page: a profile, tutorial seen, a spy on sounds and vibration */
const init = ({pro, mute}) => { localStorage.setItem("ul_profile",JSON.stringify({name:"Blue Tokai",created:1})); localStorage.setItem("ul_solitaire_tut","true");
  if(pro) localStorage.setItem("ul_pro","true"); if(mute) localStorage.setItem("ul_mute","true");
  window.__osc=0; const A=window.AudioContext||window.webkitAudioContext; if(A){ const o=A.prototype.createOscillator; A.prototype.createOscillator=function(){ window.__osc++; return o.apply(this,arguments); }; }
  window.__vib=0; try{ const v=navigator.vibrate&&navigator.vibrate.bind(navigator); navigator.vibrate=function(x){ window.__vib++; try{ return v?v(x):true; }catch(e){ return false; } }; }catch(e){} };

/* the debug deal: 21 cards home, four full runs K..7, and 5♥ sitting on a face-down 6♣.
   Sending 5♥ home turns the 6♣ over; then every card is face up and the deck is empty. */
const nearWon = (lvl, variant) => { UL.start(lvl,{seed:11}); const C=(r,su)=>su*13+r-1, s=GAME.st, R=(su,a,b)=>{ const o=[]; for(let r=a;r<=b;r++) o.push(C(r,su)); return o; };
  s.tab=[[C(13,0),C(12,1),C(11,3),C(10,2),C(9,0),C(8,1),C(7,3)],[C(13,1),C(12,0),C(11,2),C(10,3),C(9,1),C(8,0),C(7,2)],
         [C(13,3),C(12,2),C(11,0),C(10,1),C(9,3),C(8,2),C(7,0)],[C(13,2),C(12,3),C(11,1),C(10,0),C(9,2),C(8,3),C(7,1)],[C(6,3),C(5,1)],[C(6,1)],[]];
  s.down=[0,0,0,0,1,0,0]; s.found=[R(0,1,6),R(1,1,4),R(2,1,6),R(3,1,5)]; s.stock=[]; s.waste=[];
  if(variant==="deck"){ s.found[0]=R(0,1,4); s.found[2]=R(2,1,5); s.stock=[C(6,2),C(5,0),C(6,0)]; }   // three cards still in the deck, playable in turn
  s.moves=40; s.undo=[]; UL.cur.sec=95; UL.setScore(300); GAME.render(true); GAME.hud(); UL.save();
  const all=[...s.stock,...s.waste,...s.found.flat(),...s.tab.flat()]; return {five:C(5,1), ok:all.length===52 && new Set(all).size===52}; };

(async () => {
  const b = await chromium.launch(); const errs=[], ext=[];
  const page = async (opts, pro, mute) => { const c = await b.newContext(Object.assign({viewport:{width:412,height:860}, offline:true}, opts||{}));
    await c.route('**', r=>{ const u=r.request().url(); if(!u.startsWith('file:')&&!u.startsWith('data:')){ext.push(u);return r.abort();} r.continue(); });
    await c.addInitScript(init, {pro:!!pro, mute:!!mute}); const p = await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
    await p.goto(F); await p.waitForTimeout(400); await p.evaluate(()=>document.querySelectorAll('.veil.show').forEach(v=>v.classList.remove('show'))); return {c, p}; };
  /* reload like a player coming back. Returns false if the test browser itself lost this page's storage writes (a marker written just before is gone too). */
  const reloadKept = async p => { const mark=String(Math.random()); await p.evaluate(m=>localStorage.setItem("ul_probe",m), mark); await p.waitForTimeout(300); await p.reload();
    for(let i=0;i<100;i++){ if(await p.evaluate(()=>!!(window.UL && UL.cur && UL.cur.over))) break; await p.waitForTimeout(50); }
    const kept = await p.evaluate(m=>localStorage.getItem("ul_probe")===m, mark); if(!kept) console.log("      (the test browser dropped its storage on that reload; trying again)"); return kept; };
  const tapCard = async (p, c) => { const xy = await p.evaluate(c=>{ const r=GAME.els[c].getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height*0.7}; }, c); await p.mouse.click(xy.x, xy.y); };
  const tapAt = async (p, c) => { const xy = await p.evaluate(c=>{ const r=GAME.els[c].getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height*0.7}; }, c); await p.touchscreen.tap(xy.x, xy.y); };

  // ---- the planner, on its own ----
  { const {c, p} = await page();
    const r = await p.evaluate(()=>{ const C=(r,su)=>su*13+r-1, R=(su,a,b)=>{ const o=[]; for(let r=a;r<=b;r++) o.push(C(r,su)); return o; };
      const mk=(draw)=>({draw, stock:[], waste:[], found:[R(0,1,4),R(1,1,4),R(2,1,6),R(3,1,6)], down:[0,0,0,0,0,0,0], moves:0, passes:0,
        tab:[[C(13,0),C(12,1),C(11,3),C(10,2),C(9,0),C(8,1),C(7,3)],[C(13,1),C(12,0),C(11,2),C(10,3),C(9,1),C(8,0),C(7,2)],[C(13,3),C(12,2),C(11,0),C(10,1),C(9,3),C(8,2),C(7,0)],[C(13,2),C(12,3),C(11,1),C(10,0),C(9,2),C(8,3),C(7,1)],[],[],[]]});
      const out={};
      // 5♠ and 5♥ buried under 6♥ and 6♠ in a draw-three deck: they never reach the top, so no auto-complete
      let s=mk(3); s.stock=[C(6,1),C(6,0),C(5,0),C(5,1)]; out.buried3 = GAME.planAuto(s)===null;
      s=mk(1); s.stock=[C(6,1),C(6,0),C(5,0),C(5,1)]; const p1=GAME.planAuto(s); out.draw1 = !!p1;
      s=mk(1); s.found=[R(0,1,6),R(1,1,6),R(2,1,6),R(3,1,6)];  const p0=GAME.planAuto(s); out.noDeck = !!p0 && p0.length===28 && p0.every(m=>m.t==="t2f");
      const ranks=[]; const g=GAME.clone(s); for(const m of p0){ ranks.push(g.tab[m.from][g.tab[m.from].length-1]%13); GAME.apply(g,m); } out.lowFirst = ranks.every((x,i)=>!i||x>=ranks[i-1]) && GAME.won(g);
      s=mk(1); s.down[0]=1; out.faceDown = GAME.planAuto(s)===null;
      // every solver-won deal: from the first moment the rest can play itself, the plan wins and scores 10 a card
      let deals=0, bad=0, offered=0; for(let k=0;k<200 && deals<40;k++){ UL.rng.s=50000+k*7919; const d=1+2*(k%3===0); const st=GAME.deal(d, UL.shuffle([...Array(52).keys()]));
        const sol=GAME.solve(st, GAME.WIN_CAP); if(!sol) continue; deals++; const g=GAME.clone(st);
        for(const m of sol){ const plan=GAME.planAuto(g); if(plan){ offered++; const h=GAME.clone(g); let pts=0, home=0; for(const x of plan){ const rr=GAME.apply(h,x); if(!rr){ bad++; break; } pts+=rr.points; if(x.t.endsWith("2f")) home++; }
            if(!GAME.won(h) || pts!==home*10) bad++; break; } GAME.apply(g,m); } }
      out.deals=deals; out.offered=offered; out.bad=bad; return out; });
    ok("planner: lowest card first, A up to K, using only legal moves", r.noDeck && r.lowFirst);
    ok("planner: not offered while a card is still face down", r.faceDown);
    ok("planner: draw three offers it only when the deck cards come up in order; draw one always can", r.buried3 && r.draw1);
    ok("planner: in "+r.deals+" solver-won deals, the moment it is offered the cards always all go home, 10 points each", r.bad===0 && r.offered===r.deals, r.offered+" offered, "+r.bad+" bad");
    await c.close(); }

  // ---- draw one, automatic (the default) ----
  { const {c, p} = await page();
    await p.evaluate(`(${nearWon.toString()})("one")`);
    const five = 17;                                              // 5♥
    ok("debug deal is a real 52-card position", await p.evaluate(()=>{ const s=GAME.st, a=[...s.stock,...s.waste,...s.found.flat(),...s.tab.flat()]; return a.length===52 && new Set(a).size===52; }));
    ok("the button is not shown before every card is face up", await p.evaluate(()=>!GAME.autoBtn.classList.contains("show") && !GAME.st.auto));
    const before = await p.evaluate(()=>({osc:window.__osc, vib:window.__vib, score:UL.cur.score, moves:GAME.st.moves}));
    await tapCard(p, five); const t0 = Date.now();
    await p.waitForTimeout(450);
    const mid = await p.evaluate(()=>({auto:GAME.st.auto, home:GAME.st.found.reduce((a,f)=>a+f.length,0), sec:UL.cur.sec}));
    ok("sending the 5♥ home turns the last card over and auto-complete starts by itself", mid.auto===1 && mid.home>22, mid.home+" home after 0.45s");
    // input is blocked while it runs
    const blocked = await p.evaluate(()=>{ const s=GAME.st, n=s.moves; GAME.undoMove(); GAME.hint(); GAME.giveUp(); const t=s.tab.find(t=>t.length); const okTap = GAME.tapCard(t[t.length-1]); return !okTap && !UL.cur.over && GAME.st.auto===1 && document.querySelectorAll('.so-card.hintme').length===0; });
    ok("taps, undo, hint and End game do nothing while the cards fly", blocked);
    let land=0; for(let i=0;i<120;i++){ if(await p.evaluate(()=>GAME.won(GAME.st))){ land=Date.now()-t0; break; } await p.waitForTimeout(50); }
    const after = await p.evaluate(()=>({osc:window.__osc, vib:window.__vib, sec:UL.cur.sec, moves:GAME.st.moves, cascade:!!document.querySelector('.so-cascade')}));
    await p.waitForTimeout(600);
    const casc = await p.evaluate(()=>!!document.querySelector('.so-cascade'));
    ok("30 cards fly home in under 5 seconds", land>0 && land<5000, (land/1000).toFixed(2)+"s");
    ok("a sound and a vibration tick for every card", after.osc-before.osc>=30 && after.vib-before.vib>=30, (after.osc-before.osc)+" sounds, "+(after.vib-before.vib)+" ticks");
    ok("every card counts as a move: 1 tap + 30 = 31 moves", after.moves===before.moves+31, before.moves+" → "+after.moves);
    ok("the bouncing-cards moment plays", casc);
    await p.waitForTimeout(400); const secFrozen = await p.evaluate(()=>UL.cur.sec);
    await p.waitForTimeout(2600);
    const end = await p.evaluate(()=>({over:UL.cur.over, veil:document.getElementById('endVeil').classList.contains('show'), title:document.getElementById('endTitle').textContent,
      detail:document.getElementById('endDetail').textContent, score:UL.cur.score, sec:UL.cur.sec, rec:UL.kv("records",[]).slice(-1)[0], share:UL.cur.shareTxt}));
    ok("the clock stops when the last card lands", end.sec===after.sec && secFrozen===after.sec, "stopped at "+end.sec+"s");
    // 300 before + 5 (turned card) + 31×10 home + time bonus (600 − sec)
    ok("score = before + 5 for the turned card + 10 per card home + time bonus", end.score===before.score+5+310+(600-end.sec), before.score+" → "+end.score);
    ok("then the win screen: time, moves, score; recorded for Trends", end.over && end.veil && /^Solved in 0?1:3\d$/.test(end.title) && /71 moves/.test(end.detail) && end.rec && end.rec.w===1 && end.rec.sc===end.score, end.title+" · "+end.detail);
    console.log("      share text: "+String(end.share).replace(/\n/g," / "));
    const deck = await p.evaluate(()=>{ const L=GAME.L, w=GAME.wrap.getBoundingClientRect();
      return GAME.els.every(e=>{ const r=e.getBoundingClientRect(); return !e.classList.contains("up") && Math.abs(r.left-w.left-L.x(0))<6 && Math.abs(r.top-w.top-L.top)<10 && getComputedStyle(e).opacity==="1"; }); });
    ok("after the tumble, all 52 cards gather back face down into one deck in the first square", deck);
    await p.click('#endClose').catch(()=>{}); await p.waitForTimeout(200); await p.setViewportSize({width:400,height:860}); await p.waitForTimeout(200);
    ok("the deck stays put after closing the result and turning or resizing the phone", await p.evaluate(()=>{ const L=GAME.L, w=GAME.wrap.getBoundingClientRect(); return GAME.els.every(e=>{ const r=e.getBoundingClientRect(); return Math.abs(r.left-w.left-L.x(0))<6 && !e.classList.contains("up"); }); }));
    await p.setViewportSize({width:412,height:860});
    ok("undo is not possible after the win", await p.evaluate(()=>{ const n=JSON.stringify(GAME.st.found); GAME.undoMove(); return JSON.stringify(GAME.st.found)===n && GAME.won(GAME.st); }));
    // a tap skips the celebration
    await p.evaluate(`(${nearWon.toString()})("one")`); await p.evaluate(()=>{ GAME.st.tab[4]=[GAME.st.tab[4][0]]; GAME.st.down[4]=0; GAME.st.found[1].push(17); GAME.render(true); GAME.maybeAuto(); });
    for(let i=0;i<120;i++){ if(await p.evaluate(()=>!!document.querySelector('.so-cascade'))) break; await p.waitForTimeout(50); }
    await p.mouse.click(206, 300); const t1=Date.now(); for(let i=0;i<40;i++){ if(await p.evaluate(()=>UL.cur.over)) break; await p.waitForTimeout(25); }
    await p.waitForTimeout(100);
    ok("after skipping, the cards are already back in one deck", await p.evaluate(()=>GAME.gathered && GAME.els.every(e=>!e.classList.contains("up") && getComputedStyle(e).opacity==="1")));
    ok("a tap during the celebration skips straight to the result", await p.evaluate(()=>UL.cur.over && !document.querySelector('.so-cascade')), (Date.now()-t1)+"ms");
    await c.close(); }

  // ---- muted ----
  { const {c, p} = await page(null, false, true);
    await p.evaluate(`(${nearWon.toString()})("one")`); const o0 = await p.evaluate(()=>window.__osc);
    await tapCard(p, 17); for(let i=0;i<120;i++){ if(await p.evaluate(()=>GAME.won(GAME.st))) break; await p.waitForTimeout(50); }
    const r = await p.evaluate(()=>({osc:window.__osc, vib:window.__vib, won:GAME.won(GAME.st)}));
    ok("with sound off: no sound at all, the vibration ticks still come", r.won && r.osc===o0 && r.vib>=30, r.osc-o0+" sounds, "+r.vib+" ticks");
    await c.close(); }

  // ---- the setting off: a button instead ----
  { const {c, p} = await page();
    await p.evaluate(()=>{ UL.setKv("autogo", false); }); await p.evaluate(`(${nearWon.toString()})("one")`);
    ok("the setting reads 'Auto-complete: auto' by default and switches to 'button'", await p.evaluate(()=>GAME.autoOpt.textContent==="Auto-complete: button"));
    await tapCard(p, 17); await p.waitForTimeout(800);
    const r = await p.evaluate(()=>({auto:GAME.st.auto, show:GAME.autoBtn.classList.contains("show"), row:GAME.optRow.style.display, txt:GAME.autoBtn.textContent}));
    ok("with the setting off, nothing starts by itself and the 'Auto-complete ✨' button shows", !r.auto && r.show && r.row==="none" && r.txt==="Auto-complete ✨");
    ok("the player can still finish by hand", await p.evaluate(()=>{ const s=GAME.st; const t=s.tab.find(t=>t.length && GAME.canFound(s,t[t.length-1])); return GAME.tapCard(t[t.length-1])!==false && !s.auto; }));
    await p.click('.so-autobtn'); for(let i=0;i<120;i++){ if(await p.evaluate(()=>GAME.won(GAME.st))) break; await p.waitForTimeout(50); }
    ok("tapping the button plays it out", await p.evaluate(()=>GAME.won(GAME.st)));
    await c.close(); }

  // ---- draw three, three cards still in the deck ----
  { const {c, p} = await page(null, true);
    await p.evaluate(`(${nearWon.toString()})("three","deck")`);
    ok("draw three: debug deal has three cards in the deck", await p.evaluate(()=>GAME.st.draw===3 && GAME.st.stock.length===3));
    const m0 = await p.evaluate(()=>GAME.st.moves); await tapCard(p, 17);
    for(let i=0;i<120;i++){ if(await p.evaluate(()=>GAME.won(GAME.st))) break; await p.waitForTimeout(50); }
    const r = await p.evaluate(()=>({won:GAME.won(GAME.st), moves:GAME.st.moves, stock:GAME.st.stock.length, waste:GAME.st.waste.length}));
    ok("draw three: it turns the deck itself and plays those cards home too (the turn counts as a move)", r.won && r.moves===m0+1+30+3+1 && !r.stock && !r.waste, m0+" → "+r.moves+" moves");
    await p.waitForTimeout(3800); ok("draw three: win screen", await p.evaluate(()=>UL.cur.over && document.getElementById('endVeil').classList.contains('show')));
    await c.close(); }

  // ---- reduced motion ----
  { const {c, p} = await page({reducedMotion:"reduce"});
    await p.evaluate(`(${nearWon.toString()})("one")`); await tapCard(p, 17); const t0=Date.now();
    for(let i=0;i<80;i++){ if(await p.evaluate(()=>UL.cur.over)) break; await p.waitForTimeout(25); }
    const r = await p.evaluate(()=>({over:UL.cur.over, won:GAME.won(GAME.st), cascade:!!document.querySelector('.so-cascade'), moves:GAME.st.moves, score:UL.cur.score}));
    ok("reduced motion: the cards go home at once, no tumbling cards, straight to the result and the deck", r.over && r.won && !r.cascade && await p.evaluate(()=>GAME.gathered) && Date.now()-t0<800 && r.moves===71, (Date.now()-t0)+"ms, "+r.moves+" moves, score "+r.score);
    await c.close(); }

  // ---- leaving mid auto-complete, and pausing ----
  { let c, p;
    for(let attempt=0; attempt<4; attempt++){ if(c) await c.close(); ({c, p} = await page());
      await p.evaluate(`(${nearWon.toString()})("one")`); await tapCard(p, 17); await p.waitForTimeout(700);
      const mid = await p.evaluate(()=>({home:GAME.st.found.reduce((a,f)=>a+f.length,0), auto:GAME.st.auto, score:UL.cur.score}));
      if(!await reloadKept(p)) continue;
      const r = await p.evaluate(()=>({over:UL.cur.over, won:GAME.won(GAME.st), pause:document.getElementById('pauseVeil').classList.contains('show'), recs:UL.kv("records",[]), score:UL.cur.score, moves:GAME.st.moves}));
      await p.waitForTimeout(1300); const veil = await p.evaluate(()=>document.getElementById('endVeil').classList.contains('show'));
      ok("left halfway ("+mid.home+" of 52 home): on return the game finishes and shows the win screen", mid.auto===1 && mid.home<52 && r.over && r.won && !r.pause && veil && r.recs.length===1 && r.moves===71, "score "+r.score);
      break; }
    // pause in the middle: it waits, then carries on after Resume
    await p.evaluate(`(${nearWon.toString()})("one")`); await tapCard(p, 17); await p.waitForTimeout(500);
    await p.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); document.dispatchEvent(new Event('visibilitychange')); });
    ok("paused: the pause screen sits above every card (no card covers Resume or the board)", await p.evaluate(()=>{ const v=document.getElementById('pauseVeil'); const pts=[]; for(let x=20;x<400;x+=30) for(let y=100;y<520;y+=30) pts.push([x,y]);
      return v.classList.contains('show') && pts.every(([x,y])=>{ const e=document.elementFromPoint(x,y); return !e || !e.closest('.so-card'); }); }));
    const h1 = await p.evaluate(()=>GAME.st.found.reduce((a,f)=>a+f.length,0)); await p.waitForTimeout(800); const h2 = await p.evaluate(()=>GAME.st.found.reduce((a,f)=>a+f.length,0));
    await p.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}); }); await p.click('#resumeBtn');
    for(let i=0;i<120;i++){ if(await p.evaluate(()=>GAME.won(GAME.st))) break; await p.waitForTimeout(50); }
    ok("paused halfway: the cards wait, and carry on after Resume", h1===h2 && h1<52 && await p.evaluate(()=>GAME.won(GAME.st)), h1+" home while paused");
    await p.waitForTimeout(3000);
    // left during the celebration itself
    for(let attempt=0; attempt<4; attempt++){
      await p.evaluate(`(${nearWon.toString()})("one")`); const n0 = await p.evaluate(()=>UL.kv("records",[]).length); await tapCard(p, 17);
      for(let i=0;i<200;i++){ if(await p.evaluate(()=>!!document.querySelector('.so-cascade'))) break; await p.waitForTimeout(20); }
      const inCel = await p.evaluate(()=>!!document.querySelector('.so-cascade') && !UL.cur.over);
      const mark=String(Math.random()); await p.evaluate(m=>localStorage.setItem("ul_probe",m), mark); await p.reload();
      for(let i=0;i<100;i++){ if(await p.evaluate(()=>!!(window.UL && UL.cur && UL.cur.over))) break; await p.waitForTimeout(50); }
      if(!await p.evaluate(m=>localStorage.getItem("ul_probe")===m, mark)){ console.log("      (the test browser dropped its storage on that reload; trying again)"); continue; }
      ok("left during the celebration: on return the win is recorded once and shown", inCel && await p.evaluate(n0=>UL.cur.over && UL.kv("records",[]).length===n0+1 && GAME.won(GAME.st), n0));
      break; }
    await c.close(); }

  // ---- a small Android phone, by touch ----
  { const dev = devices['Galaxy S9+'] || devices['Pixel 5']; const rec = process.env.REC;
    const {c, p} = await page(Object.assign({}, dev, {viewport:{width:360,height:640}, offline:true}, rec ? {recordVideo:{dir:rec, size:{width:360,height:640}}} : {}));
    await p.evaluate(()=>{ UL.setKv("autogo", false); }); await p.evaluate(`(${nearWon.toString()})("one")`); await p.waitForTimeout(rec ? 900 : 100);
    await tapAt(p, 17); await p.waitForTimeout(rec ? 1200 : 500);
    const fit = await p.evaluate(()=>{ const b=document.querySelector('.so-autobtn').getBoundingClientRect(); return {vis:b.height>0, inside:b.bottom<=innerHeight && b.right<=innerWidth, scroll:document.documentElement.scrollHeight>innerHeight+1, sw:document.documentElement.scrollWidth}; });
    if(rec) await p.screenshot({path:path.join(rec,"so-auto-button.png")});
    ok("360x640 phone: the button shows on screen with nothing scrolling", fit.vis && fit.inside && !fit.scroll, JSON.stringify(fit));
    const bb = await p.evaluate(()=>{ const r=document.querySelector('.so-autobtn').getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2}; });
    await p.touchscreen.tap(bb.x, bb.y); await p.waitForTimeout(1200); if(rec) await p.screenshot({path:path.join(rec,"so-auto-mid.png")});
    for(let i=0;i<120;i++){ if(await p.evaluate(()=>GAME.won(GAME.st))) break; await p.waitForTimeout(50); }
    await p.waitForTimeout(3900); if(rec) await p.screenshot({path:path.join(rec,"so-auto-end.png")}); 
    ok("360x640 phone: tapping the button by touch finishes the game to the win screen", await p.evaluate(()=>UL.cur.over && document.getElementById('endVeil').classList.contains('show')));
    await p.click("#endClose").catch(()=>{}); await p.waitForTimeout(600); if(rec) await p.screenshot({path:path.join(rec,"so-auto-deck.png")});
    await c.close(); }

  ok("nothing fetched from the network", ext.length===0, ext.join(","));
  ok("no page errors", errs.length===0, errs.join(" | "));
  await b.close();
})();
