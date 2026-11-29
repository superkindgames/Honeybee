// Hold and slide on charts: Growth snaps to each measurement with its details; history bars show each day's value
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const D=864e5,H=36e5,t0=new Date();t0.setHours(0,0,0,0);const T=t0.getTime(),ev={};let k=0;
 for(let i=20;i>=0;i--){const a=T-i*D;[1,4,7,10,13,16,19,22].forEach((h,j)=>ev['f'+(k++)]={cat:'feeding',type:'formula',ml:70+((i*7+j*3)%5)*10,at:a+h*H,by:'Papa'})}
 const now=Date.now();for(const id in ev)if(ev[id].at>now)delete ev[id];
 const ds=n=>{const x=new Date(T-n*D);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:ev,growth:{g0:{date:ds(46),kg:3.2},g1:{date:ds(33),kg:3.05},g2:{date:ds(30),kg:3.2},g3:{date:ds(22),kg:3.5},g4:{date:ds(18),kg:3.65},g5:{date:ds(7),kg:4.3},g6:{date:ds(0),kg:4.65}},
  meta:{people:{names:['Papa']},baby:{name:'Violetta',born:ds(46)},profile:{sex:'girl'}}}))};
for(const dark of [true,false]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(700);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});const tag=dark?'[dark] ':'[light] ';
 await p.click('#bar [data-v="baby"]');await p.waitForTimeout(200);await p.click('.hub .tile[data-k="growth"]');await p.waitForTimeout(400);
 await p.$eval('.chart[data-scrub]',e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(150);
 const svg=await p.$eval('.chart[data-scrub] svg',e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});
 // hold, then slide slowly right to left
 await p.mouse.move(svg.x+svg.w*.3,svg.y+svg.h*.5);await p.mouse.down();await p.waitForTimeout(300);
 const seen=[];let shot=false;
 for(let i=0;i<=12;i++){await p.mouse.move(svg.x+svg.w*(.15+i*.025),svg.y+svg.h*.5);await p.waitForTimeout(30);
   const t=await p.$eval('.cscrub .cst',e=>e.innerText.split('\n')[0]).catch(()=>null);if(t&&seen[seen.length-1]!==t)seen.push(t);
   if(i===8&&!shot){shot=true;await p.screenshot({path:__dirname+'/../scrub-growth'+(dark?'-d':'')+'.png'})}}
 const tip=await p.$eval('.cscrub .cst',e=>e.innerText).catch(()=>'');
 ok(seen.length>=3,tag+'Growth: snaps from point to point while sliding: '+seen.join(' → '));
 ok(/percentile curve/.test(tip)&&/middle line/.test(tip)&&/since/.test(tip),tag+'bubble shows amount, date & age, curve, middle line and change: '+tip.replace(/\n/g,' | '));
 const last=seen[seen.length-1];await p.mouse.up();await p.waitForTimeout(300);
 ok(!(await p.$('.cscrub'))&&(await p.textContent('.gsum b')).startsWith(last.split(' ')[0]),tag+'letting go keeps that measurement selected ('+(await p.textContent('.gsum b'))+')');
 // history bars
 await p.click('#bar [data-v="baby"]');await p.waitForTimeout(200);await p.click('.hub .tile[data-k="goals"]');await p.waitForTimeout(250);
 if(!(await p.$('.dwtabs .opt.on[data-v="0"]'))){await p.click('.dwtabs [data-v="0"]');await p.waitForTimeout(200)}
 await p.click('.meter[data-v="milk"]');await p.waitForTimeout(300);await p.click('#sheet [data-a="histN"][data-v="30"]');await p.waitForTimeout(300);
 const ch=await p.$eval('#sheet .hch',e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});
 await p.mouse.move(ch.x+ch.w*.2,ch.y+ch.h*.6);await p.mouse.down();await p.waitForTimeout(300);const tips=[];
 for(let i=0;i<=10;i++){await p.mouse.move(ch.x+ch.w*(.2+i*.05),ch.y+ch.h*.6);await p.waitForTimeout(30);const t=await p.$eval('#sheet .hscrub',e=>e.textContent).catch(()=>null);if(t&&tips[tips.length-1]!==t)tips.push(t)}
 ok(tips.length>=5&&/ml/.test(tips[0]),tag+'30-day bars: sliding shows each day: '+tips.slice(0,4).join(' → ')+' …');
 await p.screenshot({path:__dirname+'/../scrub-bars'+(dark?'-d':'')+'.png'});
 await p.mouse.up();await p.waitForTimeout(350);ok(await p.$('#sheet .hday.on')!=null,tag+'letting go opens that day in the list');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
