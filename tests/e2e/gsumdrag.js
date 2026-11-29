// Growth chart: while holding and dragging, the number box above updates straight away (before letting go)
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),D=864e5;const ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:{},growth:{[ds(now-2*D)]:{date:ds(now-2*D),kg:5.2,cm:58,by:'Papa'},[ds(now-20*D)]:{date:ds(now-20*D),kg:4.6,cm:55,by:'Mama'},[ds(now-40*D)]:{date:ds(now-40*D),kg:3.8,cm:52,by:'Mama'}},
  meta:{people:{names:['Papa']},baby:{name:'Violetta',born:ds(now-49*D)},profile:{sex:'girl'}}}))};
for(const dark of [true,false]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});const tag=dark?'[dark] ':'[light] ';
 await p.click('[data-a="go"][data-v="baby"]').catch(()=>{});await p.waitForTimeout(300);await p.click('[data-a="go"][data-v="growth"]');await p.waitForTimeout(400);
 await p.evaluate(()=>document.querySelector('.chart').scrollIntoView({block:'center'}));await p.waitForTimeout(200);
 const sum=()=>p.$eval('.gsum b',e=>e.textContent);const before=await sum();
 const pts=await p.$eval('.chart',c=>{const q=c.querySelector('svg').getBoundingClientRect(),k=q.width/+c.dataset.w;return JSON.parse(c.dataset.pts).map(x=>({x:q.left+x.x*k,y:q.top+x.y*k}))});
 await p.mouse.move(pts[2].x,pts[2].y);await p.mouse.down();await p.waitForTimeout(350);
 const seen=[];for(const t of [pts[1],pts[0]]){await p.mouse.move(t.x,t.y,{steps:6});await p.waitForTimeout(120);seen.push(await sum())}
 ok(/5,200 kg/.test(before),tag+'before: "'+before+'"');
 ok(/4,600 kg/.test(seen[0])&&/percentile/.test(seen[0]),tag+'still holding, on the middle point: box says "'+seen[0]+'"');
 ok(/3,800 kg/.test(seen[1]),tag+'still holding, dragged to the first point: "'+seen[1]+'"');
 await p.mouse.up();await p.waitForTimeout(300);ok(/3,800 kg/.test(await sum()),tag+'after letting go it stays on that point: "'+(await sum())+'"');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
