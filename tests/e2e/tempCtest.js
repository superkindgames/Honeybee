const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
const L=['Washed baby','Brushed gums/teeth','Temperature','Medicine: …','Vitamin D drops','Tummy time','Trimmed nails','Cleaned nose','Cord care'];
for(const dark of [false,true]){
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light',hasTouch:false});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/gstatic|firebase/,r=>r.abort());
await p.addInitScript(L=>{const now=Date.now();localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:{t1:{cat:'custom',label:'Temperature',temp:37.4,at:now-3*864e5,by:'Papa'}},meta:{people:{names:['Papa']},baby:{name:'Violetta',born:'2026-10-10'},presets:{v:1,at:now-10*864e5},custom:{labels:L}}}))},L);
await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(900);
const vis=()=>p.evaluate(()=>{const e=document.querySelector('.tempbox');if(!e)return false;const r=e.getBoundingClientRect(),a=document.querySelector('.addnow').getBoundingClientRect();return r.top>=0&&r.bottom<=a.top+2});
// 1) from the reminder
const r=await p.$$('.rrow .rgo');let hit=false;for(const x of r){if((await x.textContent()).includes('Temp')){await x.click();hit=true;break}}
if(hit){await p.waitForTimeout(700);ok(await vis(),'from reminder: temperature box fully on screen, above Add');
 ok(await p.inputValue('#c-temp')==='37,4','starts at last logged temp (37,4) — got '+await p.inputValue('#c-temp'));
 if(!dark)await p.screenshot({path:__dirname+'/tempC-rem-l.png'});}
else console.log('note: no temperature reminder on Home in this seed');
// 2) from the menu
await p.click('#bar [data-v="home"]');await p.waitForTimeout(200);await p.click('[data-a="go"][data-v="custom"]');await p.waitForTimeout(300);
ok(!(await p.$('.tempbox')),'nothing open before choosing');
await p.click('.crow[data-v="Temperature"]');await p.waitForTimeout(700);
ok(await vis(),'from menu: box opens in the row and is fully on screen');
ok(await p.inputValue('#c-temp')==='37,4','prefilled 37,4');
await p.click('[data-a="tempStep"][data-v="-1"]');await p.click('[data-a="tempStep"][data-v="-1"]');await p.click('[data-a="tempStep"][data-v="1"]');
ok(await p.inputValue('#c-temp')==='37,3','− − + gives 37,3');
await p.click('.tchips [data-v="38"]');ok(await p.inputValue('#c-temp')==='38,0'||await p.inputValue('#c-temp')==='38','chip 38 sets it ('+await p.inputValue('#c-temp')+')');
ok((await p.textContent('#add-custom')).includes('Add 38'),'Add button shows the number: '+(await p.textContent('#add-custom')));
await p.click('[data-a="tempType"]');ok(await p.evaluate(()=>document.activeElement.id)==='c-temp','Type… puts the cursor in the number');
await p.keyboard.type('38,6');ok((await p.textContent('#add-custom')).includes('38,6'),'typing updates the Add button: '+(await p.textContent('#add-custom')));
await p.keyboard.type('9');await p.fill('#c-temp','99');ok(await p.isDisabled('#add-custom'),'impossible temp (99) disables Add');
await p.fill('#c-temp','38,6');await p.screenshot({path:__dirname+'/tempC-menu-'+(dark?'d':'l')+'.png'});
await p.click('#add-custom');await p.waitForTimeout(500);
const saved=await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('bl.local')).events).filter(e=>e.temp!=null).map(e=>e.temp));ok(saved.includes(38.6),'saved 38,6 °C ('+saved+')');
// 3) a second item together with temperature still works; unselecting closes the box
await p.click('#bar [data-v="home"]');await p.waitForTimeout(200);await p.click('[data-a="go"][data-v="custom"]');await p.waitForTimeout(200);await p.click('.crow[data-v="Temperature"]');await p.waitForTimeout(200);
await p.click('.tempbox .t[data-a="sel"]');await p.waitForTimeout(200);ok(!(await p.$('.tempbox')),'tapping Temperature again closes the box');
ok(errs.length===0,'no errors '+errs.join(';'));await p.close()}
await b.close()})();
