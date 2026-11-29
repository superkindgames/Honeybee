// Settings: open something (e.g. What you track), come back, and the screen is still where it was
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),D=864e5,ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 localStorage.setItem('bl.me','Papa Fox');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:{},growth:{},meta:{people:{names:['Papa Fox']},baby:{name:'Violetta',born:ds(now-50*D)},profile:{sex:'girl'}}}))};
for(const dark of [true,false]){const tag=dark?'[dark] ':'[light] ';
 const p=await b.newPage({viewport:{width:390,height:700},colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(900);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});
 await p.click('.cog');await p.waitForTimeout(300);
 await p.$eval('[data-a="go"][data-v="edithome"]',e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(200);
 const y0=await p.$eval('#scroll',e=>e.scrollTop);ok(y0>100,tag+'scrolled down in Settings ('+Math.round(y0)+' px)');
 await p.click('[data-a="go"][data-v="edithome"]');await p.waitForTimeout(300);ok(/Edit Home/.test(await p.textContent('.cathead h1')),tag+'opened What you track');
 await p.click('.cathead .back');await p.waitForTimeout(300);const y1=await p.$eval('#scroll',e=>e.scrollTop);
 ok(/Settings/.test(await p.textContent('.cathead h1'))&&Math.abs(y1-y0)<4,tag+'back in Settings at the same place ('+Math.round(y1)+' px)');
 await p.click('#bar [data-v="home"]');await p.waitForTimeout(300);await p.click('.cog');await p.waitForTimeout(300);
 ok(await p.$eval('#scroll',e=>e.scrollTop)===0,tag+'opening Settings fresh from ⚙ starts at the top');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
