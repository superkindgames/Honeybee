// Pregnancy planner + practice copy: flows, and proof that a practice copy never touches the real family's data
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const URL='http://127.0.0.1:8770/index.html',SH=__dirname+'/../sosm/';
const ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
async function page(dark,init){const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});p.errs=[];p.net=[];
  p.on('pageerror',e=>p.errs.push(e.message));p.on('request',r=>{if(/firebasejs|firestore|identitytoolkit|securetoken/.test(r.url()))p.net.push(r.url())});
  await p.route(/gstatic|firebase|googleapis/,r=>r.abort());if(init)await p.addInitScript(init.fn,init.arg);await p.goto(URL);await p.waitForTimeout(900);
  await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});return p}
const tap=async(p,sel,ms)=>{await p.click(sel);await p.waitForTimeout(ms||250)};
const txt=(p,sel)=>p.$eval(sel,e=>e.textContent).catch(()=>'');
const LS=p=>p.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o});

// ===== 1. brand-new family: first question → expecting → planner =====
for(const dark of [true,false]){const tag=dark?'[new · dark] ':'[new · light] ';
 const p=await page(dark,{fn:()=>{if(localStorage.getItem('bl.me'))return;localStorage.setItem('bl.me','Mia');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}))},arg:null});
 ok(/Is your little one here yet/.test(await txt(p,'#app')),tag+'new family is asked “Is your little one here yet?”');
 ok(await p.$eval('#bar',e=>e.hidden),tag+'no bottom bar on the first question');
 await tap(p,'[data-a="obExp"]');ok(/12 weeks/.test(await txt(p,'.obw')),tag+'“Not yet” opens the − / + weeks picker at 12 weeks');
 for(let i=0;i<8;i++)await tap(p,'[data-a="obW"][data-v="1"]',60);
 ok((await txt(p,'.obw'))==='20 weeks'&&/Due around/.test(await txt(p,'.obdue')),tag+'+ eight times: '+(await txt(p,'.obw'))+' · '+(await txt(p,'.obdue')));
 if(dark)await p.screenshot({path:SH+'pg-ob.png'});
 await tap(p,'[data-a="obStart"]',700);
 ok(/About a banana/.test(await txt(p,'.pg-hero'))&&/20 weeks/.test(await txt(p,'.pg-hero')),tag+'planner home: '+(await txt(p,'.pg-hero .tt')).replace(/\s+/g,' '));
 ok(/20 weeks/.test(await txt(p,'header .bn')),tag+'header shows '+(await txt(p,'header .bn')));
 ok(/2nd trimester/.test(await txt(p,'.pg-tri'))&&/days to go/.test(await txt(p,'.pg-tri')),tag+'bar: '+(await txt(p,'.pg-tri')));
 const tiles=await p.$$eval('.tiles .tile b',a=>a.map(e=>e.textContent));ok(tiles.join()==='Kicks,Check-ups,Bump diary,Names,Hospital bag',tag+'tiles: '+tiles.join(', '));
 const labels=await p.$$eval('#bar button span',a=>a.map(e=>e.textContent));ok(labels.join()==='HOME,BABY,EVENT LOG',tag+'bottom bar: '+labels.join(', '));
 await p.screenshot({path:SH+'pg-home'+(dark?'-d':'')+'.png'});
 // week by week (middle tab BABY)
 await tap(p,'#bar [data-v="baby"]',500);
 ok((await txt(p,'.wk-nav b'))==='Week 20'&&/banana/.test(await txt(p,'.wk-head')),tag+'BABY tab: '+(await txt(p,'.wk-nav b'))+' · '+(await txt(p,'.wk-head')));
 ok(/This week · Halfway there!/.test(await txt(p,'.wk-pill')),tag+'pill: '+(await txt(p,'.wk-pill')));
 ok(await p.$eval('#bar [data-v="baby"]',e=>e.classList.contains('cur')),tag+'BABY tab is highlighted');
 await p.screenshot({path:SH+'pg-week'+(dark?'-d':'')+'.png'});
 await tap(p,'[data-a="pwStep"][data-v="1"]');ok((await txt(p,'.wk-nav b'))==='Week 21'&&/carrot/.test(await txt(p,'.wk-head')),tag+'› goes to '+(await txt(p,'.wk-nav b'))+' ('+(await txt(p,'.wk-head'))+')');
 await tap(p,'[data-a="pwGo"][data-v="40"]');ok((await txt(p,'.wk-nav b'))==='Week 40'&&await p.$eval('[data-a="pwStep"][data-v="1"]',e=>e.disabled),tag+'week 40 from the strip; › stops there');
 await tap(p,'[data-a="pwGo"][data-v="4"]');ok((await txt(p,'.wk-nav b'))==='Week 4',tag+'week 4 from the strip');
 // kicks
 await tap(p,'#bar [data-v="home"]');await tap(p,'.tile[data-v="kicks"]');await tap(p,'[data-a="pKick"]');await tap(p,'[data-a="pKick"]');
 ok((await p.$$('.pg-times span')).length===2,tag+'two kicks noted today');
 await tap(p,'#toast [data-a="undo"]',400);ok((await p.$$('.pg-times span')).length===1,tag+'Undo takes the last one back');
 // check-ups
 await tap(p,'[data-a="go"][data-v="home"]');await tap(p,'.tile[data-v="appts"]');await tap(p,'[data-a="apT"][data-v="Scan"]');
 await p.fill('#ap-t','10:30');await tap(p,'[data-a="apAdd"]',400);
 ok((await p.$$('.pg-ap')).length===1&&/Scan/.test(await txt(p,'.pg-ap b')),tag+'a scan is added: '+(await txt(p,'.pg-ap')).replace(/\s+/g,' '));
 ok(/Glucose test/.test(await txt(p,'#app')),tag+'usual check-ups ahead are listed');
 // bag + names
 await tap(p,'[data-a="go"][data-v="home"]');await tap(p,'.tile[data-v="bag"]');await tap(p,'[data-a="bagTick"]');ok(/1 of 22/.test(await txt(p,'.pg-count')),tag+'bag: '+(await txt(p,'.pg-count')));
 await tap(p,'[data-a="go"][data-v="home"]');await tap(p,'.tile[data-v="names"]');await p.fill('#nm-in','Lily');await tap(p,'[data-a="nmAdd"]');await p.fill('#nm-in','lily');await tap(p,'[data-a="nmAdd"]');
 ok((await p.$$('.pg-name')).length===1,tag+'a name is added once (no duplicate)');await tap(p,'[data-a="nmLove"]');ok(/Loved by Mia/.test(await txt(p,'.pg-name')),tag+'♡ → '+(await txt(p,'.pg-nm small')));
 // home tiles reflect it; event log tab
 await tap(p,'[data-a="go"][data-v="home"]');const sm=await p.$$eval('.tiles .tile small',a=>a.map(e=>e.textContent));ok(/Felt/.test(sm[0])&&/Scan/.test(sm[1])&&/1 idea/.test(sm[3])&&/1 of 22/.test(sm[4]),tag+'tiles: '+sm.join(' | '));
 await tap(p,'#bar [data-v="log"]',400);const rows=await p.$$eval('.row.full b',a=>a.map(e=>e.textContent));ok(rows.some(r=>/kick/.test(r))&&rows.some(r=>/Lily/.test(r)),tag+'EVENT LOG: '+rows.join(' | '));
 ok(await p.$eval('#bar [data-v="log"]',e=>e.classList.contains('cur')),tag+'EVENT LOG tab is highlighted');
 // baby-only screens can't be reached while expecting
 await p.evaluate(()=>{const x=document.createElement('button');x.dataset.a='go';x.dataset.v='feeding';x.id='zz';document.body.appendChild(x)});await p.$eval('#zz',e=>e.click());await p.waitForTimeout(300);ok(await p.$('.pg-hero')!==null,tag+'a baby-only screen falls back to the planner home');
 // settings: due date + baby's here
 await tap(p,'.cog');ok(/Pregnancy/.test(await txt(p,'#app'))&&!/Open a practice copy/.test(await txt(p,'#app')),tag+'Settings has the Pregnancy card');
 const d0=await txt(p,'.pg-step:nth-of-type(2) b');await tap(p,'[data-a="pDue"][data-v="1"]');
 const due=await p.evaluate(()=>JSON.parse(localStorage.getItem('bl.local')).meta.preg.due);ok(!!due,tag+'due date +1 day saved: '+due);
 if(dark){await p.evaluate(()=>{const c=[...document.querySelectorAll('.setcard h2')].find(h=>/Pregnancy/.test(h.textContent));c.scrollIntoView({block:'start'})});await p.waitForTimeout(200);await p.screenshot({path:SH+'pg-set.png'})}
 await tap(p,'[data-a="pBorn"]');ok(/Tap again/.test(await txt(p,'[data-a="pBorn"]')),tag+'Baby’s here asks for a second tap');
 await tap(p,'[data-a="pBorn"]',600);const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('bl.local')).meta);
 ok(st.baby&&st.baby.born&&st.preg.on===false,tag+'second tap: birthday '+(st.baby&&st.baby.born)+', planner off');
 ok(await p.$('#b-born')!==null,tag+'goes to the baby details form');
 ok(!p.errs.length,tag+'no errors '+p.errs.join(' | '));await p.close()}

