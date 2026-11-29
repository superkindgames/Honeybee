// Quick reminder above the tab bar: shows ~4.5 s once per open, not again for 4 h, red ✕ + green Log, no box on Home
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=two=>{if(localStorage.getItem('bl.local'))return;const D=864e5,now=Date.now(),ev={};
 const x=new Date(now-44*D),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 ev.t1={cat:'custom',label:'Temperature',temp:36.8,at:now-3*D,by:'Papa'};ev.w1={cat:'custom',label:'Washed',at:two?now-4*D:now-1*D,by:'Papa'};ev.n1={cat:'custom',label:'Nails',at:now-D,by:'Papa'};ev.b1={cat:'custom',label:'Brush gums',at:now-D,by:'Papa'};ev.f1={cat:'feeding',type:'formula',ml:100,at:now-2*36e5,by:'Papa'};
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:ev,meta:{people:{names:['Papa']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'},custom:{labels:['Temperature','Washed']},presets:{at:now-10*D}}}))};
for(const [two,dark] of [[false,true],[true,false]]){
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed,two);await p.goto('http://127.0.0.1:8770/index.html');
 const tag=(two?'[2 due] ':'[1 due] ')+(dark?'[dark] ':'[light] ');
 await p.waitForSelector('#nudge.in',{timeout:5000}).catch(()=>{});
 const n=await p.evaluate(()=>{const e=document.getElementById('nudge');if(!e||e.hidden)return null;const r=e.getBoundingClientRect(),bar=document.getElementById('bar').getBoundingClientRect(),cs=getComputedStyle(e),x=e.querySelector('.nx'),l=e.querySelector('.nlog');
   return {t:e.querySelector('.ntx').innerText.replace(/\n/g,' / '),above:r.bottom<=bar.top+2,bg:cs.backgroundColor,x:x&&x.getBoundingClientRect().width,xc:x&&getComputedStyle(x).color,lc:l&&getComputedStyle(l).backgroundColor,lt:l&&l.textContent,xRight:l&&x&&x.getBoundingClientRect().left>l.getBoundingClientRect().right&&x.getBoundingClientRect().right>=e.getBoundingClientRect().right-20}});
 ok(n&&n.above,tag+'pops up just above the tab bar: "'+(n&&n.t)+'"');
 ok(n&&!/rgb\(25[0-5], 2[45]\d, 2[3-5]\d\)|rgb\(255, 255, 255\)/.test(n.bg),tag+'not white: background '+(n&&n.bg));
 ok(n&&n.x>=44&&/rgb\((2[0-5]\d|1[6-9]\d), \d{1,2}\d?, \d{1,2}\d?\)/.test(n.xc),tag+'big red ✕ ('+(n&&n.x)+' px, '+(n&&n.xc)+')');
 ok(n&&/rgb\(60, 203, 110\)/.test(n.lc)&&n.xRight,tag+"green “"+(n&&n.lt)+"” first, red ✕ on the far right");
 if(two)ok(n&&/2 reminders/.test(n.t),tag+'two due: says “2 reminders” with See');else ok(n&&/temperature check/i.test(n.t)&&/3 days ago/.test(n.t),tag+'says what and when');
 ok(!(await p.$('.remind')),tag+'no reminder box on Home any more');
 await p.screenshot({path:__dirname+'/../nudge-'+(two?'2':'1')+(dark?'-d':'')+'.png'});
 await p.waitForTimeout(10400);ok(await p.evaluate(()=>{const e=document.getElementById('nudge');return !e||e.hidden||e.classList.contains('out')}),tag+'gone on its own after about 10 s');
 await p.reload();await p.waitForTimeout(2200);ok(await p.evaluate(()=>{const e=document.getElementById('nudge');return !e||e.hidden}),tag+'reopening the app soon after: not shown again (4-hour pause)');
 if(!two){await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.indexOf('bl.nudgeAt.')===0)localStorage.removeItem(k)});await p.reload();await p.waitForSelector('#nudge.in',{timeout:5000});
  await p.click('#nudge .nlog');await p.waitForTimeout(400);ok(await p.$('.tempbox,#c-temp')!=null,tag+'Log opens the temperature entry, ready to add');
  await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.indexOf('bl.nudgeAt.')===0)localStorage.removeItem(k)});await p.reload();await p.waitForSelector('#nudge.in',{timeout:5000});
  await p.click('#nudge .nx');await p.waitForTimeout(400);ok(await p.evaluate(()=>{const e=document.getElementById('nudge');return e.hidden||e.classList.contains('out')}),tag+'✕ closes it straight away')}
 else{await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.indexOf('bl.nudgeAt.')===0)localStorage.removeItem(k)});await p.reload();await p.waitForSelector('#nudge.in',{timeout:5000});
  await p.click('#nudge .nlog');await p.waitForTimeout(500);ok((await p.textContent('.cathead h1'))==='Overview'&&await p.$('.carehead')!=null,tag+'See opens Overview › Day with the Care list')}
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await ctx.close()}
await b.close()})();
