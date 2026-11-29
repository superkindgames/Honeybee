// Compact nap card: two lines, solid bar with a clear "now" dot, ⓘ for details, calm after the window (never "NAP TIME NOW")
const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=ago=>{if(localStorage.getItem('bl.local'))return;const now=Date.now();const x=new Date(now-48*864e5),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:{n1:{cat:'nap',at:now-(ago+60)*6e4,end:now-ago*6e4,by:'Papa'}},meta:{people:{names:['Papa']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'}}}))};
const shots=[];
for(const dark of [false,true])for(const [ago,name] of [[30,'before'],[75,'during'],[170,'after']]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed,ago);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});const tag=(dark?'[dark] ':'[light] ')+name+': ';
 const tile=(await p.textContent('.tile[data-cat="nap"] small')).trim();
 const cut=await p.$eval('.tile[data-cat="nap"] small',e=>e.scrollWidth>e.clientWidth+1);
 ok(!/NAP TIME/i.test(tile)&&!cut,tag+'Home tile says "'+tile+'" (one line, uncut)');
 await p.close();continue;
 const c=await p.$('.napc2');if(!c){ok(false,tag+'card shows');await p.close();continue}
 const r=await p.$eval('.napc2',e=>({t:e.innerText.replace(/\n/g,' / '),h:Math.round(e.getBoundingClientRect().height)}));
 ok(r.h<=80&&!/NAP TIME/i.test(r.t),tag+'card: "'+r.t+'" · '+r.h+' px tall');
 shots.push(await p.screenshot({clip:await p.$eval('.napc2',e=>{const q=e.getBoundingClientRect();return {x:0,y:q.y-10,width:390,height:q.height+20}})}));
 if(name==='before'&&!dark){await p.click('.ninfo');await p.waitForTimeout(150);ok(/Based on/.test(await p.textContent('.napc2')),tag+'ⓘ shows how it is worked out');shots.push(await p.screenshot({clip:await p.$eval('.napc2',e=>{const q=e.getBoundingClientRect();return {x:0,y:q.y-10,width:390,height:q.height+20}})}))}
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
const p=await b.newPage({viewport:{width:820,height:900}});
await p.setContent('<body style="margin:0;background:#888;display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:10px">'+shots.map(s=>'<img src="data:image/png;base64,'+s.toString('base64')+'" style="width:390px">').join('')+'</body>');
await p.screenshot({path:__dirname+'/../sosm/naps-new.png',fullPage:true});await b.close()})();
