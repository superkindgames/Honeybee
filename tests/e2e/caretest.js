// Care & health rows: tap to open, tap a day to fill in a missed log, tap again to undo; icons no longer on a red pill
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const D=864e5,now=Date.now(),ev={};
 const x=new Date(now-46*D),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 ev.w1={cat:'custom',label:'Washed',at:now-8*36e5,by:'Papa'};ev.w2={cat:'custom',label:'Washed',at:now-2*D,by:'Papa'};ev.t1={cat:'custom',label:'Temperature',temp:36.9,at:now-22*6e4,by:'Papa'};
 ev.n1={cat:'custom',label:'Nails',at:now-7*D,by:'Papa'};ev.f1={cat:'feeding',type:'formula',ml:100,at:now-2*36e5,by:'Papa'};
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:ev,meta:{people:{names:['Papa']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'},custom:{labels:['Washed','Temperature','Nails']},presets:{at:now-10*D}}}))};
for(const dark of [true,false]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(700);
 const tag=dark?'[dark] ':'[light] ';
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});
 await p.click('#bar [data-v="baby"]');await p.waitForTimeout(200);await p.click('.hub .tile[data-k="goals"]');await p.waitForTimeout(250);
 if(!(await p.$('.dwtabs .opt.on[data-v="0"]'))){await p.click('.dwtabs [data-v="0"]');await p.waitForTimeout(200)}
 const icon=await p.$eval('.crw .cem',e=>{const cs=getComputedStyle(e);return cs.backgroundColor+'|'+cs.borderRadius});ok(/rgba\(0, 0, 0, 0\)|transparent/.test(icon),tag+'care icons are plain emoji again (no red pill): '+icon);
 const wash='.crw[data-v="wash"]';await p.click(wash+' b');await p.waitForTimeout(250);
 const days=await p.$$eval(wash+' .cday',x=>x.map(e=>(e.classList.contains('on')?'✓':'·')+e.querySelector('small').textContent));
 ok(days.length===7&&/Today/.test(days[6]),tag+'opens to 7 big days: '+days.join(' '));
 await p.evaluate(()=>window.scrollTo(0,0));await p.$eval(wash,e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(150);await p.screenshot({path:__dirname+'/../care-open'+(dark?'-d':'')+'.png'});
 const before=await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('bl.local')).events).filter(e=>/wash/i.test(e.label||'')).length);
 await p.click(wash+' .cday[data-v="wash:4"]');await p.waitForTimeout(300);
 const after=await p.evaluate(()=>{const d0=new Date();d0.setHours(0,0,0,0);const a=d0.getTime()-4*864e5;return {n:Object.values(JSON.parse(localStorage.getItem('bl.local')).events).filter(e=>/wash/i.test(e.label||'')).length,e:Object.values(JSON.parse(localStorage.getItem('bl.local')).events).find(e=>/wash/i.test(e.label||'')&&e.at>=a&&e.at<a+864e5)}});
 ok(after.n===before+1&&after.e&&new Date(after.e.at).getHours()===12&&after.e.label==='Washed',tag+'tapping an empty day 4 days ago logs “Washed” at noon that day');
 ok(await p.$(wash+' .cday.on[data-v="wash:4"]')!=null,tag+'that day turns green');
 await p.click(wash+' .cday[data-v="wash:4"]');await p.waitForTimeout(300);
 ok(await p.evaluate(n=>Object.values(JSON.parse(localStorage.getItem('bl.local')).events).filter(e=>/wash/i.test(e.label||'')).length===n,before)&&!(await p.$(wash+' .cday.on[data-v="wash:4"]')),tag+'tapping it again removes it (with Undo in the message)');
 const nails='.crw[data-v="nails"]';await p.click(nails+' b');await p.waitForTimeout(200);ok(await p.$(wash+' .cpick')==null&&await p.$(nails+' .cpick')!=null,tag+'one row open at a time');
 await p.click(nails+' .cday[data-v="nails:0"]');await p.waitForTimeout(300);
 ok(await p.$eval(nails+' .chip',e=>e.textContent)!=='Due'&&await p.evaluate(()=>{const e=Object.values(JSON.parse(localStorage.getItem('bl.local')).events).filter(x=>/nail/i.test(x.label||'')).sort((x,y)=>y.at-x.at)[0];return Date.now()-e.at<60000}),tag+'logging today uses the time now and clears “Due”');
 await p.click(nails+' b');await p.waitForTimeout(200);ok(await p.$('.cpick')==null,tag+'tapping the row again closes it');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
