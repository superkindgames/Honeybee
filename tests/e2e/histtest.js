// Overview › Day: every card opens its history panel (7/14/30 days, chart, numbers, days that open to their entries)
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const D=864e5,H=36e5,t0=new Date();t0.setHours(0,0,0,0);const T=t0.getTime(),ev={};let k=0;const add=o=>ev['x'+(k++)]=Object.assign({by:'Papa'},o);
 let r=11;const rnd=()=>{r=(r*16807)%2147483647;return r/2147483647};
 for(let i=40;i>=0;i--){const a=T-i*D;[[8.6,9.8],[11,12.3],[13.8,14.6],[16.3,17.2]].forEach(([s,e])=>add({cat:'nap',at:a+s*H,end:a+e*H}));add({cat:'nap',at:a+18.5*H,end:a+(24.5+rnd())*H});
  [1.1,4.6,7.4,10.4,12.9,15.2,16.3,17.4,20.8].forEach((h,j)=>add(j===4?{cat:'feeding',type:'breastfeed',l:600000,r:420000,at:a+h*H,end:a+h*H+18*6e4}:{cat:'feeding',type:'formula',ml:80+Math.round(rnd()*4)*10,at:a+h*H}));
  for(let j=0;j<5+Math.round(rnd()*2);j++)add({cat:'diaper',kind:j%3===0?'both':'wet',at:a+(2+j*3.1)*H})}
 const now=Date.now();for(const id in ev){if(ev[id].at>now)delete ev[id];else if(ev[id].end&&ev[id].end>now)ev[id].end=null}
 const x=new Date(T-44*D),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:ev,growth:{g1:{date:ds,kg:4.6,cm:56}},meta:{people:{names:['Papa']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'}}}))};
for(const dark of [false,true]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(600);
 const tag=dark?'[dark] ':'[light] ',sh=n=>p.screenshot({path:__dirname+'/../hist-'+n+(dark?'-d':'')+'.png'});
 await p.click('#bar [data-v="baby"]');await p.waitForTimeout(200);await p.click('.hub .tile[data-k="goals"]');await p.waitForTimeout(250);
 if(!(await p.$('.dwtabs .opt.on[data-v="0"]'))){await p.click('.dwtabs [data-v="0"]');await p.waitForTimeout(200)}
 const keys=await p.$$eval('.meter[data-a="mHist"]',x=>x.map(e=>e.dataset.v));ok(keys.join()==='sleep,milk,feeds,wet,dirty',tag+'all 5 cards are tappable: '+keys.join(', '));
 for(const k of keys){await p.click('.meter[data-v="'+k+'"]');await p.waitForTimeout(250);
  const r=await p.evaluate(()=>{const s=document.querySelector('#sheet .sheet.hist');return s&&{t:s.querySelector('h2').textContent,bars:s.querySelectorAll('.hbar').length,rows:s.querySelectorAll('.hrow').length,big:s.querySelector('.hbig').innerText.replace(/\s+/g,' '),chips:[...s.querySelectorAll('.hstats div')].map(d=>d.innerText.replace(/\s+/g,' ')).join(' | '),band:!!s.querySelector('.hband'),wide:s.scrollWidth>s.clientWidth+1}});
  ok(r&&r.bars===7&&r.rows===7&&!r.wide,tag+k+': "'+(r&&r.t)+'" 7 bars, 7 days · '+(r&&r.big)+' · '+(r&&r.chips)+(r&&r.band?' · guide band':''));
  if(k==='milk'){await sh('milk7');
   await p.click('#sheet [data-a="histN"][data-v="30"]');await p.waitForTimeout(250);ok(await p.$eval('#sheet .hch',e=>e.getBoundingClientRect().height)>100,tag+'30 days: chart keeps its full height');ok(await p.$$eval('#sheet .hbar',x=>x.length)===30&&!(await p.evaluate(()=>{const s=document.querySelector('#sheet .sheet.hist');return s.scrollWidth>s.clientWidth+1})),tag+'30 days: 30 bars, fits the screen');await sh('milk30');
   await p.click('#sheet [data-a="histN"][data-v="7"]');await p.waitForTimeout(200);
   await p.click('#sheet .hrow[data-v="1"]');await p.waitForTimeout(250);const ent=await p.$$eval('#sheet .hent i',x=>x.map(e=>e.textContent));
   ok(await p.$eval('#sheet .hch',e=>e.getBoundingClientRect().height)>100,tag+'with a day open: chart keeps its full height');ok(ent.length>=8&&/ml/.test(ent.join())&&/Breastfe/i.test(ent.join()),tag+'yesterday opens to its feeds: '+ent.slice(0,3).join(' | ')+' …');await sh('milkday');
   await p.click('#sheet .hbar[data-v="3"]');await p.waitForTimeout(250);ok(await p.$('#sheet .hday.on .hrow[data-v="3"]')!=null&&await p.$('#sheet .hbar.sel[data-v="3"]')!=null,tag+'tapping a bar opens that day in the list');
   await p.click('#sheet .hgo[data-v="3"]');await p.waitForTimeout(300);
   ok(await p.$('#sheet .sheet.hist')==null&&!/Today/.test(await p.textContent('.dmid b')),tag+'“Show this day” closes the panel and shows that day on the Day tab ('+(await p.textContent('.dmid b'))+')');
   await p.click('.meter[data-v="milk"]');await p.waitForTimeout(250);ok(await p.$('#sheet .hday.on .hrow[data-v="3"]')!=null,tag+'opening from a past day opens on that day');
   await p.click('#sheet .hx');await p.waitForTimeout(200);await p.click('.dwtabs [data-v="0"]').catch(()=>{});await p.waitForTimeout(150);
   await p.evaluate(()=>{const b=document.querySelector('[data-a="goalDay"][data-v="0"]');if(b)b.click()});await p.waitForTimeout(150);continue}
  if(k==='sleep')await sh('sleep');
  await p.click('#sheet .sheet-bg',{position:{x:20,y:20}});await p.waitForTimeout(200);ok(await p.$('#sheet .sheet.hist')==null,tag+'tap outside closes it')}
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
