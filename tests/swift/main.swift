// LOCK-FIX: tests for the lock-screen / widget tap rules (GFLogic, GFQueue in app/ios/App/App/HoneyActivity.swift).
// The build machine copies the code between LOGIC-BEGIN and LOGIC-END next to this file, compiles both and runs them
// before every iPhone build (see .github/workflows/app-build.yml). A failed check stops the build.
import Foundation

enum Score { static var failed = 0, passed = 0 }
func check(_ ok: Bool, _ what: String) {
    if ok { Score.passed += 1 } else { Score.failed += 1; print("FAIL: " + what) }
}
func num(_ v: Any?) -> Double { (v as? NSNumber)?.doubleValue ?? 0 }
func N(_ d: Double) -> NSNumber { NSNumber(value: d) }

let T: Double = 1_800_000_000_000   // a fixed "now" in ms
let mins = 60_000.0

// ---------- the card's own copy of the settings ----------
do {
    let c: [String: Any] = ["project": "p", "apiKey": "k", "family": "fam", "me": "Mama", "dev": "d1",
                            "tpl": ["feed": ["type": "formula", "ml": 60] as [String: Any]] as [String: Any], "napId": "", "refresh": String(repeating: "R", count: 900),
                            "lastQ": ["feed": N(T)], "recentAt": N(T), "hub": ["feedAt": N(T)]]
    let s = GFLogic.cardCfg(c)
    let o = (try? JSONSerialization.jsonObject(with: Data(s.utf8))) as? [String: Any] ?? [:]
    check(o["refresh"] == nil, "card never carries the sign-in")
    check(o["lastQ"] == nil && o["recentAt"] == nil && o["hub"] == nil, "card never carries tap memory or the card itself")
    check(o["family"] as? String == "fam" && o["dev"] as? String == "d1" && o["tpl"] != nil, "card keeps what a button needs")
    check(s.utf8.count < 400, "card settings stay small (\(s.utf8.count) bytes)")
}

// ---------- double taps ----------
do {
    let ms = Int64(T)
    check(!GFLogic.isRepeat("feed", ms: ms, last: [:]), "first tap is never a repeat")
    check(GFLogic.isRepeat("feed", ms: ms, last: ["feed": NSNumber(value: ms - 3000)]), "feed again after 3 s is the same tap")
    check(!GFLogic.isRepeat("feed", ms: ms, last: ["feed": NSNumber(value: ms - 25000)]), "feed again after 25 s is a new feed")
    check(!GFLogic.isRepeat("diaper", ms: ms, last: ["feed": NSNumber(value: ms - 1000)]), "a different kind is never blocked")
    check(GFLogic.isRepeat("sleep", ms: ms, last: ["sleep": NSNumber(value: ms - 2000)]), "sleep again after 2 s is the same tap")
    check(!GFLogic.isRepeat("sleep", ms: ms, last: ["sleep": NSNumber(value: ms - 8000)]), "sleep again after 8 s goes through")
    var last: [String: Any] = ["pump": NSNumber(value: ms - 1000)]
    last["pump"] = nil   // what a failed save does
    check(!GFLogic.isRepeat("pump", ms: ms, last: last), "after a failed save the next tap tries again")
}

// ---------- the app's (older) copy arriving after a tap ----------
let quick: [String: Any] = ["project": "p", "apiKey": "k", "family": "fam", "me": "Mama", "dev": "d1", "napId": "", "refresh": "NEW"]
func savedAfterTap(at: Double, hub: [String: Any]) -> [String: Any] {
    ["project": "p", "family": "fam", "refresh": "OLD", "napId": "nap1", "bf": ["id": "b1"],
     "lastQ": ["feed": N(at)], "recentAt": N(at), "hub": hub]
}
// this phone just logged a 60 ml feed (green ✓ showing) at T-5 s; the app's page still has the feed from an hour ago
let mineFeed: [String: Any] = ["feedAt": N(T - 5000), "diaperAt": N(T - 30 * mins), "wakeAt": N(T - 50 * mins),
                               "chosen": "feed:formula:60", "pick": "feed", "pickAt": N(T - 7000), "feedLbl": "Formula 60 ml"]
let appOld: [String: Any] = ["feedAt": N(T - 60 * mins), "diaperAt": N(T - 30 * mins), "wakeAt": N(T - 50 * mins),
                             "feedLbl": "Formula 60 ml", "flash": "✓ Logged 09:00 · tap to edit", "flashKind": "diaper"]
