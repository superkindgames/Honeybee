// Event log swipe: follows the finger, opens to Copy · Edit · Delete; Copy duplicates the entry right underneath
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,ev={};
 const x=new Date(now-46*864e5),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 ev.a={cat:'diaper',kind:'wet',at:now-.5*H,by:'Papa Fox'};ev.b={cat:'feeding',type:'formula',ml:50,at:now-1*H,by:'Mama Fox'};ev.c={cat:'nap',at:now-4*H,end:now-1.5*H,by:'Mama Fox'};
 ev.d={cat:'feeding',type:'breastmilk',ml:70,at:now-5*H,by:'Mama Fox'};
 localStorage.setItem('bl.me','Papa Fox');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:ev,meta:{people:{names:['Papa Fox','Mama Fox']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'}}}))};
const evs=p=>p.evaluate(()=>Object.entries(JSON.parse(localStorage.getItem('bl.local')).events).map(([id,e])=>Object.assign({id},e)));
for(const dark of [true,false]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light',hasTouch:false});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(700);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});
 const tag=dark?'[dark] ':'[light] ';await p.click('#bar [data-v="log"]');await p.waitForTimeout(300);
 const row='.swipe[data-id="b"] > .row',box=await p.$eval(row,e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});
 await p.mouse.move(box.x+box.w-30,box.y+box.h/2);await p.mouse.down();
 const pos=[];for(let i=1;i<=12;i++){await p.mouse.move(box.x+box.w-30-i*22,box.y+box.h/2);await p.waitForTimeout(20);pos.push(await p.$eval(row,e=>Math.round(new DOMMatrix(getComputedStyle(e).transform).m41)))}
 ok(pos[pos.length-1]<-200&&pos.every((v,i)=>i===0||v<=pos[i-1]),tag+'row follows the finger smoothly: '+pos.join(' '));
 await p.mouse.up();await p.waitForTimeout(350);
 const acts=await p.$$eval('.swipe[data-id="b"] .acts button',x=>x.map(e=>e.textContent));const open=await p.$eval(row,e=>Math.round(new DOMMatrix(getComputedStyle(e).transform).m41));
 ok(acts.join()==='Copy,Edit,Delete'&&open===-252,tag+'opens to '+acts.join(' · ')+' ('+open+' px)');
 await p.screenshot({path:__dirname+'/../copy-'+(dark?'d':'l')+'.png',clip:{x:0,y:box.y-120,width:390,height:330}});
 const before=await evs(p);await p.click('.swipe[data-id="b"] .act-copy');await p.waitForTimeout(400);const after=await evs(p);
 const nw=after.find(e=>!before.some(x=>x.id===e.id)),orig=after.find(e=>e.id==='b');
 ok(nw&&nw.cat==='feeding'&&nw.type==='formula'&&nw.ml===50&&nw.at===orig.at-1,tag+'Copy adds the same entry: '+(nw&&nw.type+' '+nw.ml+' ml')+', 1 ms earlier');
 const order=await p.$$eval('.swipe[data-id]',x=>x.map(e=>e.dataset.id));const ib=order.indexOf('b');ok(nw&&order[ib+1]===nw.id,tag+'the copy sits right underneath the original');
 ok(!(await p.$('.swipe.open')),tag+'the row closes after copying');
 // a finished sleep keeps its length; a running one has no Copy
 const r2='.swipe[data-id="c"] > .row',b2=await p.$eval(r2,e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}});
 await p.mouse.move(b2.x+b2.w-30,b2.y+b2.h/2);await p.mouse.down();await p.mouse.move(b2.x+b2.w-300,b2.y+b2.h/2,{steps:10});await p.mouse.up();await p.waitForTimeout(350);
 const bc=await evs(p);await p.click('.swipe[data-id="c"] .act-copy');await p.waitForTimeout(400);const ac=await evs(p);const cs=ac.find(e=>!bc.some(x=>x.id===e.id));
 ok(cs&&cs.cat==='nap'&&cs.end-cs.at===ac.find(e=>e.id==='c').end-ac.find(e=>e.id==='c').at,tag+'copying a sleep keeps its length');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
