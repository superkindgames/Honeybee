// softer "Journey" page: topic cards, no checklist, no comparisons, pronouns from gender, all 52 weeks
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const BAN=/\b(most|many|some) (babies|children)\b|\btypical\b|\baverage\b|milestones ticked|\{|\}/i;
for(const [sex,dark] of [['girl',false],['boy',true],[null,false]]){
const p=await b.newPage({viewport:{width:390,height:844},colorScheme:dark?'dark':'light',deviceScaleFactor:1});const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/gstatic|firebase/,r=>r.abort());
await p.addInitScript(sx=>{if(localStorage.getItem('bl.local'))return;localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 const born=new Date(Date.now()-41*864e5);const ds=born.getFullYear()+'-'+String(born.getMonth()+1).padStart(2,'0')+'-'+String(born.getDate()).padStart(2,'0');
 const meta={people:{names:['Papa']},baby:{name:'Violetta',born:ds}};if(sx)meta.profile={sex:sx};
 localStorage.setItem('bl.local',JSON.stringify({events:{},meta}))},sex);
await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(700);
const tag='['+(sex||'no gender')+(dark?', dark':'')+'] ';
await p.click('#bar [data-v="baby"]');await p.waitForTimeout(300);
const tile=await p.textContent('.tile[data-v="milestones"]');ok(/Journey/.test(tile)&&/Week 6 · Hello, smiles/.test(tile)&&!/\//.test(tile),tag+'Baby page tile: "'+tile.replace(/\s+/g,' ').trim()+'"');
await p.click('.tile[data-v="milestones"]');await p.waitForTimeout(400);
ok((await p.textContent('.cathead h1'))==='Journey','page is called "Journey"');
ok(!(await p.$('.check'))&&!(await p.$('#m-own'))&&!(await p.$('.wk-tile')),tag+'no checklist, no tick boxes, no "x of y ticked" tiles');
const cards=await p.$$eval('.wk-tc',x=>x.map(e=>e.dataset.k+(e.classList.contains('wide')?'*':'')));ok(cards.length>=3,tag+'week 6 topic cards: '+cards.join(' '));
const t6=await p.textContent('#scroll');
if(sex==='girl')ok(/smile back when you talk or smile at her/.test(t6)&&/It’s highly likely you’ll/.test(t6),tag+'speaks about her: "…smile back when you talk or smile at her"');
if(sex==='boy')ok(/smile at him/.test(t6)&&/his head up/.test(t6),tag+'speaks about him: "smile at him", "his head up"');
if(!sex)ok(/smile at them/.test(t6)&&/their head up/.test(t6),tag+'no gender set: "them" / "their"');
ok(/2-month check-up\s*in about 3 weeks/.test(await p.textContent('.wk-next')),tag+'quiet row: 2-month check-up in about 3 weeks');
ok(/Ways to connect/.test(t6),tag+'"Ways to connect" card');
await p.screenshot({path:__dirname+'/../soft-'+(sex||'none')+(dark?'-d':'')+'.png',fullPage:false});
await p.evaluate(()=>document.getElementById('scroll').scrollTop=520);await p.waitForTimeout(150);await p.screenshot({path:__dirname+'/../soft-'+(sex||'none')+(dark?'-d':'')+'2.png'});
// every week
let bad=[],gaps=[],docs=[];
for(let n=1;n<=52;n++){await p.click('[data-a="wkGo"][data-v="'+n+'"]');await p.waitForTimeout(40);
  const r=await p.evaluate(()=>{const t=document.getElementById('scroll').innerText;const cs=[...document.querySelectorAll('.wk-tc')];const narrow=cs.filter(e=>!e.classList.contains('wide')).length;
    const over=cs.some(e=>e.scrollWidth>e.clientWidth+1);return {t,narrow,over,n:cs.length,doc:!!document.querySelector('.wk-sec.doc'),pill:document.querySelector('.wk-pill').textContent}});
  if(BAN.test(r.t))bad.push(n+': '+(r.t.match(BAN)||[])[0]);if(r.narrow%2||r.over)gaps.push(n);if(r.doc)docs.push(n);if(!r.n)bad.push(n+': no topics')}
ok(!bad.length,tag+'all 52 weeks: no "most/many babies", "typical", leftover {tokens} '+(bad.length?JSON.stringify(bad.slice(0,5)):''));
ok(!gaps.length,tag+'all 52 weeks: cards pair up with no half-empty rows or overflowing text '+(gaps.length?gaps.join(','):''));
if(sex==='girl')console.log('   doctor box shows in weeks: '+docs.join(', '));
await p.click('[data-a="wkGo"][data-v="26"]');await p.waitForTimeout(300);await p.evaluate(()=>document.getElementById('scroll').scrollTop=0);await p.screenshot({path:__dirname+'/../soft-w26'+(dark?'-d':'')+'.png',fullPage:false});
// achievements: no milestone badge
await p.click('#bar [data-v="baby"]');await p.waitForTimeout(250);await p.click('.tile[data-v="achievements"]');await p.waitForTimeout(250);ok(!/Big steps/.test(await p.textContent('#scroll')),tag+'Achievements: no "Big steps" milestone badge');
ok(!errs.length,tag+'no errors '+errs.join(' | '));
await p.close()}
await b.close()})();
