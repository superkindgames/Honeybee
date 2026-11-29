// GROWACH-D: growth ladders (since birth, no progress bars) + measuring badge (in Next up)
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,D=864e5;const ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 localStorage.setItem('bl.me','Papa Fox');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off',achpop:'off'}));
 const ev={};for(let i=0;i<30;i++)ev['d'+i]={cat:'diaper',kind:'wet',at:now-i*3.4*H-H,by:'Mama Fox'};
 localStorage.setItem('bl.local',JSON.stringify({events:ev,growth:{[ds(now-1*D)]:{date:ds(now-1*D),kg:6.5,cm:60,head:38.5,by:'Papa Fox'},[ds(now-2*D)]:{date:ds(now-2*D),kg:5.3,cm:58,by:'Papa Fox'},[ds(now-15*D)]:{date:ds(now-15*D),kg:5.1,cm:57,by:'Mama Fox'},[ds(now-34*D)]:{date:ds(now-34*D),kg:3.9,cm:52,by:'Mama Fox'}},
  meta:{people:{names:['Papa Fox','Mama Fox']},baby:{name:'Violetta',born:ds(now-49*D),kg:3.2},profile:{sex:'girl',kg:3.2,cm:50,head:34}}}))};
for(const dark of [true,false]){const tag=dark?'[dark] ':'[light] ';
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(900);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});
 await p.click('[data-a="go"][data-v="baby"]');await p.waitForTimeout(300);await p.click('[data-a="go"][data-v="achievements"]');await p.waitForTimeout(500);
 const all=await p.textContent('#app');
 const sa=await p.$('[data-a="achAll"]');if(sa){await sa.click();await p.waitForTimeout(300)}
 const got=await p.$$eval('.badge b',a=>a.map(e=>e.textContent));
 ok(got.some(t=>/Growing strong: \+3 kg/.test(t)),tag+'weight ladder: +3,3 kg gained → “Growing strong: +3 kg”');
 ok(got.some(t=>/Stretching out: \+10 cm/.test(t))&&!got.some(t=>/Stretching out: \+15/.test(t)),tag+'length ladder: +10 cm gained → “Stretching out: +10 cm”');
 ok(got.some(t=>/Measuring tape: 3 measurements/.test(t)),tag+'measuring: 3 measurements');
 const nx=await p.textContent('#app');ok(!/Growing strong: \+4|Stretching out: \+15|Triple scoop|head \+6/.test(nx),tag+'growth ladders never show as a target in Next up');
 ok(got.some(t=>/Double trouble: twice her birth weight/.test(t))&&!got.some(t=>/Triple/.test(t)),tag+'6,5 kg from 3,2 kg → “Double trouble: twice her birth weight” (no triple yet)');
 ok(got.some(t=>/Big thinker: head \+4 cm/.test(t)),tag+'head 34 → 38,5 cm → “Big thinker: head +4 cm”');
 ok(/Measuring tape: 5 measurements/.test(nx),tag+'Measuring tape: 5 measurements is in Next up');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
