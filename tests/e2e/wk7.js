// Week 7 doctor line reads naturally with her name/pronoun filled in
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const seed=()=>{const now=Date.now();const x=new Date(now-48*864e5),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:{},meta:{people:{names:['Papa']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'}}}))};
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'dark'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(800);
await p.click('#bar [data-v="baby"]');await p.waitForTimeout(200);await p.click('.hub .tile[data-k="milestones"]');await p.waitForTimeout(800);
const t=await p.evaluate(()=>{const m=[...document.querySelectorAll('li,p')].map(e=>e.textContent).find(x=>/Same day if/.test(x));return m||null});
console.log(t?'PASS '+t:'FAIL line not found');
if(t){await p.evaluate(()=>{const e=[...document.querySelectorAll('li,p')].find(x=>/Same day if/.test(x.textContent));e.scrollIntoView({block:'center'})});await p.waitForTimeout(200);await p.screenshot({path:__dirname+'/../sosm/wk7.png'})}
console.log(errs.length?'FAIL '+errs.join(' | '):'PASS no errors');await b.close()})();
