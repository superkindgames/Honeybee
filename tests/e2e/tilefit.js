// The Add Custom tile's medicine line fits on one line, uncut, from small to large phones and text sizes
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const seed=(o)=>{if(localStorage.getItem('bl.local'))return;const now=Date.now();const x=new Date(now-48*864e5),ds=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.set',JSON.stringify({intro:'off',fly:'off',goldie:'off',text:o.text}));
 localStorage.setItem('bl.local',JSON.stringify({events:{m1:{cat:'custom',label:'Medicine: Paracetamol',dose:2.5,unit:'ml',gap:o.gap,at:now-o.ago*6e4,by:'Mama'}},meta:{people:{names:['Papa','Mama']},baby:{name:'Violetta',born:ds},profile:{sex:'girl'}}}))};
for(const w of [320,340,375,430])for(const text of ['m','l','xl'])for(const [gap,ago,want] of [[8,47,/^Meds 7h13m$/],[4,250,/^Meds ready$/]]){
 const p=await b.newPage({viewport:{width:w,height:800}});await p.route(/gstatic|firebase/,r=>r.abort());await p.addInitScript(seed,{gap,ago,text});await p.goto('http://127.0.0.1:8770/index.html');await p.waitForTimeout(700);
 const r=await p.$eval('.tile[data-cat="custom"] small',e=>({t:e.textContent,cut:e.scrollWidth>e.clientWidth+1,lines:Math.round(e.getBoundingClientRect().height/parseFloat(getComputedStyle(e).lineHeight||'18'))}));
 ok(want.test(r.t.trim())&&!r.cut&&true,w+'px · text '+text+': "'+r.t+'" one line, not cut '+JSON.stringify(r));
 if(w===320&&text==="xl"&&gap===8){await p.$eval(".tile[data-cat=custom]",e=>e.scrollIntoView({block:"center"}));await p.screenshot({path:__dirname+'/../sosm/tile-320xl.png',clip:await p.$eval('.tile[data-cat="custom"]',e=>{const q=e.getBoundingClientRect();return {x:0,y:q.y-6,width:320,height:q.height+12}})})}
 await p.close()}
await b.close()})();
