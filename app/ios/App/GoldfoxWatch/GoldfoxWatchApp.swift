// WATCH-A: Goldfox on Apple Watch. Four big tiles (same colours as the lock screen): one tap logs, like the lock-screen
// buttons. A running sleep fills the screen with a big timer and a Woke up button. The iPhone app sends the family
// settings and latest times (Watch Connectivity); the watch saves straight to the family log (works via the iPhone
// or on its own over Wi-Fi).
import SwiftUI
import WatchConnectivity
import WatchKit

@main
struct GoldfoxWatchApp: App {
    @StateObject private var store = GFWatchStore.shared
    var body: some Scene {
        WindowGroup { GFWatchHome().environmentObject(store) }
    }
}

private let ink = Color(red: 0.10, green: 0.13, blue: 0.20)
private let feedRose = Color(red: 0xFF/255, green: 0x6B/255, blue: 0x91/255)
private let diaperGold = Color(red: 0xFF/255, green: 0xB7/255, blue: 0x40/255)
private let pumpAqua = Color(red: 0x22/255, green: 0xCC/255, blue: 0xE8/255)
private let sleepBlue = Color(red: 0x94/255, green: 0x78/255, blue: 0xFF/255)
private let sleepDeep = Color(red: 0x5B/255, green: 0x3F/255, blue: 0xD9/255)
private let goldGlow = Color(red: 1, green: 0xC9/255, blue: 0x3C/255)
private let feedSoft = Color(red: 0x64/255, green: 0x36/255, blue: 0x4A/255)
private let diaperSoft = Color(red: 0x64/255, green: 0x50/255, blue: 0x2F/255)
private let pumpSoft = Color(red: 0x18/255, green: 0x54/255, blue: 0x64/255)
private let napSoft = Color(red: 0x45/255, green: 0x3E/255, blue: 0x78/255)

final class GFWatchStore: NSObject, ObservableObject, WCSessionDelegate {
    static let shared = GFWatchStore()
    @Published var cfg: [String: Any] = [:]     // project, apiKey, family, refresh, me, tpl
    @Published var hub: [String: Any] = [:]     // feedAt, diaperAt, pumpAt, sleepAt, wakeAt (ms)
    @Published var note = ""
    @Published var busy = false
    private let key = "gf.watch"

