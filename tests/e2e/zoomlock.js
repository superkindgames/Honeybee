// The app never zooms by accident: no pinch or double-tap zoom on the page, and every text box is at least 16 px
// (smaller ones make iPhone zoom in when you tap them). The photo viewer handles its own pinch-to-zoom.
const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=()=>{if(localStorage.getItem('bl.local'))return;const now=Date.now(),H=36e5,D=864e5,ds=t=>{const x=new Date(t);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 localStorage.setItem('bl.me','Mama Fox');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off'}));
 localStorage.setItem('bl.local',JSON.stringify({events:{f1:{cat:'feeding',type:'breastmilk',ml:70,at:now-H,by:'Mama Fox'}},growth:{},meta:{people:{names:['Mama Fox']},baby:{name:'Violetta',born:ds(now-50*D)},profile:{sex:'girl'}}}))};
for(const dark of [true,false]){const tag=dark?'[dark] ':'[light] ';
 const ctx=await b.newContext({...devices['iPhone 13'],colorScheme:dark?'dark':'light'});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed);await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(900);
 const vp=await p.$eval('meta[name=viewport]',e=>e.content);ok(/maximum-scale=1/.test(vp)&&/user-scalable=no/.test(vp),tag+'page can’t be pinch-zoomed: '+vp);
 ok(await p.evaluate(()=>getComputedStyle(document.body).touchAction)==='pan-x pan-y',tag+'touch on the page only scrolls (no zoom gestures)');
 const small=[];const scan=async where=>{const r=await p.$$eval('input:not([type=hidden]):not([type=file]),textarea,select',a=>a.filter(e=>e.offsetParent).map(e=>({id:e.id||e.className,fs:parseFloat(getComputedStyle(e).fontSize)})));r.filter(x=>x.fs<16).forEach(x=>small.push(where+': '+x.id+' '+x.fs+'px'))};
 const go=async v=>{await p.evaluate(v=>{const x=document.createElement('button');x.dataset.a='go';x.dataset.v=v;x.style.display='none';document.body.appendChild(x);x.click();x.remove()},v);await p.waitForTimeout(350)};
 for(const v of ['feeding','pump','diaper','custom','growth','who','settings','sos','profile','goals','moments'])await go(v),await scan(v);
 await go('settings');await p.click('[data-a="fbOpen"]');await p.waitForTimeout(250);await scan('feedback');await p.click('#sheet [data-a="fbClose"].btn');
 ok(!small.length,tag+'every text box is 16 px or more'+(small.length?': '+small.join(', '):''));
 // the page stays at normal size after a double tap
 await go('log');const z0=await p.evaluate(()=>visualViewport.scale);await p.tap('.dayhead h2').catch(()=>{});await p.tap('.dayhead h2').catch(()=>{});await p.waitForTimeout(400);
 ok(await p.evaluate(()=>visualViewport.scale)===z0&&z0===1,tag+'double tap doesn’t zoom (scale '+(await p.evaluate(()=>visualViewport.scale))+')');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await ctx.close()}
await b.close()})();
