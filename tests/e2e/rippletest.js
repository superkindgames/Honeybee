// Tap feedback: a light ripple on whatever is tapped; none when the finger scrolls or swipes
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,ev={};const x=new Date(now-46*864e5),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 for(let i=0;i<20;i++)ev['e'+i]=i%2?{cat:'feeding',type:'formula',ml:60,at:now-i*H,by:'Papa'}:{cat:'diaper',kind:'wet',at:now-i*H,by:'Papa'};
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:ev,meta:{people:{names:['Papa']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'}}}))};
for(const dark of [true,false]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(700);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});const tag=dark?'[dark] ':'[light] ';
 const tile=await p.$eval('.tiles .tile',e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});
 await p.mouse.move(tile.x+tile.w*.7,tile.y+tile.h*.5);await p.mouse.down();await p.waitForTimeout(150);
 const r=await p.evaluate(()=>{const w=document.querySelector('.rpl');if(!w)return null;const cs=getComputedStyle(w);return {w:w.style.width,rad:cs.borderRadius,anim:getComputedStyle(w.firstChild).animationName}});
 await p.screenshot({path:__dirname+'/../ripple-'+(dark?'d':'l')+'.png',clip:{x:0,y:tile.y-10,width:390,height:tile.h+20}});
 await p.mouse.up();await p.waitForTimeout(100);
 ok(r&&r.anim==='rpl'&&parseFloat(r.w)>300&&r.rad!=='0px',tag+'tapping a Home tile: light ripple, shaped like the tile (radius '+(r&&r.rad)+')');
 await p.waitForTimeout(800);ok(!(await p.$('.rpl')),tag+'it cleans itself up');
 // tab bar button
 await p.click('#bar [data-v="log"]');await p.waitForTimeout(120);ok(await p.$('.rpl')!=null,tag+'tab bar buttons ripple too');await p.waitForTimeout(800);
 // a scroll-style drag: no ripple
 const row=await p.$eval('.swipe > .row',e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});
 await p.mouse.move(row.x+row.w/2,row.y+row.h/2);await p.mouse.down();await p.mouse.move(row.x+row.w/2,row.y+row.h/2-40,{steps:4});await p.waitForTimeout(100);
 ok(!(await p.$('.rpl')),tag+'moving the finger (scroll) right away: no ripple');await p.mouse.up();
 // a swipe: no ripple
 await p.mouse.move(row.x+row.w-20,row.y+row.h/2);await p.mouse.down();await p.mouse.move(row.x+row.w-200,row.y+row.h/2,{steps:6});await p.waitForTimeout(100);
 ok(!(await p.$('.rpl')),tag+'swiping a row open: no ripple');await p.mouse.up();
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
