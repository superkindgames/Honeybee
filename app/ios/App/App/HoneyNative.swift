// Small bridge between the web app (JavaScript) and native iPhone features.
import Foundation
import UIKit
import Capacitor
import WatchConnectivity
#if canImport(ActivityKit)
import ActivityKit
#endif

@objc(HoneyNativePlugin)
public class HoneyNativePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "HoneyNativePlugin"
    public let jsName = "HoneyNative"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "liveSupported", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "liveSync", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "widgetSync", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "takeAction", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openSettings", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "keepSet", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "keepGet", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "keepClear", returnType: CAPPluginReturnPromise)
    ]

    /// Set when a lock-screen button (honeybee://wake etc.) opened the app before the web page was ready.
    static var pendingAction: String?

    override public func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(onAction(_:)), name: Notification.Name("HoneyAction"), object: nil)
    }

    @objc func onAction(_ note: Notification) {
        guard let action = note.object as? String else { return }
        HoneyNativePlugin.pendingAction = nil
        notifyListeners("action", data: ["action": action])
    }

    @objc func takeAction(_ call: CAPPluginCall) {
        let a = HoneyNativePlugin.pendingAction ?? ""
        HoneyNativePlugin.pendingAction = nil
        call.resolve(["action": a])
    }

    /// Opens Goldfox's page in iPhone Settings (where Live Activities and Notifications are switched on).
    @objc func openSettings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let url = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(url) }
            call.resolve()
        }
    }

    /// KEEP-A: a protected copy of who this phone is (family link, name, phone ID, sign-in). iPhone can clear the web page's
    /// own storage (for example when space runs low); this copy lives in the app's private settings and puts it back.
    /// Cleared by "Delete our family's data".
    static let keepKey = "hb.keep"
    @objc func keepSet(_ call: CAPPluginCall) {
        var v: [String: String] = [:]
        for (k, x) in (call.getObject("v") ?? [:]) { if let s = x as? String { v[k] = s } }
        UserDefaults.standard.set(v, forKey: HoneyNativePlugin.keepKey)
        call.resolve()
    }
    @objc func keepGet(_ call: CAPPluginCall) {
        var v = (UserDefaults.standard.dictionary(forKey: HoneyNativePlugin.keepKey) as? [String: String]) ?? [:]
        var old = false
        #if canImport(ActivityKit)
        if UserDefaults.standard.object(forKey: HoneyNativePlugin.keepKey) == nil, #available(iOS 16.2, *) {
            // phones from before this existed: the lock-screen card's saved settings know the family, name and phone ID
            let q = HoneyQuick.config()
            if let f = q["family"] as? String, !f.isEmpty {
                v["bl.fam"] = f; old = true
                if let m = q["me"] as? String, !m.isEmpty { v["bl.me"] = m }
                if let d = q["dev"] as? String, !d.isEmpty { v["bl.devId"] = d }
            }
        }
        #endif
        call.resolve(["v": v, "old": old])
    }
    @objc func keepClear(_ call: CAPPluginCall) {
        UserDefaults.standard.set([String: String](), forKey: HoneyNativePlugin.keepKey)   // empty, not missing: the old lock-screen copy isn't used either
        call.resolve()
    }

    /// WIDGET-A/B: {quick, hub, baby} from the web app, the same data as the lock-screen card. Kept for the
    /// home-screen widgets (and their + buttons), then the widgets are redrawn if anything changed.
    @objc func widgetSync(_ call: CAPPluginCall) {
        let quick = (call.getObject("quick") ?? [:]) as [String: Any]
        let hub = (call.getObject("hub") ?? [:]) as [String: Any]
        let baby = call.getString("baby") ?? ""
        var shown: [String: Any]? = hub.isEmpty ? nil : hub
        #if canImport(ActivityKit)
        if #available(iOS 16.2, *) {
            if !quick.isEmpty {
                // LOCK-FIX: right after a tap on the lock screen or a widget, the app's copy may not know about it yet
                let r = GFLogic.fromApp(saved: HoneyQuick.config(), quick: quick, hub: shown, open: HoneyNativePlugin.appOpen(),
                                        now: Date().timeIntervalSince1970 * 1000)
                HoneyQuick.save(r.saved)
                shown = r.show
            }
            GFLive.watch()
            Task { await HoneyQuick.patchDevice([:]) }   // sends any card address that was waiting (does nothing otherwise)
        }
        #endif
        GFShare.put(quick: quick.isEmpty ? nil : quick, hub: shown, baby: baby)
        call.resolve(["ok": true, "shared": GFShare.group != nil])
    }

    @objc func liveSupported(_ call: CAPPluginCall) {
        #if canImport(ActivityKit)
        if #available(iOS 16.2, *) {
            call.resolve(["ok": ActivityAuthorizationInfo().areActivitiesEnabled])
            return
        }
        #endif
        call.resolve(["ok": false])
    }

    /// items: [{kind:"sleep"|"feed", title, startedAt (ms), side?, baby}] — starts, updates or ends timers to match.
    @objc func liveSync(_ call: CAPPluginCall) {
        #if canImport(ActivityKit)
        if #available(iOS 16.2, *) {
            let items = call.getArray("items", JSObject.self) ?? []
            var wanted: [String: JSObject] = [:]
            for item in items { if let k = item["kind"] as? String { wanted[k] = item } }
            // quick-add settings (family, name, what one tap logs) for the lock-screen grid buttons.
            // LOCK-FIX: a tap on the card wakes the app in the background, and its page then sends its own (older) card:
            // for a short while after a tap, that copy no longer undoes what the tap showed (show == nil: leave the card alone)
            var hubCard: HoneyActivityAttributes.Hub? = nil, keepCard = false, hubStale: Date? = nil
            if let hub = wanted["hub"], let q = hub["quick"] as? JSObject {
                let r = GFLogic.fromApp(saved: HoneyQuick.config(), quick: q as [String: Any], hub: (hub["hub"] as? JSObject).map { $0 as [String: Any] },
                                        open: HoneyNativePlugin.appOpen(), now: Date().timeIntervalSince1970 * 1000)
                HoneyQuick.save(r.saved)
                if let s = r.show { hubCard = HoneyQuick.hubState(s); hubStale = HoneyQuick.staleFor(s) } else { keepCard = true }
            }
            GFLive.watch()
            let card = hubCard, keep = keepCard, cardStale = hubStale
            Task {
                for activity in Activity<HoneyActivityAttributes>.activities {
                    // swiped away or timed out (iPhone ends them after ~8 h): clear it so a fresh one starts
                    if activity.activityState == .ended || activity.activityState == .dismissed {
                        await activity.end(nil, dismissalPolicy: .immediate)
                        continue
                    }
                    if let w = wanted[activity.attributes.kind] {
                        if activity.attributes.kind == "hub" && keep {
                            // just tapped: the tap's own card stays
                        } else {
                            var st = HoneyNativePlugin.state(w)
                            if activity.attributes.kind == "hub", let h = card { st.hub = h }
                            await activity.update(ActivityContent(state: st, staleDate: activity.attributes.kind == "hub" ? cardStale : nil))
                        }
                        wanted.removeValue(forKey: activity.attributes.kind)
                    } else {
                        await activity.end(nil, dismissalPolicy: .immediate)
                    }
                }
                // the two quick-add cards must start together so they stack in order (Feed+Diaper on top)
                if (wanted["hub"] == nil) != (wanted["hub2"] == nil), let a = items.first(where: { ($0["kind"] as? String) == "hub" }),
                   let b = items.first(where: { ($0["kind"] as? String) == "hub2" }) {
                    for act in Activity<HoneyActivityAttributes>.activities where act.attributes.kind.hasPrefix("hub") {
                        await act.end(nil, dismissalPolicy: .immediate)
                    }
                    wanted["hub"] = a; wanted["hub2"] = b
                }
                var errors: [String] = []
                var started = 0
                // newest shows on top: start the lower cards first
                let order = ["hub2", "hub", "sleep", "feed"]
                let kinds = wanted.keys.sorted { (order.firstIndex(of: $0) ?? 9) < (order.firstIndex(of: $1) ?? 9) }
                for kind in kinds {
                    guard let w = wanted[kind] else { continue }
                    let attrs = HoneyActivityAttributes(kind: kind, babyName: (w["baby"] as? String) ?? "")
                    var st = HoneyNativePlugin.state(w)
                    if kind == "hub", let h = card { st.hub = h }
                    let content = ActivityContent(state: st, staleDate: nil)
                    // LIVE-B: hub cards get a push address so the other phone's entries can update them;
                    // if this phone can't get one, start it the old way (it still works, just not from the other phone)
                    do {
                        let pt: PushType? = kind.hasPrefix("hub") ? PushType.token : nil
                        let a = try Activity.request(attributes: attrs, content: content, pushType: pt)
                        GFLive.observe(a)
                        started += 1
                    } catch {
                        do {
                            _ = try Activity.request(attributes: attrs, content: content, pushType: nil)
                            started += 1
                        } catch {
                            errors.append(String(describing: error))
                        }
                    }
                }
                call.resolve(["started": started, "running": Activity<HoneyActivityAttributes>.activities.count,
                              "enabled": ActivityAuthorizationInfo().areActivitiesEnabled, "error": errors.joined(separator: "; ")])
            }
            return
        }
        #endif
        call.resolve()
    }

    /// the app is on screen (not only woken in the background by a tap on the lock screen or a widget)
    static func appOpen() -> Bool {
        if Thread.isMainThread { return UIApplication.shared.applicationState != .background }
        return DispatchQueue.main.sync { UIApplication.shared.applicationState != .background }
    }

    #if canImport(ActivityKit)
    @available(iOS 16.2, *)
    static func state(_ w: JSObject) -> HoneyActivityAttributes.ContentState {
        let ms = (w["startedAt"] as? NSNumber)?.doubleValue ?? Date().timeIntervalSince1970 * 1000
        return HoneyActivityAttributes.ContentState(title: (w["title"] as? String) ?? "",
                                                   startedAt: Date(timeIntervalSince1970: ms / 1000),
                                                   side: w["side"] as? String,
                                                   hub: (w["hub"] as? JSObject).map { HoneyQuick.hubState($0 as [String: Any]) })
    }
    #endif
}

