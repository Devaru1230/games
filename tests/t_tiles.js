/* Ad Free Word Tiles. Run: node tests/t_tiles.js */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const ok=(n,c,x)=>console.log((c?"PASS":"FAIL")+"  "+n+(x?"  "+x:""));
const F='file://'+path.resolve(__dirname,'../out/tiles.html');
/* rude words removed from the list, kept only as short fingerprints so the words are not written in the repo */
const HARD=["0033728f0fbc83a0","0228f90e926ba6b9","0249b1b3020d8be5","033634443e996c30","044eb98b18769b88","0508a634445d4016","060360e1bc3bb24a","0632813d1fd36b45","066e6872d9312d71","0678508d8b5aa75d","093b7636b24aca21","095080134d6cf49a","095a511921903729","097474678c59645f","0cc95e1913741370","0ce875d620076b53","0cf97c16c9486c76","0f28c4960d96647e","0f8908b66a677d3a","11cf8376a1575fdc","120f6e5b4ea32f65","130229cd36251acc","130c699460d1eb30","13aa420a3f6837c7","158869a97379229b","15f7c4af5e7f7f86","1600725e92dc8cb0","16e11f6f50fe30ec","17a7c60b1302ab73","17bde8b4064612e2","1b38e69c5987e796","1b4b76bebb78ac6d","1bbcb0ea4d40ea06","1bdcb10fad163c9b","1ca8148920f67922","1d0864b81a8a857b","1dad19369197ddf1","1de4ec031fde0fa7","1e02eec4f1095143","1e8c25b56c779e9f","20192bc18ffc2137","2189c0ed714f0c54","21937e79c641e472","245c20d383aea7a8","2622af97c2d3f0eb","262f86db0ac788ad","26578569a290ecbe","268651b3ece98010","275d5e1c2ec43885","27e030b863709772","282f90f0ea2ade9e","2a6060b5e21aacf2","2a6937d721b14cdd","2a74f1b806ca9d57","2b392732850bd9da","2c32c156cf1a3222","2caa071f9818249a","2d66da9f764ef58c","2da888fb5e7c5a6f","2e6b4f5ec70a0167","2f34b7a451c62902","31506a8448a761a4","319391c74ca05180","33b536d7822a26c9","392259ac81e19a81","39c7ad800c579210","39f7b077faebda2b","3b67c332ec91272b","3d7a09206e069433","3e8716c272e524b1","3f5753fc4c6ea8b2","3f975152b427b9c5","3fc350919b71c06d","4140197ec7959b1c","45cd3e1bb472d8e2","45fb7c3b72b6856c","460325ce64554208","4697825a72792bb9","480d2a51ce448e16","4822a51eb59e701a","48b2c02bcdc664c0","492888effde7eb14","4a89995900e280b8","4ae1915834846378","517ae3f73216da64","522788b65f01ccc0","52ebd4fb4a205dbf","53115bb3d6121d1b","5468b428a6b190fd","566f532d486c9477","579dda1ac792cd83","57a2f7f49923d93f","594810adcbee20bd","59cc3cb8a4297301","5a9d9dcefb56e593","5b3ae48be122f7ed","5bf264c0cd72b5f7","5bf79bf0c1ff0913","5d59a0e048423821","5dd084b282d7b586","60b1584efdc79a46","61081efefc5da844","61e939803ac046e2","63333e4b5d1cde54","63bd9333b1a0b11d","64e3bea3ea0893ff","6556c1a58444e10f","693ee9961bef39c1","6ac3c336e4094835","6adc452d6b74df40","6bc5cc5cb7a9e155","6dbe0f85a074203f","6ef68f2bad110e5a","6ef9d9fd4a0456ee","701d6943ae042bad","70aafb4266950c0d","70c4dfe193264206","70fc4b74eac4319f","71a0bb355a637ae5","73da1e258274fef4","7497839da7484714","74caea3cb9cae039","75073e6508b67979","75255a43c43685ad","75643b767a02927a","759f37a74c99b734","78a00d189cb84bce","7920e3b1ffdeb694","796e43a5a8cdb73b","7a942f2f9544cadf","7bc671151cbfaee7","7d25c2d641acf3e3","7e85c676fd97d370","7f5a9ba14cb89dc2","805c0cdff876faad","8171c4ecae07283c","82159dd02870c13e","850c22e6c25989b4","85fc17f7069acd39","8649d6f8c29ef6b0","886d51e97ad7931d","8a9c3e385933090b","8c1c29847d42b041","8c5c04391361cbf4","8c6025f0cd4d7dce","8cfb9e998c510dda","8f5083e3e5c7dc89","8fe1e9c2870c5ff6","92a9bf818e7e0002","937d56e49744d206","9557070a43b1b8de","95895782e1ea9b07","95ecf04f04b7ebc1","972068c9830a870b","984b5c6ef01348e4","986c99004163a6c5","9880a3c66c8132b1","98b52c4b6b7d1f48","98d44e13f455d916","9915ba2d822280f2","99e367bcad7a502f","9a72992f128a36f5","9ae315a94e428a7e","9bbd6026e980657c","9e10bc00c4819cc6","9e7e1870c4c9d64a","9ff6fa40d00cf885","a02d538d50989a60","a17003186814b95a","a225634039c5ffba","a22bb77af60eecfb","a24efab8d957af0a","a368606514955567","a3f89e63505b829d","a40ccba874d28799","a6ee0e6b8b6a6ba1","a76d588d0047e3b0","ac3180d2bc33069c","acefec684ec133ff","ad505b0be8a49b89","affc875700667e07","b0f1b0384c1e6b28","b20348bfb393fd1f","b2a7d488cf78ce74","b34e00e1626247d3","b3692ddc9522b69a","b554652f2f4d77d5","b6801def9ff57051","b690cdbe59f14b3b","b81d6dc25832a854","b9a365c4d2675d5f","b9b14ff3b13ea642","ba6fb01a93edd596","bb61ef40814ce34c","bb74bcbfe91de2eb","bbad959f884e68f3","bbc842476f6c60a8","bbf8bb7863176009","bc939a35b8f54e28","bcbf0e01497b45af","bcd1642bca163da3","bd331fb1d24298f5","c151edfcf44a4b5b","c1cabb6f6e431f9c","c2c3b68b48832afd","c3de533e9b7fe63b","c460858ef67a1b6f","c59758402ac47948","c7653054386b5ca2","c837b883c3a98cd0","c8a6d5d0a2a3e83c","ca05283dee355647","cc02032349c833ac","d11f3961726f0347","d1c063342a81a08b","d22961946894a784","d6816f4743aa7697","d6a9a0d5416fd6d3","d75a838dc758ba17","d7d34a40733b7818","d7e8959d875c7d20","d7f1e23219eed754","d84f691fc4981d9d","d84fe28b3f6531d6","daf8ee0b8faced43","dd32831e9d5f3da3","dd3d4a3f76c1d3dd","dd92623b0a4b255f","dd971cc1b29d8909","df736257aa81e4a7","e206090691228af8","e25e2951d83772d4","e2eca30f23e8412c","e30c2ea7a76f83b7","e3fe12c0f87e2e49","e512a05583448f44","e683679358a5aea3","e73e589991db6183","e7fb79bc299597e0","e96d8eb373c4c43e","e99d55248f67be76","ea2786ec499f18e9","eb9b035455b44ae0","ebc98c1efce2b182","ece5141c9bf3a19f","ee2eccb2728c402b","ee6f01a92dd8063b","eef3bd091670c344","efdc52ce0681d6d3","eff26b18165ece9c","f50c51ed2315dcf3","f57b98108e2b2a3b","f6952d6eef555ddd","f7052dd321cbdcca","f8cc2bdd5fb05bae","f9d0d9b18ae9033a","fa1597ae5dc4c56d","fa83390c52f3b514","ff3ab0eace2614eb"];
const ws=fs.readFileSync(path.resolve(__dirname,'t_wordsafe.js'),'utf8'); const BLOCK=[...ws.slice(ws.indexOf('const BLOCK'), ws.indexOf('const ANSWER_ONLY')).matchAll(/"([0-9a-f]{16})"/g)].map(m=>m[1]);
const FREE=()=>{ localStorage.setItem("ul_profile",JSON.stringify({name:"Asha",created:1})); localStorage.setItem("ul_tiles_tut","true"); };
const PRO=()=>{ localStorage.setItem("ul_profile",JSON.stringify({name:"Asha",created:1})); localStorage.setItem("ul_tiles_tut","true"); localStorage.setItem("ul_pro","true"); };
(async () => {
  const b = await chromium.launch(); const errs=[], ext=[];
  const guard = async c => c.route('**', r=>{ const u=r.request().url(); if(!u.startsWith('file:')&&!u.startsWith('data:')){ext.push(u);return r.abort();} r.continue(); });
  const open = async (init, vp) => { const c = await b.newContext({viewport:vp||{width:412,height:860}, offline:true}); await guard(c); if(init) await c.addInitScript(init);
    const p = await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept()); await p.goto(F); await p.waitForTimeout(400);
    if(init) await p.evaluate(()=>document.querySelectorAll('.veil.show').forEach(v=>v.classList.remove('show'))); return {c, p}; };
  const mid = async (p, sel) => { const r = await p.locator(sel).first().boundingBox(); return [r.x+r.width/2, r.y+r.height/2]; };
  const tap = async (p, sel) => { const [x,y] = await mid(p, sel); await p.mouse.click(x, y); };
  const idle = p => p.waitForFunction(()=>!GAME.busy, null, {timeout:20000}).catch(()=>{});
  /* lay a move as pending tiles (as if placed by hand) */
  const lay = (p, mv) => p.evaluate(mv=>{ const s=GAME.st, rack=s.players[s.turn].rack, taken=new Set(); s.pending=[];
    for(const t of mv){ const want=t.ch===t.ch.toLowerCase()?"?":t.ch; const k=[...rack].findIndex((x,i)=>x===want&&!taken.has(i)); taken.add(k); s.pending.push({i:t.i,k,ch:t.ch}); } GAME.paint(); }, mv);

  // ---- first run ----
  const ctx = await b.newContext({viewport:{width:412,height:860}, offline:true}); await guard(ctx);
  const p = await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept()); await p.goto(F); await p.waitForTimeout(500);
  ok("first run shows the name picker", await p.evaluate(()=>document.getElementById('nameVeil').classList.contains('show')));
  await p.click('#nameChips .chip'); await p.click('#nameSave');
  ok("then the tutorial", await p.evaluate(()=>document.getElementById('tutVeil').classList.contains('show')), await p.evaluate(()=>document.getElementById('tutStep').textContent));
  for(let i=0;i<6;i++) await p.click('#tutNext').catch(()=>{});
  ok("then the level picker: Solo, Computer and Two players open; 3–4 players and Sharp computer locked", await p.evaluate(()=>{ const r=[...document.querySelectorAll('#lvlList .lvl')], l=r.filter(x=>x.classList.contains('locked'));
    return l.length===2 && l.some(x=>/3 or 4/.test(x.textContent)) && l.some(x=>/Sharp/.test(x.textContent)) && ["Solo","You vs Computer","Two players"].every(n=>r.some(x=>x.textContent.includes(n)&&!x.classList.contains('locked'))); }));
  await p.evaluate(()=>[...document.querySelectorAll('#lvlList .lvl')].find(x=>x.textContent.includes('Sharp')).click());
  ok("a Pro level opens the paywall, not the game", await p.evaluate(()=>document.getElementById('proVeil').classList.contains('show') && UL.cur===null));
  await p.click('#proClose');
  await p.evaluate(()=>{ UL.newGame(); [...document.querySelectorAll('#lvlList .lvl')].find(x=>x.textContent.includes('You vs Computer')).click(); }); await p.waitForTimeout(300);
  ok("vs Computer starts: 11×11 board, 7 tiles each, 82 tiles in all", await p.evaluate(()=>{ const s=GAME.st; return GAME.cells.length===121 && s.players.every(q=>q.rack.length===7) && s.bag.length+14===82 && s.turn===0; }));

  // ---- scoring rules ----
  const rules = await p.evaluate(()=>{ const E=new Array(121).fill(""), r={};
    r.cat = WT.evaluate(E,[{i:59,ch:"C"},{i:60,ch:"A"},{i:61,ch:"T"}]);                 // (3+1+1) × 2 for the star
    r.offStar = WT.evaluate(E,[{i:0,ch:"C"},{i:1,ch:"A"},{i:2,ch:"T"}]);
    r.one = WT.evaluate(E,[{i:60,ch:"A"}]);
    r.wild = WT.evaluate(E,[{i:59,ch:"c"},{i:60,ch:"A"},{i:61,ch:"T"}]);                // star tile scores 0
    r.bad = WT.evaluate(E,[{i:59,ch:"X"},{i:60,ch:"Q"},{i:61,ch:"Z"}]);
    const B=E.slice(); B[59]="C"; B[60]="A"; B[61]="T";
    r.cats = WT.evaluate(B,[{i:62,ch:"S"}]);                                                  // CATS = 3+1+1+(1x2, the S sits on an L2) = 7
    r.gap = WT.evaluate(B,[{i:63,ch:"S"},{i:65,ch:"O"}]);
    r.loose = WT.evaluate(B,[{i:0,ch:"A"},{i:1,ch:"T"}]);
    r.diag = WT.evaluate(B,[{i:48,ch:"A"},{i:72,ch:"T"}]);
    r.cross = WT.evaluate(B,[{i:49,ch:"A"},{i:71,ch:"T"}]);                                    // AAT down? A above A, T below A: "AAT" not a word
    r.at = WT.evaluate(B,[{i:71,ch:"T"}]);                                                     // AT down through A = (1+1) = 2 (71 has no bonus)
    const seven = WT.evaluate(E,[..."RETAINS"].map((c,k)=>({i:55+k,ch:c})));                  // row 5, cols 0-6: W3 at col 0, L2 col 3, star col 5 => ×6
    r.seven = seven;
    return {cat:r.cat.ok&&r.cat.score===10, off:!r.offStar.ok&&/star/.test(r.offStar.why), one:!r.one.ok, wild:r.wild.ok&&r.wild.score===4, bad:!r.bad.ok&&r.bad.shape&&/word list/.test(r.bad.why),
      cats:r.cats.ok&&r.cats.score===7, gap:!r.gap.ok&&/gap/.test(r.gap.why), loose:!r.loose.ok&&/join/.test(r.loose.why), diag:!r.diag.ok&&/one row/.test(r.diag.why), cross:!r.cross.ok, at:r.at.ok&&r.at.score===2,
      seven:seven.ok&&seven.full&&seven.score===(1+1+1+1*2+1+1+1)*6+40, sevenScore:seven.score}; });
  ok("scoring: the star doubles the first word, star tiles score 0, adding S counts the whole word", rules.cat && rules.wild && rules.cats && rules.at, JSON.stringify(rules));
  ok("rules: first word must cover the star and be 2+ letters; one line, no gaps, must join; unknown words rejected", rules.off && rules.one && rules.gap && rules.loose && rules.diag && rules.bad && rules.cross);
  ok("all 7 tiles in one go earns 40 extra, and word bonuses multiply (W3 × star)", rules.seven, "RETAINS = "+rules.sevenScore);

  // ---- placing tiles by finger ----
  { await p.evaluate(()=>UL.start("cpu",{seed:11}));
    const mv = await p.evaluate(()=>WT.best(GAME.st.board, GAME.st.players[0].rack).tiles);
    // first tile by tap-tap, the rest by drag
    const k0 = await p.evaluate(t=>{ const want=t.ch===t.ch.toLowerCase()?"?":t.ch; return GAME.st.players[0].rack.indexOf(want); }, mv[0]);
    await tap(p, '.wt-rk[data-k="'+k0+'"]'); ok("tapping a rack tile lifts it", await p.evaluate(k=>GAME.sel===k && !!document.querySelector('.wt-rk.wt-sel'), k0));
    await tap(p, '.wt-sq[data-i="'+mv[0].i+'"]'); await p.waitForTimeout(80);
    if(mv[0].ch===mv[0].ch.toLowerCase()) await p.click('.wt-abc button[data-c="'+mv[0].ch.toUpperCase()+'"]');
    ok("then tapping a square puts it there (glowing as new)", await p.evaluate(i=>GAME.st.pending.length===1 && GAME.st.pending[0].i===i && !!document.querySelector('.wt-sq[data-i="'+i+'"] .wt-tile.wt-new'), mv[0].i));
    for(const t of mv.slice(1)){ const used = await p.evaluate(()=>GAME.st.pending.map(q=>q.k));
      const k = await p.evaluate(([t,used])=>{ const want=t.ch===t.ch.toLowerCase()?"?":t.ch; return [...GAME.st.players[0].rack].findIndex((x,i)=>x===want&&!used.includes(i)); }, [t, used]);
      const [x1,y1] = await mid(p, '.wt-rk[data-k="'+k+'"]'), [x2,y2] = await mid(p, '.wt-sq[data-i="'+t.i+'"]');
      await p.mouse.move(x1,y1); await p.mouse.down(); await p.mouse.move((x1+x2)/2,(y1+y2)/2,{steps:4}); await p.mouse.move(x2,y2,{steps:4}); await p.mouse.up(); await p.waitForTimeout(60);
      if(t.ch===t.ch.toLowerCase()) await p.click('.wt-abc button[data-c="'+t.ch.toUpperCase()+'"]'); }
    const pv = await p.evaluate(()=>({n:GAME.st.pending.length, label:GAME.playBtn.textContent, ok:GAME.playBtn.classList.contains('wt-ok')}));
    ok("dragging tiles onto the board works; the Play button shows the points before you play", pv.n===mv.length && pv.ok && /\+\d+/.test(pv.label), pv.label);
    // tap a pending tile: it goes back
    await tap(p, '.wt-sq[data-i="'+mv[mv.length-1].i+'"] .wt-tile'); ok("tapping a new tile sends it back to the rack", await p.evaluate(n=>GAME.st.pending.length===n-1, mv.length));
    await tap(p, '.ctrl:has-text("Recall")'); ok("Recall brings every new tile back", await p.evaluate(()=>GAME.st.pending.length===0));
    // a bad word: shakes, nothing changes
    const before = await p.evaluate(()=>JSON.stringify(GAME.st.board));
    await lay(p, await p.evaluate(()=>{ const r=GAME.st.players[0].rack; return [{i:59,ch:r[0]==="?"?"q":r[0]},{i:60,ch:"Q"===r[1]?"Q":r[1]==="?"?"z":r[1]}]; }));
    const bw = await p.evaluate(()=>WT.evaluate(GAME.st.board, GAME.st.pending.map(q=>({i:q.i,ch:q.ch}))).ok);
    if(!bw){ await tap(p, '.wt-play'); await p.waitForTimeout(200); ok("a word that isn't in the list is refused with a short note; the board doesn't change", await p.evaluate(b=>JSON.stringify(GAME.st.board)===b && GAME.st.turn===0 && GAME.st.pending.length===2 && /word list/.test(document.querySelector('.toast,#toast')?.textContent||document.body.innerText), before)); }
    else ok("a word that isn't in the list is refused (this rack happened to make a word; skipped)", true);
    await p.evaluate(()=>GAME.recall());
    // play the best word, the computer answers
    await lay(p, mv); const sc = await p.evaluate(()=>WT.evaluate(GAME.st.board, GAME.st.pending.map(q=>({i:q.i,ch:q.ch}))).score);
    await tap(p, '.wt-play'); await p.waitForTimeout(150);
    const a1 = await p.evaluate(()=>({score:GAME.st.players[0].score, rack:GAME.st.players[0].rack.length, turn:GAME.st.turn, busy:GAME.busy}));
    await idle(p); await p.waitForTimeout(100);
    const a2 = await p.evaluate(()=>({turn:GAME.st.turn, cpu:GAME.st.players[1].score, log:GAME.st.log.map(l=>l.txt)}));
    ok("Play scores the word, refills the rack to 7, and the computer takes its turn", a1.score===sc && a1.rack===7 && a1.turn===1 && a2.turn===0 && a2.log.length===2, a2.log.join(" "));
  }

  // ---- star tile ----
  { const r = await p.evaluate(async()=>{ UL.start("solo",{seed:12}); const s=GAME.st; s.players[0].rack="?AT"+s.players[0].rack.slice(3); GAME.paint();
      GAME.placeAt(0, 59); const picker=!!document.querySelector('.wt-abc'); document.querySelector('.wt-abc button[data-c="C"]').click();
      GAME.placeAt(1, 60); GAME.placeAt(2, 61); const ev=WT.evaluate(s.board, s.pending.map(q=>({i:q.i,ch:q.ch}))); return {picker, ch:s.pending[0].ch, ok:ev.ok, score:ev.score, shown:document.querySelector('.wt-sq[data-i="59"] .wt-tile b').textContent}; });
    ok("a star tile asks which letter, shows it, and scores 0", r.picker && r.ch==="c" && r.shown==="C" && r.ok && r.score===4, JSON.stringify(r)); await p.evaluate(()=>GAME.recall()); }

  // ---- shuffle, swap, pass ----
  { const sh = await p.evaluate(()=>{ const a=GAME.st.players[0].rack; GAME.shuffle(); const b=GAME.st.players[0].rack; return [...a].sort().join("")===[...b].sort().join(""); });
    ok("Shuffle reorders the rack, same tiles", sh);
    const sw = await p.evaluate(async()=>{ UL.start("cpu",{seed:13}); const s=GAME.st, r0=s.players[0].rack, bag0=s.bag.length; GAME.swapOpen();
      const ts=[...document.querySelectorAll('.wt-swaprack .wt-tile')]; ts[0].click(); document.querySelectorAll('.wt-swaprack .wt-tile')[1].click(); document.querySelector('.wt-sw').click();
      const r1=s.players[0].rack; await new Promise(r=>{ const t=setInterval(()=>{ if(!GAME.busy){ clearInterval(t); r(); } },50); });
      return {kept:r1.slice(0,5)===r0.slice(2), len:r1.length, bag:s.bag.length===bag0 || s.bag.length===bag0-(7-s.players[1].rack.length)*0, total:s.bag.length+s.players.reduce((a,q)=>a+q.rack.length,0)+s.board.filter(Boolean).length, log:s.log[0].txt}; });
    ok("Swap puts chosen tiles back, draws the same number, ends the turn (no tiles lost)", sw.kept && sw.len===7 && sw.total===82 && /swapped 2/.test(sw.log), JSON.stringify(sw));
    const ps = await p.evaluate(async()=>{ UL.start("cpu",{seed:14}); GAME.swapOpen(); document.querySelector('.wt-pass').click(); return {log:GAME.st.log[0].txt, turn:GAME.st.turn, scoreless:GAME.st.scoreless}; });
    ok("Pass ends the turn with no score", /passed/.test(ps.log) && ps.turn===1 && ps.scoreless===1); await idle(p);
  }

  // ---- hints ----
  { const h = await p.evaluate(async()=>{ UL.start("cpu",{seed:15}); const s=GAME.st, out=[];
      for(let k=0;k<4;k++){ while(GAME.busy) await new Promise(r=>setTimeout(r,50)); GAME.hint(); out.push(s.pending.length); if(document.getElementById('proVeil').classList.contains('show')) break;
        const best=WT.best(s.board, s.players[0].rack); const ev=WT.evaluate(s.board, s.pending.map(q=>({i:q.i,ch:q.ch}))); if(!ev.ok || ev.score!==best.score) return {bad:true}; GAME.submit(); await new Promise(r=>setTimeout(r,100)); }
      return {out, used:s.hints, wall:document.getElementById('proVeil').classList.contains('show'), label:GAME.hintBtn.textContent}; });
    ok("a hint lays the best-scoring word on the board for you to play", !h.bad && h.out.slice(0,3).every(n=>n>0), JSON.stringify(h));
    ok("three free hints a game, the fourth opens the paywall", h.used===3 && h.wall, h.label && h.label.trim());
    await p.click('#proClose').catch(()=>{}); await idle(p); }

  // ---- restart and Daily ----
  { const d1 = await p.evaluate(()=>{ UL.start("cpu",{seed:16}); const a=GAME.st.bag+GAME.st.players.map(q=>q.rack).join("|"); GAME.swapOpen(); document.querySelector('.wt-pass').click(); return a; });
    await idle(p); const d2 = await p.evaluate(()=>{ UL.cur.sec=0; UL.restart(); return GAME.st.bag+GAME.st.players.map(q=>q.rack).join("|")+(GAME.st.log.length?"x":""); });
    ok("restart replays the identical tiles from the start", d1===d2);
    const daily = pg => pg.evaluate(()=>{ UL.start(GAME.daily,{daily:UL.dailyNum()}); return JSON.stringify([GAME.st.bag, GAME.st.players[0].rack, GAME.st.players.length]); });
    const a = await daily(p); const o = await open(FREE); const bb = await daily(o.p); await o.c.close();
    ok("the Daily is the same solo game on two devices", a===bb && JSON.parse(a)[2]===1);
  }

  // ---- save and reload, mid-turn ----
  { await p.evaluate(async()=>{ UL.start("cpu",{seed:17}); const s=GAME.st; const m=WT.best(s.board,s.players[0].rack);
      s.pending=[]; const taken=new Set(); for(const t of m.tiles){ const want=t.ch===t.ch.toLowerCase()?"?":t.ch; const k=[...s.players[0].rack].findIndex((x,i)=>x===want&&!taken.has(i)); taken.add(k); s.pending.push({i:t.i,k,ch:t.ch}); }
      GAME.submit(); await new Promise(r=>{ const t=setInterval(()=>{ if(!GAME.busy){ clearInterval(t); r(); } },50); });
      const m2=WT.best(s.board,s.players[0].rack); if(m2){ const t=m2.tiles[0]; const want=t.ch===t.ch.toLowerCase()?"?":t.ch; s.pending=[{i:t.i,k:s.players[0].rack.indexOf(want),ch:t.ch}]; } GAME.paint(); UL.save(); });
    const snap = await p.evaluate(()=>{ UL.save(); return JSON.stringify(GAME.serialize()); });
    await p.reload(); await p.waitForTimeout(700);
    const back = await p.evaluate(()=>({st:JSON.stringify(GAME.serialize()), paused:UL.cur.paused, tiles:document.querySelectorAll('.wt-board .wt-tile').length, board:GAME.st.board.filter(Boolean).length+GAME.st.pending.length}));
    ok("reload brings back the board, both scores, racks, the bag and the tiles you were placing", snap===back.st && back.paused && back.tiles===back.board, back.tiles+" tiles");
    await p.click('#resumeBtn'); }

  // ---- pass the phone ----
  { const me = await p.evaluate(()=>UL.playerName()); await p.evaluate(()=>UL.start("duo",{seed:18})); await p.waitForTimeout(100);
    ok("Two players: asks for both names first", await p.evaluate(()=>GAME.st.phase==="setup" && document.querySelectorAll('.wt-name input').length===2));
    await p.fill('.wt-name input[data-i="1"]', 'Ravi'); await tap(p, '.wt-go'); await p.waitForTimeout(100);
    const cur = await p.evaluate(()=>({curtain:GAME.st.curtain, txt:document.querySelector('.wt-veil.show')?.textContent||"", hidden:document.querySelectorAll('.wt-rack .wt-back').length, shown:document.querySelectorAll('.wt-rack .wt-rk').length}));
    ok("then 'Over to "+me.slice(0,16)+"' covers the board and the tiles stay face down", cur.curtain && cur.txt.includes("Over to "+me.slice(0,16)) && cur.hidden===7 && cur.shown===0, cur.txt.slice(0,40));
    await tap(p, '.wt-go'); ok("tapping Ready shows the first player's tiles", await p.evaluate(()=>!GAME.st.curtain && document.querySelectorAll('.wt-rack .wt-rk').length===7));
    await p.evaluate(()=>{ const s=GAME.st, m=WT.best(s.board,s.players[0].rack); s.pending=[]; const taken=new Set(); for(const t of m.tiles){ const want=t.ch===t.ch.toLowerCase()?"?":t.ch; const k=[...s.players[0].rack].findIndex((x,i)=>x===want&&!taken.has(i)); taken.add(k); s.pending.push({i:t.i,k,ch:t.ch}); } GAME.submit(); });
    await p.waitForTimeout(100);
    const r2 = await p.evaluate(()=>({turn:GAME.st.turn, txt:document.querySelector('.wt-veil.show')?.textContent||"", hidden:document.querySelectorAll('.wt-rack .wt-back').length, names:JSON.stringify(UL.kv("names",[]))}));
    ok("after the first player plays, it's 'Over to Ravi' with tiles hidden again, and the names are remembered", r2.turn===1 && /Over to Ravi/.test(r2.txt) && /played/.test(r2.txt) && r2.hidden===7 && /Ravi/.test(r2.names), r2.txt.slice(0,60));
  }

  // ---- a full solo game, and a full game against the computer, both recorded ----
  const playOut = (pg, level, seed, pick) => pg.evaluate(async([level,seed,pick])=>{ UL.start(level,{seed}); const s=GAME.st; let g=0;
      while(!s.over && g++<200){ while(GAME.busy && !s.over) await new Promise(r=>setTimeout(r,40)); if(s.over) break;
        if(s.phase==="setup"){ document.querySelector('.wt-go').click(); continue; } if(s.curtain){ document.querySelector('.wt-go').click(); continue; }
        const pl=s.players[s.turn]; const m = pick==="best" ? WT.best(s.board,pl.rack) : WT.choose(s.board,pl.rack,1);
        if(!m){ GAME.swapOpen(); document.querySelector('.wt-pass').click(); continue; }
        s.pending=[]; const taken=new Set(); for(const t of m.tiles){ const want=t.ch===t.ch.toLowerCase()?"?":t.ch; const k=[...pl.rack].findIndex((x,i)=>x===want&&!taken.has(i)); taken.add(k); s.pending.push({i:t.i,k,ch:t.ch}); }
        GAME.submit(); await new Promise(r=>setTimeout(r,30)); }
      await new Promise(r=>setTimeout(r,2400));
      return {over:s.over, title:document.getElementById('endTitle').textContent, detail:document.getElementById('endDetail').textContent, score:UL.cur.score, recs:UL.kv("records",[]), scores:s.players.map(q=>q.name+" "+q.score)}; }, [level,seed,pick]);
  { const n0 = await p.evaluate(()=>UL.kv("records",[]).length);
    const w = await playOut(p, "solo", 19, "best");
    ok("Solo: 10 turns, then the end card with the score, recorded as a win", w.over && /10 turns|New best/.test(w.title) && /in 10 turns/.test(w.detail) && w.recs.length===n0+1 && w.recs[w.recs.length-1].w===1, w.title+" · "+w.detail);
    await p.click('#endClose').catch(()=>{});
    const l = await playOut(p, "cpu", 20, "weak");
    ok("vs Computer to the very end (bag empty or everyone stuck); the result is recorded", l.over && /win|tie/i.test(l.title) && l.recs.length===n0+2, l.title+" · "+l.scores.join(", "));
    await p.click('#endClose').catch(()=>{}); await p.click('#tabTrends'); await p.waitForTimeout(200);
    ok("Trends shows the games", await p.evaluate(()=>!!document.querySelector('.rank-card .rating') || document.getElementById('trendsBody').textContent.length>40));
    await p.click('#tabPlay').catch(()=>{}); }

  // ---- Pro ----
  { const o = await open(PRO);
    ok("with Pro, 3 or 4 players opens and you can pick 4", await o.p.evaluate(()=>{ UL.start("party",{seed:21}); document.querySelector('.wt-count button[data-n="4"]').click(); return document.querySelectorAll('.wt-name input').length===4; }));
    const four = await o.p.evaluate(()=>{ document.querySelector('.wt-go').click(); const s=GAME.st; return {n:s.players.length, total:s.bag.length+s.players.reduce((a,q)=>a+q.rack.length,0)}; });
    ok("a 4-player game deals 4 racks and keeps all 82 tiles", four.n===4 && four.total===82, JSON.stringify(four));
    const three = await o.p.evaluate(()=>{ UL.start("party",{seed:22}); document.querySelector('.wt-go').click(); const s=GAME.st; return {n:s.players.length, total:s.bag.length+s.players.reduce((a,q)=>a+q.rack.length,0)}; });
    ok("a 3-player game puts the 4th rack back in the bag", three.n===3 && three.total===82, JSON.stringify(three));
    ok("with Pro, hints are unlimited", await o.p.evaluate(async()=>{ UL.start("cpu",{seed:23}); const s=GAME.st; for(let k=0;k<5;k++){ while(GAME.busy) await new Promise(r=>setTimeout(r,50)); if(s.over) break; GAME.hint(); if(!s.pending.length) break; GAME.submit(); await new Promise(r=>setTimeout(r,60)); } return s.hints>=4 && !document.getElementById('proVeil').classList.contains('show') && /∞/.test(GAME.hintBtn.textContent); }));
    const sharp = await playOut(o.p, "sharp", 24, "weak");
    ok("the sharp computer beats a casual player", sharp.over && /Sharp wins/.test(sharp.title), sharp.scores.join(", "));
    await o.c.close(); }

  // ---- the engine over many seeded games ----
  const eng = await p.evaluate(()=>{ const bad=[], st={games:0, moves:0, full:0, tiers:{1:0,2:0,3:0,4:0}, plays:0};
    const tier = ev => (ev.full && ev.score>=70)||ev.score>=80 ? 4 : (ev.full||ev.score>=45) ? 3 : ev.score>=30 ? 2 : ev.score>=18 ? 1 : 0;
    for(let g=0; g<200; g++){ UL.rng.s=5000+g*7919; st.games++;
      let bag=UL.shuffle(WT.bagOf()).join(""); const draw=n=>{ let o=""; while(n-->0&&bag.length){ o+=bag[bag.length-1]; bag=bag.slice(0,-1);} return o; };
      const board=new Array(121).fill(""), racks=[draw(7),draw(7)]; let turn=0, stuck=0, plays=0;
      while(stuck<4 && plays<60){ const r=racks[turn]; const m = turn===0 ? WT.choose(board,r,1) : WT.choose(board,r,2);
        if(!m){ stuck++; turn^=1; continue; } stuck=0; plays++;
        // re-check the move independently: legal shape, every word in the list, the score recomputed
        const ev=WT.evaluate(board, m.tiles); if(!ev.ok || ev.score!==m.score) bad.push("move not legal or score differs");
        for(const w of ev.words){ if(!WT.cpuWord(w.w)) bad.push("computer played an avoided or unknown word"); }
        let rr=r; for(const t of m.tiles){ const k=t.ch===t.ch.toLowerCase()?"?":t.ch; if(!rr.includes(k)) bad.push("used a tile it doesn't have"); rr=rr.replace(k,""); board[t.i]=t.ch; }
        racks[turn]=rr+draw(m.tiles.length); st.moves++; if(ev.full) st.full++; if(turn===0){ st.plays++; const t=tier(ev); if(t) st.tiers[t]++; }
        if(!bag.length && !racks[turn].length) break; turn^=1; }
      const total=bag.length+racks.join("").length+board.filter(Boolean).length; if(total!==82) bad.push("tiles lost or made up");
      const cnt={}; for(const x of board) if(x){ const k=x===x.toLowerCase()?"?":x; cnt[k]=(cnt[k]||0)+1; } for(const k in cnt) if(cnt[k]>WT.COUNT[k]) bad.push("more "+k+" on the board than exist");
      if(plays>=60) bad.push("a game never ended"); }
    return {bad:[...new Set(bad)].slice(0,6), st}; });
  ok("200 seeded computer games: every move legal, every word in the list, scores add up, no tile lost, every game ends", eng.bad.length===0, eng.bad.join(", ")||(eng.st.moves+" moves, "+eng.st.full+" used all 7 tiles"));
  ok("praise stays rare: tier 4 well under once a game for a friendly player", eng.st.tiers[4]/eng.st.games < 0.5, "per game: "+Object.entries(eng.st.tiers).map(([k,v])=>k+":"+(v/eng.st.games).toFixed(2)).join(" "));

  // ---- the move finder misses nothing: compare with trying every 1 and 2 tile placement ----
  const comp = await p.evaluate(()=>{ const bad=[]; let checked=0;
    for(let g=0; g<12; g++){ UL.rng.s=9100+g*31; let bag=UL.shuffle(WT.bagOf()).join(""); const draw=n=>{ let o=""; while(n-->0&&bag.length){ o+=bag[bag.length-1]; bag=bag.slice(0,-1);} return o; };
      const board=new Array(121).fill(""); for(let t=0;t<4;t++){ const m=WT.choose(board, draw(7), 2); if(m) for(const x of m.tiles) board[x.i]=x.ch; }
      const rack=draw(5).replace(/\?/g,"E"); const found=new Set(WT.scored(board,rack).filter(m=>m.tiles.length<=2).map(m=>m.tiles.map(t=>t.i+t.ch).sort().join(",")));
      const brute=new Set(); const empty=[...Array(121).keys()].filter(i=>!board[i]);
      for(const i of empty) for(let a=0;a<rack.length;a++){ const t1={i,ch:rack[a]}; if(WT.evaluate(board,[t1],WT.cpuWord).ok) brute.add(i+rack[a]);
        for(const j of empty){ if(j<=i) continue; if((j/11|0)!==(i/11|0) && j%11!==i%11) continue; for(let c=0;c<rack.length;c++){ if(c===a) continue; const t2={i:j,ch:rack[c]}; if(WT.evaluate(board,[t1,t2],WT.cpuWord).ok) brute.add([i+rack[a], j+rack[c]].sort().join(",")); } } }
      checked+=brute.size; for(const k of brute) if(!found.has(k)){ bad.push("missed "+k); break; } for(const k of found) if(!brute.has(k)){ bad.push("invented "+k); break; } }
    return {bad:bad.slice(0,4), checked}; });
  ok("the computer's move finder matches trying every 1- and 2-tile placement by brute force", comp.bad.length===0 && comp.checked>100, comp.bad.join(", ")||comp.checked+" placements compared");

  // ---- the word list ----
  const wl = await p.evaluate(()=>{ const d=WT.dict(); return {n:d.size, words:[...d]}; });
  const fp = w=>crypto.createHash('sha256').update(w).digest('hex').slice(0,16);
  const hardSet=new Set(HARD), found=wl.words.filter(w=>hardSet.has(fp(w)));
  ok("word list: "+wl.n+" words, none of the "+HARD.length+" removed rude words is in it", found.length===0 && wl.n>130000, found.length+" found");
  const blockSet=new Set(BLOCK), soft=wl.words.filter(w=>blockSet.has(fp(w)));
  const cpuSoft = await p.evaluate(ws=>ws.filter(w=>WT.cpuWord(w)), soft);
  ok("the computer never plays a drink, drug or borderline word (it skips "+soft.length+" such words)", cpuSoft.length===0, cpuSoft.length+" playable by the computer");
  ok("common words are in, junk is out", await p.evaluate(()=>["cat","quiz","jam","zebra","xi","ax","oxen","tiles","qat"].every(w=>WT.isWord(w)) && !["xyz","qqq","asdf","tilez"].some(w=>WT.isWord(w))));

  // ---- fits a small phone ----
  { const o = await open(PRO, {width:360,height:640});
    for(const id of ["cpu","party"]){
      const f = await o.p.evaluate(id=>{ UL.start(id,{seed:40}); const st=document.getElementById('stage').getBoundingClientRect(), bd=GAME.boardEl.getBoundingClientRect(), rk=GAME.rackEl.getBoundingClientRect(), pl=GAME.playBtn.getBoundingClientRect();
        return {out:(bd.left<st.left-1||bd.right>st.right+1||bd.top<st.top-1||bd.bottom>st.bottom+1), scroll:document.documentElement.scrollHeight>innerHeight+1, wide:document.documentElement.scrollWidth>innerWidth, rackOff:rk.bottom>innerHeight||pl.right>innerWidth, sq:Math.round(GAME.cells[0].getBoundingClientRect().width), tile:Math.round(document.querySelector('.wt-slot').getBoundingClientRect().width)}; }, id);
      ok("360×640, "+id+": board, rack and buttons on one screen, no scrolling", !f.out && !f.scroll && !f.wide && !f.rackOff, "board squares "+f.sq+"px, rack tiles "+f.tile+"px"); }
    await o.c.close(); }

  // ---- everyday words only for the computer and the hints ----
  { const r = await p.evaluate(()=>{ const rareOk=["ranee","loran","amice","derm","mm","qi"].filter(w=>WT.isWord(w)).every(w=>!WT.commonWord(w));
      const everyday=["cat","house","jumped","quiz","rain","sails"].every(w=>WT.commonWord(w));
      let words=0, rare=[], hints=0, hintRare=[];
      for(const lv of [1,2]) for(let g=0; g<12; g++){ UL.rng.s=4000+g+lv*50; const bag=UL.shuffle(WT.bagOf()), board=new Array(WT.N*WT.N).fill(null), racks=["",""];
        const draw=k=>{ while(racks[k].length<7 && bag.length) racks[k]+=bag.pop(); }; draw(0); draw(1); let passes=0, turn=0;
        while(passes<4){ const h=WT.best(board, racks[turn]); if(h){ hints++; h.ev.words.forEach(w=>{ if(!WT.commonWord(w.w)) hintRare.push(w.w); }); }
          const m=WT.choose(board, racks[turn], lv); if(!m){ passes++; turn=1-turn; continue; } passes=0;
          for(const t of m.tiles){ board[t.i]=t.ch; racks[turn]=racks[turn].replace(t.ch===t.ch.toLowerCase()?"?":t.ch,""); }
          m.ev.words.forEach(w=>{ words++; if(!WT.commonWord(w.w)) rare.push(w.w); }); draw(turn); if(!racks[turn].length && !bag.length) break; turn=1-turn; } }
      return {rareOk, everyday, words, rare:[...new Set(rare)], hints, hintRare:[...new Set(hintRare)]}; });
    ok("rare dictionary words (RANEE, LORAN, AMICE…) are allowed for players but are not everyday words", r.rareOk && r.everyday);
    ok("24 computer games, both levels: every word the computer makes is an everyday word", r.words>300 && r.rare.length===0, r.words+" words, rare: "+r.rare.join(" "));
    ok("hints only ever suggest everyday words", r.hints>300 && r.hintRare.length===0, r.hints+" hints, rare: "+r.hintRare.join(" "));
  }
  ok("nothing fetched from the network", ext.length===0, ext.join(","));
  ok("no page errors", errs.length===0, errs.join(" | "));
  await b.close();
})();
