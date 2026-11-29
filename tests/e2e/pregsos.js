// Week guide stays happy (no doctor box, no size disclaimer on the page); the ✚ emergency screen has the pregnancy "when to call" list
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),D=864e5,ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 localStorage.setItem('bl.me','Mia');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:{},growth:{},meta:{people:{names:['Mia']},preg:{on:true,due:ds(now+140*D),by:'Mia'}}}))};
for(const dark of [true,false]){const tag=dark?'[dark] ':'[light] ';
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(900);
 await p.click('#bar [data-v="baby"]');await p.waitForTimeout(500);const wk=await p.textContent('#app');
 ok(!/When to call|Sizes are rounded|bleeding/i.test(wk),tag+'week page: no doctor box, no size disclaimer');
 await p.click('[data-a="wkSrc"]');await p.waitForTimeout(200);ok(/Sizes are rounded/.test(await p.textContent('.wk-srclist')),tag+'size note now sits inside Sources');
 await p.$eval('.wk-strip',e=>e.scrollIntoView({block:'end'}));await p.waitForTimeout(150);if(dark)await p.screenshot({path:__dirname+'/../sosm/pg-week-clean.png'});
 await p.click('#bar [data-v="home"]');await p.waitForTimeout(300);await p.click('.tile[data-k="kicks"]');await p.waitForTimeout(300);
 ok(!(await p.$('.wk-sec.doc'))&&/Get to know your baby’s pattern/.test(await p.textContent('#app')),tag+'kicks: one short line instead of a red box');
 await p.click('header .sos');await p.waitForTimeout(500);const sos=await p.textContent('#app');
 ok(/Call your doctor or maternity unit/.test(sos)&&/bleeding/.test(sos),tag+'✚ screen has the pregnancy “when to call” list');
 ok(!/Doctor summary/.test(sos),tag+'✚ screen: no baby doctor summary while expecting');
 if(dark)await p.screenshot({path:__dirname+'/../sosm/pg-sos.png'});
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
