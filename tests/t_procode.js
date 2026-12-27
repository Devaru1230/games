// "Have a Pro code?" box on the version card, in a shell game and in Sudoku.
// Run:  REVIEW_CODE=<the reviewer code> node tests/t_procode.js   (the code itself is never stored in the repo)
const { chromium } = require('playwright');
const path = require('path');
const ok=(n,c,x)=>console.log((c?"PASS":"FAIL")+"  "+n+(x?"  "+x:""));
const CODE = process.env.REVIEW_CODE;
const pages = [
  ['Twos (shared shell)', 'file://'+path.resolve(__dirname,'../out/twos.html'), {ul_profile:{name:"T",created:1}, ul_twos_tut:true}],
  ['Sudoku', 'file://'+path.resolve(__dirname,'../../adfreesudoku/index.html'), {sdk_profile:{name:"T",created:1}, sdk_tut_done:true, sdk_seen_version:"3.1"}],
];
(async () => {
  if(!CODE){ console.log("FAIL  REVIEW_CODE is not set, so the real code could not be checked"); }
  const b = await chromium.launch(); const ext=[], errs=[];
  for(const [name, url, init] of pages){
    const ctx = await b.newContext({viewport:{width:360,height:640}, offline:true});
    await ctx.route('**', r=>{ const u=r.request().url(); if(!u.startsWith('file:')&&!u.startsWith('data:')){ext.push(u);return r.abort();} r.continue(); });
    await ctx.addInitScript(init=>{ if(sessionStorage.getItem("s")) return; sessionStorage.setItem("s","1"); for(const k in init) localStorage.setItem(k, JSON.stringify(init[k])); }, init);
    const p = await ctx.newPage(); p.on('pageerror',e=>errs.push(name+": "+e.message)); p.on('dialog',d=>d.accept());
    await p.goto(url); await p.waitForTimeout(600);
    const openCard = async ()=>{ await p.evaluate(()=>document.querySelectorAll('.veil.show').forEach(v=>v.classList.remove('show'))); await p.click('.vchip, #verChip, #verBtn').catch(async()=>{}); await p.waitForTimeout(250);
      if(!(await p.evaluate(()=>document.getElementById('verVeil').classList.contains('show')))) await p.evaluate(()=>{ const v=document.querySelector('.vchip,[id^=ver]'); v && v.click(); }); await p.waitForTimeout(250); };
    await openCard();
    const shown = await p.evaluate(()=>document.getElementById('verVeil').classList.contains('show') && getComputedStyle(document.getElementById('verCodeLink')).display!=="none" && getComputedStyle(document.getElementById('verCodeRow')).display==="none");
    ok(name+": the version card shows 'Have a Pro code?' with the box hidden", shown);
    await p.click('#verCodeLink'); await p.fill('#verCode', 'WRONG-123'); await p.click('#verCodeGo'); await p.waitForTimeout(200);
    const wrong = await p.evaluate(()=>({pro: !!(localStorage.getItem('ul_pro')==='true' || localStorage.getItem('sdk_pro')==='true'), toast:(document.getElementById('toast')||{}).textContent||""}));
    ok(name+": a wrong code does not unlock Pro and says so", !wrong.pro && /doesn't match/.test(wrong.toast), wrong.toast);
    const box = await p.evaluate(()=>{ const r=document.getElementById('verCodeRow').getBoundingClientRect(), c=document.querySelector('#verVeil .card').getBoundingClientRect(); return r.left>=c.left-1 && r.right<=c.right+1 && r.height>=40; });
    ok(name+": the code box fits inside the card on a 360px phone", box);
    if(CODE){
      await p.fill('#verCode', ' '+CODE.toLowerCase()+' '); await p.click('#verCodeGo'); await p.waitForTimeout(300);
      const r = await p.evaluate(()=>({ul:localStorage.getItem('ul_pro'), sdk:localStorage.getItem('sdk_pro'), veil:document.getElementById('verVeil').classList.contains('show')}));
      ok(name+": the reviewer code (any letter case, stray spaces) unlocks Pro for every game", r.ul==='true' && r.sdk==='true' && !r.veil, JSON.stringify(r));
      await p.reload(); await p.waitForTimeout(600); await openCard();
      const after = await p.evaluate(()=>({pro: typeof UL!=="undefined" ? UL.isPro() : isPro(), link:getComputedStyle(document.getElementById('verCodeLink')).display}));
      ok(name+": Pro stays on after reopening, and the code link is hidden", after.pro && after.link==="none", JSON.stringify(after));
    }
    await ctx.close();
  }
  const fs=require('fs'); const pub=['../out/twos.html','../../adfreesudoku/index.html','../shell.js'].map(f=>fs.readFileSync(path.resolve(__dirname,f),'utf8')).join('');
  ok("the reviewer code itself is not written anywhere in the public files", !CODE || !pub.toUpperCase().includes(CODE.toUpperCase()));
  ok("no page errors", errs.length===0, errs.join(" | "));
  ok("nothing fetched from the network", ext.length===0, ext.join(" "));
  await b.close();
})();
