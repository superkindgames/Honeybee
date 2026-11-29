// More achievement steps + gold banner: no flood after the update; a new step shows the banner at the top; tap opens Achievements
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=n=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,ev={};const x=new Date(now-49*864e5),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 for(let i=0;i<n;i++)ev['d'+i]={cat:'diaper',kind:'wet',at:now-i*2.9*H,by:'Mama'};
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 // this phone already knew the old steps (before the update)
 localStorage.setItem('bl.achKnown3',JSON.stringify(['diaper:250','logs:250','team:7','age:30']));localStorage.setItem('bl.achSeen3',JSON.stringify(['diaper:250']));
 localStorage.setItem('bl.local',JSON.stringify({events:ev,meta:{people:{names:['Papa','Mama']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'}}}))};
const banner=p=>p.evaluate(()=>{const e=document.getElementById('achban');return e&&!e.hidden&&e.classList.contains('in')?e.innerText.replace(/\n/g,' / '):null});
for(const dark of [true,false]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed,330);await p.goto('http://127.0.0.1:8770/index.html');
 let seen=null;for(let i=0;i<28&&!seen;i++){await p.waitForTimeout(250);seen=await banner(p)}const tag=dark?'[dark] ':'[light] ';
 ok(!seen,tag+'after the update: no flood of old steps (330 diapers already passed 300 quietly)');
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});
 // log diapers up to 400 → new step
 for(let i=0;i<70;i++){await p.evaluate(i=>{const s=JSON.parse(localStorage.getItem('bl.local'));s.events['n'+i]={cat:'diaper',kind:'wet',at:Date.now()-i*1000,by:'Mama'};localStorage.setItem('bl.local',JSON.stringify(s))},i)}
 await p.reload();await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});
 seen=null;for(let i=0;i<40&&!seen;i++){await p.waitForTimeout(250);seen=await banner(p)}
 ok(seen&&/New achievement/i.test(seen)&&/400 diapers/.test(seen),tag+'reaching 400 diapers: gold banner at the top: "'+seen+'"');
 await p.waitForTimeout(700);const r=await p.$eval('#achban',e=>{const q=e.getBoundingClientRect();return q.top});ok(r>=0&&r<40,tag+'sits at the top of the screen');
 await p.waitForTimeout(900);await p.screenshot({path:__dirname+'/../sosm/achban'+(dark?'-d':'')+'.png',clip:{x:0,y:0,width:390,height:260}});
 await p.click('#achban');await p.waitForTimeout(400);ok(/Achievements/.test(await p.textContent('.cathead h1')),tag+'tapping it opens Achievements');
 await p.reload();await p.waitForTimeout(5500);ok(!(await banner(p)),tag+'not shown again after reopening');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
