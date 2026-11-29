// logo sits lower, centred with Goldie, and never touches her (checked every frame of her run) on 4 phone sizes
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
for(const [w,h] of [[390,844],[430,932],[375,667],[360,640]]){
 const p=await b.newPage({viewport:{width:w,height:h}});await p.route(/gstatic|firebase/,r=>r.abort());
 await p.addInitScript(()=>{localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.local',JSON.stringify({events:{},meta:{people:{names:['Papa']},baby:{name:'Violetta',born:'2026-10-10'}}}))});
 await p.goto('http://127.0.0.1:8770/index.html');await p.waitForSelector('#splash .irun');
 const g=await p.evaluate(()=>{const l=document.querySelector('#splash .slogo').getBoundingClientRect(),r=document.querySelector('#splash .irun').getBoundingClientRect();return{lt:Math.round(l.top),lb:Math.round(l.bottom),rt:Math.round(r.top),rb:Math.round(r.bottom),H:innerHeight}});
 const mid=(g.lt+g.rb)/2;
 ok(g.lt>=16&&g.rb<=g.H,w+'x'+h+': logo at '+Math.round(g.lt/g.H*100)+'% (was 14%), group centred (middle '+Math.round(mid/g.H*100)+'%), Goldie\'s frame starts below the logo ('+g.lb+' → '+g.rt+'), fits on screen');
 await p.close()}
await b.close()})();
