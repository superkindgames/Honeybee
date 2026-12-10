/* Goldfox partner notifications.
   When a new entry lands in families/<code>/events, every OTHER phone in that family that switched notifications on
   (families/<code>/devices/<id>, written by the app) gets a soft ping: "Mama Fox · Formula · 50 ml".
   iPhones through Apple's push service, Android phones through Firebase Cloud Messaging (ANDPUSH).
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
      if (e.type === 'breastfeed') { const t = ((+e.l || 0) + (+e.r || 0)) / 6e4; return ['', 'Breastfeed' + (t ? ' · ' + dur(t) : '')] }
      return ['', (e.type === 'formula' ? 'Formula' : e.type === 'breastmilk' ? 'Breastmilk' : 'Feeding') + ml];
    case 'diaper': return ['', 'Diaper · ' + ({ wet: 'Pee', dirty: 'Poop', both: 'Pee + Poop' }[e.kind] || 'Changed')];
    case 'nap': return ['', e.end ? 'Sleep · ' + dur((e.end - e.at) / 6e4) : 'Fell asleep'];
    case 'pump': return ['', 'Pumped' + (e.ml ? ' ' + Math.round(+e.ml) + ' ml' : '')];
    case 'custom': case 'hyg': case 'med': return ['', String(e.label || 'Care') + (e.temp != null ? ' · ' + String(e.temp).replace('.', ',') + ' °C' : '')];
    case 'meal': return ['', 'Meal · ' + (Array.isArray(e.foods) && e.foods.length ? e.foods.slice(0, 4).join(', ') : 'something new')];
    case 'photo': return ['', 'Added a photo'];
    case 'milestone': return ['', String(e.label || 'A new milestone')];
    default: return ['', 'New entry'];
  }
}
function hourIn(tz, now) {
  try { return +new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: tz || 'Asia/Singapore' }).format(now) }
  catch (e) { return +new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Singapore' }).format(now) }
}
const isQuiet = (tz, now) => { const h = hourIn(tz, now); return h >= QUIET_FROM && h < QUIET_TO };
function payload(e, quiet) {
  const [, what] = describe(e);
  const aps = { alert: { title: e.by || 'Your partner', body: what }, 'thread-id': 'goldfox-log' };
  if (quiet) aps['interruption-level'] = 'passive'; else aps.sound = SOUND;
  return { aps };
}
/* ANDPUSH: iPhones get Apple's push, Android phones Firebase Cloud Messaging (FCM) */
const pushable = d => d.platform === 'ios' || d.platform === 'android';
/* who gets it: notifications on, a push address, and not the phone (or person) that logged it */
function recipients(devs, e) {
  return devs.filter(d => d.token && d.notify !== false && pushable(d) &&
    (e.dev ? d.id !== e.dev : (d.name || '') !== (e.by || '')));
}
const shouldNotify = (e, now) => !!e && e.cat && Math.abs(now - (e.at || 0)) <= FRESH_MS;

/* FBPING-A: the owner's phones get a ping when someone sends feedback ("New idea" / first words of the text). */
const FB_KIND = { idea: ['', 'New idea'], bug: ['', 'New bug report'], love: ['', 'New love note'] };
function fbPayload(f, quiet) {
  const [, what] = FB_KIND[f && f.kind] || ['', 'New feedback'];
  let body = String((f && f.text) || '').replace(/\s+/g, ' ').trim();
  if (body.length > 120) body = body.slice(0, 117).trimEnd() + '…';
  const aps = { alert: { title: what, body: body || (f && f.shot ? 'With a screenshot' : 'Open the Inbox to read it') }, 'thread-id': 'goldfox-feedback' };
  if (quiet) aps['interruption-level'] = 'passive'; else aps.sound = SOUND;
  return { aps };
}
/* owner phones: notifications on, an Apple push address, and signed in as one of the owners */
const ownerDevices = (devs, uids) => devs.filter(d => d.token && d.notify !== false && pushable(d) && d.uid && uids.includes(d.uid));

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

