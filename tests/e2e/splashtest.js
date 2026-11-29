const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
const seed=(p,set)=>p.addInitScript(set=>{localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify(set));localStorage.setItem('bl.local',JSON.stringify({events:{},meta:{people:{names:['Papa']},baby:{name:'Violetta',born:'2026-10-10'}}}))},set);
for(const dark of [false,true]){
const ctx=await b.newContext({viewport:{width:390,height:844},colorScheme:dark?'dark':'light',recordVideo:{dir:__dirname+'/splvid-'+(dark?'d':'l'),size:{width:390,height:844}}});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/gstatic|firebase/,r=>r.abort());await seed(p,{fly:'off',goldie:'off'});
await p.addInitScript(()=>{window.__f=[];const f=()=>{const s=document.getElementById('splash');window.__f.push(s?getComputedStyle(s).backgroundColor+'|'+getComputedStyle(s).opacity:'none');if(window.__f.length<3)requestAnimationFrame(f)};requestAnimationFrame(f)});
const t0=Date.now();await p.goto('http://127.0.0.1:8770/index.html',{waitUntil:'domcontentloaded'});
await p.waitForTimeout(150);const first=await p.evaluate(()=>window.__f);
ok(first[0]==='rgb(245, 165, 36)|1','very first frame is solid gold ('+first[0]+')');
const lg=await p.$eval('#splash .slogo .lgi',e=>{const r=e.getBoundingClientRect();return{w:Math.round(r.width),t:Math.round(r.top),done:e.complete&&e.naturalWidth>0}});
ok(lg.done&&lg.w>200,'Goldfox logo is there at once '+JSON.stringify(lg));
await p.waitForSelector('#splash .irun',{timeout:3000});ok(true,'Goldie starts '+(Date.now()-t0)+' ms after opening');
const r=await p.$eval('#splash .irun',e=>{const r=e.getBoundingClientRect();return{l:Math.round(r.left),r:Math.round(r.right)}});ok(r.l===0&&r.r===390,'she spans the screen width so she leaves by its real edge '+JSON.stringify(r));
await p.waitForTimeout(1200);await p.screenshot({path:__dirname+'/spl-'+(dark?'d':'l')+'.png'});
const name=await p.$eval('header .bn',e=>e.textContent).catch(()=>'?');ok(/Violetta/.test(name),'under the splash the app already shows the baby name ('+name.slice(0,20)+')');
const cdp=await ctx.newCDPSession(p);await cdp.send('Performance.enable');const M=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
const a=await M();await p.waitForTimeout(800);const z=await M();console.log('   while she runs (0.8 s): cpu',Math.round((z.TaskDuration-a.TaskDuration)*1000),'ms, style recalcs',z.RecalcStyleCount-a.RecalcStyleCount,', layouts',z.LayoutCount-a.LayoutCount);
await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:4000});ok(true,'gold + logo gone together after '+(Date.now()-t0)+' ms');
ok(errs.length===0,'no errors '+errs.join(';'));
const p2=await ctx.newPage();await p2.route(/gstatic|firebase/,r=>r.abort());await seed(p2,{});await p2.goto('http://127.0.0.1:8770/index.html');await p2.waitForSelector('#splash .irun');await p2.waitForTimeout(300);
await p2.mouse.click(200,400);await p2.waitForTimeout(450);ok(!(await p2.$('#splash')),'tap skips it');
const p3=await ctx.newPage();await p3.route(/gstatic|firebase/,r=>r.abort());await seed(p3,{intro:'off'});await p3.goto('http://127.0.0.1:8770/index.html',{waitUntil:'domcontentloaded'});
ok(await p3.$eval('#splash',e=>getComputedStyle(e).display).catch(()=>'none')==='none','Opening animation off in Settings: no gold at all, even on the first frame');
const p4=await ctx.newPage();await p4.route(/gstatic|firebase/,r=>r.abort());await p4.route(/goldie-run/,r=>new Promise(()=>{}));await seed(p4,{});await p4.goto('http://127.0.0.1:8770/index.html',{waitUntil:'domcontentloaded'});await p4.waitForTimeout(3700);ok(!(await p4.$('#splash')),'if her picture is slow, the splash still clears after 3.2 s');
await ctx.close()}
await b.close()})();
