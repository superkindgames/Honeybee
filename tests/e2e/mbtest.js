// Medicine box with − / +: Dose − 2,5 + (ml/drops/mg), Next dose − 6 h + (Off); typing your own value works; saved and pre-filled next time
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,ev={};const x=new Date(now-48*864e5),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 ['Nails','Washed','Brush gums'].forEach((l,i)=>ev['c'+i]={cat:'custom',label:l,at:now-H,by:'Papa'});ev.t1={cat:'custom',label:'Temperature',temp:36.8,at:now-H,by:'Papa'};
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.customTip','1');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:ev,meta:{people:{names:['Papa']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'},custom:{labels:['Medicines','Temperature','Washed']}}}))};
for(const [dark,w] of [[false,390],[true,390],[false,320]]){
 const p=await b.newPage({viewport:{width:w,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});const tag=(dark?'[dark] ':'[light] ')+w+'px: ',L='Medicines';
 await p.click('.tile[data-cat="custom"]');await p.waitForTimeout(250);await p.click('.crow[data-v="'+L+'"]');await p.waitForTimeout(250);
 const q=k=>'.medbox .mnum[data-k="'+k+'"]';
 await p.click('.medbox [data-a="mAdj"][data-v="'+L+'|dose:1"]');await p.waitForTimeout(120);ok(['2,5','2.5'].includes(await p.inputValue(q('dose'))),tag+'+ from empty starts at 2,5 ml');
 await p.click('.medbox [data-a="mAdj"][data-v="'+L+'|dose:1"]');await p.waitForTimeout(120);ok(['2,75','2.75'].includes(await p.inputValue(q('dose'))),tag+'+ again: 2,75 (steps of 0,25 ml)');
 await p.fill(q('dose'),'3,75');
 await p.click('.medbox [data-a="mAdj"][data-v="'+L+'|gap:1"]');await p.waitForTimeout(120);ok((await p.inputValue(q('gap')))==='4',tag+'Next dose + from Off starts at 4 h');
 await p.fill(q('gap'),'12');await p.press(q('gap'),'Enter');await p.waitForTimeout(200);
 const cut=await p.$eval('.medbox',e=>[...e.querySelectorAll('.mline')].some(r=>r.scrollWidth>r.clientWidth+1));ok(!cut,tag+'both lines fit');
 await p.$eval('.medbox',e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(120);
 await p.screenshot({path:__dirname+'/../sosm/medbox-'+(dark?'d':'l')+w+'.png',clip:await p.$eval('.medbox',(e,w)=>{const r=e.getBoundingClientRect();return {x:0,y:r.y-10,width:w,height:r.height+20}},w)});
 const h=await p.$eval('.medbox',e=>Math.round(e.getBoundingClientRect().height));ok(h<=380,tag+'compact: '+h+' px');
 await p.click('#add-custom');await p.waitForTimeout(400);
 const ev=await p.evaluate(L=>{const s=JSON.parse(localStorage.getItem('bl.local'));return Object.values(s.events).find(e=>e.label===L)},L);
 ok(ev&&ev.dose===3.75&&ev.gap===12,tag+'saved: '+JSON.stringify(ev&&{dose:ev.dose,unit:ev.unit,gap:ev.gap}));
 if(!(await p.$('.crow[data-v="'+L+'"]'))){await p.click('#bar [data-v="home"]');await p.waitForTimeout(200);await p.click('.tile[data-cat="custom"]');await p.waitForTimeout(250)}await p.click('.crow[data-v="'+L+'"]');await p.waitForTimeout(250);
 ok(['3,75','3.75'].includes(await p.inputValue(q('dose')))&&(await p.inputValue(q('gap')))==='12',tag+'next time: 3,75 ml and 12 h pre-filled');
 await p.click('.medbox [data-a="mGap"][data-v="'+L+'|0"]');await p.waitForTimeout(120);ok((await p.inputValue(q('gap')))==='',tag+'Off clears the gap');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
