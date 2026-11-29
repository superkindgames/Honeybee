// Pregnancy Home: Names above Hospital bag by default; hold and slide to reorder; kept separately from the baby Home order
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),D=864e5,ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 localStorage.setItem('bl.me','Mia');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));localStorage.setItem('bl.order',JSON.stringify(['nap','feeding']));
 localStorage.setItem('bl.local',JSON.stringify({events:{},growth:{},meta:{people:{names:['Mia']},preg:{on:true,due:ds(now+140*D),by:'Mia'}}}))};
for(const dark of [true,false]){const tag=dark?'[dark] ':'[light] ';
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(900);
 const order=()=>p.$$eval('.tiles .tile b',a=>a.map(e=>e.textContent).join(', '));
 ok(await order()==='Kicks, Check-ups, Bump diary, Names, Hospital bag',tag+'default: '+await order());
 await p.$eval('.tile[data-k="names"]',e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(200);
 const src=await p.$eval('.tile[data-k="names"]',e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}});
 const dst=await p.$eval('.tile[data-k="kicks"]',e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}});
 await p.mouse.move(src.x,src.y);await p.mouse.down();await p.waitForTimeout(500);await p.mouse.move(src.x,dst.y-10,{steps:12});await p.waitForTimeout(150);await p.mouse.up();await p.waitForTimeout(400);
 ok(await order()==='Names, Kicks, Check-ups, Bump diary, Hospital bag',tag+'hold and slide Names to the top: '+await order());
 await p.reload();await p.waitForTimeout(900);ok(/^Names/.test(await order()),tag+'order is kept after reopening');
 ok(await p.evaluate(()=>localStorage.getItem('bl.order'))==='["nap","feeding"]',tag+'baby Home order untouched');
 ok(/^\["names"/.test(await p.evaluate(()=>localStorage.getItem('bl.pOrder')||'')),tag+'saved as the pregnancy order');
 await p.click('.cog');await p.waitForTimeout(300);await p.click('[data-a="setFold"][data-v="data"]');await p.waitForTimeout(200);await p.click('[data-a="resetOrder"][data-v="preg"]');await p.waitForTimeout(200);
 await p.click('#bar [data-v="home"]');await p.waitForTimeout(300);ok(await order()==='Kicks, Check-ups, Bump diary, Names, Hospital bag',tag+'Settings › Reset pregnancy tile order');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
