// Journey week arrows: big, clear buttons that still step weeks (light, dark, small phone)
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{const now=Date.now();const x=new Date(now-48*864e5),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:{},meta:{people:{names:['Papa']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'}}}))};
for(const [dark,w] of [[true,390],[false,390],[false,320]]){
 const p=await b.newPage({viewport:{width:w,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
 await p.click('#bar [data-v="baby"]');await p.waitForTimeout(200);await p.click('.hub .tile[data-k="milestones"]');await p.waitForTimeout(700);
 const tag=(dark?'[dark] ':'[light] ')+w+'px: ';
 const r=await p.$eval('.wk-nav button:last-child',e=>{const q=e.getBoundingClientRect();return {w:Math.round(q.width),h:Math.round(q.height)}});ok(r.h>=56&&r.w>=70,tag+'arrow buttons are big: '+r.w+'×'+r.h+' px');
 const fit=await p.$eval('.wk-nav',e=>e.scrollWidth<=e.clientWidth+1);ok(fit,tag+'fits on one line');
 const before=await p.textContent('.wk-nav b');await p.click('.wk-nav button:last-child');await p.waitForTimeout(300);ok((await p.textContent('.wk-nav b'))!==before,tag+'tapping › goes to the next week ('+before+' → '+(await p.textContent('.wk-nav b'))+')');
 await p.click('.wk-nav button:first-child');await p.waitForTimeout(300);
 await p.screenshot({path:__dirname+'/../sosm/wknav-'+(dark?'d':'l')+w+'.png',clip:await p.$eval('.wk-nav',(e,w)=>{const q=e.getBoundingClientRect();return {x:0,y:q.y-30,width:w,height:q.height+60}},w)});
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
