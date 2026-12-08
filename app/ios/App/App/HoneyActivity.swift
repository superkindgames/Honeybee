// Shared by the app and the widget extension: what the lock screen shows, and the one-tap quick add.
import Foundation
import Security
#if canImport(WidgetKit)
import WidgetKit
#endif

/// One lock for the few values below that several background tasks can touch at the same moment
/// (two tasks changing the same value at once crashed the app on start in v267–v273).
let gfLock = NSLock()
@discardableResult func gfLocked<T>(_ f: () -> T) -> T { gfLock.lock(); defer { gfLock.unlock() }; return f() }

/// WIDGET-A/B: what the home-screen widgets show, shared between the app and the widgets through this phone's
/// keychain (team-only, readable after the first unlock). Layout: {"q": save settings, "hub": latest times + labels, "baby": name}.
enum GFShare {
    static let service = "goldfox.widget", account = "shared"
    /// "TEAMID." — read once from a throwaway keychain item (the same for the app and its widgets)
    static let prefix: String? = {
        let probe: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "goldfox.probe",
                                    kSecAttrAccount as String: "probe", kSecReturnAttributes as String: true]
        var out: CFTypeRef?
        var st = SecItemCopyMatching(probe as CFDictionary, &out)
        if st == errSecItemNotFound {
            var add = probe; add[kSecValueData as String] = Data([1]); add[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock
            st = SecItemAdd(add as CFDictionary, &out)
        }
        guard st == errSecSuccess, let a = out as? [String: Any], let g = a[kSecAttrAccessGroup as String] as? String,
              let dot = g.firstIndex(of: ".") else { return nil }
        return String(g[...dot])
    }()
    static var group: String? { prefix.map { $0 + "com.honeybeebaby.shared" } }
    static func base() -> [String: Any] {
        var q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service, kSecAttrAccount as String: account]
        if let g = group { q[kSecAttrAccessGroup as String] = g }
        return q
    }
    static func load() -> [String: Any] {
        var q = base(); q[kSecReturnData as String] = true; q[kSecMatchLimit as String] = kSecMatchLimitOne
        var out: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &out) == errSecSuccess, let d = out as? Data,
              let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return [:] }
        return o
    }
    static func save(_ o: [String: Any]) {
        guard let d = try? JSONSerialization.data(withJSONObject: o) else { return }
        let q = base()
        let upd: [String: Any] = [kSecValueData as String: d, kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlock]
        if SecItemUpdate(q as CFDictionary, upd as CFDictionary) == errSecItemNotFound {
            var add = q; add.merge(upd) { _, b in b }
            SecItemAdd(add as CFDictionary, nil)
        }
    }
    static var lastSig = ""
    /// WATCH-A: the app passes every change on to the Apple Watch (set by the app; unused in the widgets)
    static var onChange: (([String: Any]) -> Void)?
    /// called by the app: keep the widgets' copy current and redraw them (only when something changed)
    static func put(quick: [String: Any]?, hub: [String: Any]?, baby: String?) {
        var o = load(); let lastAt = o["hubAt"]; o["hubAt"] = nil
        if let q = quick { var k = q; k["hub"] = nil; o["q"] = k }
        if var h = hub { h["cfg"] = nil; h["flash"] = nil; h["flashKind"] = nil; h["pick"] = nil; h["pickAt"] = nil; h["chosen"] = nil; o["hub"] = h }
        if let b = baby { o["baby"] = b }
        let sig = (try? JSONSerialization.data(withJSONObject: o, options: [.sortedKeys])).map { String(decoding: $0, as: UTF8.self) } ?? ""
        let same: Bool = gfLocked { if sig == lastSig { return true }; lastSig = sig; return false }
        if same { return }
        o["hubAt"] = hub != nil ? NSNumber(value: Date().timeIntervalSince1970 * 1000) : lastAt   // LIVE-FIX: when the app last gave its own times
        save(o)
        reload()
        onChange?(o)
    }
    /// the family's latest times (from meta/now or a silent push) folded into the widgets' copy: only ever moves forward,
    /// except a time the family program corrected (fx…, LIVE-FIX) after the app last gave its own: that one is taken as it is
    static func merged(_ hub: [String: Any], now: [String: Any], hubAt: Any? = nil) -> [String: Any] {
        func n(_ v: Any?) -> Double { (v as? NSNumber)?.doubleValue ?? 0 }
        func fixed(_ k: String) -> Bool { n(now[k]) > n(hubAt) }
        var h = hub
        for (k, f) in [("feedAt", "fxFeed"), ("diaperAt", "fxDiaper"), ("pumpAt", "fxPump")] {
            let v = fixed(f) ? n(now[k]) : max(n(h[k]), n(now[k]))
            if v > 0 { h[k] = NSNumber(value: v) } else if fixed(f) { h[k] = nil }
        }
        let fs = fixed("fxSleep")
        let s = fs ? n(now["sleepStart"]) : max(n(h["sleepAt"]), n(now["sleepStart"])), w = fs ? n(now["wakeAt"]) : max(n(h["wakeAt"]), n(now["wakeAt"]))
        if s > w { h["sleepAt"] = NSNumber(value: s) } else { h["sleepAt"] = nil }
        if w > 0 { h["wakeAt"] = NSNumber(value: w) } else if fs { h["wakeAt"] = nil }
        // sleep changed elsewhere: old nap window no longer fits
        if s > max(n(hub["sleepAt"]), n(hub["wakeAt"])) || w > n(hub["wakeAt"]) || (fs && w != n(hub["wakeAt"])) { h["napFrom"] = nil; h["napTo"] = nil }
        return h
    }
    static func mergeNow(_ now: [String: Any]) {
        var o = load()
        o["hub"] = merged(o["hub"] as? [String: Any] ?? [:], now: now, hubAt: o["hubAt"])
        save(o); gfLocked { lastSig = "" }
        reload()
        onChange?(o)
    }
    static func reload() {
        #if canImport(WidgetKit)
        if #available(iOS 14.0, *) { WidgetCenter.shared.reloadAllTimelines() }
        #endif
    }
}
#if canImport(ActivityKit)
import ActivityKit

