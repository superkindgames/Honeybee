// "fox" starts dark, lights up as the shine passes, ends white; measure the pixels of the word
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});await p.route(/gstatic|firebase/,r=>r.abort());
await p.addInitScript(()=>{localStorage.setItem('bl.me','Papa');localStorage.setItem('bl.local',JSON.stringify({events:{},meta:{people:{names:['Papa']},baby:{name:'Violetta',born:'2026-10-10'}}}))});
await p.goto('http://127.0.0.1:8770/index.html',{waitUntil:'domcontentloaded'});
const box=await p.$eval('#splash .slogo',e=>{const r=e.getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height}});
const fox={x:box.x+box.w*0.60,y:box.y+box.h*0.10,width:box.w*0.38,height:box.h*0.55};
const bright=async()=>{const buf=await p.screenshot({clip:fox});return buf};
const {PNG}=(()=>{try{return require('pngjs')}catch(e){return {}}})();
const shots=[];for(const t of [80,700,1500]){await p.waitForTimeout(t-(shots.length?[80,700,1500][shots.length-1]:0));shots.push(await p.screenshot({clip:fox}));
  await p.screenshot({path:__dirname+'/../shine-app-'+t+'.png',clip:{x:box.x-20,y:box.y-30,width:box.w+40,height:box.h+50}})}
// count near-white pixels via canvas in the page
const cnt=await p.evaluate(async bufs=>{const out=[];for(const b64 of bufs){const img=new Image();img.src='data:image/png;base64,'+b64;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d');x.drawImage(img,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let w=0;for(let i=0;i<d.length;i+=4)if(d[i]>235&&d[i+1]>235&&d[i+2]>225)w++;out.push(w)}return out},shots.map(s=>s.toString('base64')));
console.log('white pixels in "fox" at 0.08 s / 0.7 s / 1.5 s:',cnt.join(' / '));
ok(cnt[0]<cnt[2]*0.05,'starts dark');ok(cnt[2]>500,'ends white');ok(cnt[1]>cnt[0],'lighting up during the sweep');
await b.close()})();
