// Baby hub: Overview tile has one line of text, same height as the other tiles
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,D=864e5,ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 localStorage.setItem('bl.me','Papa Fox');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 const ev={};for(let i=0;i<40;i++)ev['f'+i]={cat:'feeding',type:'breastmilk',ml:70,at:now-i*1.5*H-10*6e4,by:'Mama Fox'};for(let i=0;i<20;i++)ev['n'+i]={cat:'nap',at:now-i*4*H-2*H,end:now-i*4*H-H,by:'Mama Fox'};
 localStorage.setItem('bl.local',JSON.stringify({events:ev,growth:{},meta:{people:{names:['Papa Fox']},baby:{name:'Violetta',born:ds(now-49*D)},profile:{sex:'girl'}}}))};
for(const dark of [true,false]){const tag=dark?'[dark] ':'[light] ';
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(900);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});await p.click('#bar [data-v="baby"]');await p.waitForTimeout(500);
 const hs=await p.$$eval('.hub > *',a=>a.map(e=>({h:Math.round(e.getBoundingClientRect().height),t:e.textContent.replace(/\s+/g,' ').trim().slice(0,60)})));
 ok(hs.length>1&&hs.every(x=>Math.abs(x.h-hs[1].h)<=2),tag+'all hub tiles the same height: '+hs.map(x=>x.h).join(', '));
 ok(/Today: .*ml · \d+ feeds/.test(hs[0].t),tag+'Overview: '+hs[0].t);
 if(dark)await p.screenshot({path:__dirname+'/../sosm/hub1line.png'});
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
