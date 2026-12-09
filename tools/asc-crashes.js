// Prints the latest TestFlight crash reports (sent from the TestFlight app) so they can be fixed.
// Runs in GitHub Actions with the App Store Connect key (secrets). Only crash details are printed:
// app version, iOS version, phone model, the error and the lines of code that crashed. No names, emails or comments.
const crypto = require('crypto');
const { ASC_KEY_ID, ASC_ISSUER_ID, ASC_PRIVATE_KEY } = process.env;
const BUNDLE = 'com.honeybeebaby.app';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: ASC_KEY_ID, typ: 'JWT' }), p = b64({ iss: ASC_ISSUER_ID, iat: now, exp: now + 900, aud: 'appstoreconnect-v1' });
  const sig = crypto.sign('sha256', Buffer.from(h + '.' + p), { key: ASC_PRIVATE_KEY, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return h + '.' + p + '.' + sig;
}
const T = token();
async function get(path) {
  const r = await fetch('https://api.appstoreconnect.apple.com' + path, { headers: { authorization: 'Bearer ' + T } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { console.log('API', r.status, path.split('?')[0], JSON.stringify(j.errors || j).slice(0, 300)); return null }
  return j;
}
const clean = s => String(s || '').split('\n').filter(l => !/@|Incident Identifier|CrashReporter Key|Beta Identifier|Anonymous UUID|Sleep\/Wake UUID|Process:.*\[\d+\]/i.test(l));
(async () => {
  const apps = await get('/v1/apps?filter[bundleId]=' + BUNDLE);
  const app = apps && apps.data && apps.data[0];
  if (!app) return console.log('App not found');
  // latest builds: finished processing? expired? ready for testers? (no names or emails)
  const builds = await get('/v1/builds?filter[app]=' + app.id + '&sort=-uploadedDate&limit=4&include=buildBetaDetail,preReleaseVersion');
  if (builds && builds.data) {
    const inc = {}; for (const x of builds.included || []) inc[x.type + x.id] = x.attributes || {};
    console.log('======== latest builds');
    for (const b of builds.data) {
      const a = b.attributes || {}, r = b.relationships || {};
      const bd = r.buildBetaDetail && r.buildBetaDetail.data ? inc['buildBetaDetails' + r.buildBetaDetail.data.id] || {} : {};
      const pv = r.preReleaseVersion && r.preReleaseVersion.data ? inc['preReleaseVersions' + r.preReleaseVersion.data.id] || {} : {};
      console.log('build ' + a.version + ' (version ' + (pv.version || '?') + ') uploaded ' + a.uploadedDate + ' · processing: ' + a.processingState +
        ' · expired: ' + a.expired + ' · encryption answered: ' + (a.usesNonExemptEncryption != null) + ' · min iOS ' + a.minOsVersion +
        ' · internal: ' + (bd.internalBuildState || '?') + ' · external: ' + (bd.externalBuildState || '?'));
    }
  }
  const subs = await get('/v1/apps/' + app.id + '/betaFeedbackCrashSubmissions?limit=8&sort=-createdDate');
  if (!subs || !subs.data || !subs.data.length) return console.log('No crash reports found.');
  for (const s of subs.data) {
    const a = s.attributes || {};
    console.log('\n======== crash ' + (a.createdDate || '') + ' · ' + (a.deviceModel || '') + ' · iOS ' + (a.osVersion || '') + ' · build ' + (a.appPlatform || '') + ' ' + ((s.relationships && s.relationships.build && s.relationships.build.data && s.relationships.build.data.id) ? '' : ''));
    const log = await get('/v1/betaFeedbackCrashSubmissions/' + s.id + '/crashLog');
    const text = log && log.data && log.data.attributes && log.data.attributes.logText;
    if (!text) { console.log('(no crash log attached)'); continue }
    const L = clean(text);
    // the header (versions, exception) and the crashed thread
    const head = L.slice(0, 60).filter(l => /Version|OS Version|Exception|Termination|Triggered by|Crashed Thread|Application Specific|Assertion|Fatal|Code Type|Hardware Model/i.test(l));
    console.log(head.join('\n'));
    let i = L.findIndex(l => /^Thread \d+ Crashed/.test(l));
    if (i < 0) i = L.findIndex(l => /Last Exception Backtrace/.test(l));
    if (i >= 0) console.log(L.slice(i, i + 40).join('\n'));
    else console.log(L.slice(0, 80).join('\n'));
  }
})();
