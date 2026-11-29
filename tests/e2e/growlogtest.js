// GROWLOG-B + GROWBY-A: measurements in the Event log with change since last time; "by …" on the Growth list
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,D=864e5;const ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 localStorage.setItem('bl.me','Papa Fox');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 const ev={};for(let i=0;i<40;i++)ev['d'+i]={cat:'diaper',kind:'wet',at:now-i*3*H-H,by:i%2?'Mama Fox':'Papa Fox'};
 localStorage.setItem('bl.local',JSON.stringify({events:ev,growth:{[ds(now-4*D)]:{date:ds(now-4*D),kg:5.2,cm:58,head:38.5,by:'Mama Fox'},[ds(now-3*D)]:{date:ds(now-3*D),kg:5.1,by:'Papa Fox',at:now-3*D},[ds(now-20*D)]:{date:ds(now-20*D),kg:4.8,cm:56,head:37.6,by:'Mama Fox'}},
  meta:{people:{names:['Papa Fox','Mama Fox']},baby:{name:'Violetta',born:ds(now-49*D)},profile:{sex:'girl'}}}))};
for(const dark of [true,false]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});const tag=dark?'[dark] ':'[light] ';
 // add a new measurement today through the Growth screen
 await p.click('[data-a="go"][data-v="baby"]').catch(()=>{});await p.waitForTimeout(300);await p.click('[data-a="go"][data-v="growth"]');await p.waitForTimeout(400);
 await p.fill('#g-kg','5,45');await p.fill('#g-cm','59');await p.click('[data-a="gsave"]');await p.waitForTimeout(400);
 const by=await p.$$eval('.mrow .gby',a=>a.map(e=>e.textContent));ok(by[0]==='by Papa Fox'&&by.indexOf('by Mama Fox')>0,tag+'Growth list shows who measured: '+by.join(', '));
 await p.click('[data-a="go"][data-v="log"]');await p.waitForTimeout(400);
 const rows=await p.$$eval('.row.c-growth',a=>a.map(e=>({b:e.querySelector('b').textContent,s:e.querySelector('small').textContent,c:(e.querySelector('.mleft')||{}).textContent||'',k:(e.querySelector('.mleft')||{className:''}).className,t:e.querySelector('time').textContent})));
 ok(rows.length===3,tag+rows.length+' growth rows in the log (the 20-day-old one is older than the rest of the log, so it stays on the Growth screen only)');
 const r0=rows[0];ok(r0&&r0.b==='5,45 kg · 59 cm'&&/Growth · Papa Fox/.test(r0.s)&&/\d/.test(r0.t),tag+'new one: "'+r0.b+'" / "'+r0.s+'" at '+r0.t);
 ok(r0&&/^\+350 g · \+1 cm since/.test(r0.c)&&/ok/.test(r0.k),tag+'green change since last time: "'+r0.c+'"');
 const r1=rows[1];ok(r1&&/^−100 g since/.test(r1.c)&&/calm/.test(r1.k),tag+'a small drop is shown calmly (not green, not red): "'+(r1&&r1.c)+'"');
 const r2=rows[2];ok(r2&&r2.t===''&&/head 38,5 cm/.test(r2.s),tag+'older measurement without a time: no clock, head in the small line: "'+(r2&&r2.s)+'"');
 await p.$eval('.row.c-growth',e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(200);
 await p.screenshot({path:__dirname+'/../sosm/growlog'+(dark?'-d':'')+'.png'});
 await p.click('.row.c-growth');await p.waitForTimeout(400);ok(/Growth/.test(await p.textContent('.cathead h1')),tag+'tapping it opens Growth');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