do {   // woken in the background by the tap: the card is left alone
    let r = GFLogic.fromApp(saved: savedAfterTap(at: T - 5000, hub: mineFeed), quick: quick, hub: appOld, open: false, now: T)
    check(r.show == nil, "background: the app's old card is not shown over the tap")
    check(num((r.saved["hub"] as? [String: Any])?["feedAt"]) == T - 5000, "background: the tap's card stays saved")
    check(r.saved["napId"] as? String == "nap1" && r.saved["bf"] != nil, "background: the tap's sleep / breastfeed stay")
    check(r.saved["refresh"] as? String == "NEW", "background: a new sign-in is still taken")
    check(r.saved["lastQ"] != nil && num(r.saved["recentAt"]) == T - 5000, "background: tap memory is kept")
}
do {   // app open a few seconds after the tap: times move forward only, the tap's ✓ stays
    let r = GFLogic.fromApp(saved: savedAfterTap(at: T - 5000, hub: mineFeed), quick: quick, hub: appOld, open: true, now: T)
    let h = r.show ?? [:]
    check(num(h["feedAt"]) == T - 5000, "open: the just-logged feed time stays (not the app's older one)")
    check(h["chosen"] as? String == "feed:formula:60" && h["flash"] == nil, "open: the tap's own feedback stays")
    check(num((r.saved["hub"] as? [String: Any])?["feedAt"]) == T - 5000, "open: what is shown is also saved")
}
do {   // the partner logged a diaper the app knows about: that newer time is taken
    var app = appOld; app["diaperAt"] = N(T - 1000)
    let r = GFLogic.fromApp(saved: savedAfterTap(at: T - 5000, hub: mineFeed), quick: quick, hub: app, open: true, now: T)
    check(num(r.show?["diaperAt"]) == T - 1000, "open: a newer time from the app is taken")
    check(num(r.show?["feedAt"]) == T - 5000, "open: and the tap's time is kept next to it")
}
do {   // long enough after the tap: the app is right again (e.g. the entry was changed or removed in the app)
    let r1 = GFLogic.fromApp(saved: savedAfterTap(at: T - 20000, hub: mineFeed), quick: quick, hub: appOld, open: true, now: T)
    check(num(r1.show?["feedAt"]) == T - 60 * mins, "open, 20 s later: the app's card is shown as it is")
    check(r1.saved["bf"] == nil && r1.saved["napId"] as? String == "", "open, 20 s later: the app's sleep / breastfeed are taken")
    let r2 = GFLogic.fromApp(saved: savedAfterTap(at: T - 70000, hub: mineFeed), quick: quick, hub: appOld, open: false, now: T)
    check(r2.show != nil && num(r2.show?["feedAt"]) == T - 60 * mins, "background, 70 s later: the app's card is shown")
    let r3 = GFLogic.fromApp(saved: ["family": "fam"], quick: quick, hub: appOld, open: false, now: T)
    check(r3.show != nil, "no tap at all: the app's card is shown")
}
do {   // woke up from the lock screen; the app still thinks baby sleeps
    let mine: [String: Any] = ["wakeAt": N(T - 4000), "flash": "✓ Logged 10:00 · tap to edit", "flashKind": "sleep"]
    let app: [String: Any] = ["sleepAt": N(T - 90 * mins), "wakeAt": N(T - 200 * mins), "napFrom": N(T + mins), "napTo": N(T + 30 * mins)]
    let h = GFLogic.fromApp(saved: savedAfterTap(at: T - 4000, hub: mine), quick: quick, hub: app, open: true, now: T).show ?? [:]
    check(h["sleepAt"] == nil && num(h["wakeAt"]) == T - 4000, "woke here: the card shows awake")
    check(h["napFrom"] == nil, "woke here: the old sleepy window is dropped")
    check(h["flashKind"] as? String == "sleep", "woke here: the ✓ stays")
}
do {   // sleep started from the lock screen; the app still thinks baby is awake
    let mine: [String: Any] = ["sleepAt": N(T - 3000), "wakeAt": N(T - 80 * mins)]
    let app: [String: Any] = ["wakeAt": N(T - 80 * mins)]
    let h = GFLogic.fromApp(saved: savedAfterTap(at: T - 3000, hub: mine), quick: quick, hub: app, open: true, now: T).show ?? [:]
    check(num(h["sleepAt"]) == T - 3000, "sleep started here: the card shows sleeping")
}
do {   // breastfeed ended on the lock screen; the app still shows it running
    let mine: [String: Any] = ["feedAt": N(T - 20 * mins), "flash": "✓ Logged", "flashKind": "feed"]
    let app: [String: Any] = ["bfSide": "L", "bfL": N(300000), "bfAt": N(T - 20 * mins), "feedAt": N(T - 3 * 60 * mins)]
    let h = GFLogic.fromApp(saved: savedAfterTap(at: T - 2000, hub: mine), quick: quick, hub: app, open: true, now: T).show ?? [:]
    check(h["bfSide"] == nil && h["bfAt"] == nil, "breastfeed ended here: the panel stays closed")
}
do {   // the app sent settings only (no card): nothing to show, the card stays
    let r = GFLogic.fromApp(saved: savedAfterTap(at: T - 70000, hub: mineFeed), quick: quick, hub: [:], open: true, now: T)
    check(r.show == nil && (r.saved["hub"] as? [String: Any])?["chosen"] != nil, "no card from the app: the saved card stays")
}

