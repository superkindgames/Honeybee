// Lock-screen quick add: tapping the same thing again within a few seconds never logs it twice
// (simulates the phone app's lock-screen buttons with a pretend native bridge; the family database is blocked)
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const fakeNative=()=>{const subs={};const any=new Proxy({},{get:(t,k)=>k==='addListener'?((n,cb)=>{(subs[n]=subs[n]||[]).push(cb);return Promise.resolve({remove(){}})}):(()=>Promise.resolve({}))});
  window.__fire=a=>(subs.action||[]).forEach(cb=>cb({action:a}));
  window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'ios',registerPlugin:()=>any,Plugins:{}}};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),D=864e5,ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 localStorage.setItem('bl.me','Mama Fox');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:{f0:{cat:'feeding',type:'breastmilk',ml:70,at:now-2*36e5,by:'Mama Fox'}},growth:{},meta:{people:{names:['Mama Fox','Papa Fox']},baby:{name:'Violetta',born:ds(now-50*D)},profile:{sex:'girl'}}}))};
for(const dark of [true,false]){const tag=dark?'[dark] ':'[light] ';
 const p=await b.newPage({viewport:{width:390,height:844},colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(fakeNative);await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(1200);
 const feeds=()=>p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('bl.local')).events).filter(e=>e.cat==='feeding'&&e.quick).length);
 const diapers=()=>p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('bl.local')).events).filter(e=>e.cat==='diaper'&&e.quick).length);
 await p.evaluate(()=>{for(let i=0;i<7;i++)window.__fire('add:feed')});await p.waitForTimeout(800);
 ok(await feeds()===1,tag+'7 quick taps on Feed together → '+(await feeds())+' feed logged');
 await p.evaluate(()=>window.__fire('add:diaper'));await p.waitForTimeout(500);
 ok(await diapers()===1,tag+'a different kind (Diaper) right after still logs: '+(await diapers()));
 await p.evaluate(()=>window.__fire('add:feed'));await p.waitForTimeout(500);
 ok(await feeds()===1,tag+'Feed again 1 s later: still 1');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