@available(iOS 16.1, *)
struct HoneyActivityAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var title: String        // "Sleeping" or "Breastfeeding · Left"
        var startedAt: Date      // the timer counts up from here
        var side: String?        // "L" / "R" while breastfeeding
        var hub: Hub?            // quick-add grid (kind "hub")
    }
    /// The 2×2 quick-add grid: when each thing last happened, and what one tap will log.
    public struct Hub: Codable, Hashable {
        var feedAt: Date?
        var diaperAt: Date?
        var pumpAt: Date?
        var sleepAt: Date?       // set while sleeping (timer counts up from here)
        var wakeAt: Date?        // last time baby woke up (awake timer)
        var feedLbl: String
        var diaperLbl: String
        var pumpLbl: String
        var flash: String?       // "✓ Logged 01:10"
        var flashKind: String?   // which tile it belongs to: feed / diaper / pump / sleep
        var pick: String?        // a card showing its choices: "feed", "diaper" or "pump"
        var feedMl: [Int]?       // amount buttons (ml) and their labels (ml or oz)
        var feedLbls: [String]?
        var pumpMl: [Int]?
        var pumpLbls: [String]?
        var pumpSide: String?    // "Both", "Left"…
        var oneTap: Bool?        // true: Feed/Diaper/Pump log straight away (copy of the last one), no choices
        var lastFeed: String?    // the usual choice, highlighted: "formula:60"
        var lastDiaper: String?  // "dirty"
        var lastPump: Int?       // 120
        var cfg: String?         // what a button needs to save on its own (family, name, sleep id…), as JSON
        var bfSide: String?      // set while breastfeeding: "L" / "R" (the card then shows Left / Right / Done)
        var bfL: Int?            // time so far on each side (ms), not counting the running stretch
        var bfR: Int?
        var bfSeg: Date?         // when the current side started
        var bfAt: Date?          // when the feed started
        var napFrom: Date?       // next nap window (while awake): shown as a thin gold bar above the buttons
        var napTo: Date?
        var napNow: Bool?        // true once the window has started ("Getting tired now")
        var napLate: Bool?       // past the window: "NAP TIME NOW"
        var feedType: String?    // Feed card tab: "formula" / "breastmilk" (remembers the last one used)
        var chosen: String?      // the choice just tapped ("feed:formula:60"): shown green with ✓ while it saves
    }
    var kind: String             // "hub" (Feed+Diaper), "hub2" (Pump+Sleep), "sleep" or "feed"
    var babyName: String
}

