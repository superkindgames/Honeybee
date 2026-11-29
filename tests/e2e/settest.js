// Settings regrouped (Family · Notifications · Home & lock screen · Look · More, with folding rows) and Edit Home (show/hide tiles)
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,ev={};const x=new Date(now-48*864e5),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 for(let i=0;i<6;i++)ev['p'+i]={cat:'pump',side:'both',ml:80,at:now-i*5*H,by:'Mama'};ev.f1={cat:'feeding',type:'formula',ml:120,at:now-H,by:'Papa'};
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:ev,meta:{people:{names:['Papa','Mama']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'}}}))};
for(const dark of [false,true]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});const tag=dark?'[dark] ':'[light] ',sfx=dark?'-d':'';
 ok(await p.$('.qlink')!=null&&await p.$('.tiles .tile:last-child .tpen')!=null&&(await p.$$('.tpen')).length===1,tag+'Home: grey "Edit tiles" link + one tiny pencil on the last tile');
 await p.click('header .cog');await p.waitForTimeout(300);
 const g=await p.$$eval('.setgrp',a=>a.map(e=>e.textContent));ok(g.join('|')==='Notifications|Home & lock screen|Look|More',tag+'groups in order: '+g.join(' · '));
 const f=await p.$$eval('.foldhd',a=>a.map(e=>e.querySelector('b').textContent+' = '+e.querySelector('span').textContent));ok(f.length===5,tag+'folded rows: '+f.join(' | '));
 const H1=await p.evaluate(()=>document.documentElement.scrollHeight);
 await p.screenshot({path:__dirname+'/../sosm/set'+sfx+'.png',fullPage:true});
 await p.click('.foldhd[data-v="units"]');await p.waitForTimeout(200);ok(await p.$('.fold.open [data-v="unit:oz"]')!=null,tag+'tapping Units opens it');
 await p.click('.fold.open [data-v="clock:24"]');await p.waitForTimeout(200);ok(/24 h/.test(await p.textContent('.foldhd[data-v="units"] span')),tag+'changing the clock works and the summary updates: '+(await p.textContent('.foldhd[data-v="units"] span')));
 await p.click('.foldhd[data-v="units"]');await p.waitForTimeout(150);ok(!(await p.$('.fold.open')),tag+'tap again closes it');
 // Edit Home from Settings
 await p.click('.setlink[data-v="edithome"]');await p.waitForTimeout(300);ok((await p.textContent('.cathead h1'))==='Edit Home',tag+'"What you track" opens Edit Home');
 await p.click('.ehrow[data-v="pump"]');await p.waitForTimeout(200);
 ok(/Hidden · 6 entries kept/.test(await p.textContent('.ehrow[data-v="pump"]')),tag+'pumping hidden: "'+(await p.textContent('.ehrow[data-v="pump"] small'))+'"');
 await p.screenshot({path:__dirname+'/../sosm/edithome'+sfx+'.png',clip:{x:0,y:0,width:390,height:620}});
 await p.click('.cathead .back');await p.waitForTimeout(200);ok((await p.textContent('.cathead h1'))==='Settings'&&/[12] hidden/.test(await p.textContent('.setlink[data-v="edithome"]')),tag+'back to Settings, which says "'+(await p.textContent('.setlink[data-v="edithome"] span'))+'"');
 await p.click('#bar [data-v="home"]');await p.waitForTimeout(200);ok(!(await p.$('.tile[data-cat="pump"]'))&&await p.$('.tile[data-cat="feeding"]')!=null,tag+'Home no longer shows Pumping');
 await p.click('#bar [data-v="log"]');await p.waitForTimeout(200);ok(/Pumped/.test(await p.textContent('#app')),tag+'pumping history still in the Event log');
 // can't hide everything
 await p.click('#bar [data-v="home"]');await p.waitForTimeout(150);await p.click('.tpen');await p.waitForTimeout(200);
 for(const c of ['diaper','nap','feeding','custom'])await p.click('.ehrow[data-v="'+c+'"]');await p.waitForTimeout(200);
 ok((await p.$$('.ehrow .sw.on')).length===1,tag+'at least one tile always stays');
 for(const c of ['pump','diaper','nap','feeding'])await p.click('.ehrow[data-v="'+c+'"]');await p.click('.cathead .back');await p.waitForTimeout(200);
 ok((await p.$$('.tiles .tile')).length===5,tag+'switching back on brings them all back (back goes to Home)');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
