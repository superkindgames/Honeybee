// Meals: tile from ~5½ months (or switched on), log foods + allergens + amount + liked + noticed + milk with meal, Her foods, Overview card + new-food note
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=ageD=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,D=864e5,ev={};const x=new Date(now-ageD*D),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 ev.f={cat:'feeding',type:'formula',ml:150,at:now-2*H,by:'Mama'};
 if(ageD>100){ev.m1={cat:'meal',foods:['Oats','Banana'],amt:'some',liked:'loved',at:now-9*D,by:'Mama'};ev.m2={cat:'meal',foods:['Peanut','Sweet potato'],at:now-9*D+3*H,by:'Mama'}}
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:ev,meta:{people:{names:['Papa','Mama']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'}}}))};
for(const dark of [false,true]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed,190);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});const tag=dark?'[dark] ':'[light] ',sfx=dark?'-d':'';
 ok(await p.$('.tile[data-cat="meal"]')!=null,tag+'6 months old: Meals tile on Home: "'+(await p.textContent('.tile[data-cat="meal"]').catch(()=>'')).replace(/\s+/g,' ').trim()+'"');
 await p.click('.tile[data-cat="meal"]');await p.waitForTimeout(300);
 const first=await p.$eval('.mealbox .chips',c=>[...c.querySelectorAll('.fchip')].slice(0,3).map(e=>e.textContent));ok(first.every(f=>['Peanut','Sweet potato','Oats','Banana'].includes(f)),tag+'recent foods come first: '+first.join(', '));
 await p.click('.fchip[data-v="Banana"]');if(!(await p.$('.fchip[data-v="Egg"]')))await p.click('.fmore');await p.click('.fchip[data-v="Egg"]');await p.click('[data-a="mAmt"][data-v="m"]');await p.click('[data-a="mLike"][data-v="loved"]');
 await p.click('[data-a="mfNew"]');await p.fill('#mf-in','blueberries');await p.press('#mf-in','Enter');await p.waitForTimeout(150);
 ok(await p.$('.fchip.on[data-v="Blueberries"]')!=null,tag+'"+ Add food" adds your own food (Blueberries)');
 await p.click('[data-a="mReact"][data-v="rash"]');await p.waitForTimeout(100);ok(/emergency services/.test(await p.textContent('.mnote')),tag+'noting a rash shows the calm safety line');
 await p.click('[data-a="mReact"][data-v="fine"]');await p.click('[data-a="mMilk"]');await p.waitForTimeout(100);await p.click('[data-a="mMl"][data-v="120"]');await p.waitForTimeout(100);
 await p.screenshot({path:__dirname+'/../sosm/meal'+sfx+'.png',fullPage:true});
 await p.click('.mealbox .addnow');await p.waitForTimeout(400);
 const E=await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('bl.local')).events));
 const m=E.find(e=>e.cat==='meal'&&(e.foods||[]).indexOf('Egg')>=0),f=E.filter(e=>e.cat==='feeding'&&e.ml===120);
 ok(m&&m.amt==='m'&&m.liked==='loved'&&m.react==='fine'&&m.fresh.join()==='Egg,Blueberries',tag+'meal saved: '+JSON.stringify(m&&{foods:m.foods,amt:m.amt,liked:m.liked,fresh:m.fresh}));
 ok(f.length===1,tag+'milk with this meal logged a 120 ml bottle too');
 await p.click('.tile[data-cat="meal"]').catch(()=>{});await p.waitForTimeout(250);
 const hf=await p.textContent('.herfoods');ok(/6\s*foods/.test(hf.replace(/\s+/g,' '))&&/Egg\s*today/.test(hf)&&/Peanut\s*9 days ago/.test(hf)&&/offer again/i.test(hf),tag+'Her foods: 6 foods, Egg today, Peanut 9 days ago (offer again)');
 await p.click('#bar [data-v="log"]');await p.waitForTimeout(300);ok(/Meal · Banana, Egg, Blueberries · medium/.test(await p.textContent('#app')),tag+'Event log: "Meal · Banana, Egg, Blueberries · some"');
 await p.click('.row.c-meal');await p.waitForTimeout(300);ok(await p.$('#sheet [data-a="closeSheet"]')!=null,tag+'tapping a meal in the log opens its edit panel');await p.click('#sheet button[data-a="closeSheet"]');await p.waitForTimeout(300);
 await p.click('#bar [data-v="baby"]');await p.waitForTimeout(200);await p.click('.hub .tile[data-k="goals"]');await p.waitForTimeout(250);
 if(!(await p.$('.dwtabs .opt.on[data-v="0"]'))){await p.click('.dwtabs [data-v="0"]');await p.waitForTimeout(200)}
 const mm=await p.textContent('.meter.c-meal').catch(()=>null);ok(mm&&/Meals/.test(mm)&&/2–3 meals a day/.test(mm),tag+'Overview › Day: Meals card: '+(mm||'').replace(/\s+/g,' ').trim());
 ok(/New today: Egg, Blueberries/.test(await p.textContent('.mwatch').catch(()=>'')),tag+'new-food note in Overview');
 await p.$eval('.meter.c-meal',e=>e.scrollIntoView({block:'start'}));await p.waitForTimeout(150);
 await p.screenshot({path:__dirname+'/../sosm/meal-ov'+sfx+'.png',clip:await p.$eval('.meter.c-meal',e=>{const r=e.getBoundingClientRect();return {x:0,y:r.y-10,width:390,height:r.height+110}})});
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
// younger baby: hidden until switched on in Edit Home
const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed,48);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
ok(!(await p.$('.tile[data-cat="meal"]')),'7 weeks old: no Meals tile yet');
await p.click('.tpen');await p.waitForTimeout(250);ok(/Hidden/.test(await p.textContent('.ehrow[data-v="meal"]')),'Edit Home lists Meals (hidden)');
await p.click('.ehrow[data-v="meal"]');await p.click('.cathead .back');await p.waitForTimeout(250);ok(await p.$('.tile[data-cat="meal"]')!=null,'switching it on shows the Meals tile');
ok(!errs.length,'no errors '+errs.join(' | '));await p.close();
await b.close()})();