// ===== 2. a real family with a baby tries the planner as a practice copy =====
{const tag='[practice · family] ';
 const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,D=864e5,ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
  localStorage.setItem('bl.me','Papa Fox');localStorage.setItem('bl.fam','TESTONLYfamily0000');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));localStorage.setItem('bl.backup.last','123');
  const ev={};for(let i=0;i<12;i++)ev['f'+i]={cat:'feeding',type:'breastmilk',ml:70,at:now-i*3*H-H,by:'Mama Fox'};
  localStorage.setItem('bl.local',JSON.stringify({events:ev,growth:{},meta:{people:{names:['Papa Fox','Mama Fox']},baby:{name:'Violetta',born:ds(now-49*D)},profile:{sex:'girl'}}}))};
 const p=await page(true,{fn:seed,arg:null});
 ok(/Violetta/.test(await txt(p,'header')),tag+'real family opens as usual (Violetta)');const netReal=p.net.length;
 await tap(p,'.cog');ok(/Try the pregnancy planner/.test(await txt(p,'#app'))&&!/Baby’s here/.test(await txt(p,'#app')),tag+'Settings offers only “Try the pregnancy planner” (no switch that changes the family)');
 const real0=await LS(p);
 await Promise.all([p.waitForNavigation(),p.click('[data-a="sbxEnter"][data-v="preg"]')]);await p.waitForTimeout(900);p.net=[];
 await p.reload();await p.waitForTimeout(900);const before=await LS(p);
 ok(p.net.length===0,tag+'practice copy makes no connection to the family database ('+p.net.length+' requests; the real app tried '+netReal+')');
 ok(/Practice copy/.test(await txt(p,'.sbx-ban'))&&/Is your little one here yet/.test(await txt(p,'#app')),tag+'practice copy: gold banner + the new-family question');
 await p.screenshot({path:SH+'pg-sbx.png'});
 await tap(p,'[data-a="obExp"]');await tap(p,'[data-a="obStart"]',600);await tap(p,'.tile[data-v="kicks"]');await tap(p,'[data-a="pKick"]');
 await tap(p,'[data-a="go"][data-v="home"]');await tap(p,'.tile[data-v="names"]');await p.fill('#nm-in','Rose');await tap(p,'[data-a="nmAdd"]');
 ok(/Rose/.test(await txt(p,'.pg-names')),tag+'planner works inside the practice copy');
 // the family can't be changed from here
 await p.evaluate(()=>{for(const a of ['famJoin','famSw','joinCancel','pushSet','memRemove']){const x=document.createElement('button');x.dataset.a=a;x.id='t-'+a;document.body.appendChild(x)}});
 for(const a of ['famJoin','famSw','joinCancel','pushSet','memRemove']){await p.$eval('#t-'+a,e=>e.click());await p.waitForTimeout(150)}
 ok(/Not in the practice copy/.test(await txt(p,'#toast')),tag+'family actions are blocked: “'+(await txt(p,'#toast')).trim()+'”');
 const during=await LS(p);
 const touched=Object.keys(during).filter(k=>k!=='bl.sbx'&&k.indexOf('bl.sbx.')!==0&&during[k]!==before[k]);
 const gone=Object.keys(before).filter(k=>!(k in during));
 ok(!touched.length&&!gone.length,tag+'real data on the phone is byte-for-byte unchanged ('+(touched.concat(gone).join(', ')||'no real key changed')+')');
 ok(during['bl.local']===real0['bl.local']&&during['bl.fam']===real0['bl.fam'],tag+'family log copy and family link untouched');
 ok(Object.keys(during).some(k=>/^bl\.sbx\.preg\.bl\.local$/.test(k)),tag+'practice data is kept separately (bl.sbx.preg.…)');
 await tap(p,'.cog');ok(/Practice copy/.test(await txt(p,'#app'))&&!/Family & phones|Share family link/.test(await txt(p,'.sets')),tag+'Settings shows the practice card, not the family card');
 await Promise.all([p.waitForNavigation(),p.click('.sbx-ban .nx')]);await p.waitForTimeout(900);
 ok(/Violetta/.test(await txt(p,'header'))&&!(await p.$('.sbx-ban')),tag+'✕ goes straight back to the real family');
 const after=await LS(p);ok(after['bl.local']===before['bl.local']&&!('bl.sbx' in after),tag+'after leaving: real log identical, practice flag cleared');
 await tap(p,'#bar [data-v="log"]',400);ok((await p.$$('.row.c-feeding, .row.full')).length>=12&&!/Rose|kick/i.test(await txt(p,'#app')),tag+'real Event log has the 12 real feeds and nothing from practice');
 // back in: practice data is still there; Start over clears only practice
 await tap(p,'.cog');await Promise.all([p.waitForNavigation(),p.click('[data-a="sbxEnter"][data-v="preg"]')]);await p.waitForTimeout(900);
 ok(await p.$('.pg-hero')!==null,tag+'opening it again keeps the practice planner');
 await tap(p,'.cog');await tap(p,'[data-a="sbxReset"]');await Promise.all([p.waitForNavigation(),p.click('[data-a="sbxReset"]')]);await p.waitForTimeout(900);
 const rs=await LS(p);ok(/Is your little one here yet/.test(await txt(p,'#app'))&&rs['bl.local']===before['bl.local'],tag+'Start over (two taps) wipes only the practice copy');
 await Promise.all([p.waitForNavigation(),p.click('.sbx-ban [data-a="sbxExit"].nlog')]);await p.waitForTimeout(800);
 ok(!p.errs.length,tag+'no errors '+p.errs.join(' | '));await p.close()}

