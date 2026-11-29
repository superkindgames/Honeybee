// Moments folders (FOLDER-A): hold + drag to select, options on release, make/open/rename/take out/remove folder
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const D=__dirname+'/../';
const seed=()=>{if(localStorage.getItem('bl.me'))return;localStorage.setItem('bl.me','Papa Fox');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));localStorage.setItem('bl.sbx','baby')};
for(const dark of [true,false]){const tag=dark?'[dark] ':'[light] ';
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(1000);
 await p.click('#bar [data-v="baby"]');await p.waitForTimeout(300);await p.click('[data-a="go"][data-v="moments"]');await p.waitForTimeout(400);await p.click('[data-a="pfilter"][data-v="medical"]');await p.waitForTimeout(300);
 for(const f of ['bump0.jpg','bump1.jpg','bump0.jpg','bump1.jpg']){const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('.pgrid .padd')]);await fc.setFiles(D+f);await p.waitForTimeout(700);await p.click('[data-a="psave"]');await p.waitForTimeout(600)}
 const cnt=()=>p.$$eval('[data-msel] [data-a="pview"]',a=>a.length);ok(await cnt()===4,tag+'4 medical photos');
 // a normal tap still opens the photo
 await p.click('[data-msel] [data-a="pview"]');await p.waitForTimeout(600);ok(!!(await p.$('.pfull')),tag+'a normal tap opens the photo');await p.click('.pf-x');await p.waitForTimeout(300);
 const pos=await p.$$eval('[data-msel] [data-a="pview"]',a=>a.map(e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}));
 await p.mouse.move(pos[0].x,pos[0].y);await p.mouse.down();await p.waitForTimeout(650);
 ok(/1 selected/.test(await p.textContent('.selbar'))&&await p.$eval('#toast',e=>e.hidden),tag+'hold: “'+(await p.textContent('.selbar b'))+'”');
 await p.mouse.move(pos[1].x,pos[1].y,{steps:6});await p.waitForTimeout(150);
 ok(/2 selected/.test(await p.textContent('.selbar')),tag+'drag over the next one: “'+(await p.textContent('.selbar b'))+'”');
 if(dark)await p.screenshot({path:D+'sosm/fold-sel.png'});
 await p.mouse.up();await p.waitForTimeout(400);
 ok(!!(await p.$('.selbar [data-a="mselGo"]'))&&(await p.$('#sheet .sheet'))===null&&!(await p.$('.pfull')),tag+'let go: bottom bar stays, nothing pops up (no photo opened)');
 // keep selecting: tap another photo to add it, tap it again to remove it, then add it back
 const pos2=await p.$$eval('[data-msel] [data-a="pview"]',a=>a.map(e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}));
 await p.mouse.click(pos2[2].x,pos2[2].y);await p.waitForTimeout(250);ok(/3 selected/.test(await p.textContent('.selbar'))&&!(await p.$('.pfull')),tag+'tap another photo: 3 selected (photo not opened)');
 await p.mouse.click(pos2[2].x,pos2[2].y);await p.waitForTimeout(250);ok(/2 selected/.test(await p.textContent('.selbar')),tag+'tap it again: back to 2');
 await p.evaluate(()=>document.getElementById('scroll').scrollBy(0,40));await p.waitForTimeout(150);ok(!!(await p.$('.selbar')),tag+'scrolling keeps the selection');
 if(dark)await p.screenshot({path:D+'sosm/fold-bar.png'});
 await p.click('[data-a="mselGo"]');await p.waitForTimeout(300);
 ok(/2 photos/.test(await p.textContent('#sheet h2'))&&!!(await p.$('[data-a="fsNew"]')),tag+'Add to folder: the choices open (“2 photos”)');
 await p.click('#sheet .btn[data-a="fsClose"]');await p.waitForTimeout(250);ok(/2 selected/.test(await p.textContent('.selbar')),tag+'Back keeps the selection');
 await p.click('[data-a="mselGo"]');await p.waitForTimeout(300);
 if(dark)await p.screenshot({path:D+'sosm/fold-sheet.png'});
 await p.click('[data-a="fsNew"]');await p.waitForTimeout(250);await p.click('[data-a="fsIdea"][data-v="Surgery wound"]');await p.waitForTimeout(150);
 ok((await p.$eval('#fs-name',e=>e.value))==='Surgery wound',tag+'quick name fills the box');
 if(dark)await p.screenshot({path:D+'sosm/fold-name.png'});
 await p.click('[data-a="fsMake"]');await p.waitForTimeout(500);
 ok(/Surgery wound/.test(await p.textContent('.fcard'))&&/2 photos/.test(await p.textContent('.fcard')),tag+'folder card: '+(await p.textContent('.fcard')).replace(/\s+/g,' ').trim());
 ok(await cnt()===2,tag+'the other photos stay in the gallery (2)');
 await p.screenshot({path:D+'sosm/fold-gallery'+(dark?'-d':'')+'.png'});
 await p.click('.fcard');await p.waitForTimeout(400);ok((await p.textContent('.cathead h1'))==='Surgery wound'&&await cnt()===2,tag+'open folder: 2 photos, titled Surgery wound');
 await p.click('[data-msel] [data-a="pview"]');await p.waitForTimeout(600);ok(/1 \/ 3|1 of 3|3/.test(await p.textContent('#pf-chrome').catch(()=>''))||!!(await p.$('.pfull')),tag+'photo opens full screen inside the folder');await p.click('.pf-x');await p.waitForTimeout(300);
 if(dark)await p.screenshot({path:D+'sosm/fold-inside.png'});
 await p.click('[data-a="folderRen"]');await p.waitForTimeout(250);await p.fill('#fs-name','Wound');await p.click('[data-a="fsRename"]');await p.waitForTimeout(400);ok((await p.textContent('.cathead h1'))==='Wound',tag+'rename → Wound');
 const q=await p.$$eval('[data-msel] [data-a="pview"]',a=>a.map(e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}));
 await p.mouse.move(q[0].x,q[0].y);await p.mouse.down();await p.waitForTimeout(650);await p.mouse.up();await p.waitForTimeout(400);await p.click('[data-a="mselGo"]');await p.waitForTimeout(300);
 await p.click('[data-a="fsOut"]');await p.waitForTimeout(400);ok(await cnt()===1,tag+'take one out of the folder: 1 left');
 await p.click('[data-a="folderDel"]');await p.waitForTimeout(200);ok(/Tap again/.test(await p.textContent('[data-a="folderDel"]')),tag+'Remove folder asks twice');
 await p.click('[data-a="folderDel"]');await p.waitForTimeout(400);ok(!(await p.$('.fcard'))&&await cnt()===4&&(await p.textContent('.cathead h1'))==='Moments',tag+'folder removed, all 4 photos back');
 // add to an existing folder
 await p.reload();await p.waitForTimeout(1000);await p.click('#bar [data-v="baby"]');await p.waitForTimeout(300);await p.click('[data-a="go"][data-v="moments"]');await p.waitForTimeout(400);await p.click('[data-a="pfilter"][data-v="medical"]');await p.waitForTimeout(300);
 
 let r=await p.$$eval('[data-msel] [data-a="pview"]',a=>a.map(e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}));
 await p.mouse.move(r[0].x,r[0].y);await p.mouse.down();await p.waitForTimeout(650);await p.mouse.up();await p.waitForTimeout(400);await p.click('[data-a="mselGo"]');await p.waitForTimeout(300);await p.click('[data-a="fsNew"]');await p.waitForTimeout(200);await p.fill('#fs-name','Rash');await p.click('[data-a="fsMake"]');await p.waitForTimeout(400);await p.evaluate(()=>{document.getElementById('toast').hidden=true;document.querySelector('[data-msel]').scrollIntoView({block:'center'})});await p.waitForTimeout(200);
 r=await p.$$eval('[data-msel] [data-a="pview"]',a=>a.map(e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}));
 await p.mouse.move(r[0].x,r[0].y);await p.mouse.down();await p.waitForTimeout(650);await p.mouse.up();await p.waitForTimeout(400);await p.click('[data-a="mselGo"]');await p.waitForTimeout(300);
 {const st=await p.textContent('#sheet').catch(()=>'?');ok(/Rash/.test(st),tag+'options box lists the existing folder “Rash” | sheet: '+st.slice(0,120)+' | folders: '+(await p.$$eval('.fcard b',a=>a.map(e=>e.textContent).join(','))))}
 await p.click('[data-a="fsAdd"]');await p.waitForTimeout(400);ok(/2 photos/.test(await p.textContent('.fcard')),tag+'added to Rash: 2 photos');
 await p.click('[data-a="pfilter"][data-v="family"]');await p.waitForTimeout(300);ok(!(await p.$('.fcard')),tag+'medical folders don’t show under Family');
 {const r2=await p.$$eval('[data-msel] [data-a="pview"]',a=>a.map(e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}));
  if(r2.length){await p.mouse.move(r2[0].x,r2[0].y);await p.mouse.down();await p.waitForTimeout(650);await p.mouse.up();await p.waitForTimeout(300);
   await p.click('.selbar [data-a="mselX"]');await p.waitForTimeout(250);ok(!(await p.$('.selbar'))&&!(await p.$('.pgrid.msel')),tag+'✕ ends selecting')}}
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