// ---------- VOICE-A: log with Siri ("Hey Siri, log a feed in Goldfox"). Same saving as the lock-screen buttons. ----------
#if canImport(AppIntents) && canImport(ActivityKit)
import AppIntents

@available(iOS 17.0, *)
enum GFVoice {
    /// runs the same quick add as the lock screen, then says what happened
    static func run(_ kind: String, _ said: String) async -> String {
        await HoneyQuick.run(kind)
        let h = HoneyQuick.config()["hub"] as? [String: Any] ?? [:]
        let flash = (h["flash"] as? String) ?? ""
        if flash.hasPrefix("Couldn’t") { return "Sorry, that didn’t save. Please open Goldfox." }
        if flash.contains("Already") { return "That was already logged a moment ago." }
        return said
    }
    static func feedType() -> String {
        let tpl = (HoneyQuick.config()["tpl"] as? [String: Any])?["feed"] as? [String: Any]
        let t = (tpl?["type"] as? String) ?? "formula"
        return t == "breastmilk" ? "breastmilk" : "formula"
    }
    static func ago(_ ms: Double?) -> String {
        guard let ms = ms, ms > 0 else { return "" }
        let m = max(0, Int((Date().timeIntervalSince1970 * 1000 - ms) / 60000)), h = m / 60
        return h > 0 ? "\(h) hour\(h == 1 ? "" : "s") \(m % 60) minutes ago" : "\(m) minute\(m == 1 ? "" : "s") ago"
    }
}

