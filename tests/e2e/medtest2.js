// Medicine reminder: bar appears from 15 min before the next dose, stays until logged or ✕; the log shows "… left" on the last dose
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=mins=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,ev={};const x=new Date(now-48*864e5),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 ev.m1={cat:'custom',label:'Medicine: Paracetamol',dose:2.5,unit:'ml',gap:6,at:now-(6*60-mins)*6e4,by:'Mama'};
 ['Nails','Washed','Brush gums'].forEach((l,i)=>ev['c'+i]={cat:'custom',label:l,at:now-H,by:'Papa'});ev.t1={cat:'custom',label:'Temperature',temp:36.8,at:now-H,by:'Papa'};
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.customTip','1');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:ev,meta:{people:{names:['Papa','Mama']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'},custom:{labels:['Medicine: Paracetamol','Temperature','Washed']}}}))};
const open=async(mins,dark)=>{const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed,mins);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(1200);return p};
const bar=p=>p.evaluate(()=>{const e=document.getElementById('nudge');return e&&!e.hidden&&e.dataset.med?e.querySelector('.ntx').innerText.replace(/\n/g,' / '):null});
// 3 hours left: no bar, log says 3h left
let p=await open(180,false);
ok(!(await bar(p)),'3 h before the next dose: no reminder bar');
await p.click('#bar [data-v="log"]');await p.waitForTimeout(300);
let chip=await p.textContent('.mleft').catch(()=>null);ok(/^⏱ 3h( 0m)? left$|^⏱ 2h 59m left$|^⏱ 3h left$/.test(chip||''),'Event log: the dose shows "'+chip+'"');
await p.$eval('.mleft',e=>e.closest('.swipe,.row').scrollIntoView({block:'center'}));await p.waitForTimeout(100);
await p.screenshot({path:__dirname+'/../sosm/live-logchip.png',clip:await p.$eval('.mleft',e=>{const r=e.closest('.row').getBoundingClientRect();return {x:0,y:r.y-10,width:390,height:r.height+20}})});
ok(!(await p.textContent('.tile[data-cat="custom"]').catch(()=>'')).includes('from'),'Home tile line removed (no "from" on Add Custom)');
ok(!p.errs.length,'no errors '+p.errs.join(' | '));await p.close();
// 10 minutes left: bar shows and stays
for(const dark of [false,true]){
 p=await open(10,dark);const tag=dark?'[dark] ':'[light] ';
 let t=await bar(p);ok(t&&/Paracetamol from/.test(t),tag+'10 min before: reminder bar shows: "'+t+'"');
 await p.screenshot({path:__dirname+'/../sosm/live-medbar'+(dark?'-d':'')+'.png',clip:{x:0,y:844-200,width:390,height:200}});
 await p.waitForTimeout(11000);ok(!!(await bar(p)),tag+'still there after 11 s (it stays until logged or ✕)');
 await p.click('#bar [data-v="log"]');await p.waitForTimeout(300);ok(!!(await bar(p)),tag+'stays when switching to the Event log');
 if(!dark){
  await p.click('#nudge .nlog');await p.waitForTimeout(400);ok(await p.$('.medbox')!=null,tag+'Log opens Add Custom with Paracetamol chosen, dose pre-filled: '+!!(await p.$('.medbox [data-a="mDose"].on')));
  await p.click('#add-custom');await p.waitForTimeout(500);ok(!(await bar(p)),tag+'after logging a new dose the bar is gone');
  await p.click('#bar [data-v="log"]');await p.waitForTimeout(300);chip=await p.$$eval('.mleft',a=>a.map(e=>e.textContent));ok(chip.length===1&&/6h|5h 59m/.test(chip[0]),tag+'log: only the newest dose has a timer: '+chip.join(', '));
 }else{
  await p.click('#nudge .nx');await p.waitForTimeout(400);ok(!(await bar(p)),tag+'✕ closes it');
  await p.reload();await p.waitForTimeout(1500);ok(!(await bar(p)),tag+'and it stays closed after reopening');
 }
 ok(!p.errs.length,tag+'no errors '+p.errs.join(' | '));await p.close()}
// past the gap: bar says "can be given again", log says ✓
p=await open(-30,false);let t=await bar(p);ok(t&&/can be given again/.test(t)&&/If she needs it/.test(t),'30 min after: "'+t+'"');
await p.click('#bar [data-v="log"]');await p.waitForTimeout(300);ok(/Next dose can be given/.test(await p.textContent('.mleft')),'log: "✓ Next dose can be given"');
ok(!p.errs.length,'no errors '+p.errs.join(' | '));await p.close();
await b.close()})();
