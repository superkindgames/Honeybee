// FEEDBACK-A + ANALYTICS-ON: Settings card, feedback sheet (pick → write → send, screenshot optional below),
// anonymous daily counts only (names of screens/buttons), switch off works, nothing private, practice copy sends nothing
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const D=__dirname+'/../',day=()=>{const x=new Date();return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,D=864e5,ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 localStorage.setItem('bl.me','Papa Fox');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 const ev={};for(let i=0;i<5;i++)ev['f'+i]={cat:'feeding',type:'formula',ml:90,at:now-i*3*H-H,by:'Mama Fox'};
 localStorage.setItem('bl.local',JSON.stringify({events:ev,growth:{},meta:{people:{names:['Papa Fox','Mama Fox']},baby:{name:'Violetta',born:ds(now-50*D)},profile:{sex:'girl'}}}))};
for(const dark of [true,false]){const tag=dark?'[dark] ':'[light] ';
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(900);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});
 await p.click('#bar [data-v="baby"]');await p.waitForTimeout(250);await p.click('[data-a="go"][data-v="moments"]');await p.waitForTimeout(250);
 await p.click('#bar [data-v="log"]');await p.waitForTimeout(250);await p.click('.cog');await p.waitForTimeout(400);
 ok(/Help make Goldfox better/.test(await p.textContent('#app'))&&!!(await p.$('[data-a="fbOpen"]')),tag+'Settings has “Help make Goldfox better” with Send feedback');
 await p.$eval('[data-a="fbOpen"]',e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(150);if(dark)await p.screenshot({path:D+'sosm/fb-set.png'});
 await p.click('[data-a="fbWhat"]');await p.waitForTimeout(300);ok(/No names, photos/.test(await p.textContent('#sheet')),tag+'“What’s shared” lists what is and isn’t shared');
 if(dark)await p.screenshot({path:D+'sosm/fb-what.png'});await p.click('#sheet [data-a="fbClose"].btn');await p.waitForTimeout(200);
 await p.click('[data-a="fbOpen"]');await p.waitForTimeout(300);
 const order=await p.$$eval('#sheet .sheet > *',a=>a.map(e=>e.className||e.tagName).join(' | '));ok(/fbkinds.*fbtext.*fbsend.*fbshot/.test(order),tag+'easy order: kind → text → Send → screenshot (optional) below');
 await p.click('[data-a="fbKind"][data-v="bug"]');await p.fill('#fb-text','The nap timer jumped');
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-a="fbShot"]')]);await fc.setFiles(D+'bump0.jpg');await p.waitForTimeout(800);
 ok(/Screenshot added/.test(await p.textContent('#sheet'))&&(await p.$eval('#fb-text',e=>e.value))==='The nap timer jumped',tag+'screenshot added, text kept');
 if(dark)await p.screenshot({path:D+'sosm/fb-sheet.png'});
 await p.click('[data-a="fbSend"]');await p.waitForTimeout(400);
 const q=await p.evaluate(()=>JSON.parse(localStorage.getItem('bl.fbq')||'[]'));const d=(q[0]&&q[0].d)||{};
 ok(q.length===1&&d.kind==='bug'&&d.text==='The nap timer jumped'&&/^data:image/.test(d.shot||'')&&d.v&&d.plat,tag+'feedback saved to send: kind, text, screenshot, version, phone type');
 ok(Object.keys(d).every(k=>['kind','text','shot','v','plat','at'].includes(k))&&!/Violetta|Papa Fox|Mama/.test(JSON.stringify({...d,shot:''})),tag+'no names or family details in it ('+Object.keys(d).join(', ')+')');
 ok(/Thank you/.test(await p.textContent('#toast')),tag+'thank-you message');
 await p.waitForTimeout(1500);let u=await p.evaluate(k=>JSON.parse(localStorage.getItem('bl.use.'+k)||'{}'),day());
 ok(u.open>=1&&u.dau===1&&u['p-web']===1&&u['v-moments']>=1&&u['a-go']>=1&&u['ver-'+(await p.evaluate(()=>fetch('version.json').then(r=>r.json()).then(j=>j.v)))]===1,tag+'today’s counts: '+JSON.stringify(u).slice(0,160));
 ok(!/Violetta|Papa|Mama|nap timer|formula|90/.test(Object.keys(u).join(',')),tag+'counts hold only screen/button names');
 // switch off: no more counting
 await p.click('[data-a="setv"][data-v="usage:off"]');await p.waitForTimeout(1500);const before=JSON.stringify(await p.evaluate(k=>JSON.parse(localStorage.getItem('bl.use.'+k)||'{}'),day()));
 await p.click('#bar [data-v="baby"]');await p.waitForTimeout(300);await p.click('#bar [data-v="log"]');await p.waitForTimeout(1600);
 ok(JSON.stringify(await p.evaluate(k=>JSON.parse(localStorage.getItem('bl.use.'+k)||'{}'),day()))===before,tag+'switched off: nothing more is counted');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
// practice copy: feedback blocked, no counting
{const p=await b.newPage({viewport:{width:390,height:844}});await p.route(/gstatic|firebase/,r=>r.abort());
 await p.addInitScript(()=>{if(localStorage.getItem('bl.me'))return;localStorage.setItem('bl.me','Mia');localStorage.setItem('bl.set',JSON.stringify({intro:'off'}));localStorage.setItem('bl.sbx','preg')});
 await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(900);await p.click('[data-a="obExp"]');await p.click('[data-a="obStart"]');await p.waitForTimeout(500);await p.click('.cog');await p.waitForTimeout(300);
 await p.click('[data-a="fbOpen"]');await p.waitForTimeout(200);ok(/Leave the practice copy/.test(await p.textContent('#toast')),'[practice] feedback asks to leave the practice copy first');
 const keys=await p.evaluate(()=>Object.keys(localStorage).filter(k=>/bl\.use\./.test(k)));ok(!keys.length,'[practice] nothing counted ('+keys.length+' count keys)');await p.close()}
await b.close()})();
