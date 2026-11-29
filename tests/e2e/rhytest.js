// "Her rhythm is changing": steady change over 4+ of the last 7 days vs the 2 weeks before → a kind card in Overview › Week; ✕ removes it
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=change=>{if(localStorage.getItem('bl.local'))return;const D=864e5,M=6e4,t0=new Date();t0.setHours(0,0,0,0);const T=t0.getTime(),ev={};let k=0;
 for(let i=22;i>=1;i--){const a=T-i*D,recent=i<=7&&change;const naps=recent?[[9,70],[13,70],[17,60]]:[[8,40],[11,40],[14,40],[17,40]];
  naps.forEach(([h,len])=>ev['n'+(k++)]={cat:'nap',at:a+h*36e5,end:a+h*36e5+len*M,by:'Mama'});
  ev['nt'+i]={cat:'nap',at:a+20*36e5,end:a+20*36e5+7*36e5,by:'Mama'};
  [6,9,12,15,18,21].forEach(h=>ev['f'+(k++)]={cat:'feeding',type:'formula',ml:100,at:a+h*36e5+5*M,by:'Mama'})}
 const x=new Date(T-60*D),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:ev,meta:{people:{names:['Papa','Mama']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'}}}))};
const openWeek=async p=>{await p.click('#bar [data-v="baby"]');await p.waitForTimeout(200);await p.click('.hub .tile[data-k="goals"]');await p.waitForTimeout(250);await p.click('.dwtabs [data-v="7"]');await p.waitForTimeout(300)};
for(const dark of [false,true]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed,true);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});const tag=dark?'[dark] ':'[light] ';
 await openWeek(p);const t=await p.textContent('.rhchg').catch(()=>null);
 ok(t&&/Her rhythm is changing/i.test(t)&&/Fewer naps lately/.test(t)&&/3 naps a day, down from 4/.test(t),tag+'card: '+(t||'').replace(/\s+/g,' ').slice(0,160));
 ok(t&&!/worse|better|good night|bad|most babies|average/i.test(t),tag+'kind wording, no comparing or judging');
 await p.screenshot({path:__dirname+'/../sosm/rhy'+(dark?'-d':'')+'.png',clip:await p.$eval('.rhchg',e=>{const r=e.getBoundingClientRect();return {x:0,y:r.y-10,width:390,height:r.height+20}})});
 await p.click('.rhchg');await p.waitForTimeout(400);ok(await p.$('#sheet:not([hidden]) .hch, #sheet .hch')!=null,tag+'tapping it opens the sleep chart');
 await p.keyboard.press('Escape');await p.evaluate(()=>{const x=document.querySelector('#sheet .hx');if(x)x.click()});await p.waitForTimeout(300);
 await p.click('.rhchg .nx');await p.waitForTimeout(200);ok(!(await p.$('.rhchg')),tag+'✕ removes it');
 await p.reload();await p.waitForTimeout(700);await openWeek(p);ok(!(await p.$('.rhchg')),tag+'stays removed after reopening');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
// steady pattern: no card
const p=await b.newPage({viewport:{width:390,height:844}});await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed,false);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});await openWeek(p);ok(!(await p.$('.rhchg')),'no change in her pattern: no card');await p.close();
await b.close()})();
