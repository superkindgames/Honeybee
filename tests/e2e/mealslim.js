// Meals screen is short: max 6 quick foods + "+ Add food" + "More ›"; Add meal visible without scrolling
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now();const x=new Date(now-190*864e5),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 localStorage.setItem('bl.me','Papa Fox');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:{m1:{cat:'meal',foods:['Congee','Banana'],at:now-864e5,by:'Mama'}},meta:{people:{names:['Papa Fox']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'}}}))};
for(const [dark,w,h] of [[true,390,844],[false,375,667]]){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});const tag=(dark?'[dark] ':'[light] ')+w+'×'+h+': ';
 await p.click('.tile[data-cat="meal"]');await p.waitForTimeout(300);await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(100);
 const q=await p.$$eval('.mealbox > .chips:first-of-type .fchip:not(.fadd):not(.fmore), .mealbox .chips .fchip:not(.fadd):not(.fmore)',a=>[...new Set(a.map(e=>e.textContent))]);
 ok(q.length<=6&&q[0]==='Congee',tag+'quick foods ('+q.length+'): '+q.join(', '));
 const vis=await p.$eval('.mealbox .addnow',e=>{const r=e.getBoundingClientRect();return r.bottom<=window.innerHeight&&r.top>=0});ok(vis,tag+'Add meal button visible straight away, no scrolling');
 await p.screenshot({path:__dirname+'/../sosm/mealslim'+(dark?'-d':'')+w+'.png'});
 await p.click('.fmore');await p.waitForTimeout(200);ok((await p.$$('.fmorelist .fchip')).length>=15&&await p.$('.fmorelist .fchip[data-v="Shellfish"]')!=null,tag+'More › shows the rest (incl. allergens)');
 await p.click('.fmorelist .fchip[data-v="Pear"]');await p.waitForTimeout(150);await p.click('.fmore');await p.waitForTimeout(150);
 ok(await p.$('.fchip.on[data-v="Pear"]')!=null,tag+'a food picked from More stays visible after closing More');
 const vis2=await p.$eval('.mealbox .addnow',e=>{const r=e.getBoundingClientRect();return r.bottom<=window.innerHeight+1});ok(vis2,tag+'button still in view');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
