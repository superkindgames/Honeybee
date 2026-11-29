// Practice copy photos: work on this phone only (own small database), bump gallery design, nothing reaches the real family
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const D=__dirname+'/../',LS=p=>p.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o});
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,D=864e5,ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 localStorage.setItem('bl.me','Papa Fox');localStorage.setItem('bl.fam','TESTONLYfamily0000');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 const ev={};for(let i=0;i<6;i++)ev['f'+i]={cat:'feeding',type:'breastmilk',ml:70,at:now-i*3*H-H,by:'Mama Fox'};
 localStorage.setItem('bl.local',JSON.stringify({events:ev,growth:{},meta:{people:{names:['Papa Fox','Mama Fox']},baby:{name:'Violetta',born:ds(now-49*D)},profile:{sex:'girl'}}}))};
for(const dark of [true,false]){const tag=dark?'[dark] ':'[light] ';
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[],net=[];p.on('pageerror',e=>errs.push(e.message));
 p.on('request',r=>{if(/firebasejs|firestore|identitytoolkit|securetoken/.test(r.url()))net.push(r.url())});
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(900);
 await p.click('.cog');await p.waitForTimeout(300);await Promise.all([p.waitForNavigation(),p.click('[data-a="sbxEnter"][data-v="preg"]')]);await p.waitForTimeout(900);net.length=0;
 const real=await LS(p);
 await p.click('[data-a="obExp"]');await p.waitForTimeout(200);for(let i=0;i<4;i++){await p.click('[data-a="obW"][data-v="1"]');await p.waitForTimeout(50)}await p.click('[data-a="obStart"]');await p.waitForTimeout(700);
 await p.click('.tile[data-k="bump"]');await p.waitForTimeout(300);
 ok(/Week 16/.test(await p.textContent('.pg-bumps .padd'))&&!/Photos are off/.test(await p.textContent('#app')),tag+'bump diary: add tile “'+(await p.textContent('.pg-bumps .padd')).trim()+'”, no “photos are off”');
 if(dark)await p.screenshot({path:D+'sosm/bump-empty.png'});
 for(const f of ['bump0.jpg','bump1.jpg']){
  const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('.pg-bumps .padd')]);await fc.setFiles(D+f);await p.waitForTimeout(900);
  ok(/Week 16/.test(await p.$eval('#p-cap',e=>e.value))&&!(await p.$('.pseg')),tag+'photo sheet: caption “Week 16”, no Family/Medical choice');
  await p.click('[data-a="psave"]');await p.waitForTimeout(900)}
 ok((await p.$$('.pg-bumps button:not(.padd)')).length===2,tag+'2 photos in the gallery');
 ok(/Add another/.test(await p.textContent('.pg-bumps .padd')),tag+'this week already has one: add tile says “Add another”');
 ok(!(await p.$('.pg-pair')),tag+'no “Then and now” while both photos are from the same week');
 await p.screenshot({path:D+'sosm/bump-gallery'+(dark?'-d':'')+'.png'});
 await p.click('.pg-bumps button:not(.padd)');await p.waitForTimeout(800);ok(!!(await p.$('.pfull img[src^="data:"]')),tag+'tapping a photo opens it full screen');
 await p.click('.pf-x');await p.waitForTimeout(300);
 await p.reload();await p.waitForTimeout(1200);await p.click('.tile[data-k="bump"]');await p.waitForTimeout(400);
 ok((await p.$$('.pg-bumps button:not(.padd)')).length===2,tag+'photos are still there after reopening the practice copy');
 const now=await LS(p),touched=Object.keys(now).filter(k=>k!=='bl.sbx'&&k.indexOf('bl.sbx.')!==0&&now[k]!==real[k]);
 ok(!touched.length&&!net.length,tag+'real family data untouched ('+(touched.join(',')||'no real key changed')+'), '+net.length+' database requests');
 const dbs=await p.evaluate(()=>indexedDB.databases?indexedDB.databases().then(a=>a.map(x=>x.name)):[]);ok(dbs.indexOf('goldfox-practice-preg')>=0,tag+'practice photos live in their own store: '+dbs.join(', '));
 // start over removes the practice photos too
 await p.click('.cog');await p.waitForTimeout(300);await p.click('[data-a="sbxReset"]');await p.waitForTimeout(200);await Promise.all([p.waitForNavigation(),p.click('[data-a="sbxReset"]')]);await p.waitForTimeout(1200);
 await p.click('[data-a="obExp"]');await p.waitForTimeout(200);await p.click('[data-a="obStart"]');await p.waitForTimeout(700);await p.click('.tile[data-k="bump"]');await p.waitForTimeout(500);
 ok((await p.$$('.pg-bumps button:not(.padd)')).length===0,tag+'Start over also clears the practice photos');
 await Promise.all([p.waitForNavigation(),p.click('.sbx-ban .nx')]);await p.waitForTimeout(900);ok(/Violetta/.test(await p.textContent('header')),tag+'back to the real family');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
