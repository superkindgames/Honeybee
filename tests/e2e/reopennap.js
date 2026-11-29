// Editing a sleep: a woke-up time in the future turns it back into the running sleep
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const mk=other=>({fn:({other})=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),D=864e5,ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 localStorage.setItem('bl.me','Papa Fox');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off',clock:'24'}));
 const t=now-30*6e4,ev={n1:{cat:'nap',at:t,end:t,by:'Mama Fox'}};if(other)ev.n2={cat:'nap',at:now-10*6e4,by:'Mama Fox'};
 localStorage.setItem('bl.local',JSON.stringify({events:ev,growth:{},meta:{people:{names:['Papa Fox','Mama Fox']},baby:{name:'Violetta',born:ds(now-50*D)},profile:{sex:'girl'}}}))},arg:{other}});
for(const [other,dark] of [[false,true],[false,false],[true,true]]){const tag=(other?'[another sleep running] ':'')+(dark?'[dark] ':'[light] ');
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());const s=mk(other);await p.addInitScript(s.fn,s.arg);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(900);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});
 await p.click('#bar [data-v="log"]');await p.waitForTimeout(400);await p.click('[data-k="n1"] .row');await p.waitForTimeout(400);
 // turn the woke-up wheels 5 minutes into the future
 await p.evaluate(()=>{const f=new Date(Date.now()+5*6e4),W=46,set=(k,n,v)=>{const w=document.querySelector('.wheel[data-key="end"][data-f="'+k+'"]');w.scrollTop=(3*n+v)*W};set('h',24,f.getHours());set('m',60,f.getMinutes())});
 await p.waitForTimeout(300);await p.click('[data-a="save"]');await p.waitForTimeout(500);
 const toast=await p.textContent('#toast');const ev=await p.evaluate(()=>JSON.parse(localStorage.getItem('bl.local')).events.n1);
 if(!other){ok(ev.end==null,tag+'saved without a woke-up time (running again)');ok(/Still sleeping/.test(toast),tag+'message: '+toast.trim());
  await p.click('#bar [data-v="home"]');await p.waitForTimeout(400);ok(/Sleeping/.test(await p.textContent('#app')),tag+'Home shows it as sleeping now');}
 else{ok(ev.end!=null&&/Another sleep is already running/.test(toast),tag+'blocked: '+toast.trim())}
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