@available(iOS 17.0, *)
enum GFDiaperKind: String, AppEnum {
    case pee = "wet", poop = "dirty", both = "both"
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Diaper"
    static var caseDisplayRepresentations: [GFDiaperKind: DisplayRepresentation] = [.pee: "Pee", .poop: "Poop", .both: "Pee and poop"]
}

@available(iOS 17.0, *)
struct GFLogFeed: AppIntent {
    static var title: LocalizedStringResource = "Log a feed"
    static var description = IntentDescription("Log a bottle feed in Goldfox.")
    static var openAppWhenRun = false
    static var authenticationPolicy: IntentAuthenticationPolicy = .alwaysAllowed
    @Parameter(title: "Amount (ml)", requestValueDialog: IntentDialog("How much, in ml?")) var ml: Int
    func perform() async throws -> some IntentResult & ProvidesDialog {
        let t = GFVoice.feedType(), ml = max(5, min(400, ml))
        let msg = await GFVoice.run("feed:\(t):\(ml)", "Logged \(t == "breastmilk" ? "breastmilk" : "formula"), \(ml) ml.")
        return .result(dialog: IntentDialog(stringLiteral: msg))
    }
}
@available(iOS 17.0, *)
struct GFLogDiaper: AppIntent {
    static var title: LocalizedStringResource = "Log a diaper"
    static var description = IntentDescription("Log a diaper change in Goldfox.")
    static var openAppWhenRun = false
    static var authenticationPolicy: IntentAuthenticationPolicy = .alwaysAllowed
    @Parameter(title: "Kind", requestValueDialog: IntentDialog("Pee, poop, or both?")) var kind: GFDiaperKind
    func perform() async throws -> some IntentResult & ProvidesDialog {
        let name = kind == .pee ? "pee" : kind == .poop ? "poop" : "pee and poop"
        let msg = await GFVoice.run("diaper:\(kind.rawValue)", "Logged a diaper, \(name).")
        return .result(dialog: IntentDialog(stringLiteral: msg))
    }
}
@available(iOS 17.0, *)
struct GFLogPump: AppIntent {
    static var title: LocalizedStringResource = "Log pumping"
    static var description = IntentDescription("Log pumped milk in Goldfox.")
    static var openAppWhenRun = false
    static var authenticationPolicy: IntentAuthenticationPolicy = .alwaysAllowed
    @Parameter(title: "Amount (ml)", requestValueDialog: IntentDialog("How much, in ml?")) var ml: Int
    func perform() async throws -> some IntentResult & ProvidesDialog {
        let ml = max(5, min(600, ml))
        let msg = await GFVoice.run("pump:\(ml)", "Logged \(ml) ml pumped.")
        return .result(dialog: IntentDialog(stringLiteral: msg))
    }
}
@available(iOS 17.0, *)
struct GFStartSleep: AppIntent {
    static var title: LocalizedStringResource = "Start sleep"
    static var description = IntentDescription("Start a sleep timer in Goldfox.")
    static var openAppWhenRun = false
    static var authenticationPolicy: IntentAuthenticationPolicy = .alwaysAllowed
    func perform() async throws -> some IntentResult & ProvidesDialog {
        let msg = await GFVoice.run("sleep:start", "Sleep started. Sweet dreams.")
        let h = HoneyQuick.config()["hub"] as? [String: Any] ?? [:]
        let already = ((h["flash"] as? String) ?? "").contains("Already sleeping")
        return .result(dialog: IntentDialog(stringLiteral: already ? "Already sleeping, the timer is running." : msg))
    }
}
@available(iOS 17.0, *)
struct GFWokeUp: AppIntent {
    static var title: LocalizedStringResource = "Woke up"
    static var description = IntentDescription("End the running sleep in Goldfox.")
    static var openAppWhenRun = false
    static var authenticationPolicy: IntentAuthenticationPolicy = .alwaysAllowed
    func perform() async throws -> some IntentResult & ProvidesDialog {
        let msg = await GFVoice.run("sleep:wake", "Woke up. Sleep saved.")
        return .result(dialog: IntentDialog(stringLiteral: msg))
    }
}
@available(iOS 17.0, *)
struct GFLastFeed: AppIntent {
    static var title: LocalizedStringResource = "Last feed"
    static var description = IntentDescription("Hear when the last feed was.")
    static var openAppWhenRun = false
    static var authenticationPolicy: IntentAuthenticationPolicy = .alwaysAllowed
    func perform() async throws -> some IntentResult & ProvidesDialog {
        let h = HoneyQuick.config()["hub"] as? [String: Any] ?? [:]
        let at = (h["feedAt"] as? NSNumber)?.doubleValue
        let a = GFVoice.ago(at)
        return .result(dialog: IntentDialog(stringLiteral: a.isEmpty ? "No feed logged yet." : "The last feed was \(a)."))
    }
}

