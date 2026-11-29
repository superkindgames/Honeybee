// Home tiles: the second line is never cut off, even on a 320 px phone with Larger text, a 12-hour clock and a wider font
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=o=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,D=864e5,ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off',text:o.text,clock:'12'}));
 const ev={m1:{cat:'custom',label:'Medicine: Paracetamol',dose:2.5,unit:'ml',gap:8,at:now-47*6e4,by:'Mama'},f1:{cat:'feeding',type:'formula',ml:120,at:now-2*H,by:'Mama'},p1:{cat:'pump',ml:160,side:'both',at:now-5*H,by:'Mama'},d1:{cat:'diaper',kind:'both',size:'l',at:now-3*H,by:'Mama'}};
 for(let d=1;d<=5;d++)ev['n'+d]={cat:'nap',at:now-d*D,end:now-d*D+H,by:'Papa'};ev.nl={cat:'nap',at:now-90*6e4,end:now-30*6e4,by:'Papa'};
 localStorage.setItem('bl.local',JSON.stringify({events:ev,growth:{},meta:{people:{names:['Papa','Mama']},baby:{name:'Violetta',born:ds(now-50*D)},profile:{sex:'girl'}}}))};
for(const w of [320,390])for(const text of ['m','xl'])for(const wide of [false,true]){if(w===320&&text==='xl'&&wide)continue;const tag=w+'px · text '+text+(wide?' · wider font':'')+': ';
 const p=await b.newPage({viewport:{width:w,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/gstatic|firebase/,r=>r.abort());
 if(wide)await p.addInitScript(()=>{document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='.tile .tt small{letter-spacing:1.4px}';document.head.appendChild(s)})});
 await p.addInitScript(seed,{text});await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(900);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});await p.click('#bar [data-v="log"]');await p.waitForTimeout(200);await p.click('#bar [data-v="home"]');await p.waitForTimeout(400);
 const r=await p.$$eval('.tiles .tile .tt small',a=>a.map(e=>({t:e.textContent,cut:e.scrollWidth>e.clientWidth+1,fs:e.style.fontSize})));
 ok(r.length>=4&&r.every(x=>!x.cut),tag+'no tile line cut off: '+r.map(x=>x.t+(x.fs?' ('+x.fs+')':'')).join(' | '));
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