/* ---------- ANDPUSH: the same pushes for Android (Firebase Cloud Messaging), made from the Apple ones ----------
   A notification keeps its title and words; quiet hours use the silent "Family updates at night" group.
   A quiet refresh ('background') carries the family's latest times for the lock-screen card and widgets. */
function fcmMessage(token, body, kind) {
  if (kind === 'background') return { token, data: { gf: JSON.stringify(body.gf || {}) }, android: { priority: 'high', ttl: 6 * 3600e3 } };
  const a = (body && body.aps) || {}, al = a.alert || {}, quiet = !a.sound;
  const n = { channelId: quiet ? 'goldfox-quiet' : 'goldfox-ping', icon: 'ic_stat_paw', color: '#F5A524' };
  if (a['thread-id'] === 'goldfox-contr') n.tag = 'goldfox-contr';   // one "contractions started" at a time
  return { token, notification: { title: String(al.title || 'Goldfox'), body: String(al.body || '') }, android: { priority: quiet ? 'normal' : 'high', notification: n } };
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
/* LIVE-FIX: a change the steps above can't follow (an entry deleted or its time moved, a sleep ended more than 2 h late,
   an entry filled in afterwards) re-reads the latest entries and corrects every phone. fx<kind> = when it was corrected:
   a phone's own older copy of that time (la.at / the widgets' hubAt) no longer wins over it. */
const FIXF = { feeding: 'feedAt', diaper: 'diaperAt', pump: 'pumpAt' };
const FXK = { feeding: 'fxFeed', diaper: 'fxDiaper', pump: 'fxPump', nap: 'fxSleep' };
/* which kinds need correcting (null = nothing): only recent entries, or a sleep that was still running (any age) */
function fixCats(before, after, now) {
  if (nowPatch(before, after, now)) return null;
  if (before && after && before.cat === after.cat && num(before.at) === num(after.at) && num(before.end) === num(after.end)) return null;
  const counts = e => !!e && !!FXK[e.cat] && ((e.cat === 'nap' && !e.end) || [e.at, e.end].some(t => num(t) && Math.abs(now - num(t)) <= 864e5));
  const c = [];
  for (const e of [before, after]) if (counts(e) && c.indexOf(e.cat) < 0) c.push(e.cat);
  return c.length ? c : null;
}
/* the family's real latest times for those kinds, from the newest entries (0 = none) */
function latestNow(events, cats) {
  const ev = events.filter(e => e && e.cat).sort((a, b) => num(b.at) - num(a.at)), first = f => ev.find(f), o = {};
  for (const c of cats) {
    if (c === 'nap') { const n = first(e => e.cat === 'nap'), d = first(e => e.cat === 'nap' && e.end); o.sleepStart = n ? num(n.at) : 0; o.wakeAt = d ? num(d.end) : 0 }
    else { const e = first(x => x.cat === c); o[FIXF[c]] = e ? num(e.at) : 0 }
  }
  return o;
}
const applyFix = (cur, vals, cats, now) => { const o = Object.assign({}, cur || {}, vals); for (const c of cats) o[FXK[c]] = now; o.at = now; return o };
function flashText(e, p) {
  if (p.woke) return '✓ Woke up · slept ' + dur((num(e.end) - num(e.at)) / 6e4);
  return '✓ ' + (e.by || 'Logged') + ' · ' + describe(e)[1];
}
const STATIC = ['feedLbl', 'diaperLbl', 'pumpLbl', 'oneTap', 'lastFeed', 'lastDiaper', 'lastPump', 'feedMl', 'feedLbls', 'pumpMl', 'pumpLbls', 'pumpSide', 'feedType', 'formulaMl', 'bmMl', 'formulaLbl', 'bmLbl', 'bfNext'];
/* the card for one phone: its own labels and amounts + the family's latest times + "✓ Mama Fox · Formula · 50 ml" */
function cardHub(la, nowDoc, flash, kind, now) {
  la = la || {}; nowDoc = nowDoc || {};
  const h = {};
  for (const k of STATIC) if (la[k] != null) h[k] = la[k];
  h.feedLbl = typeof h.feedLbl === 'string' ? h.feedLbl : 'Feed';
  h.diaperLbl = typeof h.diaperLbl === 'string' ? h.diaperLbl : 'Diaper';
  h.pumpLbl = typeof h.pumpLbl === 'string' ? h.pumpLbl : 'Pump';
  const fixed = k => num(nowDoc[k]) > num(la.at);   // LIVE-FIX: corrected after this phone last saved its card
  for (const c in FIXF) { const k = FIXF[c], v = fixed(FXK[c]) ? num(nowDoc[k]) : Math.max(num(la[k]), num(nowDoc[k])); if (v) h[k] = apple(v) }
  const fs = fixed('fxSleep');
  const S = fs ? num(nowDoc.sleepStart) : Math.max(num(la.sleepAt), num(nowDoc.sleepStart)), W = fs ? num(nowDoc.wakeAt) : Math.max(num(la.wakeAt), num(nowDoc.wakeAt));
  const sleeping = S > W;
  if (sleeping) h.sleepAt = apple(S);
  if (W) h.wakeAt = apple(W);
  // this phone's next-nap window, while it's still ahead and nothing changed the sleep since
  if (!sleeping && !(fs && W !== num(la.wakeAt)) && num(la.napTo) > now && W <= num(la.at)) { h.napFrom = apple(num(la.napFrom)); h.napTo = apple(num(la.napTo)); h.napNow = now >= num(la.napFrom) }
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
  const others = devs.filter(d => pushable(d) && !(e && e.dev && d.id === e.dev && !p.woke && !p.fix)), ios = others.filter(d => d.platform === 'ios');
  return {
    update: ios.filter(d => d.laToken),
    start: p.start ? ios.filter(d => !d.laToken && d.lsToken && d.laOn !== false && now - num(d.laStartAt) > START_GAP) : [],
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


/* PNOTE-A: gentle period heads-ups for the partner. She switches them on in her Period calendar
   (meta/mperiod._hu = {v:'pre'|'all'|'off', by: her name, dev: her phone, tz}). Her logged days stay in meta/mperiod.
   - 'pre': about a week, 3 days and 1 day before the next expected period
   - 'all': also day 1 (once she logs it), day 2, and when it ends (only after we said it started)
   At most one a day, 09:00–20:00 on her clock, never about a late or missed period. Titles say what's happening;
   the line under it alternates an action idea and kind words (MIX-A), and rotates so it rarely repeats. */
const PN_HOURS = [9, 20];
const pnMs = k => Date.parse(k + 'T12:00:00Z'), pnDiff = (a, b) => Math.round((pnMs(b) - pnMs(a)) / 864e5);
const pnDay = ms => new Date(ms).toISOString().slice(0, 10);
function dayIn(tz, now) {
  try { return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: tz || 'Asia/Singapore' }).format(now) }
  catch (e) { return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Singapore' }).format(now) }
}
/* the same reading of her days as the app's period card (pdInfo) */
function pnInfo(D, today) {
  const days = Object.keys(D || {}).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && D[k] && typeof D[k] === 'object' && pnDiff(k, today) >= 0).sort(), per = [];
  days.forEach(k => { const l = per[per.length - 1]; if (l && pnDiff(l[l.length - 1], k) <= 2) l.push(k); else per.push([k]) });
  if (!per.length) return null;
  const starts = per.map(x => x[0]), gaps = [];
  for (let i = 1; i < starts.length; i++) { const g = pnDiff(starts[i - 1], starts[i]); if (g >= 15 && g <= 60) gaps.push(g) }
  const G = gaps.slice(-6), cyc = G.length ? Math.round(G.reduce((a, b) => a + b, 0) / G.length) : 28;
  const last = per[per.length - 1], lastStart = last[0], lastDay = last[last.length - 1];
  const on = pnDiff(lastDay, today) <= 1;
  return { on, lastStart, lastDay, len: pnDiff(lastStart, lastDay) + 1, day: pnDiff(lastStart, today) + 1, next: pnDay(pnMs(lastStart) + cyc * 864e5) };
}
/* which heads-up today (or null). st = what was already sent: {last, s1, s2, se, pw, pf, pd} */
function pnTier(I, hu, st, today) {
  st = st || {};
  if (!I || !hu || hu === 'off' || st.last === today) return null;
  if (I.on) {
    if (hu !== 'all') return null;
    if (I.day <= 2 && st.s1 !== I.lastStart) return '1';
    if (I.day === 2 && st.s2 !== I.lastStart) return '2';
    return null;
  }
  const gone = pnDiff(I.lastDay, today);
  if (hu === 'all' && st.s1 === I.lastStart && st.se !== I.lastStart && gone >= 2 && gone <= 4) return 'e';
  const n = pnDiff(today, I.next), t = { 7: 'w', 3: 'f', 1: 'd' }[n];
  return t && st['p' + t] !== I.next ? t : null;
}
function pnMark(st, tier, I, today) {
  const o = Object.assign({}, st || {}, { last: today, n: ((st && st.n) || 0) + 1 });
  if (tier === '1') o.s1 = I.lastStart; else if (tier === '2') o.s2 = I.lastStart; else if (tier === 'e') o.se = I.lastStart; else o['p' + tier] = I.next;
  return o;
}
const PN_NICE = k => new Date(pnMs(k)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
function pnText(tier, name, n, I) {
  const N = String(name || '').trim().slice(0, 30), P = N ? N + '’s period' : 'Her period';
  const T = {
    w: [P + ' due in 7 days', P + ' due in about a week', 'About a week until ' + (N ? N + '’s' : 'her') + ' period'],
    f: [P + ' due in 3 days', P + ' in about 3 days', '3 days until ' + (N ? N + '’s' : 'her') + ' period'],
    d: [P + ' due tomorrow', P + ' may start tomorrow', 'Heads-up: ' + (N ? N + '’s' : 'her') + ' period tomorrow'],
    1: [P + ' started', 'Day 1 for ' + (N || 'her'), P + ' began today'],
    2: [P + ': day 2', 'Day 2 for ' + (N || 'her'), (N ? N + '’s' : 'She’s') + ' on day 2'],
    e: [P + ' is over', P + ' has ended', 'All done for this cycle'] };
  const A = {
    w: ['Nothing to do yet. Just good to know.', 'A good week to keep evenings light.', 'Maybe plan something fun this weekend?'],
    f: ['A quiet evening could be nice.', 'Maybe take the first night feed?', 'Her favourite snack could be a kind touch.', 'Maybe keep weekend plans flexible.', 'Bath time on you tonight?'],
    d: ['Ask if she needs anything from the shop.', 'A hot water bottle might be handy.', 'Maybe take the morning with the baby?', 'Maybe pick up her favourite treat?'],
    1: ['Ask what would help most today.', 'A warm drink or a quiet hour may help.', 'Dinner on you tonight?', 'Maybe take the night feed tonight?'],
    2: ['Some extra rest could help her.', 'Maybe take the baby for a while?', 'Her favourite takeaway, maybe?', 'A warm drink may be welcome.'],
    e: [I && I.next ? 'Next one due around ' + PN_NICE(pnDay(pnMs(I.lastStart) + Math.max(15, pnDiff(I.lastStart, I.next)) * 864e5)) + '.' : 'Thanks for being there.', 'Nice time for a date night?'] };
  const K = {
    w: ['Small gestures can mean a lot.', 'A kind word goes a long way.', 'Thanks for looking out for her.'],
    f: ['A little extra patience can help.', 'Small gestures can mean a lot.', 'A hug might be welcome.'],
    d: ['A little extra care goes far.', 'Thanks for being so thoughtful.', 'A kind word goes a long way.'],
    1: ['A hug might be welcome.', 'Being there is often enough.', 'Let her know you’ve got her back.'],
    2: ['Being there is often enough.', 'Your care really shows.', 'Small gestures can mean a lot.'],
    e: ['Thanks for being there.', 'You’re a great team.', 'Your support made a difference.'] };
  n = Math.max(0, n | 0);
  const titles = T[tier], title = tier === '1' && I && I.day === 2 ? titles[0] : titles[n % titles.length];
  const L = n % 2 === 0 ? A[tier] : K[tier];
  return { title, body: L[Math.floor(n / 2) % L.length] };
}
const pnPayload = m => ({ aps: { alert: { title: m.title, body: m.body }, sound: SOUND, 'thread-id': 'goldfox-pnote' } });
/* the partner's phones: not hers, with an Apple push address; muted with pnote:false (or all pings off, unless pnote:true) */
const pnRecipients = (devs, hu) => devs.filter(d => d.token && pushable(d) && d.id !== hu.dev && !(hu.by && d.name === hu.by) &&
  (d.pnote === true || (d.pnote !== false && d.notify !== false)));
const pnAwake = (tz, now) => { const h = hourIn(tz, now); return h >= PN_HOURS[0] && h < PN_HOURS[1] };

module.exports = { contrStart, pnInfo, pnTier, pnMark, pnText, pnPayload, pnRecipients, pnAwake, dayIn, contrPayload, describe, isQuiet, hourIn, payload, recipients, shouldNotify, fbPayload, ownerDevices, nowPatch, mergeNow, fixCats, latestNow, applyFix, cardHub, livePayload, livePlan, flashText, apple, apnsJwt, apnsSend, fcmMessage, pushable };

/* ---------- the Firebase trigger (only loaded when deployed) ---------- */
if (!process.env.GOLDFOX_TEST) {
  const { onDocumentCreated } = require('firebase-functions/v2/firestore');
  const { defineSecret } = require('firebase-functions/params');
  const admin = require('firebase-admin');
  admin.initializeApp();
  const APNS_KEY = defineSecret('APNS_KEY'), APNS_KEY_ID = defineSecret('APNS_KEY_ID'), APPLE_TEAM_ID = defineSecret('APPLE_TEAM_ID');
  /* one push to one phone: Apple's for iPhones, Firebase's for Android. Same answers as apnsSend (410 = address gone). */
  async function pushTo(jwt, d, token, body, kind) {
    if (d.platform !== 'android') return apnsSend('api.push.apple.com', jwt, token, body, null, kind);
    try { await admin.messaging().send(fcmMessage(token, body, kind)); return { status: 200 } }
    catch (e) { const code = (e && e.code) || ''; return /registration-token-not-registered|invalid-registration-token/.test(code) ? { status: 410, data: code } : { status: 0, err: code || String(e) } }
  }
  exports.partnerPing = onDocumentCreated({ document: 'families/{fam}/events/{id}', region: REGION, secrets: [APNS_KEY, APNS_KEY_ID, APPLE_TEAM_ID], memory: '256MiB', maxInstances: 3 }, async ev => {
    const e = ev.data && ev.data.data(), now = Date.now();
    if (!shouldNotify(e, now)) return;
    const snap = await admin.firestore().collection('families/' + ev.params.fam + '/devices').get();
    const devs = recipients(snap.docs.map(d => Object.assign({ id: d.id }, d.data())), e);
    if (!devs.length) return;
    const jwt = apnsJwt(APNS_KEY.value(), APNS_KEY_ID.value().trim(), APPLE_TEAM_ID.value().trim(), now);
    await Promise.all(devs.map(async d => {
      const res = await pushTo(jwt, d, d.token, payload(e, isQuiet(d.tz, now)));
      if (res.status === 410 || /BadDeviceToken|Unregistered/.test(res.data || '')) await snap.docs.find(x => x.id === d.id).ref.update({ token: admin.firestore.FieldValue.delete() });
      else if (res.status !== 200) console.warn('apns', d.id, res.status, res.data || res.err);
    }));
  });

  /* LIVE-B + WIDGET-B: a new entry (or a sleep ending) updates the family's latest times, then every other iPhone's
     lock-screen card and widgets. About 3 small reads per entry. */
  const { onDocumentWritten } = require('firebase-functions/v2/firestore');
  exports.liveFollow = onDocumentWritten({ document: 'families/{fam}/events/{id}', region: REGION, secrets: [APNS_KEY, APNS_KEY_ID, APPLE_TEAM_ID], memory: '256MiB', maxInstances: 3 }, async ev => {
    const before = ev.data.before.exists ? ev.data.before.data() : null, after = ev.data.after.exists ? ev.data.after.data() : null, now = Date.now();
    let p = nowPatch(before, after, now), cats = null;
    if (!p) { cats = fixCats(before, after, now); if (!cats) return; p = { kind: null, fix: true } }
    const db = admin.firestore(), base = 'families/' + ev.params.fam;
    const nowRef = db.doc(base + '/meta/now');
    let vals = null;
    if (cats) { const q = await db.collection(base + '/events').orderBy('at', 'desc').limit(60).get(); vals = latestNow(q.docs.map(d => d.data()), cats) }
    const nowDoc = await db.runTransaction(async t => { const s = await t.get(nowRef), cur = s.exists ? s.data() : {};
      const n = cats ? applyFix(cur, vals, cats, now) : mergeNow(cur, p.patch); n.at = now; t.set(nowRef, n); return n });
    const snap = await db.collection(base + '/devices').get();
    const devs = snap.docs.map(d => Object.assign({ id: d.id, ref: d.ref }, d.data()));
    const plan = livePlan(devs, after, p, now);
    if (!plan.update.length && !plan.start.length && !plan.widgets.length) return;
    const jwt = apnsJwt(APNS_KEY.value(), APNS_KEY_ID.value().trim(), APPLE_TEAM_ID.value().trim(), now);
    const flash = p.fix ? null : flashText(after, p);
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
        const r = await pushTo(jwt, d, d.token, d.platform === 'android' ? { gf: { now: nowDoc, flash: flash || '', kind: p.kind || '' } } : { aps: { 'content-available': 1 }, gf: { now: nowDoc } }, 'background');
        if (r.status !== 200 && !gone(r)) console.warn('widgets', d.id, r.status, r.data || r.err);
      }),
    ]);
  });

  exports.contrPing = onDocumentWritten({ document: 'families/{fam}/meta/pcontr', region: REGION, secrets: [APNS_KEY, APNS_KEY_ID, APPLE_TEAM_ID], memory: '256MiB', maxInstances: 2 }, async ev => {
    const now = Date.now(), c = contrStart(ev.data.before.exists ? ev.data.before.data() : null, ev.data.after.exists ? ev.data.after.data() : null, now);
    if (!c) return;
    const snap = await admin.firestore().collection('families/' + ev.params.fam + '/devices').get();
    const devs = snap.docs.map(d => Object.assign({ id: d.id }, d.data())).filter(d => d.token && d.notify !== false && pushable(d) && d.id !== c.dev);
    if (!devs.length) return;
    const jwt = apnsJwt(APNS_KEY.value(), APNS_KEY_ID.value().trim(), APPLE_TEAM_ID.value().trim(), now);
    await Promise.all(devs.map(d => pushTo(jwt, d, d.token, contrPayload(c))));
  });


  /* PNOTE-A: keep a small index of families with heads-ups on (pnote/<family>, server-only), and send day 1 straight away */
  const { onSchedule } = require('firebase-functions/v2/scheduler');
  async function pnSend(db, fam, hu, st, D, now) {
    const today = dayIn(hu.tz, now), I = pnInfo(D, today), tier = pnTier(I, hu.v, st, today);
    if (!tier || !pnAwake(hu.tz, now)) return null;
    const snap = await db.collection('families/' + fam + '/devices').get();
    const devs = pnRecipients(snap.docs.map(d => Object.assign({ id: d.id, ref: d.ref }, d.data())), hu);
    const next = pnMark(st, tier, I, today);
    await db.doc('pnote/' + fam).set({ st: next }, { merge: true });   // marked first: never twice, even if a send fails
    if (!devs.length) return tier;
    const m = pnText(tier, hu.by, (st && st.n) || 0, I);
    const jwt = apnsJwt(APNS_KEY.value(), APNS_KEY_ID.value().trim(), APPLE_TEAM_ID.value().trim(), now);
    await Promise.all(devs.map(async d => {
      const r = await pushTo(jwt, d, d.token, pnPayload(m));
      if (r.status === 410 || /BadDeviceToken|Unregistered/.test(r.data || '')) await d.ref.update({ token: admin.firestore.FieldValue.delete() });
      else if (r.status !== 200) console.warn('apns pnote', d.id, r.status, r.data || r.err);
    }));
    return tier;
  }
  exports.pnoteSync = onDocumentWritten({ document: 'families/{fam}/meta/mperiod', region: REGION, secrets: [APNS_KEY, APNS_KEY_ID, APPLE_TEAM_ID], memory: '256MiB', maxInstances: 2 }, async ev => {
    const db = admin.firestore(), fam = ev.params.fam, ref = db.doc('pnote/' + fam);
    const D = ev.data.after.exists ? ev.data.after.data() : null, hu = D && D._hu;
    if (!hu || !hu.v || hu.v === 'off') { const s = await ref.get(); if (s.exists) await ref.delete(); return }
    const cur = await ref.get(), st = (cur.exists && cur.data().st) || {};
    await ref.set({ hu: { v: hu.v, by: String(hu.by || ''), dev: String(hu.dev || ''), tz: String(hu.tz || 'Asia/Singapore') }, on: true, at: Date.now() }, { merge: true });
    if (hu.v === 'all') {   // she just logged day 1: tell him now (within 09:00–20:00), not at the next hourly check
      const today = dayIn(hu.tz, Date.now()), I = pnInfo(D, today);
      if (I && I.on && I.day === 1) await pnSend(db, fam, hu, st, D, Date.now());
    }
  });
  exports.pnoteTick = onSchedule({ schedule: 'every 60 minutes', region: REGION, secrets: [APNS_KEY, APNS_KEY_ID, APPLE_TEAM_ID], memory: '256MiB', maxInstances: 1 }, async () => {
    const db = admin.firestore(), now = Date.now();
    const q = await db.collection('pnote').where('on', '==', true).get();
    for (const doc of q.docs) {
      const x = doc.data(), hu = x.hu || {};
      if (!pnAwake(hu.tz, now)) continue;   // only while it's day for her: no reads at night
      if ((x.st || {}).last === dayIn(hu.tz, now)) continue;   // already sent one today
      try { const m = await db.doc('families/' + doc.id + '/meta/mperiod').get(); if (m.exists) await pnSend(db, doc.id, hu, x.st || {}, m.data(), now) }
      catch (e) { console.warn('pnote', doc.id, e) }
    }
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
      const res = await pushTo(jwt, d, d.token, fbPayload(f, isQuiet(d.tz, now)));
      if (res.status === 410 || /BadDeviceToken|Unregistered/.test(res.data || '')) await d.ref.update({ token: admin.firestore.FieldValue.delete() });
      else if (res.status !== 200) console.warn('apns feedback', d.id, res.status, res.data || res.err);
    }));
  });
}
