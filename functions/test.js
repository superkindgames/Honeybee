// Run: cd functions && npm test   (no Firebase or Apple needed: a stand-in push server runs locally)
process.env.GOLDFOX_TEST = '1';
const F = require('./index.js'), crypto = require('crypto'), http2 = require('http2'), { execSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++ };
const at = (h, m) => Date.parse('2026-11-26T' + String(h).padStart(2, '0') + ':' + String(m || 0).padStart(2, '0') + ':00+08:00');   // Singapore time

// what it says
ok(F.describe({ cat: 'feeding', type: 'formula', ml: 50 })[1] === 'Formula · 50 ml', 'formula: "Formula · 50 ml"');
ok(F.describe({ cat: 'diaper', kind: 'both' })[1] === 'Diaper · Pee + Poop', 'diaper: "Diaper · Pee + Poop"');
ok(F.describe({ cat: 'nap', at: 0, end: 80 * 6e4 })[1] === 'Sleep · 1h 20m', 'finished sleep: "Sleep · 1h 20m"');
ok(F.describe({ cat: 'custom', label: 'Temperature', temp: 36.9 })[1] === 'Temperature · 36,9 °C', 'temperature: "Temperature · 36,9 °C"');
const p1 = F.payload({ cat: 'feeding', type: 'breastmilk', ml: 70, by: 'Mama Fox' }, false);
ok(p1.aps.alert.title === '🍼 Mama Fox' && p1.aps.alert.body === 'Breastmilk · 70 ml' && p1.aps.sound === 'ping.caf', 'daytime: "🍼 Mama Fox / Breastmilk · 70 ml" with the soft bell');

// quiet hours on each phone's own clock
ok(F.isQuiet('Asia/Singapore', at(0, 0)) && F.isQuiet('Asia/Singapore', at(3, 30)) && F.isQuiet('Asia/Singapore', at(7, 59)), '00:00, 03:30 and 07:59 in Singapore: quiet');
ok(!F.isQuiet('Asia/Singapore', at(8, 0)) && !F.isQuiet('Asia/Singapore', at(23, 59)), '08:00 and 23:59: sound on');
ok(!F.isQuiet('Europe/London', at(3, 30)), 'a phone set to London time at 03:30 Singapore (19:30 there): sound on');
const p2 = F.payload({ cat: 'diaper', kind: 'wet', by: 'Papa Fox' }, true);
ok(!p2.aps.sound && p2.aps['interruption-level'] === 'passive' && p2.aps.alert, 'quiet: still shows, no sound');

// who gets it
const devs = [{ id: 'mama', token: 't1', platform: 'ios', name: 'Mama Fox', notify: true }, { id: 'papa', token: 't2', platform: 'ios', name: 'Papa Fox', notify: true },
  { id: 'old', platform: 'ios', name: 'Grandma' }, { id: 'off', token: 't3', platform: 'ios', name: 'Auntie', notify: false }];
ok(F.recipients(devs, { by: 'Papa Fox', dev: 'papa' }).map(d => d.id).join() === 'mama', 'Papa logs: only Mama’s phone is pinged (not Papa’s own, not phones without notifications)');
ok(F.recipients(devs, { by: 'Mama Fox' }).map(d => d.id).join() === 'papa', 'older entry without a phone id: skips by name');
const now = at(14);
ok(F.shouldNotify({ cat: 'feeding', at: now - 60e3 }, now) && !F.shouldNotify({ cat: 'custom', at: now - 3 * 864e5 }, now), 'fresh entries notify; filling in a day 3 days ago does not');