// ---------- family program corrections (LIVE-FIX, unchanged behaviour) ----------
do {
    let h = GFLogic.merged(["feedAt": N(T - 10 * mins)], now: ["feedAt": N(T - 50 * mins), "fxFeed": N(T)], hubAt: N(T - mins))
    check(num(h["feedAt"]) == T - 50 * mins, "a corrected time is taken even though it is older")
    let h2 = GFLogic.merged(["feedAt": N(T - 10 * mins)], now: ["feedAt": N(T - 50 * mins)], hubAt: N(T - mins))
    check(num(h2["feedAt"]) == T - 10 * mins, "otherwise times only move forward")
}

// ---------- taps run one at a time ----------
// ---------- LOCK-FAST: opening choices doesn't wait for a save ----------
do {
    check(GFLogic.onlyCard("pick:feed") && GFLogic.onlyCard("pick:none") && GFLogic.onlyCard("ftype:breastmilk"), "opening / switching choices skips the queue")
    check(!GFLogic.onlyCard("feed:formula:60") && !GFLogic.onlyCard("diaper:dirty") && !GFLogic.onlyCard("sleep:start") && !GFLogic.onlyCard("bf:done"), "saving taps still wait their turn")
    let saved: [String: Any] = ["flash": "✓ Logged", "flashKind": "diaper", "diaperAt": N(T)]
    let newer: [String: Any] = ["pick": "feed", "pickAt": N(T + 800), "feedType": "breastmilk", "chosen": "x"]
    let h = GFLogic.keepNewerPick(saved, latest: newer, since: T)
    check(h["pick"] as? String == "feed" && h["feedType"] as? String == "breastmilk" && h["chosen"] == nil, "Feed opened during a Poop save stays open")
    check(h["flash"] as? String == "✓ Logged" && num(h["diaperAt"]) == T, "the saved Poop still shows as logged")
    let older: [String: Any] = ["pick": "diaper", "pickAt": N(T - 3000)]
    check(GFLogic.keepNewerPick(saved, latest: older, since: T)["pick"] == nil, "the choices this tap came from close once saved")
    check(GFLogic.keepNewerPick(saved, latest: nil, since: T)["pick"] == nil, "nothing saved: no change")
}

final class Log: @unchecked Sendable {
    let lock = NSLock(); var items: [String] = []; var inside = 0; var overlap = false
    func enter(_ s: String) { lock.lock(); inside += 1; if inside > 1 { overlap = true }; items.append(s); lock.unlock() }
    func leave() { lock.lock(); inside -= 1; lock.unlock() }
}
func queueTest() async -> (overlap: Bool, count: Int) {
    let queue = GFQueue(), tapLog = Log()
    await withTaskGroup(of: Void.self) { g in
        for i in 0..<8 {
            g.addTask {
                await queue.run {
                    tapLog.enter("tap\(i)")
                    try? await Task.sleep(nanoseconds: 20_000_000)
                    tapLog.leave()
                }
            }
        }
    }
    return (tapLog.overlap, tapLog.items.count)
}
let qt = await queueTest()
check(!qt.overlap, "two taps never run at the same time")
check(qt.count == 8, "every tap runs (\(qt.count) of 8)")

print("Lock-screen logic: \(Score.passed) passed, \(Score.failed) failed")
exit(Score.failed == 0 ? 0 : 1)
