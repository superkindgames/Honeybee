// In-app tips are one short, factual line (no examples): Moments shows "Hold and drag to select and add to a folder."
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.me'))return;localStorage.setItem('bl.me','Papa Fox');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));localStorage.setItem('bl.sbx','baby')};
for(const dark of [true,false]){const tag=dark?'[dark] ':'[light] ';
 const p=await b.newPage({viewport:{width:390,height:844},colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(1000);
 await p.click('#bar [data-v="baby"]');await p.waitForTimeout(300);await p.click('[data-a="go"][data-v="moments"]');await p.waitForTimeout(400);
 for(const f of ['family','medical']){await p.click('[data-a="pfilter"][data-v="'+f+'"]');await p.waitForTimeout(250);
  const tips=await p.$$eval('.fine',a=>a.map(e=>e.textContent.trim()));
  ok(tips.includes('Hold and drag to select and add to a folder.')&&!tips.some(t=>/poop|rash|e\.g\.|Tip:/i.test(t))&&tips.every(t=>t.length<=60),tag+f+': '+JSON.stringify(tips))}
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
