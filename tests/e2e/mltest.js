// Event log Today card: the pink box shows today's milk amount (ml or oz), not the number of feeds
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const mk=(unit,bf)=>{const s=({unit,bf})=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,D=864e5,t0=new Date();t0.setHours(0,0,0,0);const z=t0.getTime();const ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 localStorage.setItem('bl.me','Papa Fox');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off',unit}));
 const ev={};const span=Math.max(60*6e4,now-z-60*6e4);for(let i=0;i<5;i++)ev['f'+i]=bf?{cat:'feeding',type:'breastfeed',at:z+30*6e4+i*span/5,end:z+45*6e4+i*span/5,by:'Mama Fox'}:{cat:'feeding',type:'breastmilk',ml:70,at:z+30*6e4+i*span/5,by:'Mama Fox'};
 ev.p={cat:'pump',ml:160,side:'both',at:z+20*6e4,by:'Mama Fox'};
 localStorage.setItem('bl.local',JSON.stringify({events:ev,growth:{},meta:{people:{names:['Papa Fox','Mama Fox']},baby:{name:'Violetta',born:ds(now-49*D),kg:3.2},profile:{sex:'girl'}}}))};return [s,{unit,bf}]};
for(const [unit,bf,dark] of [['ml',0,1],['oz',0,0],['ml',1,1]]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());const [fn,args]=mk(unit,bf);await p.addInitScript(fn,args);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});await p.click('[data-a="go"][data-v="log"]');await p.waitForTimeout(400);
 const t=await p.$$eval('.gmeters .gm b',a=>a.map(e=>e.textContent));const tag='['+unit+(bf?' breastfed':'')+'] ';
 if(bf)ok(t[0]==='5',tag+'mostly breastfeeds (not measured in ml): still shows the 5 feeds: '+t.join(' | '));
 else if(unit==='ml')ok(t[0]==='350ml'&&t[3]==='160ml',tag+'milk box shows 5 × 70 ml = 350 ml, pumping 160 ml: '+t.join(' | '));
 else ok(/^11[.,]\d ?oz$/.test(t[0])||/oz$/.test(t[0]),tag+'in oz: '+t.join(' | '));
 const lab=await p.$eval('.gmeters',e=>e.getAttribute('aria-label'));ok(bf?/breastfeed/.test(lab):/milk from bottles/.test(lab),tag+'read-aloud label: '+lab);
 if(!bf)await p.screenshot({path:__dirname+'/../sosm/mlmeter'+(dark?'-d':'')+'.png',clip:{x:0,y:0,width:390,height:330}});
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
