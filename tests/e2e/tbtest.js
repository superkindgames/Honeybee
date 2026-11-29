// Event log: the "Today" bar is one framed button with numbers, a soft shine, and opens Overview › Day
const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const src=fs.readFileSync(__dirname+'/histtest.js','utf8');const seedSrc=src.slice(src.indexOf('const seed=')+11,src.indexOf('};\nfor(const dark')+1);
for(const dark of [false,true]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:dark?'dark':'light'});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript('('+seedSrc+')()');await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(600);
 const tag=dark?'[dark] ':'[light] ';
 await p.click('#bar [data-v="log"]');await p.waitForTimeout(300);
 const r=await p.evaluate(()=>{const g=document.querySelector('.gmeters');if(!g)return null;const cs=getComputedStyle(g),sh=g.querySelector('.gsh');
   return {head:g.querySelector('.gmh').innerText.replace(/\s+/g,' '),vals:[...g.querySelectorAll('.gm b')].map(e=>e.textContent),h:Math.round(g.getBoundingClientRect().height),
     border:cs.borderTopWidth,anim:sh&&getComputedStyle(sh,'::after').animationName,wide:g.scrollWidth>g.clientWidth+1,label:g.getAttribute('aria-label')}});
 ok(r&&/TODAY/.test(r.head)&&/Overview/.test(r.head),tag+'framed button with “'+(r&&r.head)+'”');
 ok(r&&r.vals.length===4&&r.vals.every(v=>v.length)&&!r.wide,tag+'four pills with her totals: '+(r&&r.vals.join(' · ')));
 ok(r&&r.h>=90&&r.border!=='0px',tag+'bigger ('+(r&&r.h)+' px tall) with a frame');
 ok(r&&r.anim==='gsh',tag+'soft shine sweeps across');
 ok(r&&!/ of /.test(r.label),tag+'no “x of y” wording: '+(r&&r.label));
 await p.screenshot({path:__dirname+'/../tb-'+(dark?'d':'l')+'.png',clip:{x:0,y:0,width:390,height:420}});
 await p.click('.gmeters');await p.waitForTimeout(300);ok((await p.textContent('.cathead h1'))==='Overview'&&await p.$('.dwtabs .opt.on[data-v="0"]')!=null,tag+'tapping it opens Overview › Day');
 ok(!errs.length,tag+'no errors '+errs.join(' | '));await p.close()}
await b.close()})();
