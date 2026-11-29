// History panel: the ✕ is big, red and stays on screen while scrolling the list
const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const src=fs.readFileSync(__dirname+'/histtest.js','utf8');const seedSrc=src.slice(src.indexOf('const seed=')+11,src.indexOf('};\nfor(const dark')+1);
for(const dark of [true,false]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript('('+seedSrc+')()');await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(600);
 await p.evaluate(()=>{const n=document.getElementById('nudge');if(n)n.hidden=true});
 const tag=dark?'[dark] ':'[light] ';
 await p.click('#bar [data-v="baby"]');await p.waitForTimeout(200);await p.click('.hub .tile[data-k="goals"]');await p.waitForTimeout(250);
 if(!(await p.$('.dwtabs .opt.on[data-v="0"]'))){await p.click('.dwtabs [data-v="0"]');await p.waitForTimeout(200)}
 await p.click('.meter[data-v="milk"]');await p.waitForTimeout(300);await p.click('#sheet [data-a="histN"][data-v="30"]');await p.waitForTimeout(250);
 const x0=await p.$eval('#sheet .hx',e=>{const r=e.getBoundingClientRect();return {w:r.width,c:getComputedStyle(e).color}});ok(x0.w>=46,tag+'✕ is '+x0.w+' px, red ('+x0.c+')');
 await p.evaluate(()=>{const s=document.querySelector('#sheet .sheet.hist');s.scrollTop=s.scrollHeight});await p.waitForTimeout(250);
 const x1=await p.$eval('#sheet .hx',e=>{const r=e.getBoundingClientRect(),s=document.querySelector('#sheet .sheet.hist').getBoundingClientRect(),top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {inView:r.top>=s.top-1&&r.bottom<=s.bottom,hit:top===e||e.contains(top)}});
 ok(x1.inView&&x1.hit,tag+'scrolled to the bottom of 30 days: ✕ still on screen and tappable');
 await p.screenshot({path:__dirname+'/../hx-'+(dark?'d':'l')+'.png'});
 await p.click('#sheet .hx');await p.waitForTimeout(250);ok(await p.$('#sheet .sheet.hist')==null,tag+'✕ closes the panel');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
