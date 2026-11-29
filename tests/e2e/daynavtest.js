// Overview › Day: big ‹ › with Today in the middle; earlier days show "N days ago" and a "Today ›" button
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,ev={};const x=new Date(now-49*864e5),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 for(let i=0;i<20;i++)ev['f'+i]={cat:'feeding',type:'formula',ml:100,at:now-i*5*H,by:'Papa'};
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.dw','0');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:ev,meta:{people:{names:['Papa']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'}}}))};
for(const [dark,w] of [[true,390],[false,390],[false,320]]){
 const p=await b.newPage({viewport:{width:w,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});const tag=(dark?'[dark] ':'[light] ')+w+'px: ';
 await p.click('#bar [data-v="baby"]');await p.waitForTimeout(200);await p.click('.hub .tile[data-k="goals"]');await p.waitForTimeout(300);
 if(!(await p.$('.dwtabs .opt.on[data-v="0"]'))){await p.click('.dwtabs [data-v="0"]');await p.waitForTimeout(200)}
 ok((await p.textContent('.dmid b'))==='Today'&&await p.$('.dab[data-v="-1"]:disabled')!=null,tag+'centre says Today, › faded');
 const sh=n=>p.screenshot({path:__dirname+'/../sosm/dnav-'+n+(dark?'-d':'')+w+'.png',clip:{x:0,y:0,width:w,height:470}});await sh('today');
 for(let i=0;i<3;i++){await p.click('.dab[data-v="1"]');await p.waitForTimeout(150)}
 const t=await p.textContent('.dmid');ok(/3 days ago/.test(t)&&await p.$('.dtoday')!=null,tag+'3 taps back: "'+t.replace(/\s+/g,' ').trim()+'"');await sh('back');
 const fit=await p.$eval('.dnav',e=>e.scrollWidth<=e.clientWidth+1);ok(fit,tag+'fits on one line');
 await p.click('.dab[data-v="-1"]');await p.waitForTimeout(150);ok(/2 days ago/.test(await p.textContent('.dmid')),tag+'› goes forward a day');
 await p.click('.dtoday');await p.waitForTimeout(150);ok((await p.textContent('.dmid b'))==='Today',tag+'"Today ›" jumps back to today');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
