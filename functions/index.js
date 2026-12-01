/* Goldfox partner notifications.
   When a new entry lands in families/<code>/events, every OTHER phone in that family that switched notifications on
   (families/<code>/devices/<id>, written by the app) gets a soft ping from Apple: "🍼 Mama Fox · Formula · 50 ml".
   - The phone that logged it is skipped (the entry carries its device id in `dev`; older entries fall back to the name).
   - 00:00–08:00 on each phone's own clock: the notification still shows, but silently.
   - Only fresh entries notify (not back-filled days or old copies), and edits/deletes never do.
   Also: feedbackPing — a new report in feedback/ pings the owner's phones (see fbPayload below).
   Secrets (set once by the deploy workflow): APNS_KEY (the .p8 key text), APNS_KEY_ID, APPLE_TEAM_ID. */
const http2 = require('http2');
const crypto = require('crypto');

const BUNDLE = 'com.honeybeebaby.app';
const SOUND = 'ping.caf';
const QUIET_FROM = 0, QUIET_TO = 8;               // 00:00–08:00, no sound
const FRESH_MS = 2 * 3600e3;                      // only entries for roughly "now" notify

let REGION = 'us-central1';
try { REGION = require('./region.json').region || REGION } catch (e) {}

/* ---------- pure helpers (tested in functions/test.js) ---------- */
function dur(min) { min = Math.max(0, Math.round(min)); const h = Math.floor(min / 60), m = min % 60; return h ? h + 'h' + (m ? ' ' + m + 'm' : '') : m + 'm' }
function describe(e) {
  const ml = e.ml ? ' · ' + Math.round(+e.ml) + ' ml' : '';
  switch (e.cat) {
    case 'feeding':
      if (e.type === 'breastfeed') { const t = ((+e.l || 0) + (+e.r || 0)) / 6e4; return ['🤱', 'Breastfeed' + (t ? ' · ' + dur(t) : '')] }
      return ['🍼', (e.type === 'formula' ? 'Formula' : e.type === 'breastmilk' ? 'Breastmilk' : 'Feeding') + ml];
    case 'diaper': return ['🧷', 'Diaper · ' + ({ wet: 'Pee', dirty: 'Poop', both: 'Pee + Poop' }[e.kind] || 'Changed')];
    case 'nap': return ['🌙', e.end ? 'Sleep · ' + dur((e.end - e.at) / 6e4) : 'Fell asleep'];
    case 'pump': return ['💛', 'Pumped' + (e.ml ? ' ' + Math.round(+e.ml) + ' ml' : '')];
    case 'custom': case 'hyg': case 'med': return ['⭐', String(e.label || 'Care') + (e.temp != null ? ' · ' + String(e.temp).replace('.', ',') + ' °C' : '')];
    case 'meal': return ['🥣', 'Meal · ' + (Array.isArray(e.foods) && e.foods.length ? e.foods.slice(0, 4).join(', ') : 'something new')];
    case 'photo': return ['📷', 'Added a photo'];
    case 'milestone': return ['🌟', String(e.label || 'A new milestone')];
    default: return ['🦊', 'New entry'];
  }
}
function hourIn(tz, now) {
  try { return +new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: tz || 'Asia/Singapore' }).format(now) }
  catch (e) { return +new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Singapore' }).format(now) }
}
const isQuiet = (tz, now) => { const h = hourIn(tz, now); return h >= QUIET_FROM && h < QUIET_TO };
function payload(e, quiet) {
  const [em, what] = describe(e);
  const aps = { alert: { title: em + ' ' + (e.by || 'Your partner'), body: what }, 'thread-id': 'goldfox-log' };
  if (quiet) aps['interruption-level'] = 'passive'; else aps.sound = SOUND;
  return { aps };
}
/* who gets it: notifications on, an Apple push address, and not the phone (or person) that logged it */
function recipients(devs, e) {
  return devs.filter(d => d.token && d.notify !== false && d.platform === 'ios' &&
    (e.dev ? d.id !== e.dev : (d.name || '') !== (e.by || '')));
}
const shouldNotify = (e, now) => !!e && e.cat && Math.abs(now - (e.at || 0)) <= FRESH_MS;