    override init() {
        super.init()
        if let d = UserDefaults.standard.data(forKey: key), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] {
            cfg = o["q"] as? [String: Any] ?? [:]; hub = o["hub"] as? [String: Any] ?? [:]
        }
        if WCSession.isSupported() { WCSession.default.delegate = self; WCSession.default.activate() }
    }
    var ready: Bool { !((cfg["family"] as? String) ?? "").isEmpty }
    func date(_ k: String) -> Date? { (hub[k] as? NSNumber).map { Date(timeIntervalSince1970: $0.doubleValue / 1000) } }
    private func save() {
        if let d = try? JSONSerialization.data(withJSONObject: ["q": cfg, "hub": hub]) { UserDefaults.standard.set(d, forKey: key) }
    }
    private func apply(_ o: [String: Any]) {
        DispatchQueue.main.async {
            if let q = o["q"] as? [String: Any] { self.cfg = q }
            if let h = o["hub"] as? [String: Any] { self.hub = h }
            self.save()
        }
    }
    func session(_ s: WCSession, activationDidCompleteWith st: WCSessionActivationState, error: Error?) {
        if !s.receivedApplicationContext.isEmpty { apply(s.receivedApplicationContext) }
    }
    func session(_ s: WCSession, didReceiveApplicationContext c: [String: Any]) { apply(c) }

    // ---------- saving to the family log (Firestore REST, the same way the lock screen does) ----------
    private var idTok = "", idExp = Date.distantPast
    private func token() async -> String? {
        if !idTok.isEmpty, idExp > Date().addingTimeInterval(120) { return idTok }
        guard let r = cfg["refresh"] as? String, !r.isEmpty, let k = cfg["apiKey"] as? String,
              let u = URL(string: "https://securetoken.googleapis.com/v1/token?key=\(k)") else { return nil }
        var req = URLRequest(url: u); req.httpMethod = "POST"
        req.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        req.httpBody = "grant_type=refresh_token&refresh_token=\(r.addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? r)".data(using: .utf8)
        guard let (d, _) = try? await URLSession.shared.data(for: req), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any],
              let t = o["id_token"] as? String else { return nil }
        idTok = t; idExp = Date().addingTimeInterval(3000)
        return t
    }
    private func base() -> String? {
        guard let p = cfg["project"] as? String, let fam = cfg["family"] as? String, !fam.isEmpty else { return nil }
        return "https://firestore.googleapis.com/v1/projects/\(p)/databases/(default)/documents/families/\(fam)"
    }
    private func value(_ v: Any) -> [String: Any] {
        switch v {
        case let s as String: return ["stringValue": s]
        case let n as NSNumber:
            if CFGetTypeID(n) == CFBooleanGetTypeID() { return ["booleanValue": n.boolValue] }
            return ["integerValue": String(n.int64Value)]
        default: return ["nullValue": NSNull()]
        }
    }
    private func request(_ path: String, method: String, body: Any?, query: [URLQueryItem] = []) async -> (Data, Int)? {
        guard let b = base(), var comp = URLComponents(string: b + path) else { return nil }
        var q = query; if let k = cfg["apiKey"] as? String { q.append(URLQueryItem(name: "key", value: k)) }
        comp.queryItems = q
        guard let url = comp.url else { return nil }
        var req = URLRequest(url: url); req.httpMethod = method; req.timeoutInterval = 12
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let t = await token() { req.setValue("Bearer \(t)", forHTTPHeaderField: "Authorization") }
        if let body = body { req.httpBody = try? JSONSerialization.data(withJSONObject: body) }
        guard let (d, r) = try? await URLSession.shared.data(for: req) else { return nil }
        return (d, (r as? HTTPURLResponse)?.statusCode ?? 500)
    }
    private func write(_ id: String, _ f: [String: Any], mask: [String]? = nil) async -> Bool {
        var q: [URLQueryItem] = []
        for m in mask ?? [] { q.append(URLQueryItem(name: "updateMask.fieldPaths", value: m)) }
        let r = await request("/events/\(id)", method: "PATCH", body: ["fields": f.mapValues { value($0) }], query: q)
        return (r?.1 ?? 500) < 300
    }
    private func openNaps() async -> [(String, Double)] {
        let filters: [[String: Any]] = [["fieldFilter": ["field": ["fieldPath": "cat"], "op": "EQUAL", "value": ["stringValue": "nap"]]],
                                        ["unaryFilter": ["field": ["fieldPath": "end"], "op": "IS_NULL"]]]
        guard let (d, c) = await request(":runQuery", method: "POST", body: ["structuredQuery": ["from": [["collectionId": "events"]], "where": ["compositeFilter": ["op": "AND", "filters": filters]], "limit": 10]]),
              c < 300, let rows = try? JSONSerialization.jsonObject(with: d) as? [[String: Any]] else { return [] }
        var out: [(String, Double)] = []
        for row in rows {
            guard let doc = row["document"] as? [String: Any], let name = doc["name"] as? String, let f = doc["fields"] as? [String: Any],
                  let atv = f["at"] as? [String: Any] else { continue }
            out.append((String(name.split(separator: "/").last ?? ""), Double((atv["integerValue"] as? String) ?? "") ?? 0))
        }
        guard let top = out.map({ $0.1 }).max() else { return [] }
        return out.filter { $0.1 >= top - 86_400_000 }.sorted { $0.1 < $1.1 }
    }
    private func newId() -> String { String((0..<20).map { _ in Array("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789").randomElement()! }) }

    /// one tap: feed / diaper / pump log the usual (same as the lock screen); sleep starts or ends the sleep
    @MainActor func log(_ kind: String) async {
        if busy || !ready { return }
        busy = true; defer { busy = false }
        let ms = NSNumber(value: Int64(Date().timeIntervalSince1970 * 1000)), me = (cfg["me"] as? String) ?? ""
        let tpl = cfg["tpl"] as? [String: Any] ?? [:]
        var ok = false, msg = ""
        if kind == "sleep" {
            let open = await openNaps()
            if date("sleepAt") != nil {
                if let first = open.first {
                    ok = await write(first.0, ["end": ms], mask: ["end"])
                    if ok { for extra in open.dropFirst() { _ = await request("/events/\(extra.0)", method: "DELETE", body: nil) } }
                } else { ok = true }
                if ok { hub["sleepAt"] = nil; hub["wakeAt"] = ms; msg = "Woke up" }
            } else if let running = open.first {
                ok = true; hub["sleepAt"] = NSNumber(value: running.1); msg = "Already sleeping"
            } else {
                ok = await write(newId(), ["cat": "nap", "at": ms, "by": me, "end": NSNull(), "quick": true])
                if ok { hub["sleepAt"] = ms; msg = "Sleep started" }
            }
        } else {
            let cat = kind == "feed" ? "feeding" : kind
            var f = tpl[kind] as? [String: Any] ?? [:]
            if kind == "diaper" && f["kind"] == nil { f["kind"] = "wet" }
            f["cat"] = cat; f["at"] = ms; f["by"] = me; f["quick"] = true
            ok = await write(newId(), f)
            if ok { hub[kind + "At"] = ms; msg = kind == "feed" ? "Feed logged" : kind == "diaper" ? "Diaper logged" : "Pumping logged" }
        }
        WKInterfaceDevice.current().play(ok ? .success : .failure)
        note = ok ? "✓ " + msg : "Couldn’t save · check iPhone"
        save()
        let shown = note
        Task { try? await Task.sleep(nanoseconds: 2_500_000_000); if self.note == shown { self.note = "" } }
    }
}

