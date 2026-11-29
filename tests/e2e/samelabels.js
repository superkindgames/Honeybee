// new dayLabel/clock must give exactly the same words as before, in several time zones and 12/24h settings
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let bad=0,n=0;
for(const tz of ['Asia/Singapore','Europe/London','America/New_York']){
 const ctx=await b.newContext({timezoneId:tz,locale:'en-SG'});const p=await ctx.newPage();await p.goto('about:blank');
 const r=await p.evaluate(()=>{const out=[];let mis=0,n=0;
  function dayStartMs(t){const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()}
  const oldL=ms=>{const d=new Date(ms),t=new Date();const y=new Date();y.setDate(t.getDate()-1);if(d.toDateString()===t.toDateString())return 'Today';if(d.toDateString()===y.toDateString())return 'Yesterday';return d.toLocaleDateString([], {weekday:'short',month:'short',day:'numeric'})};
  function newL(ms){const t0=dayStartMs(Date.now()),d0=dayStartMs(ms);if(d0===t0)return 'Today';if(d0===dayStartMs(t0-1))return 'Yesterday';if(!newL.f)newL.f=new Intl.DateTimeFormat([],{weekday:'short',month:'short',day:'numeric'});return newL.f.format(ms)}
  for(const c of ['auto','12','24']){const SET={clock:c};
   const oldC=ms=>new Date(ms).toLocaleTimeString([], Object.assign({hour:'numeric',minute:'2-digit'},SET.clock==='12'?{hour12:true}:SET.clock==='24'?{hourCycle:'h23'}:{}));
   const newC=ms=>{if(newC.k!==SET.clock){newC.k=SET.clock;newC.f=new Intl.DateTimeFormat([],Object.assign({hour:'numeric',minute:'2-digit'},SET.clock==='12'?{hour12:true}:SET.clock==='24'?{hourCycle:'h23'}:{}))}return newC.f.format(ms)};
   for(let i=0;i<3000;i++){const ms=Date.now()-i*37*6e4+(i%7)*1e3;n+=2;if(oldC(ms)!==newC(ms)){mis++;if(out.length<5)out.push(['clock',c,oldC(ms),newC(ms)])}if(oldL(ms)!==newL(ms)){mis++;if(out.length<5)out.push(['day',oldL(ms),newL(ms)])}}}
  return {mis,n,out}});
 console.log(tz,r.n,'checks,',r.mis,'different',JSON.stringify(r.out));bad+=r.mis;await ctx.close()}
console.log(bad?'FAIL':'PASS same words as before');await b.close()})();