/// One-tap logging from the lock screen. Runs inside the app (in the background), writes the
/// event straight to the family database, then refreshes the lock-screen grid.
@available(iOS 16.2, *)
enum HoneyQuick {
    static let key = "hb.quick"

    static func config() -> [String: Any] {
        guard let d = UserDefaults.standard.data(forKey: key),
              let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return [:] }
        return o
    }
    static func save(_ c: [String: Any]) {
        if let d = try? JSONSerialization.data(withJSONObject: c) { UserDefaults.standard.set(d, forKey: key) }
    }

    static func value(_ v: Any?) -> [String: Any] {
        switch v {
        case let s as String: return ["stringValue": s]
        case let n as NSNumber:
            if CFGetTypeID(n) == CFBooleanGetTypeID() { return ["booleanValue": n.boolValue] }
            if CFNumberIsFloatType(n as CFNumber), n.doubleValue != n.doubleValue.rounded() { return ["doubleValue": n.doubleValue] }
            return ["integerValue": String(n.int64Value)]
        default: return ["nullValue": NSNull()]
        }
    }

    static func newId() -> String {
        let chars = Array("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789")
        return String((0..<20).map { _ in chars.randomElement()! })
    }

    static var lastErr = ""
    static var idTok = "", idExp = Date.distantPast
    /// A short-lived pass for this phone (made from the sign-in the app saved), so lock-screen saves count as this phone.
    static func idToken(_ c: [String: Any]) async -> String? {
        let cached: String? = gfLocked { !idTok.isEmpty && idExp > Date().addingTimeInterval(120) ? idTok : nil }
        if let t = cached { return t }
        guard let r = c["refresh"] as? String, !r.isEmpty, let k = c["apiKey"] as? String,
              let u = URL(string: "https://securetoken.googleapis.com/v1/token?key=\(k)") else { return nil }
        var req = URLRequest(url: u); req.httpMethod = "POST"
        req.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        let enc = r.addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? r
        req.httpBody = "grant_type=refresh_token&refresh_token=\(enc)".data(using: .utf8)
        guard let (d, _) = try? await URLSession.shared.data(for: req),
              let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any],
              let t = o["id_token"] as? String else { return nil }
        let exp = Date().addingTimeInterval(Double((o["expires_in"] as? String) ?? "3600") ?? 3600)
        gfLocked { idTok = t; idExp = exp }
        return t
    }
    static func write(_ c: [String: Any], id: String, fields: [String: Any], mask: [String]? = nil) async -> Bool {
        guard let p = c["project"] as? String, let fam = c["family"] as? String, !fam.isEmpty else { gfLocked { lastErr = "no family" }; return false }
        var comp = URLComponents(string: "https://firestore.googleapis.com/v1/projects/\(p)/databases/(default)/documents/families/\(fam)/events/\(id)")!
        var q: [URLQueryItem] = []
        if let k = c["apiKey"] as? String { q.append(URLQueryItem(name: "key", value: k)) }
        for m in mask ?? [] { q.append(URLQueryItem(name: "updateMask.fieldPaths", value: m)) }
        if mask != nil { q.append(URLQueryItem(name: "currentDocument.exists", value: "true")) }
        comp.queryItems = q
        var req = URLRequest(url: comp.url!)
        req.httpMethod = "PATCH"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let t = await idToken(c) { req.setValue("Bearer \(t)", forHTTPHeaderField: "Authorization") }
        req.httpBody = try? JSONSerialization.data(withJSONObject: ["fields": fields.mapValues { value($0) }])
        guard let (_, resp) = try? await URLSession.shared.data(for: req) else { gfLocked { lastErr = "offline" }; return false }
        let code = (resp as? HTTPURLResponse)?.statusCode ?? 500
        if code >= 300 { gfLocked { lastErr = "error \(code)" } }
        return code < 300
    }

    /// One quick add per kind at a time: remembers when each kind was last tapped (checked and saved under a lock,
    /// so taps that arrive together can't both get through). Feeds, diapers and pumping: 20 s; sleep start/stop: 6 s.
    static let tapLock = NSLock()
    static func isRepeat(_ key: String, ms: Int64, into c: inout [String: Any]) -> Bool {
        tapLock.lock(); defer { tapLock.unlock() }
        var saved = config()
        var last = saved["lastQ"] as? [String: Any] ?? [:]
        let prev = (last[key] as? NSNumber)?.int64Value ?? 0
        if ms - prev >= 0 && ms - prev < (key == "sleep" ? 6000 : 20000) { return true }
        last[key] = NSNumber(value: ms); saved["lastQ"] = last; save(saved)
        c["lastQ"] = last
        return false
    }

    static func clock(_ d: Date) -> String {
        let f = DateFormatter(); f.timeStyle = .short; f.dateStyle = .none
        return f.string(from: d)
    }

    static func run(_ kind: String, cfg: String = "") async {
        var c = config()
        // the button carries its own copy of the settings, so saving works even if this phone's copy is missing
        if let d = cfg.data(using: .utf8), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] {
            let mine = !((c["family"] as? String) ?? "").isEmpty
            for (k, v) in o where !mine || c[k] == nil { c[k] = v }
        }
        let now = Date(), ms = Int64(now.timeIntervalSince1970 * 1000)
        var hub = c["hub"] as? [String: Any] ?? [:]
        let me = (c["me"] as? String) ?? ""
        let part = kind.split(separator: ":").map(String.init)
        // choices left open (the screen went dark) close by themselves: the card already shows the main grid again
        if hub["pick"] != nil, ms - ((hub["pickAt"] as? NSNumber)?.int64Value ?? 0) > Int64(pickOpen * 1000), hub["chosen"] == nil { hub["pick"] = nil; hub["pickAt"] = nil }
        // "pick:feed" opens a card's choices, "pick:none" closes them (nothing is logged)
        if part.first == "pick" {
            let p = part.count > 1 ? part[1] : "none"
            if p == "none" { hub["pick"] = nil; hub["pickAt"] = nil } else { hub["pick"] = p; hub["pickAt"] = NSNumber(value: ms) }
            hub["flash"] = nil
            c["hub"] = hub; save(c); await refresh(hub)
            return
        }
        // Feed card tabs: "ftype:formula" / "ftype:breastmilk" switch the type (nothing is logged)
        if part.first == "ftype" {
            hub["feedType"] = part.count > 1 ? part[1] : "formula"
            hub["flash"] = nil
            c["hub"] = hub; save(c); await refresh(hub)
            return
        }
        // breastfeeding: "bf:L" / "bf:R" switch side, "bf:done" ends the feed
        if part.first == "bf" {
            let action = part.count > 1 ? part[1] : "done"
            guard var bf = c["bf"] as? [String: Any], let id = bf["id"] as? String else { return }
            let side = (bf["side"] as? String) ?? "L"
            if action == side { return }   // already on that side
            var l = (bf["l"] as? NSNumber)?.int64Value ?? 0, r = (bf["r"] as? NSNumber)?.int64Value ?? 0
            let seg = (bf["segAt"] as? NSNumber)?.int64Value ?? ms
            if side == "L" { l += max(0, ms - seg) } else { r += max(0, ms - seg) }
            let before = hub
            var ok = false
            if action == "done" {
                for k in ["bfSide", "bfL", "bfR", "bfSeg", "bfAt"] { hub[k] = nil }
                hub["feedAt"] = bf["at"] ?? NSNumber(value: ms)
                hub["flash"] = "✓ Logged \(clock(now)) · tap to edit"; hub["flashKind"] = "feed"; hub["pick"] = nil
                await refresh(hub)
                ok = await write(c, id: id, fields: ["l": NSNumber(value: l), "r": NSNumber(value: r), "end": NSNumber(value: ms), "segAt": NSNull()], mask: ["l", "r", "end", "segAt"])
                if ok { c["bf"] = nil }
            } else {
                hub["bfSide"] = action; hub["bfL"] = NSNumber(value: l); hub["bfR"] = NSNumber(value: r); hub["bfSeg"] = NSNumber(value: ms)
                hub["flash"] = nil; hub["pick"] = nil
                await refresh(hub)
                ok = await write(c, id: id, fields: ["l": NSNumber(value: l), "r": NSNumber(value: r), "side": action, "segAt": NSNumber(value: ms)], mask: ["l", "r", "side", "segAt"])
                if ok { bf["l"] = NSNumber(value: l); bf["r"] = NSNumber(value: r); bf["side"] = action; bf["segAt"] = NSNumber(value: ms); c["bf"] = bf }
            }
            if !ok { hub = before; hub["flash"] = "Couldn’t save (\(gfLocked { lastErr })) · open app"; hub["flashKind"] = "feed" }
            var keep = c; keep["hub"] = nil
            if let d = try? JSONSerialization.data(withJSONObject: keep), let t = String(data: d, encoding: .utf8) { hub["cfg"] = t }
            c["hub"] = hub
            save(c)
            await refresh(hub)
            return
        }
        var key = part.first ?? kind
        if !["sleep", "feed", "diaper", "pump"].contains(key) { key = "diaper" }
        // a second tap on the same kind within a few seconds (slow lock screen, double tap) never logs it twice
        if isRepeat(key, ms: ms, into: &c) {
            hub["chosen"] = nil; hub["pick"] = nil
            hub["flash"] = "✓ Already logged · tap to edit"; hub["flashKind"] = key
            c["hub"] = hub; save(c); await refresh(hub)
            return
        }
        let before = hub
        // sleep: the button says what it means ("sleep:wake" / "sleep:start"); older cards send "sleep", then the card's own state decides
        let napOpen = key == "sleep" && (part.count > 1 ? part[1] == "wake" : (!((c["napId"] as? String) ?? "").isEmpty || hub["sleepAt"] != nil))
        // 1) show it on the lock screen straight away (feels instant), then save in the background
        if key == "sleep" {
            if napOpen { hub["sleepAt"] = nil; hub["wakeAt"] = NSNumber(value: ms) } else { hub["sleepAt"] = NSNumber(value: ms) }
        } else {
            hub[key + "At"] = NSNumber(value: ms)
        }
        // a choice from an opened card (60 ml, Poop…) turns green with ✓ right away; the card closes once it's saved
        let picked = key != "sleep" && hub["pick"] != nil && part.count >= 2
        if picked {
            hub["chosen"] = kind
        } else {
            hub["flash"] = "✓ Logged \(clock(now)) · tap to edit"
            hub["flashKind"] = key
            hub["pick"] = nil
        }
        await refresh(hub)
        let shownAt = Date()
        // 2) save to the family log
        var ok = false
        if key == "sleep" {
            // a baby sleeps once at a time: look at the family's running sleeps first (any phone started them)
            let open = await openNaps(c)
            if napOpen {
                // wake: end the earliest running sleep, remove any second one started after it
                var ids = (open ?? []).map { $0.0 }
                if ids.isEmpty, let nap = c["napId"] as? String, !nap.isEmpty { ids = [nap] }
                if let first = ids.first {
                    ok = await write(c, id: first, fields: ["end": NSNumber(value: ms)], mask: ["end"])
                    if ok { for extra in ids.dropFirst() { await remove(c, id: extra) } }
                } else { ok = true }
                if ok { c["napId"] = "" }
            } else if let running = open?.first {
                // already sleeping (started on the other phone or in the app): don't start a second one
                ok = true
                c["napId"] = running.0
                hub["sleepAt"] = NSNumber(value: running.1); hub["wakeAt"] = before["wakeAt"]
                hub["flash"] = "✓ Already sleeping since \(clock(Date(timeIntervalSince1970: running.1 / 1000)))"; hub["flashKind"] = "sleep"
            } else {
                let id = newId()
                ok = await write(c, id: id, fields: ["cat": "nap", "at": NSNumber(value: ms), "by": me, "end": NSNull(), "quick": true])
                if ok { c["napId"] = id }
            }
        } else {
            let cat = key == "feed" ? "feeding" : key
            var f = (c["tpl"] as? [String: Any])?[key] as? [String: Any] ?? [:]
            // chosen on the lock screen: feed:formula:60 · diaper:dirty · pump:120
            if key == "feed", part.count >= 3, let ml = Int(part[2]) { f = ["type": part[1], "ml": NSNumber(value: ml)] }
            if key == "diaper", part.count >= 2 { f = ["kind": part[1]] }
            if key == "diaper" { f["size"] = "m" }   // quick adds are always a normal (medium) diaper
            if key == "pump", part.count >= 2, let ml = Int(part[1]) { f["ml"] = NSNumber(value: ml) }
            f["cat"] = cat; f["at"] = NSNumber(value: ms); f["by"] = me; f["quick"] = true
            ok = await write(c, id: newId(), fields: f)
        }
        if picked && ok {
            let wait = 0.8 - Date().timeIntervalSince(shownAt)      // keep the green ✓ up long enough to see
            if wait > 0 { try? await Task.sleep(nanoseconds: UInt64(wait * 1_000_000_000)) }
            hub["chosen"] = nil; hub["pick"] = nil
            hub["flash"] = "✓ Logged \(clock(now)) · tap to edit"
            hub["flashKind"] = key
            if key == "feed", part.count >= 3 { hub["feedType"] = part[1] }
        }
        // 3) if saving failed, put the card back the way it was and say why
        if !ok {
            hub = before
            hub["flash"] = "Couldn’t save (\(gfLocked { lastErr })) · open app"
            hub["flashKind"] = key
            hub["pick"] = nil
        }
        var keep = c; keep["hub"] = nil
        if let d = try? JSONSerialization.data(withJSONObject: keep), let t = String(data: d, encoding: .utf8) { hub["cfg"] = t }
        c["hub"] = hub
        save(c)
        await refresh(hub)
    }

    /// the family's running sleeps (any phone): [(id, start ms)], earliest first; only those within 24 h of the newest
    /// (an old forgotten one stays apart). nil = couldn't check (offline): then this phone's own memory decides.
    static func openNaps(_ c: [String: Any]) async -> [(String, Double)]? {
        guard let p = c["project"] as? String, let fam = c["family"] as? String, !fam.isEmpty,
              var comp = URLComponents(string: "https://firestore.googleapis.com/v1/projects/\(p)/databases/(default)/documents/families/\(fam):runQuery") else { return nil }
        if let k = c["apiKey"] as? String { comp.queryItems = [URLQueryItem(name: "key", value: k)] }
        guard let url = comp.url else { return nil }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"; req.timeoutInterval = 8
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let t = await idToken(c) { req.setValue("Bearer \(t)", forHTTPHeaderField: "Authorization") }
        let filters: [[String: Any]] = [["fieldFilter": ["field": ["fieldPath": "cat"], "op": "EQUAL", "value": ["stringValue": "nap"]]],
                                        ["unaryFilter": ["field": ["fieldPath": "end"], "op": "IS_NULL"]]]
        let q: [String: Any] = ["structuredQuery": ["from": [["collectionId": "events"]], "where": ["compositeFilter": ["op": "AND", "filters": filters]], "limit": 10]]
        req.httpBody = try? JSONSerialization.data(withJSONObject: q)
        guard let (d, r) = try? await URLSession.shared.data(for: req), (r as? HTTPURLResponse)?.statusCode == 200,
              let rows = try? JSONSerialization.jsonObject(with: d) as? [[String: Any]] else { return nil }
        var out: [(String, Double)] = []
        for row in rows {
            guard let doc = row["document"] as? [String: Any], let name = doc["name"] as? String,
                  let f = doc["fields"] as? [String: Any], let atv = f["at"] as? [String: Any] else { continue }
            let at = Double((atv["integerValue"] as? String) ?? "") ?? (atv["doubleValue"] as? Double) ?? 0
            out.append((String(name.split(separator: "/").last ?? ""), at))
        }
        guard let top = out.map({ $0.1 }).max() else { return out }
        return out.filter { $0.1 >= top - 86_400_000 }.sorted { $0.1 < $1.1 }
    }
    static func remove(_ c: [String: Any], id: String) async {
        guard let p = c["project"] as? String, let fam = c["family"] as? String, !fam.isEmpty,
              var comp = URLComponents(string: "https://firestore.googleapis.com/v1/projects/\(p)/databases/(default)/documents/families/\(fam)/events/\(id)") else { return }
        if let k = c["apiKey"] as? String { comp.queryItems = [URLQueryItem(name: "key", value: k)] }
        guard let url = comp.url else { return }
        var req = URLRequest(url: url); req.httpMethod = "DELETE"; req.timeoutInterval = 8
        if let t = await idToken(c) { req.setValue("Bearer \(t)", forHTTPHeaderField: "Authorization") }
        _ = try? await URLSession.shared.data(for: req)
    }

    /// LIVE-B: tell the family database this phone's lock-screen card address (devices/<this phone>), so the
    /// other phone's entries can update the card. Kept until the settings (family, phone id) are known.
    static var pendingDev: [String: Any] = [:]
    static func patchDevice(_ fields: [String: Any]) async {
        let c = config()
        gfLocked { pendingDev.merge(fields) { _, b in b } }
        guard let p = c["project"] as? String, let fam = c["family"] as? String, !fam.isEmpty,
              let dev = c["dev"] as? String, !dev.isEmpty else { return }
        let send: [String: Any] = gfLocked { let x = pendingDev; pendingDev = [:]; return x }
        if send.isEmpty { return }
        var comp = URLComponents(string: "https://firestore.googleapis.com/v1/projects/\(p)/databases/(default)/documents/families/\(fam)/devices/\(dev)")!
        var q: [URLQueryItem] = []
        if let k = c["apiKey"] as? String { q.append(URLQueryItem(name: "key", value: k)) }
        for m in send.keys { q.append(URLQueryItem(name: "updateMask.fieldPaths", value: m)) }
        comp.queryItems = q
        var req = URLRequest(url: comp.url!)
        req.httpMethod = "PATCH"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let t = await idToken(c) { req.setValue("Bearer \(t)", forHTTPHeaderField: "Authorization") }
        // a cleared value (NSNull) is left out of the body, so the update mask removes it
        req.httpBody = try? JSONSerialization.data(withJSONObject: ["fields": send.filter { !($0.value is NSNull) }.mapValues { value($0) }])
        let ok = ((try? await URLSession.shared.data(for: req))?.1 as? HTTPURLResponse).map { $0.statusCode < 300 } ?? false
        if !ok { gfLocked { pendingDev.merge(send) { a, _ in a } } }
    }

    static func hubState(_ h: [String: Any]) -> HoneyActivityAttributes.Hub {
        func d(_ k: String) -> Date? { (h[k] as? NSNumber).map { Date(timeIntervalSince1970: $0.doubleValue / 1000) } }
        return HoneyActivityAttributes.Hub(feedAt: d("feedAt"), diaperAt: d("diaperAt"), pumpAt: d("pumpAt"),
                                           sleepAt: d("sleepAt"), wakeAt: d("wakeAt"),
                                           feedLbl: (h["feedLbl"] as? String) ?? "Feed",
                                           diaperLbl: (h["diaperLbl"] as? String) ?? "Diaper",
                                           pumpLbl: (h["pumpLbl"] as? String) ?? "Pump",
                                           flash: h["flash"] as? String, flashKind: h["flashKind"] as? String,
                                           pick: h["pick"] as? String,
                                           feedMl: (h["feedMl"] as? [Any])?.compactMap { ($0 as? NSNumber)?.intValue }, feedLbls: (h["feedLbls"] as? [Any])?.compactMap { $0 as? String },
                                           pumpMl: (h["pumpMl"] as? [Any])?.compactMap { ($0 as? NSNumber)?.intValue }, pumpLbls: (h["pumpLbls"] as? [Any])?.compactMap { $0 as? String },
                                           pumpSide: h["pumpSide"] as? String,
                                           oneTap: (h["oneTap"] as? NSNumber)?.boolValue,
                                           lastFeed: h["lastFeed"] as? String, lastDiaper: h["lastDiaper"] as? String,
                                           lastPump: (h["lastPump"] as? NSNumber)?.intValue,
                                           cfg: h["cfg"] as? String,
                                           bfSide: h["bfSide"] as? String,
                                           bfL: (h["bfL"] as? NSNumber)?.intValue, bfR: (h["bfR"] as? NSNumber)?.intValue,
                                           bfSeg: d("bfSeg"), bfAt: d("bfAt"),
                                           napFrom: d("napFrom"), napTo: d("napTo"), napNow: (h["napNow"] as? NSNumber)?.boolValue, napLate: (h["napLate"] as? NSNumber)?.boolValue,
                                           feedType: h["feedType"] as? String, chosen: h["chosen"] as? String)
    }

    /// how long a card's choices (Feed amounts, Pee / Poop / Both…) stay open before the main grid comes back
    static let pickOpen: TimeInterval = 10
    static func refresh(_ h: [String: Any]) async {
        GFShare.put(quick: nil, hub: h, baby: nil)   // widgets follow the lock-screen card
        // choices open: the card is marked "old" after a few seconds and then shows the main grid by itself,
        // so after the screen goes dark the next look shows all the buttons again (no waiting menu)
        let open = h["pick"] != nil && h["chosen"] == nil
        let pickAt = (h["pickAt"] as? NSNumber).map { Date(timeIntervalSince1970: $0.doubleValue / 1000) } ?? Date()
        for a in Activity<HoneyActivityAttributes>.activities where a.attributes.kind.hasPrefix("hub") {
            let st = HoneyActivityAttributes.ContentState(title: "", startedAt: Date(), side: nil, hub: hubState(h))
            await a.update(ActivityContent(state: st, staleDate: open ? pickAt.addingTimeInterval(pickOpen) : nil))
        }
    }
}