// ===== 3. an expecting family peeks at the baby side =====
{const tag='[practice · peek] ';
 const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),D=864e5,ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
  localStorage.setItem('bl.me','Mia');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
  localStorage.setItem('bl.local',JSON.stringify({events:{},growth:{},meta:{people:{names:['Mia']},preg:{on:true,due:ds(now+140*D),by:'Mia'},pkicks:{k1:{at:now-2*36e5,by:'Mia'}}}}))};
 const p=await page(true,{fn:seed,arg:null});
 ok(/20 weeks/.test(await txt(p,'.pg-hero')),tag+'expecting family opens on the planner');const before=await LS(p);
 await tap(p,'.cog');await Promise.all([p.waitForNavigation(),p.click('[data-a="sbxEnter"][data-v="baby"]')]);await p.waitForTimeout(1000);
 const tl=await p.$$eval('.tiles .tile b',a=>a.map(e=>e.textContent));ok(/Sample baby/.test(await txt(p,'header'))&&tl.indexOf('Feeding')>=0,tag+'sample baby with the baby tiles: '+tl.join(', '));
 ok(/Back to bump/.test(await txt(p,'.sbx-ban')),tag+'banner: “Back to bump”');
 await p.screenshot({path:SH+'pg-peek.png'});
 await tap(p,'.tile[data-cat="diaper"]');await tap(p,'[data-a="sel"][data-v="wet"]');await tap(p,'[data-a="add"]',400);
 const mid=await LS(p);ok(mid['bl.local']===before['bl.local'],tag+'logging a diaper on the sample baby doesn’t touch the real pregnancy data');
 await Promise.all([p.waitForNavigation(),p.click('.sbx-ban .nlog')]);await p.waitForTimeout(900);
 ok(/20 weeks/.test(await txt(p,'.pg-hero'))&&!(await p.$('.sbx-ban')),tag+'“Back to bump” returns to the real planner');
 ok(!p.errs.length,tag+'no errors '+p.errs.join(' | '));await p.close()}
await b.close()})();