@available(iOS 17.0, *)
struct GoldfoxShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: GFLogFeed(), phrases: ["Log a feed in \(.applicationName)", "Log feed in \(.applicationName)", "\(.applicationName) log a feed"],
                    shortTitle: "Log a feed", systemImageName: "drop.fill")
        AppShortcut(intent: GFLogDiaper(), phrases: ["Log a diaper in \(.applicationName)", "Log a nappy in \(.applicationName)", "\(.applicationName) log a diaper"],
                    shortTitle: "Log a diaper", systemImageName: "sparkles")
        AppShortcut(intent: GFStartSleep(), phrases: ["Start sleep in \(.applicationName)", "Baby is asleep in \(.applicationName)", "\(.applicationName) start sleep"],
                    shortTitle: "Start sleep", systemImageName: "moon.zzz.fill")
        AppShortcut(intent: GFWokeUp(), phrases: ["Woke up in \(.applicationName)", "Baby woke up in \(.applicationName)", "\(.applicationName) woke up"],
                    shortTitle: "Woke up", systemImageName: "sun.max.fill")
        AppShortcut(intent: GFLogPump(), phrases: ["Log pumping in \(.applicationName)", "\(.applicationName) log pumping"],
                    shortTitle: "Log pumping", systemImageName: "bolt.heart.fill")
        AppShortcut(intent: GFLastFeed(), phrases: ["When was the last feed in \(.applicationName)", "Last feed in \(.applicationName)"],
                    shortTitle: "Last feed", systemImageName: "clock")
    }
}
#endif

