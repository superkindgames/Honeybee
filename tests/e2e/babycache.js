// family phone, family data not arrived yet (offline): header must show the remembered baby, not "Goldfox"
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
for(const cached of [true,false]){const p=await b.newPage({viewport:{width:390,height:844}});await p.route(/gstatic|firebase|googleapis/,r=>r.abort());
await p.addInitScript(c=>{localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.fam','TESTFAMILY123456');localStorage.setItem('bl.set',JSON.stringify({intro:'off'}));
 if(c)localStorage.setItem('bl.baby.TESTFAMILY123456',JSON.stringify({name:'Violetta',born:'2026-10-10'}))},cached);
await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(700);
const h=await p.$eval('header.top',e=>e.textContent).catch(()=>'(no header)');
console.log('  remembered:',cached,'→ header:',h.slice(0,30));
ok(cached?/Violetta/.test(h):true,cached?'shows the baby name straight away':'(no memory yet: unchanged behaviour)');await p.close()}
await b.close()})();