/// LIVE-B: watch this phone's lock-screen cards and hand their push addresses to the family database
/// (laToken: update this card; lsToken, iOS 17.2+: switch a card on). Runs in the app only.
@available(iOS 16.2, *)
enum GFLive {
    static var started = false
    static var seen = Set<String>()
    static func hex(_ d: Data) -> String { d.map { String(format: "%02x", $0) }.joined() }
    static func watch() {
        let first: Bool = gfLocked { if started { return false }; started = true; return true }
        if !first { return }
        for a in Activity<HoneyActivityAttributes>.activities { observe(a) }
        Task { for await a in Activity<HoneyActivityAttributes>.activityUpdates { observe(a) } }
        if #available(iOS 17.2, *) {
            Task { for await t in Activity<HoneyActivityAttributes>.pushToStartTokenUpdates { await HoneyQuick.patchDevice(["lsToken": hex(t)]) } }
        }
    }
    static func observe(_ a: Activity<HoneyActivityAttributes>) {
        guard a.attributes.kind.hasPrefix("hub") else { return }
        let isNew: Bool = gfLocked { seen.insert(a.id).inserted }
        if !isNew { return }
        Task { for await t in a.pushTokenUpdates { await HoneyQuick.patchDevice(["laToken": hex(t)]) } }
        Task {
            for await st in a.activityStateUpdates where st == .ended || st == .dismissed {
                await HoneyQuick.patchDevice(["laToken": NSNull()]); break
            }
        }
    }
}
#endif

#if canImport(AppIntents) && canImport(ActivityKit)
import AppIntents

/// The lock-screen grid buttons (iOS 17+): log without unlocking or opening the app.
@available(iOS 17.0, *)
struct QuickAddIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Quick add"
    static var description = IntentDescription("Log a feed, diaper, pumping or sleep for your baby.")
    @Parameter(title: "Kind") var kind: String
    @Parameter(title: "Settings") var cfg: String
    init() { kind = "diaper"; cfg = "" }
    init(kind: String, cfg: String) { self.kind = kind; self.cfg = cfg }
    func perform() async throws -> some IntentResult {
        await HoneyQuick.run(kind, cfg: cfg)
        return .result()
    }
}
#endif