/* FBPING-A: the owner's phones get a ping when someone sends feedback ("💡 New idea" / first words of the text). */
const FB_KIND = { idea: ['💡', 'New idea'], bug: ['🐞', 'New bug report'], love: ['💛', 'New love note'] };
function fbPayload(f, quiet) {
  const [em, what] = FB_KIND[f && f.kind] || ['📝', 'New feedback'];
  let body = String((f && f.text) || '').replace(/\s+/g, ' ').trim();
  if (body.length > 120) body = body.slice(0, 117).trimEnd() + '…';
  const aps = { alert: { title: em + ' ' + what, body: body || (f && f.shot ? 'With a screenshot' : 'Open the Inbox to read it') }, 'thread-id': 'goldfox-feedback' };
  if (quiet) aps['interruption-level'] = 'passive'; else aps.sound = SOUND;
  return { aps };
}
/* owner phones: notifications on, an Apple push address, and signed in as one of the owners */
const ownerDevices = (devs, uids) => devs.filter(d => d.token && d.notify !== false && d.platform === 'ios' && d.uid && uids.includes(d.uid));

/* ---------- Apple push (token auth, HTTP/2) ---------- */
let jwtCache = null;
function apnsJwt(keyPem, keyId, teamId, now) {
  if (jwtCache && now - jwtCache.at < 40 * 60e3) return jwtCache.t;
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const head = b64({ alg: 'ES256', kid: keyId }), body = b64({ iss: teamId, iat: Math.floor(now / 1000) });
  const sig = crypto.sign('sha256', Buffer.from(head + '.' + body), { key: keyPem, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  jwtCache = { at: now, t: head + '.' + body + '.' + sig };
  return jwtCache.t;
}
function apnsSend(host, jwt, token, body, opts, kind) {
  // kind: undefined = a normal notification, 'liveactivity' = the lock-screen card, 'background' = a silent widget refresh
  const type = kind || 'alert';
  const topic = type === 'liveactivity' ? BUNDLE + '.push-type.liveactivity' : BUNDLE;
  const prio = type === 'background' ? '5' : type === 'liveactivity' ? '10' : (body.aps.sound ? '10' : '5');
  return new Promise(resolve => {
    const c = http2.connect('https://' + host, opts || {});
    c.on('error', err => resolve({ status: 0, err: String(err) }));
    const r = c.request({ ':method': 'POST', ':path': '/3/device/' + token, authorization: 'bearer ' + jwt,
      'apns-topic': topic, 'apns-push-type': type, 'apns-priority': prio, 'content-type': 'application/json' });
    let status = 0, data = '';
    r.on('response', h => { status = h[':status'] });
    r.on('data', d => { data += d });
    r.on('end', () => { c.close(); resolve({ status, data }) });
    r.on('error', err => { c.close(); resolve({ status: 0, err: String(err) }) });
    r.end(JSON.stringify(body));
  });
}

/* ---------- LIVE-B + WIDGET-B: both phones' lock-screen card and widgets follow every new entry ----------
   families/<code>/meta/now keeps the family's latest times (written only here). Each phone keeps its own card's
   labels and amounts in its devices/<id> doc (laHub), plus the card's push address (laToken) and, on iOS 17.2+,
   an address that can switch the card on (lsToken). */
const APPLE_EPOCH = 978307200;                        // iPhone counts dates in seconds from 1 Jan 2001
const apple = ms => ms / 1000 - APPLE_EPOCH;
const START_GAP = 8 * 3600e3;                         // switch a card on by itself at most once per 8 h per phone
const num = v => (typeof v === 'number' && isFinite(v) ? v : 0);
/* what an entry changes in meta/now (null = nothing to send) */
function nowPatch(before, after, now) {
  if (!after || !after.cat) return null;
  if (!before) {
    if (!shouldNotify(after, now)) return null;
    const at = num(after.at);
    switch (after.cat) {
      case 'feeding': return { patch: { feedAt: at }, kind: 'feed', start: true };
      case 'diaper': return { patch: { diaperAt: at }, kind: 'diaper' };
      case 'pump': return { patch: { pumpAt: at }, kind: 'pump' };
      case 'nap': return after.end ? { patch: { sleepStart: at, wakeAt: num(after.end) }, kind: 'sleep' } : { patch: { sleepStart: at }, kind: 'sleep', start: true };
      default: return null;
    }
  }
  if (after.cat === 'nap' && !before.end && after.end && Math.abs(now - num(after.end)) <= FRESH_MS)
    return { patch: { wakeAt: num(after.end) }, kind: 'sleep', woke: true };
  return null;
}
const mergeNow = (cur, patch) => { const o = Object.assign({}, cur || {}); for (const k in patch) o[k] = Math.max(num(o[k]), num(patch[k])); return o };
function flashText(e, p) {
  if (p.woke) return '✓ Woke up · slept ' + dur((num(e.end) - num(e.at)) / 6e4);
  return '✓ ' + (e.by || 'Logged') + ' · ' + describe(e)[1];
}
const STATIC = ['feedLbl', 'diaperLbl', 'pumpLbl', 'oneTap', 'lastFeed', 'lastDiaper', 'lastPump', 'feedMl', 'feedLbls', 'pumpMl', 'pumpLbls', 'pumpSide', 'feedType'];
/* the card for one phone: its own labels and amounts + the family's latest times + "✓ Mama Fox · Formula · 50 ml" */
function cardHub(la, nowDoc, flash, kind, now) {
  la = la || {}; nowDoc = nowDoc || {};
  const h = {};
  for (const k of STATIC) if (la[k] != null) h[k] = la[k];
  h.feedLbl = typeof h.feedLbl === 'string' ? h.feedLbl : 'Feed';
  h.diaperLbl = typeof h.diaperLbl === 'string' ? h.diaperLbl : 'Diaper';
  h.pumpLbl = typeof h.pumpLbl === 'string' ? h.pumpLbl : 'Pump';
  for (const k of ['feedAt', 'diaperAt', 'pumpAt']) { const v = Math.max(num(la[k]), num(nowDoc[k])); if (v) h[k] = apple(v) }
  const S = Math.max(num(la.sleepAt), num(nowDoc.sleepStart)), W = Math.max(num(la.wakeAt), num(nowDoc.wakeAt));
  const sleeping = S > W;
  if (sleeping) h.sleepAt = apple(S);
  if (W) h.wakeAt = apple(W);
  // this phone's next-nap window, while it's still ahead and nothing changed the sleep since
  if (!sleeping && num(la.napTo) > now && W <= num(la.at)) { h.napFrom = apple(num(la.napFrom)); h.napTo = apple(num(la.napTo)); h.napNow = now >= num(la.napFrom) }
  if (flash) { h.flash = flash; h.flashKind = kind }
  return h;
}
function livePayload(hub, now, start, baby) {
  const aps = { timestamp: Math.floor(now / 1000), event: start ? 'start' : 'update', 'content-state': { title: '', startedAt: apple(now), hub } };
  if (start) { aps['attributes-type'] = 'HoneyActivityAttributes'; aps.attributes = { kind: 'hub', babyName: baby || '' } }
  return { aps };
}
/* which phones get what: the card update (laToken), the card switched on (lsToken, B1) and the widget refresh (token) */
function livePlan(devs, e, p, now) {
  const others = devs.filter(d => d.platform === 'ios' && !(e.dev && d.id === e.dev && !p.woke));
  return {
    update: others.filter(d => d.laToken),
    start: p.start ? others.filter(d => !d.laToken && d.lsToken && d.laOn !== false && now - num(d.laStartAt) > START_GAP) : [],
    widgets: others.filter(d => d.token),
  };
}

/* CONTRACT-A: the first contraction after a quiet half hour pings the other phones (always with sound: labour can start at night) */
function contrStart(before, after, now) {
  before = before || {}; after = after || {};
  const fresh = Object.keys(after).filter(k => after[k] && after[k].at && !before[k] && !after[k].end && Math.abs(now - after[k].at) < 10 * 60e3);
  if (!fresh.length) return null;
  const c = after[fresh[0]];
  const earlier = Object.keys(after).some(k => k !== fresh[0] && after[k] && after[k].at && after[k].at < c.at && c.at - after[k].at < 30 * 60e3);
  return earlier ? null : c;
}
const contrPayload = c => ({ aps: { alert: { title: '⏱ ' + (c.by || 'Your partner'), body: 'Contractions started. Open Goldfox to time them together.' }, sound: SOUND, 'thread-id': 'goldfox-contr' } });

module.exports = { contrStart, contrPayload, describe, isQuiet, hourIn, payload, recipients, shouldNotify, fbPayload, ownerDevices, nowPatch, mergeNow, cardHub, livePayload, livePlan, flashText, apple, apnsJwt, apnsSend };

/* ---------- the Firebase trigger (only loaded when deployed) ---------- */
if (!process.env.GOLDFOX_TEST) {
  const { onDocumentCreated } = require('firebase-functions/v2/firestore');
  const { defineSecret } = require('firebase-functions/params');
  const admin = require('firebase-admin');
  admin.initializeApp();
  const APNS_KEY = defineSecret('APNS_KEY'), APNS_KEY_ID = defineSecret('APNS_KEY_ID'), APPLE_TEAM_ID = defineSecret('APPLE_TEAM_ID');
  exports.partnerPing = onDocumentCreated({ document: 'families/{fam}/events/{id}', region: REGION, secrets: [APNS_KEY, APNS_KEY_ID, APPLE_TEAM_ID], memory: '256MiB', maxInstances: 3 }, async ev => {
    const e = ev.data && ev.data.data(), now = Date.now();
    if (!shouldNotify(e, now)) return;
    const snap = await admin.firestore().collection('families/' + ev.params.fam + '/devices').get();
    const devs = recipients(snap.docs.map(d => Object.assign({ id: d.id }, d.data())), e);
    if (!devs.length) return;
    const jwt = apnsJwt(APNS_KEY.value(), APNS_KEY_ID.value().trim(), APPLE_TEAM_ID.value().trim(), now);
    await Promise.all(devs.map(async d => {
      const res = await apnsSend('api.push.apple.com', jwt, d.token, payload(e, isQuiet(d.tz, now)));
      if (res.status === 410 || /BadDeviceToken|Unregistered/.test(res.data || '')) await snap.docs.find(x => x.id === d.id).ref.update({ token: admin.firestore.FieldValue.delete() });
      else if (res.status !== 200) console.warn('apns', d.id, res.status, res.data || res.err);
    }));
  });

  /* LIVE-B + WIDGET-B: a new entry (or a sleep ending) updates the family's latest times, then every other iPhone's
     lock-screen card and widgets. About 3 small reads per entry. */
  const { onDocumentWritten } = require('firebase-functions/v2/firestore');
  exports.liveFollow = onDocumentWritten({ document: 'families/{fam}/events/{id}', region: REGION, secrets: [APNS_KEY, APNS_KEY_ID, APPLE_TEAM_ID], memory: '256MiB', maxInstances: 3 }, async ev => {
    const before = ev.data.before.exists ? ev.data.before.data() : null, after = ev.data.after.exists ? ev.data.after.data() : null, now = Date.now();
    const p = nowPatch(before, after, now);
    if (!p) return;
    const db = admin.firestore(), base = 'families/' + ev.params.fam;
    const nowRef = db.doc(base + '/meta/now');
    const nowDoc = await db.runTransaction(async t => { const s = await t.get(nowRef); const n = mergeNow(s.exists ? s.data() : {}, p.patch); n.at = now; t.set(nowRef, n); return n });
    const snap = await db.collection(base + '/devices').get();
    const devs = snap.docs.map(d => Object.assign({ id: d.id, ref: d.ref }, d.data()));
    const plan = livePlan(devs, after, p, now);
    if (!plan.update.length && !plan.start.length && !plan.widgets.length) return;
    const jwt = apnsJwt(APNS_KEY.value(), APNS_KEY_ID.value().trim(), APPLE_TEAM_ID.value().trim(), now);
    const flash = flashText(after, p);
    const gone = r => r.status === 410 || /BadDeviceToken|Unregistered|ExpiredToken/.test(r.data || '');
    await Promise.all([
      ...plan.update.map(async d => {
        const r = await apnsSend('api.push.apple.com', jwt, d.laToken, livePayload(cardHub(d.laHub, nowDoc, flash, p.kind, now), now, false), null, 'liveactivity');
        if (gone(r)) await d.ref.update({ laToken: admin.firestore.FieldValue.delete() }); else if (r.status !== 200) console.warn('live', d.id, r.status, r.data || r.err);
      }),
      ...plan.start.map(async d => {
        const r = await apnsSend('api.push.apple.com', jwt, d.lsToken, livePayload(cardHub(d.laHub, nowDoc, flash, p.kind, now), now, true, (d.laHub && d.laHub.baby) || ''), null, 'liveactivity');
        if (gone(r)) await d.ref.update({ lsToken: admin.firestore.FieldValue.delete() });
        else if (r.status === 200) await d.ref.update({ laStartAt: now }); else console.warn('live start', d.id, r.status, r.data || r.err);
      }),
      ...plan.widgets.map(async d => {
        const r = await apnsSend('api.push.apple.com', jwt, d.token, { aps: { 'content-available': 1 }, gf: { now: nowDoc } }, null, 'background');
        if (r.status !== 200 && !gone(r)) console.warn('widgets', d.id, r.status, r.data || r.err);
      }),
    ]);
  });

  exports.contrPing = onDocumentWritten({ document: 'families/{fam}/meta/pcontr', region: REGION, secrets: [APNS_KEY, APNS_KEY_ID, APPLE_TEAM_ID], memory: '256MiB', maxInstances: 2 }, async ev => {
    const now = Date.now(), c = contrStart(ev.data.before.exists ? ev.data.before.data() : null, ev.data.after.exists ? ev.data.after.data() : null, now);
    if (!c) return;
    const snap = await admin.firestore().collection('families/' + ev.params.fam + '/devices').get();
    const devs = snap.docs.map(d => Object.assign({ id: d.id }, d.data())).filter(d => d.token && d.notify !== false && d.platform === 'ios' && d.id !== c.dev);
    if (!devs.length) return;
    const jwt = apnsJwt(APNS_KEY.value(), APNS_KEY_ID.value().trim(), APPLE_TEAM_ID.value().trim(), now);
    await Promise.all(devs.map(d => apnsSend('api.push.apple.com', jwt, d.token, contrPayload(c))));
  });

  /* FBPING-A: new feedback → the owner's phones (listed by sign-in ID in admin/owners). One small search per report. */
  exports.feedbackPing = onDocumentCreated({ document: 'feedback/{id}', region: REGION, secrets: [APNS_KEY, APNS_KEY_ID, APPLE_TEAM_ID], memory: '256MiB', maxInstances: 2 }, async ev => {
    const f = ev.data && ev.data.data(), now = Date.now();
    if (!f) return;
    const db = admin.firestore();
    const own = await db.doc('admin/owners').get();
    const uids = ((own.exists && own.data().uids) || []).filter(u => typeof u === 'string' && u).slice(0, 30);
    if (!uids.length) return;
    const snap = await db.collectionGroup('devices').where('uid', 'in', uids).get();
    const devs = ownerDevices(snap.docs.map(d => Object.assign({ id: d.id, ref: d.ref }, d.data())), uids);
    if (!devs.length) return;
    const jwt = apnsJwt(APNS_KEY.value(), APNS_KEY_ID.value().trim(), APPLE_TEAM_ID.value().trim(), now);
    await Promise.all(devs.map(async d => {
      const res = await apnsSend('api.push.apple.com', jwt, d.token, fbPayload(f, isQuiet(d.tz, now)));
      if (res.status === 410 || /BadDeviceToken|Unregistered/.test(res.data || '')) await d.ref.update({ token: admin.firestore.FieldValue.delete() });
      else if (res.status !== 200) console.warn('apns feedback', d.id, res.status, res.data || res.err);
    }));
  });
}