// FBPING-A: feedback pings for the owner's phones only
const fp = F.fbPayload({ kind: 'bug', text: 'The   sleep timer\nstopped' }, false);
ok(fp.aps.alert.title === '🐞 New bug report' && fp.aps.alert.body === 'The sleep timer stopped' && fp.aps.sound, 'bug report: "🐞 New bug report / The sleep timer stopped"');
ok(F.fbPayload({ kind: 'idea', text: 'x'.repeat(300) }, true).aps.alert.body.length === 118 && !F.fbPayload({ kind: 'idea', text: 'a' }, true).aps.sound, 'long text is shortened; quiet hours: no sound');
ok(F.fbPayload({ kind: 'love', text: '', shot: 'data:' }, false).aps.alert.body === 'With a screenshot', 'screenshot only: "With a screenshot"');
const od = F.ownerDevices([{ id: 'a', token: 't', platform: 'ios', uid: 'OWN' }, { id: 'b', token: 't', platform: 'ios', uid: 'X' }, { id: 'c', platform: 'ios', uid: 'OWN' }, { id: 'd', token: 't', platform: 'ios', uid: 'OWN', notify: false }, { id: 'e', token: 't', platform: 'ios' }], ['OWN']);
ok(od.map(d => d.id).join() === 'a', 'only the owner’s phone with notifications on gets it');

// LIVE-B + WIDGET-B: both phones' lock-screen card and widgets
{
  const t = at(14);
  const pf = F.nowPatch(null, { cat: 'feeding', type: 'formula', ml: 50, at: t - 6e4, by: 'Mama Fox', dev: 'mama' }, t);
  ok(pf && pf.patch.feedAt === t - 6e4 && pf.kind === 'feed' && pf.start, 'new feed: updates the latest feed time and may switch the card on');
  ok(F.nowPatch(null, { cat: 'feeding', at: t - 3 * 864e5 }, t) === null, 'filling in an old day changes nothing');
  const ps = F.nowPatch(null, { cat: 'nap', at: t - 6e4, end: null }, t);
  ok(ps && ps.patch.sleepStart === t - 6e4 && ps.start, 'sleep starts: the card switches to sleeping');
  const pw = F.nowPatch({ cat: 'nap', at: t - 80 * 6e4, end: null }, { cat: 'nap', at: t - 80 * 6e4, end: t }, t);
  ok(pw && pw.patch.wakeAt === t && pw.woke && F.flashText({ at: t - 80 * 6e4, end: t }, pw) === '✓ Woke up · slept 1h 20m', 'woke up: "✓ Woke up · slept 1h 20m"');
  ok(F.nowPatch({ cat: 'feeding', at: 1, ml: 50 }, { cat: 'feeding', at: 1, ml: 60 }, t) === null, 'editing an entry sends nothing');
  const n = F.mergeNow({ feedAt: 100, diaperAt: 500 }, { feedAt: 300, diaperAt: 200 });
  ok(n.feedAt === 300 && n.diaperAt === 500, 'latest times only move forward');
  const la = { feedLbl: 'Formula 60 ml', diaperLbl: 'Pee', pumpLbl: 'Both', feedMl: [50, 60], wakeAt: t - 2 * 3600e3, napFrom: t + 6e5, napTo: t + 24e5, at: t - 36e5, baby: 'V', cfg: 'secret' };
  const h = F.cardHub(la, { feedAt: t - 6e4 }, '✓ Mama Fox · Formula · 50 ml', 'feed', t);
  ok(h.feedAt === F.apple(t - 6e4) && h.flash === '✓ Mama Fox · Formula · 50 ml' && h.flashKind === 'feed' && h.feedLbl === 'Formula 60 ml' && !h.sleepAt && h.napTo, 'Papa’s card: his own labels + Mama’s new feed + gold note + nap window');
  ok(!('cfg' in h) && !('baby' in h), 'nothing private (sign-in) is sent to the other phone');
  const hs = F.cardHub(la, { sleepStart: t - 6e4 }, null, null, t);
  ok(hs.sleepAt === F.apple(t - 6e4) && !hs.napTo, 'sleep started on the other phone: card shows sleeping, no nap bar');
  ok(Math.abs(F.apple(Date.parse('2001-01-01T00:00:00Z')) ) < 1e-9, 'dates use iPhone’s 2001 clock');
  const lp = F.livePayload(h, t, true, 'V');
  ok(lp.aps.event === 'start' && lp.aps['attributes-type'] === 'HoneyActivityAttributes' && lp.aps.attributes.kind === 'hub' && lp.aps['content-state'].hub === h, 'switching the card on sends the right card type');
  const devs = [{ id: 'mama', platform: 'ios', laToken: 'a', token: 'x' }, { id: 'papa', platform: 'ios', laToken: 'b', token: 'y' },
    { id: 'nana', platform: 'ios', lsToken: 'c' }, { id: 'aunt', platform: 'ios', lsToken: 'd', laStartAt: t - 3600e3 }, { id: 'off', platform: 'ios', lsToken: 'e', laOn: false }];
  const plan = F.livePlan(devs, { dev: 'mama' }, pf, t);
  ok(plan.update.map(d => d.id).join() === 'papa' && plan.widgets.map(d => d.id).join() === 'papa', 'Mama logs: Papa’s card and widgets update, not Mama’s own');
  ok(plan.start.map(d => d.id).join() === 'nana', 'card switched on by itself only where it’s off, allowed, and not done in the last 8 h');
  ok(!F.livePlan(devs, { dev: 'mama' }, { patch: {}, kind: 'diaper' }, t).start.length, 'a diaper never switches the card on');
  ok(F.livePlan(devs, { dev: 'mama' }, pw, t).update.length === 2, 'woke up: every phone’s card updates');
}