private func since(_ d: Date?, _ now: Date) -> String {
    guard let d = d else { return "–" }
    let m = max(0, Int(now.timeIntervalSince(d) / 60)), h = m / 60
    return h > 0 ? "\(h)h \(String(format: "%02d", m % 60))m" : "\(m)m"
}

struct GFWatchHome: View {
    @EnvironmentObject var store: GFWatchStore
    var body: some View {
        TimelineView(.periodic(from: .now, by: 30)) { tl in
            let now = tl.date
            Group {
                if !store.ready {
                    VStack(spacing: 8) {
                        Image(systemName: "iphone").font(.system(size: 28))
                        Text("Open Goldfox on your iPhone once.").font(.system(size: 15, weight: .bold, design: .rounded)).multilineTextAlignment(.center)
                    }
                } else if let sl = store.date("sleepAt") {
                    VStack(spacing: 6) {
                        Text("SLEEPING NOW").font(.system(size: 12, weight: .black, design: .rounded)).foregroundColor(.white.opacity(0.9))
                        Text(timerInterval: sl...Date.distantFuture, countsDown: false)
                            .font(.system(size: 34, weight: .black, design: .rounded)).monospacedDigit().foregroundColor(.white)
                        Button { Task { await store.log("sleep") } } label: {
                            Text("Woke up").font(.system(size: 17, weight: .black, design: .rounded)).foregroundColor(sleepDeep)
                                .frame(maxWidth: .infinity, minHeight: 44).background(Color.white, in: Capsule())
                        }.buttonStyle(.plain)
                        if !store.note.isEmpty { Text(store.note).font(.system(size: 12, weight: .bold, design: .rounded)) }
                    }
                    .padding(10).frame(maxWidth: .infinity, maxHeight: .infinity)
                    .background(RoundedRectangle(cornerRadius: 22, style: .continuous).fill(LinearGradient(colors: [sleepBlue, sleepDeep], startPoint: .topLeading, endPoint: .bottomTrailing)))
                    .overlay(RoundedRectangle(cornerRadius: 22, style: .continuous).stroke(goldGlow, lineWidth: 2.5))
                } else {
                    VStack(spacing: 6) {
                        HStack(spacing: 6) {
                            tile("feed", "Feed", "drop.fill", feedRose, feedSoft, since(store.date("feedAt"), now))
                            tile("diaper", "Diaper", "sparkles", diaperGold, diaperSoft, since(store.date("diaperAt"), now))
                        }
                        HStack(spacing: 6) {
                            tile("pump", "Pump", "bolt.heart.fill", pumpAqua, pumpSoft, since(store.date("pumpAt"), now))
                            tile("sleep", "Sleep", "moon.zzz.fill", sleepBlue, napSoft, "Start")
                        }
                        if !store.note.isEmpty { Text(store.note).font(.system(size: 12, weight: .bold, design: .rounded)) }
                    }
                }
            }
        }
    }
    private func tile(_ k: String, _ name: String, _ symbol: String, _ tint: Color, _ bg: Color, _ big: String) -> some View {
        Button { Task { await store.log(k) } } label: {
            VStack(spacing: 2) {
                ZStack { Circle().fill(tint).frame(width: 24, height: 24); Image(systemName: symbol).font(.system(size: 12, weight: .bold)).foregroundColor(ink) }
                Text(name).font(.system(size: 12, weight: .heavy, design: .rounded)).foregroundColor(.white.opacity(0.9))
                Text(big).font(.system(size: 15, weight: .black, design: .rounded)).monospacedDigit().foregroundColor(.white).lineLimit(1).minimumScaleFactor(0.6)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(RoundedRectangle(cornerRadius: 18, style: .continuous).fill(bg))
            .overlay(RoundedRectangle(cornerRadius: 18, style: .continuous).stroke(tint.opacity(0.6), lineWidth: 1.5))
        }
        .buttonStyle(.plain)
        .disabled(store.busy)
    }
}
