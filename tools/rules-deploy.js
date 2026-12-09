// Installs the database rules (firestore.rules or firestore.rules.next) on Firebase, safely.
// It only installs when the rules that are live now match one of those two files (ignoring comments, spacing and the
// VILLAGE and INVITE blocks), so rules pasted by hand in the console are never overwritten by surprise. Otherwise it prints a notice
// and changes nothing; the owner then pastes the rules in the console.
// Run by .github/workflows/notifications-deploy.yml with GOOGLE_APPLICATION_CREDENTIALS set.
const fs = require('fs'), path = require('path');
const {GoogleAuth} = require(path.join(__dirname, '../functions/node_modules/google-auth-library'));
const P = process.env.PROJECT || 'honeybee-33b2d', API = 'https://firebaserules.googleapis.com/v1/';
const strip = s => s.replace(/\/\/ VILLAGE-START[\s\S]*?\/\/ VILLAGE-END/, '').replace(/\/\/ INVITE-START[\s\S]*?\/\/ INVITE-END/, '');   // blocks added by the app itself
const norm = s => s.replace(/\/\/[^\n]*/g, '').replace(/\s+/g, '');
const note = m => console.log('::notice::' + m);

(async () => {
  const auth = new GoogleAuth({scopes: ['https://www.googleapis.com/auth/cloud-platform']});
  const c = await auth.getClient();
  const call = async (method, url, data) => (await c.request({method, url: API + url, data})).data;
  const rel = await call('GET', 'projects/' + P + '/releases/cloud.firestore');
  const live = (((await call('GET', rel.rulesetName)).source || {}).files || []).map(f => f.content).join('\n');
  const files = ['firestore.rules', 'firestore.rules.next'].map(f => ({f, s: fs.readFileSync(path.join(__dirname, '..', f), 'utf8')}));
  if (files.some(x => norm(x.s) === norm(live))) return console.log('Database rules already up to date.');
  const hit = files.find(x => norm(strip(x.s)) === norm(strip(live)));
  if (!hit) return note('Database rules were not installed: the live rules differ from firestore.rules and firestore.rules.next, so they were left alone. Paste the new rules in the Firebase console.');
  const rs = await call('POST', 'projects/' + P + '/rulesets', {source: {files: [{name: 'firestore.rules', content: hit.s}]}});
  await call('PATCH', 'projects/' + P + '/releases/cloud.firestore', {release: {name: 'projects/' + P + '/releases/cloud.firestore', rulesetName: rs.name}});
  console.log('Database rules installed from ' + hit.f + ' (' + rs.name.split('/').pop() + ').');
})().catch(e => {
  note('Database rules were not installed (' + ((e.response && e.response.status) || '') + ' ' + String(e.message).slice(0, 200) + '). Paste them in the Firebase console.');
}).then(ttl);

// FAM-C: old invite codes are deleted by the database itself, soon after they end (time-to-live on invites.exp)
async function ttl() {
  try {
    const c = await new GoogleAuth({scopes: ['https://www.googleapis.com/auth/cloud-platform']}).getClient();
    const url = 'https://firestore.googleapis.com/v1/projects/' + P + '/databases/(default)/collectionGroups/invites/fields/exp';
    const f = (await c.request({method: 'GET', url})).data || {};
    if (f.ttlConfig && f.ttlConfig.state) return console.log('Invite clean-up already on (' + f.ttlConfig.state + ').');
    await c.request({method: 'PATCH', url: url + '?updateMask=ttlConfig', data: {ttlConfig: {}}});
    console.log('Invite clean-up switched on.');
  } catch (e) {
    note('Invite clean-up was not switched on (' + ((e.response && e.response.status) || '') + ' ' + String(e.message).slice(0, 200) + ').');
  }
}
