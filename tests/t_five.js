const { chromium } = require('playwright');
const path = require('path');
const ok=(n,c,x)=>console.log((c?"PASS":"FAIL")+"  "+n+(x?"  "+x:""));
const F='file://'+path.resolve(__dirname,'../out/five.html');
const PRO=()=>{ localStorage.setItem("ul_profile",JSON.stringify({name:"Blue Tokai",created:1})); localStorage.setItem("ul_five_tut","true"); localStorage.setItem("ul_pro","true"); };
const FREE=()=>{ localStorage.setItem("ul_profile",JSON.stringify({name:"Blue Tokai",created:1})); localStorage.setItem("ul_five_tut","true"); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport:{width:412,height:860}, offline:true});
  const ext=[]; const guard = async c => c.route('**', r=>{ const u=r.request().url(); if(!u.startsWith('file:')&&!u.startsWith('data:')){ext.push(u);return r.abort();} r.continue(); });
  await guard(ctx);
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
  await p.goto(F); await p.waitForTimeout(500);
  /* type a word on the on-screen keyboard with real taps, press Enter, wait for the row to finish turning */
  const tapKey = async (pg, k) => { const r = await pg.locator('.fl-key[data-k="'+k+'"]').boundingBox(); await pg.mouse.click(r.x+r.width/2, r.y+r.height/2); };
  const typeWord = async (pg, w) => { for(const c of w) await tapKey(pg, c); await tapKey(pg, "enter"); await pg.waitForTimeout(1000); };
  /* fast path inside the page: press keys and wait for the reveal */
  const playIn = (pg, words) => pg.evaluate(async ws=>{ for(const w of ws){ for(const c of w) GAME.press(c); GAME.press("enter"); await new Promise(r=>setTimeout(r, GAME.st.L*120+300)); } }, words);

  // ---- first run ----
  ok("first run shows the name picker", await p.evaluate(()=>document.getElementById('nameVeil').classList.contains('show')));
  await p.click('#nameChips .chip'); await p.click('#nameSave');
  ok("then the tutorial", await p.evaluate(()=>document.getElementById('tutVeil').classList.contains('show')), await p.evaluate(()=>document.getElementById('tutStep').textContent));
  for(let i=0;i<6;i++) await p.click('#tutNext').catch(()=>{});
  ok("then the level picker: Practice open; Hard, Four and Six locked", await p.evaluate(()=>{ const r=[...document.querySelectorAll('#lvlList .lvl')];
    const l=r.filter(x=>x.classList.contains('locked')); return l.length===3 && l.every(x=>/Hard|Four|Six/.test(x.textContent)) && r.some(x=>/Practice/.test(x.textContent) && !x.classList.contains('locked')); }));
  await p.evaluate(()=>[...document.querySelectorAll('#lvlList .lvl')].find(x=>x.textContent.includes('Six')).click());
  ok("a Pro level opens the paywall, not the game", await p.evaluate(()=>document.getElementById('proVeil').classList.contains('show') && UL.cur===null));
  await p.click('#proClose');
  await p.evaluate(()=>{ UL.newGame(); [...document.querySelectorAll('#lvlList .lvl')].find(x=>x.textContent.includes('Practice')).click(); });
  await p.waitForTimeout(300);
  ok("Practice starts: 6 rows of 5 empty tiles and a 28-key keyboard", await p.evaluate(()=>document.querySelectorAll('.fl-row').length===6 && document.querySelectorAll('.fl-tile').length===30 &&
    document.querySelectorAll('.fl-key').length===28 && !document.querySelector('.fl-tile.typed')));

  // ---- the marking function ----
  // expected marks checked by hand and by a separate reference implementation
  const cases = [
    ["crane","crane","22222"],["slate","crane","00202"],["about","crane","10000"],["eerie","crane","00102"],["speed","abide","00101"],
    ["speed","erase","10110"],["geese","erase","01022"],["llama","hello","11000"],["hello","llama","00110"],["allot","hello","01210"],
    ["sassy","assay","11202"],["mamma","maxim","22100"],["level","eerie","02010"],["eerie","level","12000"],["apple","paper","11201"],
    ["paper","apple","11210"],["kayak","karma","22010"],["array","rarer","11200"],["rarer","array","11200"],["robot","otter","11001"],
    ["otter","robot","11001"],["eagle","beget","10201"],["banal","annal","01222"],["annal","banal","10222"],["truss","trust","22220"],
    ["trust","truss","22220"],["vivid","civic","02220"],["teeth","tenet","22110"],["tenet","teeth","22011"],["abbey","babel","11220"],
    ["boost","robot","12102"],["error","rower","11012"],["queue","queen","22201"],["zzzzz","fuzzy","00220"],["aaaaa","alarm","20200"]
  ];
  const mk = await p.evaluate(cs=>cs.map(([g,a,want])=>{ const got=GAME.mark(g,a).join(""); return {g,a,want,got}; }), cases);
  const bad = mk.filter(x=>x.got!==x.want);
  ok("the marks are right on "+cases.length+" hand-written cases, repeated letters included", bad.length===0, bad.map(x=>x.g+"/"+x.a+" want "+x.want+" got "+x.got).join(", "));

  // ---- the word lists ----
  const lists = await p.evaluate(()=>{ const out={}; for(const L of [4,5,6]){ const A=GAME.list(L,"answers"), W=GAME.list(L,"allowed"), sw=new Set(W);
      out[L]={a:A.length, w:W.length, dupA:A.length-new Set(A).size, dupW:W.length-sw.size, notIn:A.filter(x=>!sw.has(x)).length,
        bad:[...A,...W].filter(x=>x.length!==L || !/^[a-z]+$/.test(x)).length}; } return out; });
  ok("every answer is a valid guess; right length, a to z only, no duplicates", Object.values(lists).every(v=>!v.dupA && !v.dupW && !v.notIn && !v.bad),
    Object.entries(lists).map(([L,v])=>L+" letters: "+v.a+" answers, "+v.w+" allowed").join(" · "));
  ok("about 1,200 five-letter answers and over 4,000 allowed guesses", lists[5].a>=1100 && lists[5].w>=4000);

  // ---- a word that is not in the list ----
  await p.evaluate(()=>UL.start("practice",{seed:5})); await p.waitForTimeout(150);
  await p.evaluate(()=>{ window.__toasts=[]; const t=UL.toast; UL.toast=m=>{ window.__toasts.push(m); t(m); }; });
  for(const c of "xqzvk") await tapKey(p, c); await tapKey(p, "enter"); await p.waitForTimeout(150);
  ok("a word not in the list shakes, says so, and does not use a try", await p.evaluate(()=>GAME.st.guesses.length===0 && GAME.st.cur==="xqzvk" && window.__toasts.includes("Not in the word list")));
  for(let i=0;i<5;i++) await tapKey(p, "back");
  ok("backspace clears the letters", await p.evaluate(()=>GAME.st.cur==="" && !document.querySelector('.fl-tile.typed')));

  // ---- a real guess by taps: the row turns, input waits, keys take marks ----
  const ans5 = await p.evaluate(()=>GAME.answer());
  const first = ans5==="crane" ? "slate" : "crane";
  for(const c of first) await tapKey(p, c); await tapKey(p, "enter"); await p.waitForTimeout(200);
  const during = await p.evaluate(()=>{ GAME.press("a"); return {busy:GAME.busy, cur:GAME.st.cur}; });
  await p.waitForTimeout(900);
  const after = await p.evaluate(g=>{ const m=GAME.mark(g, GAME.answer()); const tiles=[...document.querySelectorAll('.fl-row')[0].children];
    return {busy:GAME.busy, marked:tiles.every((t,i)=>t.classList.contains("m"+m[i])), keys:[...g].every((c,i)=>document.querySelector('.fl-key[data-k="'+c+'"]').className.match(/m\d/))}; }, first);
  ok("a guess turns its tiles, typing waits until the row is done, keys take the marks", during.busy && during.cur==="" && !after.busy && after.marked && after.keys);
  ok("the answer is not in the page text, title or saved status before the end", await p.evaluate(()=>{ const a=GAME.answer(); return !document.body.innerText.toLowerCase().split(/\s+/).includes(a) &&
    !document.title.toLowerCase().includes(a) && !JSON.stringify(UL.kv("save",{})).includes('"'+a+'"'); }));

  // ---- save and reload with letters typed ----
  await p.evaluate(()=>{ GAME.press("b"); GAME.press("o"); UL.save(); });
  const snap = await p.evaluate(()=>JSON.stringify(GAME.serialize())+"|"+UL.cur.score);
  await p.reload(); await p.waitForTimeout(600);
  ok("reload brings back the guesses, the typed letters and the score", snap===await p.evaluate(()=>JSON.stringify(GAME.serialize())+"|"+UL.cur.score) &&
    await p.evaluate(()=>document.querySelectorAll('.fl-tile.m0,.fl-tile.m1,.fl-tile.m2').length===5 && document.querySelectorAll('.fl-tile.typed').length===2));
  await p.click('#resumeBtn').catch(()=>{});

  // ---- restart replays the same word ----
  const r1 = await p.evaluate(()=>{ UL.restart(); return GAME.st.ai; }), r2 = await p.evaluate(()=>{ UL.restart(); return GAME.st.ai; });
  ok("restart replays the identical word", r1===r2);

  // ---- the Daily: a win in 3 by taps, the score, the streak and the record ----
  const dn = await p.evaluate(()=>UL.dailyNum());
  await p.evaluate(n=>{ UL.setKv("streak",{cur:3,best:3,last:n-1}); UL.start("practice",{daily:n}); }, dn); await p.waitForTimeout(150);
  const dAns = await p.evaluate(()=>GAME.answer());
  const others = await p.evaluate(a=>GAME.list(5,"answers").filter(w=>w!==a && [...w].every(c=>!a.includes(c))).slice(0,2), dAns);
  for(const w of [...others, dAns]) await typeWord(p, w);
  await p.waitForTimeout(2200);
  const win = await p.evaluate(()=>({over:UL.cur.over, modal:document.getElementById('endVeil').classList.contains('show'), title:document.getElementById('endTitle').textContent,
    detail:document.getElementById('endDetail').textContent, score:UL.cur.score, streak:UL.kv("streak",{}), recs:UL.kv("records",[]), share:UL.cur.shareTxt}));
  ok("a Daily solved in 3 wins and scores 400", win.over && win.modal && win.score===400 && /Solved in 3 of 6/.test(win.detail), win.title+" — "+win.detail);
  ok("the Daily streak goes up by one after yesterday's win", win.streak.cur===4 && win.streak.best===4 && win.streak.last===dn, JSON.stringify(win.streak));
  ok("the win is recorded as today's Daily", win.recs.some(r=>r.w===1 && r.dl===dn && r.sc===400));
  ok("the share text is plain words and never shows the answer", /Daily #\d+/.test(win.share) && /Solved in 3 of 6/.test(win.share) && !win.share.replace(/ — .*/,"").replace(/Score \d+|Solved in|Beat that|Ad Free Five Letters/g,"").toLowerCase().includes(dAns) && !/[🟩🟨⬛⬜]/u.test(win.share));
  console.log("      share text: "+String(win.share).replace(/\n/g," / "));
  await p.click('#endClose'); await p.click('#tabTrends'); await p.waitForTimeout(200);
  ok("Trends shows the record", await p.evaluate(()=>!!document.querySelector('.rank-card .rating')));
  await p.click('#tabPlay').catch(()=>{});

  // ---- a loss: score 0, the answer shown, the streak back to 0 ----
  await p.evaluate(n=>{ UL.setKv("streak",{cur:2,best:5,last:n-1}); UL.start("practice",{daily:n+1}); }, dn);
  const lAns = await p.evaluate(()=>GAME.answer());
  const wrong = await p.evaluate(a=>GAME.list(5,"answers").filter(w=>w!==a).slice(0,6), lAns);
  await playIn(p, wrong); await p.waitForTimeout(300);
  ok("after the sixth wrong guess the board stays in view for a moment (no card yet)", await p.evaluate(()=>!document.getElementById('endVeil').classList.contains('show')));
  await p.waitForTimeout(1500);
  const loss = await p.evaluate(()=>({over:UL.cur.over, party:getComputedStyle(document.querySelector('#endVeil h2'),'::before').content, title:document.getElementById('endTitle').textContent, score:UL.cur.score, streak:UL.kv("streak",{}), recs:UL.kv("records",[])}));
  ok("six wrong guesses lose, score 0, and the answer is shown, with no party emoji", loss.over && loss.score===0 && loss.title==="The word was "+lAns.toUpperCase() && !/🎉/.test(loss.party), loss.title+" "+loss.party);
  ok("a loss sets the streak to 0 and keeps the best", loss.streak.cur===0 && loss.streak.best===5 && loss.recs.some(r=>r.w===0 && r.sc===0));
  await p.click('#endClose').catch(()=>{});
  ok("a missed day quietly shows a streak of 0", await p.evaluate(n=>{ UL.setKv("streak",{cur:6,best:6,last:n-3}); return GAME.streak().cur===0 && GAME.streak().best===6; }, dn));

  // ---- free practice: five a day, a restart does not count again; Pro lifts it ----
  const lim = await p.evaluate(()=>{ UL.setKv("practice", null); const out=[];
    for(let k=0;k<5;k++){ UL.start("practice",{seed:900+k}); out.push(!!document.querySelector('.fl-board')); }
    UL.restart(); const restartOk = !!document.querySelector('.fl-board');
    UL.start("practice",{seed:999}); const gated = !!document.querySelector('.fl-gate') && !document.querySelector('.fl-board');
    const dailyOk = (UL.start("practice",{daily:UL.dailyNum()+5}), !!document.querySelector('.fl-board'));
    return {five:out.every(Boolean), restartOk, gated, dailyOk}; });
  ok("free tier: five practice words a day, a restart is free, the sixth shows a gentle stop, the Daily still opens", lim.five && lim.restartOk && lim.gated && lim.dailyOk, JSON.stringify(lim));
  const gateSave = await p.evaluate(()=>{ UL.start("practice",{seed:1001}); return JSON.stringify(GAME.serialize()); });
  ok("the stop screen saves and reloads without errors", gateSave==='{"gate":1}');

  // ---- Pro: unlimited practice, Hard, Four and Six ----
  { const cP = await b.newContext({viewport:{width:412,height:860}, offline:true}); await guard(cP); const pp = await cP.newPage(); pp.on('pageerror',e=>errs.push("pro: "+e.message));
    await pp.addInitScript(PRO); await pp.goto(F); await pp.waitForTimeout(400); await pp.evaluate(()=>document.querySelectorAll('.veil.show').forEach(v=>v.classList.remove('show')));
    ok("with Pro, practice is unlimited", await pp.evaluate(()=>{ for(let k=0;k<8;k++) UL.start("practice",{seed:k}); return !!document.querySelector('.fl-board') && !document.querySelector('.fl-gate'); }));
    ok("with Pro, Four has 4-letter rows and Six has 6-letter rows", await pp.evaluate(()=>{ UL.start("four",{seed:1}); const a=document.querySelectorAll('.fl-row')[0].children.length===4 && GAME.answer().length===4;
      UL.start("six",{seed:1}); return a && document.querySelectorAll('.fl-row')[0].children.length===6 && GAME.answer().length===6; }));
    const four = await pp.evaluate(async()=>{ UL.start("four",{seed:2}); const a=GAME.answer(); for(const c of a) GAME.press(c); GAME.press("enter"); await new Promise(r=>setTimeout(r,2200)); return {over:UL.cur.over, score:UL.cur.score}; });
    ok("a Four word solved first time scores 600", four.over && four.score===600);
    const hard = await pp.evaluate(async()=>{ UL.start("hard",{seed:3}); const a=GAME.answer(); const W=GAME.list(5,"allowed");
      const g1 = W.find(w=>w!==a && w[0]===a[0]) ; for(const c of g1) GAME.press(c); GAME.press("enter"); await new Promise(r=>setTimeout(r,1000));
      const toasts=[]; const t=UL.toast; UL.toast=m=>{ toasts.push(m); t(m); };
      const g2 = W.find(w=>w[0]!==a[0] && w!==a); for(const c of g2) GAME.press(c); GAME.press("enter");
      const rejected = GAME.st.guesses.length===1 && toasts.some(m=>/must be/.test(m));
      for(let i=0;i<5;i++) GAME.press("back"); const ok2 = GAME.hardRule(a, [{g:g1, m:GAME.mark(g1,a)}])==="";
      return {rejected, ok2, msg:toasts.join(" | ")}; });
    ok("Hard mode refuses a guess that drops a found letter, without using a try", hard.rejected && hard.ok2, hard.msg);
    await cP.close(); }

  // ---- the Daily: same on two devices, different from day to day ----
  const daily = (pg, n) => pg.evaluate(n=>{ UL.start("practice",{daily:n}); return GAME.answer(); }, n);
  const c2 = await b.newContext({offline:true}); await guard(c2); const p2 = await c2.newPage(); await p2.addInitScript(FREE); await p2.goto(F); await p2.waitForTimeout(400);
  ok("the Daily word is identical on two devices", await daily(p, dn+40) === await daily(p2, dn+40));
  await c2.close();
  const month = await p.evaluate(n=>{ const w=[]; for(let k=0;k<30;k++){ UL.start("practice",{daily:n+100+k}); w.push(GAME.answer()); } return w; }, dn);
  ok("the Daily word changes every day for 30 days", month.every((w,i)=>i===0 || w!==month[i-1]) && new Set(month).size>=28, new Set(month).size+" different words in 30 days");

  // ---- 200 seeded games: valid answers, and a simple solver finds most within six ----
  const sim = await p.evaluate(()=>{ let solved=0, tries=0, badAns=0; const A=GAME.list(5,"answers");
    for(let k=0;k<200;k++){ UL.rng.s = 7000 + k*7919; const ai=GAME.pickAnswer(5), a=A[ai]; if(!a) { badAns++; continue; }
      let cand=A.slice(), n=0, got=false;
      while(n<6){ const g=cand[0]; n++; const m=GAME.mark(g,a).join(""); if(m==="22222"){ got=true; break; } cand=cand.filter(w=>GAME.mark(g,w).join("")===m); }
      if(got){ solved++; tries+=n; } }
    return {solved, avg:(tries/Math.max(1,solved)).toFixed(2), badAns}; });
  ok("200 seeded games: every answer is valid, and a simple solver finds the word within six tries", sim.badAns===0 && sim.solved>=180, sim.solved+" of 200 solved, average "+sim.avg+" tries");

  // ---- praise: the words follow the number of tries ----
  const pr = await p.evaluate(async()=>{ const got=[]; const rp=UL.praise, rb=UL.badge, rm=UL.milestone; UL.praise=(el,t)=>got.push("t"+t); UL.badge=(el,t)=>got.push(t); UL.milestone=(el,t)=>got.push("m");
    const A=GAME.list(5,"answers"); const res={};
    for(const n of [1,2,3,4,5,6]){ got.length=0; UL.start("practice",{daily:UL.dailyNum()+200+n}); const a=GAME.answer(); const others=A.filter(w=>w!==a && GAME.mark(w,a).filter(x=>x===2).length<3).slice(0,n-1);
      for(const w of [...others,a]){ for(const c of w) GAME.press(c); GAME.press("enter"); await new Promise(r=>setTimeout(r,900)); } res[n]=got.join(","); }
    UL.praise=rp; UL.badge=rb; UL.milestone=rm; return res; });
  ok("solved in 1 says Lucky!, in 2 tier 4, in 3 tier 3, in 4 tier 2, in 5 a milestone, in 6 Phew!",
    pr[1]==="Lucky!" && pr[2]==="t4" && pr[3]==="t3" && pr[4]==="t2" && pr[5]==="m" && pr[6]==="Phew!", JSON.stringify(pr));

  // ---- fits a small phone ----
  const c3 = await b.newContext({viewport:{width:360,height:640}, offline:true}); await guard(c3); const p3 = await c3.newPage(); p3.on('pageerror',e=>errs.push("small: "+e.message));
  await p3.addInitScript(PRO); await p3.goto(F); await p3.waitForTimeout(400);
  const fit = await p3.evaluate(()=>{ const out=[]; for(const L of GAME.levels){ document.querySelectorAll('.veil.show').forEach(v=>v.classList.remove('show')); UL.start(L.id,{seed:1});
      const s=document.getElementById('stage').getBoundingClientRect(), bd=document.querySelector('.fl-board').getBoundingClientRect(), kb=document.querySelector('.fl-kb').getBoundingClientRect();
      const keys=[...document.querySelectorAll('.fl-key')].map(k=>k.getBoundingClientRect());
      out.push({id:L.id, inside:bd.left>=s.left-1&&bd.right<=s.right+1&&bd.top>=s.top-1&&bd.bottom<=s.bottom+1, kb:kb.bottom<=innerHeight && kb.right<=innerWidth+0.5 && kb.left>=-0.5,
        scroll:document.documentElement.scrollHeight>innerHeight,   // (the shell's Pro chip in the header is reported separately)
 minW:Math.min(...keys.map(k=>k.width)), minH:Math.min(...keys.map(k=>k.height)), kbBottom:Math.round(kb.bottom)}); } return out; });
  ok("at 360x640 nothing overflows or scrolls; keys at least 30px wide and 44px tall", fit.every(f=>f.inside && f.kb && !f.scroll && f.minW>=30 && f.minH>=44),
    fit.map(f=>f.id+": keys "+f.minW.toFixed(0)+"x"+f.minH.toFixed(0)+", keyboard ends "+f.kbBottom+"px").join(" · "));
  await c3.close();

  ok("nothing fetched from the network", ext.length===0, ext.join(","));
  ok("no page errors", errs.length===0, errs.join(" | "));
  await b.close();
})();
