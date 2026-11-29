// Handover card: back after 3 h+, Home starts with what the others logged meanwhile; Got it / ✕ close it; own log closes it; under 3 h nothing
const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=awayH=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,M=6e4,ev={};const x=new Date(now-48*864e5),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 const left=now-awayH*H;localStorage.setItem('bl.seenAt',String(left));
 ev.a={cat:'feeding',type:'formula',ml:90,at:left+40*M,by:'Mama'};ev.b={cat:'feeding',type:'formula',ml:90,at:now-50*M,by:'Mama'};
 ev.c={cat:'nap',at:left+70*M,end:left+115*M,by:'Mama'};ev.d={cat:'diaper',kind:'wet',at:left+20*M,by:'Mama'};ev.e={cat:'diaper',kind:'both',at:now-60*M,by:'Mama'};ev.f={cat:'diaper',kind:'wet',at:now-30*M,by:'Mama'};
 ev.g={cat:'nap',at:now-25*M,end:null,by:'Mama'};ev.h={cat:'custom',label:'Washed',at:now-90*M,by:'Mama'};ev.z={cat:'feeding',type:'formula',ml:100,at:left-30*M,by:'Papa'};
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:ev,meta:{people:{names:['Papa','Mama']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'}}}))};
for(const dark of [false,true]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed,5);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(900);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});const tag=dark?'[dark] ':'[light] ';
 const t=await p.textContent('.hocard').catch(()=>null);
 ok(t&&/While you were away/.test(t)&&/Mama logged 8 things/.test(t),tag+'card shows after 5 h away: '+(t||'').replace(/\s+/g,' ').slice(0,90));
 ok(t&&/2 feeds/.test(t)&&/180 ml/.test(t)&&/1 nap/.test(t)&&/45m/.test(t)&&/2 pee · 1 poop|3 pee · 1 poop/.test(t),tag+'totals: 2 feeds 180 ml · 1 nap 45m · diapers');
 ok(t&&/Right now:.*asleep for 25m/.test(t)&&/Also:.*Washed/.test(t),tag+'right now: asleep 25m; also: Washed');
 await p.screenshot({path:__dirname+'/../sosm/ho'+(dark?'-d':'')+'.png',clip:await p.$eval('.hocard',e=>{const r=e.getBoundingClientRect();return {x:0,y:r.y-10,width:390,height:r.height+20}})});
 await p.click('.hogot');await p.waitForTimeout(200);ok(!(await p.$('.hocard')),tag+'Got it closes it');
 await p.reload();await p.waitForTimeout(800);ok(!(await p.$('.hocard')),tag+'reopening straight after: no card');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
// under 3 hours: nothing
let p=await b.newPage({viewport:{width:390,height:844}});await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed,2);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
ok(!(await p.$('.hocard')),'away only 2 h: no card');await p.close();
// logging yourself closes it
p=await b.newPage({viewport:{width:390,height:844}});await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed,5);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});
await p.click('.tile[data-cat="diaper"]');await p.waitForTimeout(200);await p.click('[data-a="sel"][data-v="wet"]');await p.click('.addnow');await p.waitForTimeout(400);
await p.click('#bar [data-v="home"]');await p.waitForTimeout(300);ok(!(await p.$('.hocard')),'after logging a diaper yourself, the card is gone');await p.close();
await b.close()})();
