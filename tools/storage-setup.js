// Sets up Firebase file storage for the full-size family photos (PHOTOS-A, v329), safely.
// 1. checks the photo storage space (bucket) exists; if not, prints a notice with the one link the owner taps
// 2. lets the app download a photo's bytes so each phone can keep its own copy (CORS: read-only, GET)
// 3. installs storage.rules, but only over Firebase's starter rules or an older copy of ours (never over hand edits)
// Run by .github/workflows/notifications-deploy.yml with GOOGLE_APPLICATION_CREDENTIALS set.
// Until this has run, the app keeps saving full photos in the database (as before), so nothing breaks.
const fs = require('fs'), path = require('path');
const {GoogleAuth} = require(path.join(__dirname, '../functions/node_modules/google-auth-library'));
const P = process.env.PROJECT || 'honeybee-33b2d', B = process.env.BUCKET || P + '.firebasestorage.app';
const RULES = 'https://firebaserules.googleapis.com/v1/', GCS = 'https://storage.googleapis.com/storage/v1/b/';
const note = m => console.log('::notice::' + m);
const norm = s => s.replace(/\/\/[^\n]*/g, '').replace(/\s+/g, '');

(async () => {
  const c = await new GoogleAuth({scopes: ['https://www.googleapis.com/auth/cloud-platform']}).getClient();
  const call = async (method, url, data) => (await c.request({method, url, data})).data;
  const code = e => e && e.response && e.response.status;
  // 1. the bucket
  try { await call('GET', GCS + B + '?fields=name'); }
  catch (e) {
    if (code(e) === 404) return note('Photo file storage is not switched on yet, so photos keep going in the database for now. Owner: open https://console.firebase.google.com/project/' + P + '/storage and tap "Get started" (pick the same location as the database). The next deploy finishes the setup.');
    return note('Could not check photo file storage (' + code(e) + ' ' + String(e.message).slice(0, 160) + '). Photos keep going in the database for now.');
  }
  // 2. read-only downloads from the app (so each phone keeps one copy). Without this the app still shows photos.
  try {
    await call('PATCH', GCS + B + '?fields=cors', {cors: [{origin: ['*'], method: ['GET', 'HEAD'], responseHeader: ['Content-Type', 'Content-Length'], maxAgeSeconds: 3600}]});
    console.log('Photo downloads allowed for the app (CORS set on ' + B + ').');
  } catch (e) { note('Could not allow photo downloads (' + code(e) + '). Photos still show; phones just keep fewer copies.'); }
  // 3. the rules
  const ours = fs.readFileSync(path.join(__dirname, '..', 'storage.rules'), 'utf8');
  const relName = 'projects/' + P + '/releases/firebase.storage/' + B;
  let rel = null, live = '';
  try { rel = await call('GET', RULES + relName); live = (((await call('GET', RULES + rel.rulesetName)).source || {}).files || []).map(f => f.content).join('\n'); }
  catch (e) { if (code(e) !== 404) throw e; }
  if (rel && norm(live) === norm(ours)) return console.log('Photo storage rules already up to date.');
  const starter = !rel || (!/families/.test(live) && norm(live).length < 700);   // Firebase's own starter rules
  if (!starter) return note('Photo storage rules were not installed: the live rules were edited by hand. Paste storage.rules in the Firebase console (Storage, Rules).');
  const rs = await call('POST', RULES + 'projects/' + P + '/rulesets', {source: {files: [{name: 'storage.rules', content: ours}]}});
  if (rel) await call('PATCH', RULES + relName, {release: {name: relName, rulesetName: rs.name}});
  else await call('POST', RULES + 'projects/' + P + '/releases', {name: relName, rulesetName: rs.name});
  console.log('Photo storage rules installed (' + rs.name.split('/').pop() + ').');
})().catch(e => note('Photo storage setup did not finish (' + ((e.response && e.response.status) || '') + ' ' + String(e.message).slice(0, 200) + '). Photos keep going in the database until it does.'));
