// REPORT-A + DASH-B: everyone sees only their own reports (+ answers); only owner phones see Inbox + Usage.
// The database is replaced by a pretend one in the page (the real rules are checked in tests/rules).
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=o=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),D=864e5,ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 localStorage.setItem('bl.me','Mama Fox');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));if(o.owner)localStorage.setItem('bl.owner','1');
 localStorage.setItem('bl.local',JSON.stringify({events:{},growth:{},meta:{people:{names:['Mama Fox']},baby:{name:'Violetta',born:ds(now-50*D)},profile:{sex:'girl'}}}))};
const fake=o=>{window.__sent=[];window.__answers=[];window.__mem={uid:o.uid};window.__fbSend=(id,d)=>{window.__sent.push({id,d});return Promise.resolve()};
 window.__fbGet=id=>Promise.resolve(window.__reply&&window.__reply[id]||{status:'new'});
 if(o.owner)window.__fbAdmin={owner:()=>Promise.resolve(true),newCount:()=>Promise.resolve(2),
  list:()=>Promise.resolve([{id:'f1',kind:'bug',text:'Lock screen logged many feeds',v:'259',plat:'ios',at:Date.now()-3e5,status:'new',uid:'u9'},{id:'f2',kind:'idea',text:'Tummy time reminder',v:'260',plat:'android',at:Date.now()-9e6,status:'new'}]),
  answer:(id,p)=>{window.__answers.push({id,p});return Promise.resolve()},
  usage:()=>Promise.resolve([{id:'2026-11-26',dau:3,open:40,'v-log':30,'v-nap':10,'ver-259':3},{id:'2026-11-27',dau:4,open:55,'v-log':41,'v-moments':6,'v-feeding':19,'ver-260':3,'ver-259':1,err:1}])}};
for(const dark of [true,false]){const tag=dark?'[dark] ':'[light] ';
 // ---- an ordinary phone: send, follow, read the answer; no Inbox ----
 {const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(fake,{uid:'userA'});await p.addInitScript(seed,{});await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(900);
  await p.click('.cog');await p.waitForTimeout(300);ok(!/Goldfox Insights/.test(await p.textContent('#app')),tag+'ordinary phone: no Insights card');
  await p.click('[data-a="fbOpen"]');await p.waitForTimeout(200);await p.click('[data-a="fbKind"][data-v="bug"]');await p.fill('#fb-text','The lock screen logged many feeds');await p.click('[data-a="fbSend"]');await p.waitForTimeout(400);
  const s=await p.evaluate(()=>window.__sent[0]);ok(s&&s.id&&s.d.uid==='userA'&&s.d.status==='new'&&s.d.kind==='bug',tag+'report sent with this phone’s ID and status “new”');
  ok(!!(await p.$('[data-v="myreports"]')),tag+'“My reports” appears in Settings');
  await p.click('[data-v="myreports"]');await p.waitForTimeout(500);ok(/Received/.test(await p.textContent('#app'))&&/many feeds/.test(await p.textContent('#app')),tag+'My reports: “Received”');
  // the owner answers and fixes it
  await p.evaluate(id=>{window.__reply={[id]:{status:'fixed',fixedIn:'261',answer:'Thanks! Fixed.',answerAt:Date.now()}}},s.id);
  await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('bl.myfb'));L.forEach(x=>x.chk=0);localStorage.setItem('bl.myfb',JSON.stringify(L))});
  await p.click('[data-a="go"][data-v="settings"]');await p.waitForTimeout(200);await p.click('[data-v="myreports"]');await p.waitForTimeout(600);
  ok(/Fixed in v261/.test(await p.textContent('#app'))&&/Thanks! Fixed\./.test(await p.textContent('.ans')),tag+'answer and “✓ Fixed in v261” show under the report');
  if(dark)await p.screenshot({path:__dirname+'/../sosm/myreports.png'});
  await p.click('[data-a="go"][data-v="settings"]');await p.waitForTimeout(3000);ok(!/new answer/.test(await p.textContent('#app'))&&!(await p.$('.cog.ndot')),tag+'after reading it, no more gold dot');
  await p.evaluate(()=>{const b=document.createElement('button');b.dataset.a='go';b.dataset.v='inbox';b.id='zz';document.body.appendChild(b)});await p.$eval('#zz',e=>e.click());await p.waitForTimeout(300);
  ok(/only for the owner/.test(await p.textContent('#app'))&&!/Tummy/.test(await p.textContent('#app')),tag+'opening the Inbox by force on an ordinary phone shows nothing');
  ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
 // ---- an owner phone (your family): Inbox + Usage ----
 {const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(fake,{uid:'papa',owner:true});await p.addInitScript(seed,{owner:true});await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(900);
  await p.click('.cog');await p.waitForTimeout(300);await p.click('[data-a="ibReload"]').catch(()=>{});
  ok(/Goldfox Insights/.test(await p.textContent('#app')),tag+'owner phone: Insights card in Settings');
  await p.click('.ibopen');await p.waitForTimeout(600);
  ok((await p.$$('.rp')).length===2&&/Lock screen logged many feeds/.test(await p.textContent('#app')),tag+'Inbox lists the new reports');
  await p.click('[data-a="ibStatus"][data-v="f1:fixed"]');await p.waitForTimeout(200);
  let a=await p.evaluate(()=>window.__answers);ok(a[0]&&a[0].id==='f1'&&a[0].p.status==='fixed'&&a[0].p.fixedIn,tag+'mark Fixed saves status + version');
  await p.click('[data-a="ibF"][data-v="all"]');await p.waitForTimeout(200);
  await p.fill('#ib-f2','Good idea, coming soon!');await p.click('[data-a="ibSend"][data-v="f2"]');await p.waitForTimeout(300);
  a=await p.evaluate(()=>window.__answers);ok(a[1]&&a[1].p.answer==='Good idea, coming soon!'&&a[1].p.status==='working',tag+'Send answer saves it and moves it to “Working on it”');
  if(dark)await p.screenshot({path:__dirname+'/../sosm/inbox.png'});
  await p.click('[data-a="ibTab"][data-v="usage"]');await p.waitForTimeout(500);const u=await p.textContent('#app');
  ok(/phones active/.test(u)&&/Most used screens/.test(u)&&/log/.test(u),tag+'Usage tab: phones active, most used screens');
  if(dark)await p.screenshot({path:__dirname+'/../sosm/usage.png',fullPage:true});
  ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}}
await b.close()})();
