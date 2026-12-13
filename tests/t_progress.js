/* Day streak, Brain Power and the Pro price (shared shell). Run: node tests/t_progress.js */
const { chromium } = require('playwright');
const path = require('path');
const ok=(n,c,x)=>console.log((c?"PASS":"FAIL")+"  "+n+(x?"  "+x:""));
const F=id=>'file://'+path.resolve(__dirname,'../out/'+id+'.html');
const DAY=86400000;
(async () => {
  const b = await chromium.launch(); const errs=[], ext=[];
  const open = async (id, init, arg, vp) => { const c = await b.newContext({viewport:vp||{width:412,height:860}, offline:true});
    await c.route('**', r=>{ const u=r.request().url(); if(!u.startsWith('file:')&&!u.startsWith('data:')){ext.push(u);return r.abort();} r.continue(); });
    await c.addInitScript(({id,init,arg})=>{ if(sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded","1");
      localStorage.setItem("ul_profile",JSON.stringify({name:"Blue Tokai",created:1})); localStorage.setItem("ul_"+id+"_tut","true");
      if(init) (new Function("arg", init))(arg); }, {id, init:init?String(init).replace(/^[^{]*{|}\s*$/g,""):"", arg});
    const p = await c.newPage(); p.on('pageerror',e=>errs.push(id+": "+e.message)); p.on('dialog',d=>d.accept()); await p.goto(F(id)); await p.waitForTimeout(400);
    await p.evaluate(()=>document.querySelectorAll('.veil.show').forEach(v=>v.classList.remove('show'))); return {c, p}; };
  const finish = (p, lvl, sc, won) => p.evaluate(([lvl,sc,won])=>{ UL.start(lvl,{seed:3}); UL.cur.score=sc; UL.end({won, title:"t", line:"x"}); return document.getElementById('endDetail').innerHTML; }, [lvl,sc,won]);

  // ---- price ----
  { const {c,p} = await open("twos"); await p.evaluate(()=>UL.paywall());
    const t = await p.evaluate(()=>document.getElementById('proPrice').textContent);
    ok("the Pro price shows ₹199", /₹199/.test(t) && !/₹99(?!\d)/.test(t.replace("₹199","")), t); await c.close(); }

  // ---- streak arithmetic ----
  { const {c,p} = await open("twos");
    const r = await p.evaluate((DAY)=>{ const now=Date.now(), d=t=>{ const x=new Date(t); return Math.round(Date.UTC(x.getFullYear(),x.getMonth(),x.getDate())/86400000); };
      const T=d(now), set=a=>localStorage.setItem("ul_days", JSON.stringify(a)), out={};
      set([]); out.none=UL.streak().now;
      set([T-2,T-1,T]); out.three=UL.streak();
      set([T-3,T-2,T-1]); out.yday=UL.streak();
      set([T-5,T-4,T-3,T-2]); out.gap=UL.streak();
      set([T-9,T-8,T-7,T-6,T-5,T-1,T]); out.mixed=UL.streak();
      return out; }, DAY);
    ok("no games: streak 0", r.none===0);
    ok("today, yesterday and the day before: 3-day streak, played today", r.three.now===3 && r.three.today);
    ok("played the last 3 days but not yet today: the streak is still 3 (it waits for today)", r.yday.now===3 && !r.yday.today);
    ok("last played 2 days ago: the streak quietly starts again at 0, best is kept", r.gap.now===0 && r.gap.best===4);
    ok("after a gap only the latest run counts, best remembers the longer one", r.mixed.now===2 && r.mixed.best===5);
    await c.close(); }

  // ---- end card: first game of the day, then a second game ----
  { const {c,p} = await open("twos", (arg)=>{ const d=t=>{ const x=new Date(t); return Math.round(Date.UTC(x.getFullYear(),x.getMonth(),x.getDate())/86400000); };
      const T=d(Date.now()); localStorage.setItem("ul_days", JSON.stringify([T-2,T-1])); }, 0);
    const first = await finish(p, "tiny", 40, true);
    ok("first finished game today: the end card says 3-day streak", /🔥 3-day streak/.test(first), first.replace(/<[^>]+>/g," "));
    ok("the share text carries the streak", await p.evaluate(()=>/🔥 3-day streak/.test(UL.cur.shareTxt)));
    await p.click('#endClose').catch(()=>{});
    const second = await finish(p, "tiny", 40, true);
    ok("a second game the same day doesn't repeat the streak badge", !/🔥/.test(second));
    ok("the hub's shared day list now has today", await p.evaluate(()=>{ const a=JSON.parse(localStorage.getItem("ul_days")); return a.length===3; }));
    await c.close(); }
  { const {c,p} = await open("mines");
    const h = await finish(p, "easy", 50, true);
    ok("a brand-new player: 'Streak started'", /🔥 Streak started/.test(h), h.replace(/<[^>]+>/g," ")); await c.close(); }

  // ---- Brain Power ----
  { const {c,p} = await open("twos");
    const r = await p.evaluate(()=>{ const L=GAME.levels.map(l=>l.id), now=Date.now();
      const mk=(lvl,sc,w,i)=>({t:now-(100-i)*3600e3, lvl, sec:60, sc, w, dl:0});
      const out={};
      out.few = UL.brain([mk(L[0],50,1,0), mk(L[0],60,1,1)]);
      const up=[]; for(let i=0;i<20;i++) up.push(mk(i<10?L[0]:L[1], 40+i*4, 1, i));
      out.up = UL.brain(up);
      const flat=[]; for(let i=0;i<20;i++) flat.push(mk(L[0], 60, 1, i));
      out.flat = UL.brain(flat);
      const down=[]; for(let i=0;i<12;i++) down.push(mk(L[0], i<6?80:40, i<6?1:0, i));
      out.down = UL.brain(down);
      return out; });
    ok("Brain Power needs 3 finished games", r.few===null);
    ok("same level, same score every time: steady (growth 0) at 300", r.flat.value===300 && r.flat.growth===0, JSON.stringify(r.flat.value));
    ok("moving up a level and beating your usual score raises it", r.up.growth>20 && r.up.value>300, r.up.value+" ▲"+r.up.growth+"%");
    ok("a worse run lowers it (it is honest both ways)", r.down.growth<0);
    ok("the history line has one point per game from the 3rd", r.up.hist.length===18);
    // the end card shows a rise, never a fall
    await p.evaluate(()=>{ const L=GAME.levels[0].id, now=Date.now(), recs=[]; for(let i=0;i<5;i++) recs.push({t:now-DAY*0, lvl:L, sec:60, sc:40, w:1, dl:0}); UL.setKv("records", recs); }).catch(()=>{});
    await p.evaluate(()=>{ const L=GAME.levels[0].id, now=Date.now(), recs=[]; for(let i=0;i<5;i++) recs.push({t:now, lvl:L, sec:60, sc:40, w:1, dl:0}); UL.setKv("records", recs); });
    const better = await finish(p, "tiny", 80, true);
    ok("a better-than-usual game: end card shows Brain Power with a rise", /🧠 Brain Power \d+ ▲\d+/.test(better), better.replace(/<[^>]+>/g," "));
    await p.click('#endClose').catch(()=>{});
    const worse = await finish(p, "tiny", 5, false);
    ok("a worse game: no Brain Power drop is shown on the end card", !/🧠/.test(worse));
    await p.click('#endClose').catch(()=>{});
    // trends
    await p.click('#tabTrends'); await p.waitForTimeout(200);
    const t = await p.evaluate(()=>({streak:document.getElementById('ulStreak')?.textContent, brain:document.getElementById('ulBrain')?.textContent, chart:!!document.getElementById('chBrain')}));
    ok("Trends shows the day streak and Brain Power (free)", /Day streak/.test(t.streak) && /🧠 \d+/.test(t.brain), t.streak+" | "+t.brain);
    ok("free: no Brain Power chart (Pro extra)", !t.chart);
    await p.evaluate(()=>{ localStorage.setItem("ul_pro","true"); }); await p.reload(); await p.waitForTimeout(400);
    await p.evaluate(()=>document.querySelectorAll('.veil.show').forEach(v=>v.classList.remove('show'))); await p.click('#tabTrends'); await p.waitForTimeout(200);
    ok("Pro: the Brain Power chart appears, with the not-a-medical-test note", await p.evaluate(()=>!!document.getElementById('chBrain') && /not a medical test/.test(document.body.textContent)));
    await c.close(); }

  // ---- empty Trends for a new player ----
  { const {c,p} = await open("pairs"); await p.click('#tabTrends'); await p.waitForTimeout(200);
    const t = await p.evaluate(()=>document.getElementById('trendsBody').textContent);
    ok("a new player sees friendly empty meters, no guilt wording", /finish a game to start one/.test(t) && /finish 3 games to see it/.test(t) && !/lose|lost|broke|miss/i.test(t)); await c.close(); }

  // ---- old players: earlier games count towards the streak ----
  { const {c,p} = await open("sort", ()=>{ const now=Date.now(); localStorage.setItem("ul_sort_records", JSON.stringify([{t:now-86400000,lvl:"easy",sec:30,sc:90,w:1,dl:0},{t:now,lvl:"easy",sec:30,sc:90,w:1,dl:0}])); }, 0);
    ok("games finished before this update count: 2-day streak", await p.evaluate(()=>UL.streak().now===2)); await c.close(); }

  // ---- end card and trends fit at 360x640 on every game ----
  for(const id of ["twos","mines","sort","blocks","pairs","grid","solitaire","five","switches"]){
    const {c,p} = await open(id, null, 0, {width:360,height:640});
    const r = await p.evaluate(()=>{ const L=GAME.levels[0].id, now=Date.now(), recs=[]; for(let i=0;i<5;i++) recs.push({t:now-86400000, lvl:L, sec:60, sc:20, w:1, dl:0}); UL.setKv("records", recs);
      localStorage.setItem("ul_days", JSON.stringify([])); UL.start(L,{seed:2}); UL.cur.score=99; UL.end({won:true,title:"t",line:"A fairly long result line for the end card"});
      const card=document.querySelector('#endVeil .card').getBoundingClientRect(), perks=document.querySelector('.ul-perks');
      return {fit: card.bottom<=640 && card.top>=0 && card.right<=360, perks: perks?perks.children.length:0, w:document.documentElement.scrollWidth}; });
    ok(id+": end card with streak + Brain Power fits 360x640", r.fit && r.perks===2 && r.w<=360, JSON.stringify(r));
    await c.close();
  }

  // ---- hub streak chip from the shared day list ----
  { const c = await b.newContext({viewport:{width:360,height:640}, offline:true}); const p = await c.newPage(); p.on('pageerror',e=>errs.push("hub: "+e.message));
    await p.goto('file://'+path.resolve(__dirname,'../out/hub.html'));
    await p.evaluate(()=>{ const d=new Date(), T=Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000); localStorage.setItem("ul_days", JSON.stringify([T-3,T-2,T-1,T])); });
    await p.reload(); await p.waitForTimeout(300);
    const t = await p.evaluate(()=>document.getElementById('chips').textContent);
    ok("hub shows the 4-day streak from the games' shared day list", /🔥 4-day streak/.test(t), t);
    await p.evaluate(()=>{ localStorage.clear(); }); await p.reload(); await p.waitForTimeout(300);
    ok("a fresh phone shows no streak chip and no guilt", await p.evaluate(()=>!/🔥/.test(document.getElementById('chips').textContent)));
    await c.close(); }

  ok("zero page errors", errs.length===0, errs.join(" | "));
  ok("nothing fetched from the network", ext.length===0, ext.join(","));
  await b.close();
})();