// ---------- WATCH-A: hand the family settings and latest times to the Apple Watch app ----------
final class GFWatchLink: NSObject, WCSessionDelegate {
    static let shared = GFWatchLink()
    private var pending: [String: Any]?
    func start() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
        GFShare.onChange = { [weak self] o in self?.send(o) }
        let o = GFShare.load(); if !o.isEmpty { send(o) }
    }
    /// only plain values can travel to the watch (no "empty" markers)
    private func clean(_ v: Any) -> Any? {
        if v is NSNull { return nil }
        if let d = v as? [String: Any] { var o: [String: Any] = [:]; for (k, x) in d { if let c = clean(x) { o[k] = c } }; return o }
        if let a = v as? [Any] { return a.compactMap { clean($0) } }
        if v is String || v is NSNumber || v is Bool || v is Int || v is Double { return v }
        return nil
    }
    func send(_ o: [String: Any]) {
        guard WCSession.isSupported() else { return }
        let s = WCSession.default
        guard s.activationState == .activated, s.isPaired, s.isWatchAppInstalled else { pending = o; return }
        var ctx: [String: Any] = [:]
        if let q = o["q"], let c = clean(q) { ctx["q"] = c }
        if let h = o["hub"], let c = clean(h) { ctx["hub"] = c }
        ctx["at"] = Date().timeIntervalSince1970
        try? s.updateApplicationContext(ctx)
        pending = nil
    }
    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        if let p = pending { DispatchQueue.main.async { self.send(p) } }
    }
    func sessionDidBecomeInactive(_ session: WCSession) {}
    func sessionDidDeactivate(_ session: WCSession) { WCSession.default.activate() }
    func sessionWatchStateDidChange(_ session: WCSession) { let o = GFShare.load(); if !o.isEmpty { send(o) } }
}
