// Runs the app's liveCol() against a fake Firestore to check: history from cache, live window, deletes, weekly full check.
const fs=require('fs');
const src=fs.readFileSync(require('path').join(__dirname,'..','..','index.html'),'utf8');
const fn=src.slice(src.indexOf('function liveCol('),src.indexOf('async function startFirebase('));
const LS={};global.lsGet=k=>LS[k];global.lsSet=(k,v)=>{LS[k]=v};global.FAMILY='TEST';
eval(fn+';global.liveCol=liveCol');
const DAY=864e5,now=Date.now();
function mkDB(){
  const server=new Map(),cache=new Map();
  for(let i=0;i<30;i++){const v={at:now-i*DAY/2,cat:'diaper'};server.set('e'+i,v);cache.set('e'+i,v)}
  return{server,cache};
}
function fakeF(db,reads){
  const snap=(id,v)=>({id,data:()=>v,ref:{id},metadata:{hasPendingWrites:false}});
  let listener=null,lastIds=new Set();
  const F={
    query:(c,...a)=>({a}),orderBy:()=>({}),limit:n=>({limit:n}),where:(f,o,v)=>({where:v}),
    getDocsFromCache:async()=>({docs:[...db.cache].map(([id,v])=>snap(id,v))}),
    getDocsFromServer:async()=>{reads.n+=db.server.size;return{docs:[...db.server].sort((a,b)=>b[1].at-a[1].at).map(([id,v])=>snap(id,v))}},
    getDocFromCache:async r=>{const v=db.cache.get(r.id);if(!v)throw new Error('nf');return{id:r.id,exists:()=>true,data:()=>v,metadata:{hasPendingWrites:false}}},
    onSnapshot:(q,o,cb)=>{const from=q.a.find(x=>x.where!==undefined).where;
      listener=()=>{const cur=[...db.server].filter(([,v])=>v.at>=from);const ids=new Set(cur.map(([id])=>id));
        const ch=cur.map(([id,v])=>({type:lastIds.has(id)?'modified':'added',doc:snap(id,v)}));
        lastIds.forEach(id=>{if(!ids.has(id))ch.push({type:'removed',doc:snap(id,{})})});
        reads.n+=ch.filter(c=>c.type!=='removed').length;lastIds=ids;cb({docChanges:()=>ch,metadata:{fromCache:false}})};
      setTimeout(listener,5);return()=>{}},
    fire:()=>listener&&listener()
  };return F;
}
(async()=>{
  const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
  // 1) first run on a phone: full check once
  let db=mkDB(),reads={n:0},list=[];const F=fakeF(db,reads);
  let api=liveCol(F,{},2000,l=>{list=l},null,console.error,'ev');
  await new Promise(r=>setTimeout(r,40));
  ok(list.length===30,'first run shows all 30 entries ('+list.length+')');
  ok(reads.n<=30+7,'first run reads about the full list once ('+reads.n+' reads)');
  // 2) next open (within the week): only the 3-day window is read
  reads.n=0;const F2=fakeF(db,reads);api=liveCol(F2,{},2000,l=>{list=l},null,console.error,'ev');
  await new Promise(r=>setTimeout(r,40));
  ok(list.length===30,'later open still shows all 30 (history from the phone copy)');
  ok(reads.n<=7,'later open reads only recent entries ('+reads.n+' reads, was 30+)');
  // 3) partner adds an entry -> arrives live
  db.server.set('new1',{at:Date.now(),cat:'feeding'});F2.fire();await new Promise(r=>setTimeout(r,10));
  ok(list.some(x=>x.id==='new1')&&list[0].id==='new1','new entry from another phone appears at the top');
  // 4) partner deletes a recent entry -> disappears
  db.server.delete('e1');db.cache.delete('e1');F2.fire();await new Promise(r=>setTimeout(r,20));
  ok(!list.some(x=>x.id==='e1'),'recent entry deleted on another phone disappears');
  // 5) my own edit / delete of an OLD entry shows immediately
  api.merge('e20',{kind:'dirty'});ok(list.find(x=>x.id==='e20').kind==='dirty','my edit of an old entry shows straight away');
  api.drop('e25');ok(!list.some(x=>x.id==='e25'),'my delete of an old entry shows straight away');
  // 6) weekly check catches an old entry deleted on another phone
  db.server.delete('e22');db.cache.delete('e22');LS['bl.full.ev.TEST']=String(Date.now()-8*DAY);
  const F3=fakeF(db,reads);liveCol(F3,{},2000,l=>{list=l},null,console.error,'ev');await new Promise(r=>setTimeout(r,40));
  ok(!list.some(x=>x.id==='e22'),'weekly check removes old entries deleted elsewhere');
})();
