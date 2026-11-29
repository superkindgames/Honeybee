// Doctor summary = emergency facts + last 3/7/14 days; one red button on the Emergency screen and in the profile
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const D=864e5,H=36e5,t0=new Date();t0.setHours(0,0,0,0);const T=t0.getTime(),ev={};let k=0;
 for(let i=3;i>=0;i--)[2,5,8,11,14,17,20,23].forEach(h=>{const a=T-i*D+h*H;if(a<Date.now()){ev['f'+k]={cat:'feeding',type:'formula',ml:90,at:a,by:'Papa'};ev['d'+k]={cat:'diaper',kind:k%3?'wet':'both',at:a+600000,by:'Papa'};k++}});
 const x=new Date(T-48*D),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:ev,meta:{people:{names:['Papa']},baby:{name:'Violetta',born:ds},profile:{sex:'girl',blood:'O+',allergies:['Cow’s milk protein'],meds:'Vitamin D drops'}}}))};
for(const dark of [false,true]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});const tag=dark?'[dark] ':'[light] ',sfx=dark?'-d':'';
 await p.click('header .sos');await p.waitForTimeout(300);
 const btns=await p.$$eval('.pr-sos,.pr-dsum',a=>a.map(e=>e.textContent.trim()));ok(btns.length===1&&/Doctor summary/.test(btns[0]),tag+'Emergency screen: one red button: '+btns.join(' | '));
 await p.screenshot({path:__dirname+'/../sosm/doc-sos'+sfx+'.png',clip:{x:0,y:0,width:390,height:560}});
 await p.click('.pr-sos');await p.waitForTimeout(300);
 ok(/O\+/.test(await p.textContent('.dsk.blood'))&&/Cow’s milk protein/.test(await p.textContent('.dsk.alg')),tag+'blood type and allergies at the top');
 ok(/Vitamin D drops/.test(await p.textContent('.dsalso')),tag+'regular medicine line');
 const th=await p.$$eval('.d3 th',a=>a.map(e=>e.innerText.replace(/\n/g,' ')));ok(th.length===4&&/today/i.test(th[1])&&/yesterday/i.test(th[2]),tag+'opens on 3 days: '+th.slice(1).join(' | '));
 await p.screenshot({path:__dirname+'/../sosm/doc'+sfx+'.png',fullPage:true});
 await p.click('[data-a="repDays"][data-v="7"]');await p.waitForTimeout(250);ok((await p.$$('.rtw:not(.d3) tbody tr')).length>=7,tag+'7 days shows the full table');
 await p.click('[data-a="repDays"][data-v="3"]');await p.click('.cathead .back');await p.waitForTimeout(250);ok((await p.textContent('.cathead h1'))==='Emergency',tag+'back goes to Emergency');
 await p.click('.brandbtn');await p.waitForTimeout(300);await p.click('[data-a="ptab"][data-v="health"]');await p.waitForTimeout(300);const pb=await p.$$eval('.pr-sos',a=>a.map(e=>e.textContent.trim()));ok(pb.some(t=>/Doctor summary/.test(t))&&!pb.some(t=>/mergency card/.test(t)),tag+'profile: red button says '+pb.join(' | '));
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
