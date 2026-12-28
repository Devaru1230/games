/* Ad Free Chess Mates. Run: node tests/t_chess.js */
const { chromium } = require('playwright');
const path = require('path');
const ok=(n,c,x)=>console.log((c?"PASS":"FAIL")+"  "+n+(x?"  "+x:""));
const F='file://'+path.resolve(__dirname,'../out/chess.html');
const FREE=()=>{ localStorage.setItem("ul_profile",JSON.stringify({name:"Blue Tokai",created:1})); localStorage.setItem("ul_chess_tut","true"); };
const PRO=()=>{ localStorage.setItem("ul_profile",JSON.stringify({name:"Blue Tokai",created:1})); localStorage.setItem("ul_chess_tut","true"); localStorage.setItem("ul_pro","true"); };
(async () => {
  const b = await chromium.launch(); const errs=[], ext=[];
  const guard = async c => c.route('**', r=>{ const u=r.request().url(); if(!u.startsWith('file:')&&!u.startsWith('data:')){ext.push(u);return r.abort();} r.continue(); });
  const open = async (init, vp) => { const c = await b.newContext({viewport:vp||{width:412,height:860}, offline:true}); await guard(c); if(init) await c.addInitScript(init);
    const p = await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept()); await p.goto(F); await p.waitForTimeout(400);
    if(init) await p.evaluate(()=>document.querySelectorAll('.veil.show').forEach(v=>v.classList.remove('show'))); return {c, p}; };
  /* a real finger: tap square a, then square b */
  const center = (p, sq) => p.evaluate(sq=>{ const r=GAME.cells[sq].getBoundingClientRect(); return [r.x+r.width/2, r.y+r.height/2]; }, sq);
  const tapMove = async (p, f, t) => { const a = await center(p, f); await p.mouse.click(a[0], a[1]); const c = await center(p, t); await p.mouse.click(c[0], c[1]); };
  const waitIdle = p => p.waitForFunction(()=>!GAME.busy, null, {timeout:15000}).catch(()=>{});
  /* play the stored solution by finger, waiting for Black's replies */
  const solveByFinger = async p => { for(let g=0; g<8; g++){ await waitIdle(p); const st = await p.evaluate(()=>({over:UL.cur.over, m:GAME.next(), mated:CHESS.mated(GAME.pos())}));
      if(st.over || st.mated || !st.m) break; await tapMove(p, st.m.f, st.m.t); await p.waitForTimeout(80);
      if(st.m.pr) await p.evaluate(()=>{ const b=[...document.querySelectorAll('.cp-pk')].find(x=>/queen/i.test(x.getAttribute('aria-label'))); b && b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); }); } };

  // ---- engine correctness ----
  const eng = await (async()=>{ const o = await open(FREE); const r = await o.p.evaluate(()=>{
      const fen=f=>{ const [bd,side,,ep]=f.split(' '); const b=[]; for(const ch of bd.replace(/\//g,'')){ if(/\d/.test(ch)) for(let i=0;i<+ch;i++) b.push('.'); else b.push(ch);} return {b, w:side==='w', ep:ep&&ep!=='-'?(8-+ep[1])*8+'abcdefgh'.indexOf(ep[0]):-1}; };
      const perft=(pos,d)=>{ if(!d) return 1; let n=0; for(const m of CHESS.moves(pos)){ const u=CHESS.make(pos,m); n+=perft(pos,d-1); CHESS.unmake(pos,u);} return n; };
      const cases=[['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1',[20,400,8902]],['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1',[14,191,2812,43238]],
        ['n1n5/PPPk4/8/8/8/8/4Kppp/5N1N b - - 0 1',[24,496,9483]],['8/8/8/2k5/2pP4/8/B7/4K3 b - d3 0 3',[8,72,492]]];
      return cases.every(([f,w])=>w.every((n,i)=>perft(fen(f),i+1)===n)); }); await o.c.close(); return r; })();
  ok("engine: legal move counts match standard reference positions (incl. en passant and promotion)", eng);

  // ---- first run ----
  const ctx = await b.newContext({viewport:{width:412,height:860}, offline:true}); await guard(ctx);
  const p = await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept()); await p.goto(F); await p.waitForTimeout(500);
  ok("first run shows the name picker", await p.evaluate(()=>document.getElementById('nameVeil').classList.contains('show')));
  await p.click('#nameChips .chip'); await p.click('#nameSave');
  ok("then the tutorial", await p.evaluate(()=>document.getElementById('tutVeil').classList.contains('show')), await p.evaluate(()=>document.getElementById('tutStep').textContent));
  for(let i=0;i<6;i++) await p.click('#tutNext').catch(()=>{});
  ok("then the level picker: Mate in 1, 2, 3 open, Mate in 4 locked", await p.evaluate(()=>{ const r=[...document.querySelectorAll('#lvlList .lvl')], l=r.filter(x=>x.classList.contains('locked'));
    return l.length===1 && /Mate in 4/.test(l[0].textContent) && ["Mate in 1","Mate in 2","Mate in 3"].every(n=>r.some(x=>x.textContent.includes(n) && !x.classList.contains('locked'))); }));
  await p.evaluate(()=>[...document.querySelectorAll('#lvlList .lvl')].find(x=>x.textContent.includes('Mate in 4')).click());
  ok("a Pro level opens the paywall, not the game", await p.evaluate(()=>document.getElementById('proVeil').classList.contains('show') && UL.cur===null));
  await p.click('#proClose');
  await p.evaluate(()=>{ UL.newGame(); [...document.querySelectorAll('#lvlList .lvl')].find(x=>x.textContent.includes('Mate in 1')).click(); });
  await p.waitForTimeout(300);
  ok("Mate in 1 starts: 64 squares, White to move, both kings on the board, nobody in check", await p.evaluate(()=>{ const q=GAME.pos(); return GAME.cells.length===64 && q.w && q.b.includes("K") && q.b.includes("k") && !CHESS.inCheck(q,true) && !CHESS.inCheck(q,false); }));

  // ---- tapping ----
  { await p.evaluate(()=>UL.start("m2",{seed:21}));
    const m = await p.evaluate(()=>GAME.next());
    const a = await center(p, m.f); await p.mouse.click(a[0], a[1]);
    const sel = await p.evaluate(m=>({sel:GAME.sel, dots:document.querySelectorAll('.cp-tgt').length, want:CHESS.moves(GAME.pos()).filter(x=>x.f===m.f).map(x=>x.t).filter((v,i,a)=>a.indexOf(v)===i).length}), m);
    ok("tapping a White piece selects it and dots every legal square for it", sel.sel===m.f && sel.dots===sel.want && sel.dots>0, sel.dots+" dots");
    await p.mouse.click(a[0], a[1]); ok("tapping it again deselects", await p.evaluate(()=>GAME.sel===-1 && !document.querySelector('.cp-tgt')));
    const bl = await p.evaluate(()=>GAME.pos().b.findIndex(c=>c==="k"));
    const c = await center(p, bl); await p.mouse.click(c[0], c[1]); ok("tapping a Black piece does nothing", await p.evaluate(()=>GAME.sel===-1 && GAME.st.ply===0));
  }

  // ---- a wrong move is allowed: Black fights back, the puzzle is lost when White's moves run out, then try again ----
  { await p.evaluate(()=>UL.start("m2",{seed:22}));
    const bad = await p.evaluate(()=>{ const q=GAME.pos(), key=GAME.st.line[0]; const m=CHESS.moves(q).find(m=>CHESS.mstr(m)!==key && q.b[m.t]==="."); return {m, start:GAME.st.cur}; });
    await tapMove(p, bad.m.f, bad.m.t); await p.waitForTimeout(150);
    const mid = await p.evaluate(s0=>({moved:GAME.st.cur!==s0, ply:GAME.st.ply, failed:!!GAME.st.failed, over:UL.cur.over}), bad.start);
    ok("any legal move is played, even one that misses the mate", mid.moved && mid.ply===1 && mid.failed && !mid.over, JSON.stringify(mid));
    await waitIdle(p); await p.waitForTimeout(100);
    const esc = await p.evaluate(()=>{ const q=GAME.pos(); let still=false; try{ still=!!CHESS.mateIn(q,1,{n:0,max:1e6}); }catch(e){} return {ply:GAME.st.ply, white:q.w, still}; });
    ok("Black answers with a move that escapes the mate (searched, not random)", esc.ply===2 && esc.white && !esc.still, JSON.stringify(esc));
    const last = await p.evaluate(()=>{ const q=GAME.pos(); return CHESS.moves(q)[0]; }); await tapMove(p, last.f, last.t); await p.waitForTimeout(1300);
    const end = await p.evaluate(()=>({over:UL.cur.over, title:document.getElementById('endTitle').textContent, again:!!document.getElementById('cpAgain'), recs:UL.kv("records",[])}));
    ok("when White's moves run out it's 'Black got away', recorded as a loss, with Try this puzzle again", end.over && end.title==="Black got away" && end.again && end.recs.length && end.recs[end.recs.length-1].w===0, end.title);
    await p.click('#cpAgain'); await p.waitForTimeout(200);
    const re = await p.evaluate(s0=>({same:GAME.st.cur===s0, ply:GAME.st.ply, over:UL.cur.over, failed:!!GAME.st.failed, card:document.getElementById('endVeil').classList.contains('show')}), bad.start);
    ok("Try this puzzle again starts the very same puzzle fresh", re.same && re.ply===0 && !re.over && !re.failed && !re.card, JSON.stringify(re));
  }
  // ---- the engine defends well: from 40 slipped puzzles Black is never mated inside the move limit by a strong attacker ----
  { const r = await p.evaluate(()=>{ let lost=0, tried=0;
      for(let k=0;k<40;k++){ const L=["m2","m3"][k%2], B=GAME.bank(L==="m2"?2:3), pz=B[(k*37)%B.length], q=CHESS.unpack(pz.p), n=L==="m2"?2:3;
        const ms=CHESS.moves(q).filter(m=>CHESS.mstr(m)!==pz.line[0]); if(!ms.length) continue; const bad=CHESS.orderAB(q,ms)[0]; CHESS.make(q,bad); tried++;
        let left=n-1, mated=false;
        while(left>0 && !mated){ const r=CHESS.reply(q,left); if(!r) break; CHESS.make(q,r); let m=null; try{ m=CHESS.mateIn(q,left,{n:0,max:2e6}); }catch(e){} if(!m) break;
          // a forced mate still exists after Black's reply: only possible if Black had no escape at all
          CHESS.make(q,m); left--; if(CHESS.mated(q)) mated=true; }
        if(mated) lost++; }
      return {tried, lost}; });
    ok("after a slip, Black's search finds the escape every time a real one exists", r.tried>=30 && r.lost===0, JSON.stringify(r));
  }

  // ---- the right move: Black answers ----
  { await p.evaluate(()=>UL.start("m3",{seed:23}));
    const key = await p.evaluate(()=>GAME.next()); await tapMove(p, key.f, key.t); await p.waitForTimeout(100);
    const mid = await p.evaluate(()=>({ply:GAME.st.ply, busy:GAME.busy, played:GAME.st.played.slice()}));
    await waitIdle(p);
    const after = await p.evaluate(()=>({ply:GAME.st.ply, w:GAME.pos().w, last:GAME.st.last, line:GAME.st.line.slice(0,2), played:GAME.st.played.slice(), left:GAME.left()}));
    ok("the key move by finger is accepted, then Black replies on its own", mid.ply===1 && after.ply===2 && after.w && after.left===2 && JSON.stringify(after.played)===JSON.stringify(after.line), JSON.stringify(after.played));
  }

  // ---- hints ----
  { const h = await p.evaluate(async()=>{ UL.start("m3",{seed:24}); const s=GAME.st; const m=GAME.next();
      GAME.hint(); const step1 = GAME.sel===m.f && s.ply===0 && s.hints===1;
      GAME.hint(); await new Promise(r=>setTimeout(r,1300)); const step2 = s.ply===2 && s.hints===2 && s.played[0]===CHESS.mstr(m);
      GAME.hint(); await new Promise(r=>setTimeout(r,100)); GAME.hint();
      return {step1, step2, used:s.hints, wall:document.getElementById('proVeil').classList.contains('show'), label:GAME.hintBtn.textContent}; });
    ok("a hint lights the piece to move; a second hint plays the move", h.step1 && h.step2, JSON.stringify(h));
    ok("three free hints, the fourth opens the paywall", h.used===3 && h.wall, h.label.trim());
    await p.click('#proClose'); await p.click('#resumeBtn').catch(()=>{});
  }

  // ---- restart and Daily ----
  { const d1 = await p.evaluate(()=>{ UL.start("m2",{seed:25}); GAME.hint(); UL.cur.sec=0; UL.restart(); return GAME.st.start+GAME.st.ply+GAME.st.hints; });
    const d2 = await p.evaluate(()=>{ UL.restart(); return GAME.st.start+GAME.st.ply+GAME.st.hints; });
    ok("restart replays the identical puzzle from the start", d1===d2 && d1.endsWith("00"));
    const daily = pg => pg.evaluate(()=>{ UL.start(GAME.daily,{daily:UL.dailyNum()}); return JSON.stringify([GAME.st.start, GAME.st.line, GAME.st.n]); });
    const a = await daily(p); const o = await open(FREE); const bb = await daily(o.p); await o.c.close();
    ok("the Daily is the same puzzle on two devices (a mate in 2)", a===bb && JSON.parse(a)[2]===2);
  }

  // ---- save and reload mid-puzzle ----
  { await p.evaluate(async()=>{ UL.start("m3",{seed:26}); const m=GAME.next(); GAME.play(m); await new Promise(r=>setTimeout(r,700)); const q=GAME.pos(); GAME.play(CHESS.moves(q).find(x=>CHESS.mstr(x)!==GAME.st.line[2] && !GAME.good(x))||CHESS.moves(q)[0]); UL.cur.sec=17; UL.setScore(0); UL.save(); });
    await waitIdle(p);
    const snap = await p.evaluate(()=>{ UL.save(); return JSON.stringify(GAME.serialize()); }); const mark=String(Math.random()); await p.evaluate(m=>localStorage.setItem("ul_probe",m), mark);
    await p.reload(); await p.waitForTimeout(600);
    if(!await p.evaluate(m=>localStorage.getItem("ul_probe")===m, mark)) console.log("      (the test browser dropped its storage on that reload; the restore check below will fail for that reason)");
    const back = await p.evaluate(()=>({st:JSON.stringify(GAME.serialize()), sec:UL.cur.sec, paused:UL.cur.paused, drawn:GAME.cells.every((c,i)=>!!c.querySelector('svg')===(GAME.pos().b[i]!=="."))}));
    ok("reload restores the exact position, moves played, misses and time, paused", snap===back.st && back.sec>=17 && back.sec<=20 && back.paused && back.drawn, back.sec+"s");
    await p.click('#resumeBtn');
  }

  // ---- pause ----
  { await p.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); document.dispatchEvent(new Event('visibilitychange')); });
    ok("pause: the pause screen covers the whole board", await p.evaluate(()=>{ const v=document.getElementById('pauseVeil'), R=document.getElementById('stage').getBoundingClientRect();
      for(let x=R.left+1;x<R.right;x+=6) for(let y=R.top+1;y<R.bottom;y+=6){ const e=document.elementFromPoint(x,y); if(e && !v.contains(e)) return false; } return v.classList.contains('show'); }));
    await p.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}); }); await p.click('#resumeBtn');
  }

  // ---- a full win by finger ----
  { await p.evaluate(()=>{ UL.start("m2",{seed:27}); UL.cur.sec=20; });
    await solveByFinger(p); await p.waitForTimeout(1600);
    const w = await p.evaluate(()=>({over:UL.cur.over, mated:CHESS.mated(GAME.pos()), veil:document.getElementById('endVeil').classList.contains('show'), title:document.getElementById('endTitle').textContent,
      detail:document.getElementById('endDetail').textContent, score:UL.cur.score, sec:UL.cur.sec, recs:UL.kv("records",[]), share:UL.cur.shareTxt, ply:GAME.st.ply}));
    ok("playing the solution by finger ends in checkmate in 2 (3 half-moves)", w.over && w.mated && w.ply===3, "ply "+w.ply);
    ok("the win card shows 'Checkmate!' with 'solved first try'", w.veil && w.title==="Checkmate!" && /Mate in 2 solved first try/.test(w.detail), w.detail);
    ok("score = 120 + seconds under 90", Math.abs(w.score-(120+Math.max(0,90-w.sec)))<=1, w.score+" at "+w.sec+"s");
    ok("the win is recorded", w.recs.length>=1 && w.recs[w.recs.length-1].w===1 && w.recs[w.recs.length-1].sc===w.score);
    console.log("      share text: "+String(w.share).replace(/\n/g," / "));
    await p.click('#endClose').catch(()=>{}); await p.click('#tabTrends'); await p.waitForTimeout(200);
    ok("Trends shows the record", await p.evaluate(()=>!!document.querySelector('.rank-card .rating')));
    await p.click('#tabPlay').catch(()=>{});
  }
  // ---- a loss: Show answer ----
  { const n0 = await p.evaluate(()=>{ UL.start("m3",{seed:28}); return UL.kv("records",[]).length; });
    await p.evaluate(()=>GAME.answer()); await p.waitForTimeout(6500);
    const l = await p.evaluate(()=>({over:UL.cur.over, mated:CHESS.mated(GAME.pos()), title:document.getElementById('endTitle').textContent, recs:UL.kv("records",[])}));
    ok("Show answer plays the whole solution to checkmate and ends as not solved", l.over && l.mated && l.title==="Answer shown");
    ok("the shown answer is recorded as a loss", l.recs.length===n0+1 && l.recs[l.recs.length-1].w===0);
    await p.click('#endClose').catch(()=>{});
  }
  // hints cost points
  { const s1 = await p.evaluate(async()=>{ UL.start("m1",{seed:29}); UL.cur.sec=3; GAME.hint(); GAME.hint(); await new Promise(r=>setTimeout(r,1300));
      return {hints:GAME.st.hints, score:UL.cur.score, over:UL.cur.over}; });
    ok("each hint costs 25 points: a quick mate in 1 with 2 hints = 60 + 27 − 50 = 37", s1.over && s1.hints===2 && s1.score===37, JSON.stringify(s1));
    await p.waitForTimeout(800); await p.click('#endClose').catch(()=>{});
  }
  // ---- Pro ----
  { const o = await open(PRO);
    ok("with Pro, Mate in 4 opens", await o.p.evaluate(()=>{ UL.start("m4",{seed:32}); return GAME.st.n===4 && GAME.st.line.length===7; }));
    ok("with Pro, hints are unlimited", await o.p.evaluate(async()=>{ UL.start("m2",{seed:33}); for(let k=0;k<5;k++){ GAME.hint(); await new Promise(r=>setTimeout(r,1300)); if(UL.cur.over) break; } return GAME.st.hints>=4 && !document.getElementById('proVeil').classList.contains('show') && /∞/.test(GAME.hintBtn.textContent); }));
    await o.p.waitForTimeout(900); await o.p.click('#endClose').catch(()=>{});
    await o.p.evaluate(()=>{ document.querySelectorAll('.veil.show').forEach(v=>v.classList.remove('show')); UL.start("m4",{seed:34}); UL.cur.sec=10; window.__tiers=[]; const op=UL.praise; UL.praise=(el,t)=>{ window.__tiers.push(t); return op(el,t); }; }); await solveByFinger(o.p); await o.p.waitForTimeout(900);
    const t = await o.p.evaluate(()=>({over:UL.cur.over, ply:GAME.st.ply, miss:GAME.st.miss, played:GAME.st.played.join(' '), mated:CHESS.mated(GAME.pos()), praise:window.__tiers.join(',')}));
    ok("with Pro, a mate in 4 solved by finger with no misses earns top praise", t.over && t.mated && /4$/.test(t.praise), JSON.stringify(t));
    await o.c.close(); }

  // ---- every puzzle in the bank ----
  const bank = await p.evaluate(()=>{ const out={}, bad=[];
    for(const L of GAME.levels){ const B=GAME.bank(L.n); let full=0;
      B.forEach((pz,i)=>{ const pos=CHESS.unpack(pz.p);
        if(pz.p.length!==64 || !pos.w) bad.push(L.id+" #"+i+": format");
        if(pos.b.filter(c=>c==="K").length!==1 || pos.b.filter(c=>c==="k").length!==1) bad.push(L.id+" #"+i+": kings");
        if(CHESS.inCheck(pos,false) || CHESS.inCheck(pos,true)) bad.push(L.id+" #"+i+": starts in check");
        if([0,7].some(r=>pos.b.slice(r*8,r*8+8).some(c=>c==="P"||c==="p"))) bad.push(L.id+" #"+i+": pawn on the end rank");
        if(pz.line.length!==2*L.n-1) bad.push(L.id+" #"+i+": line length");
        const q=CHESS.unpack(pz.p); for(const s of pz.line){ const m=CHESS.mparse(q,s); if(!m){ bad.push(L.id+" #"+i+": illegal move "+s); return; } CHESS.make(q,m); }
        if(!CHESS.mated(q)) bad.push(L.id+" #"+i+": line doesn't end in mate");
        // deep checks (exactly mate in N, and one first move) on every mate in 1 and 2 and a sample of the longer ones
        if(L.n<=2 || i%25===0){ full++; const budget={n:0,max:1e8};
          if(L.n>1 && CHESS.dist(CHESS.unpack(pz.p), L.n-1, budget)) bad.push(L.id+" #"+i+": a faster mate exists");
          const keys=CHESS.keys(CHESS.unpack(pz.p), L.n, budget, 2); if(keys.length!==1 || CHESS.mstr(keys[0])!==pz.line[0]) bad.push(L.id+" #"+i+": first move not unique"); } });
      out[L.id]=B.length+" puzzles ("+full+" deep-checked)"; }
    const all=new Set(); GAME.levels.forEach(L=>GAME.bank(L.n).forEach(pz=>{ if(all.has(pz.p)) bad.push("duplicate"); all.add(pz.p); }));
    return {out, bad:[...new Set(bad)].slice(0,8)}; });
  ok("every puzzle: legal start, a legal line ending in mate; mate in exactly N with one first move (deep-checked)", bank.bad.length===0, bank.bad.join(", ")||JSON.stringify(bank.out));

  // ---- fits a small phone ----
  { const o = await open(PRO, {width:360,height:640});
    for(const id of ["m1","m4"]){
      const f = await o.p.evaluate(id=>{ UL.start(id,{seed:40}); const st=document.getElementById('stage').getBoundingClientRect(), bd=GAME.board.getBoundingClientRect(); const sb=document.querySelector('.statusbar').getBoundingClientRect();
        return {out:(bd.left<st.left-1||bd.right>st.right+1||bd.top<st.top-1||bd.bottom>st.bottom+1), cell:GAME.cs, scroll:document.documentElement.scrollHeight>innerHeight+1, wide:document.documentElement.scrollWidth>innerWidth, row:Math.round(sb.height)}; }, id);
      ok("360×640, "+id+": board inside the stage, no scrolling, squares at least 36px, status on one row", !f.out && !f.scroll && !f.wide && f.cell>=36 && f.row<=34, "squares "+f.cell+"px, status "+f.row+"px"); }
    await o.c.close(); }

  ok("nothing fetched from the network", ext.length===0, ext.join(","));
  ok("no page errors", errs.length===0, errs.join(" | "));
  await b.close();
})();