// CONTRACT-A: first contraction after a quiet half hour pings the partner
{
  const t = at(14), b = { a: { at: t - 50 * 6e4, end: t - 49 * 6e4 } };
  ok(F.contrStart(b, Object.assign({}, b, { n: { at: t - 3e4, end: null, by: 'Mama Fox' } }), t).by === 'Mama Fox', 'first contraction after 50 quiet minutes: ping');
  const b2 = { a: { at: t - 6 * 6e4, end: t - 5 * 6e4 } };
  ok(F.contrStart(b2, Object.assign({}, b2, { n: { at: t - 3e4, end: null } }), t) === null, 'the next one 6 minutes later: no ping');
  ok(F.contrStart(b, Object.assign({}, b, { a: Object.assign({}, b.a, { end: t }) }), t) === null, 'ending or editing one: no ping');
  ok(F.contrPayload({ by: 'Mama Fox' }).aps.sound, 'always with sound');
}

// Apple push: signed request to a stand-in server
(async () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const pem = privateKey.export({ type: 'pkcs8', format: 'pem' });
  const jwt = F.apnsJwt(pem, 'ABC123DEFG', 'TEAM123456', now);
  const [h, b, sg] = jwt.split('.');
  ok(crypto.verify('sha256', Buffer.from(h + '.' + b), { key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(sg, 'base64url')) &&
     JSON.parse(Buffer.from(b, 'base64url')).iss === 'TEAM123456', 'sign-in token for Apple is valid');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apns'));
  execSync('openssl req -x509 -newkey rsa:2048 -nodes -subj /CN=localhost -keyout ' + dir + '/k.pem -out ' + dir + '/c.pem -days 1 2>/dev/null');
  const got = [];
  const srv = http2.createSecureServer({ key: fs.readFileSync(dir + '/k.pem'), cert: fs.readFileSync(dir + '/c.pem') }, (req, res) => {
    let d = ''; req.on('data', x => d += x); req.on('end', () => { got.push({ h: req.headers, body: JSON.parse(d) }); res.writeHead(req.url.endsWith('/gone') ? 410 : 200); res.end(req.url.endsWith('/gone') ? '{"reason":"Unregistered"}' : '') });
  });
  await new Promise(r => srv.listen(0, r));
  const host = 'localhost:' + srv.address().port, opt = { ca: fs.readFileSync(dir + '/c.pem') };
  const r1 = await F.apnsSend(host, jwt, 'abc', p1, opt), r2 = await F.apnsSend(host, jwt, 'gone', p1, opt);
  const g = got[0];
  ok(r1.status === 200 && g.h[':path'] === '/3/device/abc' && g.h['apns-topic'] === 'com.honeybeebaby.app' && g.h.authorization === 'bearer ' + jwt && g.body.aps.sound === 'ping.caf', 'sends to Apple with the right app, sign-in and sound');
  ok(r2.status === 410, 'a phone that deleted the app is noticed (its address gets cleared)');
  srv.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
