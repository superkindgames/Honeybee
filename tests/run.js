// Runs every check in tests/e2e against the app in a real (headless) browser.
// Each check prints lines starting with PASS or FAIL. Any FAIL, crash or time-out fails the whole run.
// Use:  cd tests && npm install && npx playwright install chromium && node run.js [name ...]
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const ROOT=path.join(__dirname,'..'),E2E=path.join(__dirname,'e2e'),PORT=8770,PAR=+(process.env.TEST_PARALLEL||3),LIMIT=360e3;
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.css':'text/css'};
fs.mkdirSync(path.join(__dirname,'sosm'),{recursive:true});   // screenshots the checks take (not saved in git)
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(r)});
server.listen(PORT,'127.0.0.1',async()=>{
  const want=process.argv.slice(2),files=fs.readdirSync(E2E).filter(f=>f.endsWith('.js')).sort().filter(f=>!want.length||want.includes(f.replace(/\.js$/,'')));
  const res=[];let next=0;
  const one=f=>new Promise(done=>{const t0=Date.now(),c=spawn(process.execPath,[path.join(E2E,f)],{cwd:E2E});let out='';
    c.stdout.on('data',d=>out+=d);c.stderr.on('data',d=>out+=d);const k=setTimeout(()=>{out+='\nTIMEOUT after '+LIMIT/1000+' s';c.kill('SIGKILL')},LIMIT);
    c.on('close',code=>{clearTimeout(k);const pass=(out.match(/^PASS/mg)||[]).length,fail=(out.match(/^FAIL/mg)||[]).length;
      const ok=code===0&&fail===0&&pass>0;res.push({f,ok,pass,fail,s:Math.round((Date.now()-t0)/1000),out});
      console.log((ok?'ok   ':'FAIL ')+f.padEnd(22)+' '+pass+' passed'+(fail?', '+fail+' failed':'')+(code&&!fail?' (crashed)':'')+'  '+Math.round((Date.now()-t0)/1000)+' s');
      if(!ok)console.log(out.split('\n').filter(l=>/^FAIL|Error|TIMEOUT/.test(l)).slice(0,8).map(l=>'     '+l.slice(0,220)).join('\n'));done()})});
  await Promise.all(Array.from({length:PAR},async()=>{while(next<files.length)await one(files[next++])}));
  server.close();const bad=res.filter(r=>!r.ok),checks=res.reduce((a,r)=>a+r.pass,0);
  console.log('\n'+(bad.length?'✗ '+bad.length+' of '+res.length+' test files failed':'✓ All '+res.length+' test files passed')+' ('+checks+' checks)');
  process.exit(bad.length?1:0);
});
