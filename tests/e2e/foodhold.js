// Meals: hold a food to remove it (Undo), own foods stay in the list, portions Small/Medium/Large
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),D=864e5;const x=new Date(now-190*D),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:{f:{cat:'feeding',type:'formula',ml:150,at:now-7200000,by:'Mama'}},meta:{people:{names:['Papa']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'}}}))};
for(const dark of [false,true]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light',hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});const tag=dark?'[dark] ':'[light] ';
 await p.click('.tile[data-cat="meal"]');await p.waitForTimeout(300);
 const hold=async sel=>{const r=await p.$eval(sel,e=>{const q=e.getBoundingClientRect();return {x:q.x+q.width/2,y:q.y+q.height/2}});await p.mouse.move(r.x,r.y);await p.mouse.down();await p.waitForTimeout(700);await p.mouse.up();await p.waitForTimeout(300)};
 await p.click('.fmore');await p.waitForTimeout(150);await hold('.fchip[data-v="Pear"]');ok(!(await p.$('.fchip[data-v="Pear"]')),tag+'holding Pear removes it from the list');
 ok(/Removed Pear/.test(await p.textContent('#toast')),tag+'message with Undo: '+(await p.textContent('#toast')).replace(/\s+/g,' ').trim());
 await p.click('#toast [data-a], #toast button').catch(()=>{});await p.waitForTimeout(300);ok(await p.$('.fchip[data-v="Pear"]')!=null,tag+'Undo brings it back');
 if(!(await p.$('.fmorelist')))await p.click('.fmore');await p.waitForTimeout(150);await hold('.fchip[data-v="Shellfish"]');ok(!(await p.$('.fchip[data-v="Shellfish"]')),tag+'allergens can be removed too');
 await p.click('[data-a="mfNew"]');await p.fill('#mf-in','congee');await p.press('#mf-in','Enter');await p.waitForTimeout(200);
 await p.reload();await p.waitForTimeout(800);await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});await p.click('.tile[data-cat="meal"]');await p.waitForTimeout(300);
 ok(await p.$('.fchip[data-v="Congee"]')!=null&&!(await p.$('.fchip[data-v="Shellfish"]')),tag+'after reopening: own food "Congee" kept, Shellfish still removed');
 const amts=await p.$$eval('[data-a="mAmt"]',a=>a.map(e=>e.textContent));ok(amts.join()==='Small,Medium,Large',tag+'portions: '+amts.join(' · '));
 await p.screenshot({path:__dirname+'/../sosm/meal2'+(dark?'-d':'')+'.png',clip:{x:0,y:0,width:390,height:844}});
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
