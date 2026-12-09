// Lock screen + Dynamic Island timer for a running sleep or breastfeed.
import WidgetKit
import SwiftUI
import ActivityKit
import AppIntents

private let honey = Color(red: 0xF5/255, green: 0xA5/255, blue: 0x24/255)   // Goldfox gold
private let goldGlow = Color(red: 1, green: 0xC9/255, blue: 0x3C/255)   // golden "well done" glow
private let ink = Color(red: 0.10, green: 0.13, blue: 0.20)
private let sleepBlue = Color(red: 0x94/255, green: 0x78/255, blue: 0xFF/255)
private let feedRose = Color(red: 0xFF/255, green: 0x6B/255, blue: 0x91/255)

private let contrCoral = Color(red: 0xFF/255, green: 0x7A/255, blue: 0x59/255)
private func accent(_ kind: String) -> Color { kind == "sleep" ? sleepBlue : kind == "contr" ? contrCoral : feedRose }
private func icon(_ kind: String) -> String { kind == "sleep" ? "moon.zzz.fill" : kind == "contr" ? "timer" : "heart.fill" }

private struct Elapsed: View {
    let since: Date
    var body: some View {
        Text(timerInterval: since...Date.distantFuture, countsDown: false)
            .monospacedDigit()
    }
}

private struct ActionPill: View {
    let label: String
    let url: String
    let filled: Bool
    let tint: Color
    var body: some View {
        Link(destination: URL(string: url)!) {
            Text(label)
                .font(.system(size: 20, weight: .heavy, design: .rounded))
                .padding(.horizontal, 14).padding(.vertical, 15)
                .frame(maxWidth: .infinity)
                .background(filled ? tint : Color.white.opacity(0.14), in: Capsule())
                .foregroundColor(filled ? ink : .white)
        }
    }
}

@available(iOS 16.1, *)
private struct Buttons: View {
    let ctx: ActivityViewContext<HoneyActivityAttributes>
    var body: some View {
        if ctx.attributes.kind == "sleep" {
            ActionPill(label: "Woke up", url: "honeybee://wake", filled: true, tint: accent("sleep"))
        } else if ctx.attributes.kind == "contr" {
            ActionPill(label: "Done", url: "honeybee://ctstop", filled: true, tint: accent("contr"))
        } else {
            HStack(spacing: 8) {
                ActionPill(label: ctx.state.side == "L" ? "Switch to right" : "Switch to left", url: "honeybee://switch", filled: false, tint: accent("feed"))
                ActionPill(label: "Done", url: "honeybee://done", filled: true, tint: accent("feed"))
            }
        }
    }
}

// ---------- quick-add grid: Feed · Diaper · Pumping · Sleep ----------
private let diaperGold = Color(red: 0xFF/255, green: 0xB7/255, blue: 0x40/255)   // Diaper amber
private let pumpPink = Color(red: 0x22/255, green: 0xCC/255, blue: 0xE8/255)   // Pumping aqua

private struct Since: View {
    let at: Date?
    var body: some View {
        // hours and minutes only ("1 hr, 14 min"), no ticking seconds
        if let at = at { Text(at, style: .relative) } else { Text("–") }
    }
}

/// Goldfox paw-print wallpaper, very faint, on every lock-screen tile (matches the app)
private struct Paws: View {
    var seed: String = ""
    // each tile shows a different slice of the pattern, so no two look identical
    var body: some View {
        let h = seed.unicodeScalars.reduce(7) { ($0 &* 31 &+ Int($1.value)) & 0xFFFF }
        Image("Paws").resizable(resizingMode: .tile)
            .frame(width: 640, height: 360)
            .offset(x: -CGFloat(h % 200), y: -CGFloat((h / 7) % 180))
            .opacity(0.0525).allowsHitTesting(false)
    }
}

private struct CfgKey: EnvironmentKey { static let defaultValue = "" }
extension EnvironmentValues { var hbCfg: String { get { self[CfgKey.self] } set { self[CfgKey.self] = newValue } } }

@available(iOS 16.2, *)
private struct QuickButton<Label: View>: View {
    @Environment(\.hbCfg) var cfg
    let kind: String
    @ViewBuilder let label: () -> Label
    var body: some View {
        if #available(iOS 17.0, *) {
            // LOCK-FIX2: no .invalidatableContent() here: on the lock screen it made taps miss the button and open the app instead
            Button(intent: QuickAddIntent(kind: kind, cfg: cfg)) { label() }.buttonStyle(.plain)
        } else {
            Link(destination: URL(string: "honeybee://add/\(kind)")!) { label() }
        }
    }
}

// tile backgrounds = the app's dark category colours (same as the big tiles on Home)
private let feedSoft = Color(red: 0x64/255, green: 0x36/255, blue: 0x4A/255)
private let diaperSoft = Color(red: 0x64/255, green: 0x50/255, blue: 0x2F/255)
private let pumpSoft = Color(red: 0x18/255, green: 0x54/255, blue: 0x64/255)
private let sleepDeep = Color(red: 0x5B/255, green: 0x3F/255, blue: 0xD9/255)
private let napSoft = Color(red: 0x45/255, green: 0x3E/255, blue: 0x78/255)

@available(iOS 16.2, *)
private struct Tile: View {
    let kind: String, name: String, symbol: String, tint: Color, bg: Color, since: Date?, note: String?, live: Bool
    var compact = false
    var height: CGFloat = 77   // a little shorter (62) when the next-nap bar sits above the buttons
    /// just logged from here: a golden "well done" glow (matches the app's golden moment)
    var done: Bool { note?.hasPrefix("✓") == true }
    var body: some View {
        if compact { small } else { wide }
    }
    var sparkle: some View {
        Image(systemName: "sparkles").font(.system(size: 12, weight: .bold)).foregroundColor(goldGlow)
            .shadow(color: goldGlow.opacity(0.9), radius: 3).padding(6)
    }
    /// narrow version (three in a row, while baby sleeps)
    var small: some View {
        QuickButton(kind: kind) {
            VStack(spacing: 2) {
                HStack(spacing: 5) {
                    ZStack {
                        Circle().fill(tint).frame(width: 26, height: 26)
                        Image(systemName: symbol).font(.system(size: 13, weight: .bold)).foregroundColor(ink)
                    }
                    Text(name).font(.system(size: 15, weight: .heavy, design: .rounded)).foregroundColor(.white.opacity(0.92)).lineLimit(1).minimumScaleFactor(0.7)
                }
                Since(at: since).font(.system(size: 16, weight: .black, design: .rounded)).monospacedDigit()
                    .foregroundColor(.white).lineLimit(1).minimumScaleFactor(0.55)
                if let note = note {
                    Text(note).font(.system(size: 9, weight: .bold, design: .rounded)).foregroundColor(.white.opacity(0.8)).lineLimit(1).minimumScaleFactor(0.7)
                }
            }
            .padding(.horizontal, 5)
            .frame(maxWidth: .infinity, minHeight: 68, maxHeight: 68)
            .background(RoundedRectangle(cornerRadius: 16, style: .continuous).fill(bg))
            .overlay(Paws(seed: kind).clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous)))
            .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).stroke(done ? goldGlow : tint.opacity(0.45), lineWidth: done ? 2.5 : 1.5))
            .shadow(color: done ? goldGlow.opacity(0.6) : .clear, radius: 6)
            .overlay(alignment: .topTrailing) { if done { sparkle } }
        }
    }
    var wide: some View {
        QuickButton(kind: kind) {
            HStack(spacing: 10) {
                if done && kind == "sleep" {
                    // just woke up: Goldie's awake face with a golden ring
                    Image("GoldieAwake").resizable().scaledToFill().frame(width: height < 70 ? 42 : 50, height: height < 70 ? 42 : 50).clipShape(Circle())
                        .overlay(Circle().stroke(goldGlow, lineWidth: 2.5)).shadow(color: goldGlow.opacity(0.8), radius: 5)
                } else {
                    ZStack {
                        Circle().fill(tint).frame(width: height < 70 ? 42 : 50, height: height < 70 ? 42 : 50)
                        Image(systemName: symbol).font(.system(size: height < 70 ? 20 : 23, weight: .bold)).foregroundColor(ink)
                    }
                }
                VStack(alignment: .leading, spacing: 0) {
                    Text(name).font(.system(size: 17, weight: .heavy, design: .rounded)).foregroundColor(.white.opacity(0.92)).lineLimit(1)
                    Since(at: since).font(.system(size: 20, weight: .black, design: .rounded)).monospacedDigit()
                        .foregroundColor(.white).lineLimit(1).minimumScaleFactor(0.6)
                    if let note = note {
                        Text(note).font(.system(size: 11, weight: .bold, design: .rounded)).foregroundColor(.white.opacity(0.8)).lineLimit(1).minimumScaleFactor(0.8)
                    }
                }
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 10)
            .frame(maxWidth: .infinity, minHeight: height, maxHeight: height, alignment: .leading)
            .background(
                RoundedRectangle(cornerRadius: 18, style: .continuous)
                    .fill(bg)
            )
            .overlay(Paws(seed: kind + name).clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous)))
            .overlay(RoundedRectangle(cornerRadius: 18, style: .continuous).stroke(done ? goldGlow : live ? tint : tint.opacity(0.45), lineWidth: done || live ? 2.5 : 1.5))
            .shadow(color: done ? goldGlow.opacity(0.6) : .clear, radius: 6)
            .overlay(alignment: .topTrailing) { if done { sparkle } }
        }
    }
}

/// Thin gold bar above the buttons: the sleepy window (the app's estimate); calm wording once it has passed, never "nap time now".
@available(iOS 16.2, *)
private struct NapBar: View {
    let from: Date, to: Date, now: Bool
    var late = false
    func hm(_ d: Date) -> String { let f = DateFormatter(); f.timeStyle = .short; f.dateStyle = .none; return f.string(from: d) }
    var body: some View {
        HStack(spacing: 5) {
            Image(systemName: late ? "moon" : "zzz").font(.system(size: 12, weight: .heavy))
            Text(late ? "Good time for a nap" : now ? "Sleepy window now · until \(hm(to))" : "Sleepy window \(hm(from)) – \(hm(to))")
        }
            .font(.system(size: 14, weight: .heavy, design: .rounded)).foregroundColor(ink)
            .lineLimit(1).minimumScaleFactor(0.7)
            .frame(maxWidth: .infinity, minHeight: 26, maxHeight: 26)
            .background(LinearGradient(colors: [honey, Color(red: 1, green: 0xD6/255, blue: 0x6B/255), honey], startPoint: .leading, endPoint: .trailing), in: Capsule())
            .overlay(Capsule().stroke(now ? Color(red: 1, green: 0.95, blue: 0.77) : .clear, lineWidth: 2))
            .shadow(color: goldGlow.opacity(0.55), radius: 5)
    }
}

@available(iOS 16.2, *)
private struct HubGrid: View {
    let h: HoneyActivityAttributes.Hub
    func act(_ k: String) -> String { h.oneTap == true ? k : "pick:" + k }
    func note(_ k: String) -> String? { h.flashKind == k ? h.flash : nil }
    /// the 3 pump amounts closest to the last one used
    func pump3() -> [Int] {
        let pm: [Int] = h.pumpMl ?? [90, 120, 150]
        if pm.count <= 3 { return pm }
        let lp: Int = h.lastPump ?? pm[pm.count / 2]
        let near = pm.sorted { (a: Int, b: Int) -> Bool in abs(a - lp) == abs(b - lp) ? a < b : abs(a - lp) < abs(b - lp) }
        return Array(near.prefix(3)).sorted()
    }
    func pumpLbl(_ ml: Int) -> String {
        let pm: [Int] = h.pumpMl ?? [], pl: [String] = h.pumpLbls ?? []
        if let i = pm.firstIndex(of: ml), i < pl.count { return pl[i] }
        return "\(ml) ml"
    }
    /// the usual bottle amount, when the app hasn't sent one per kind of milk yet
    func usualFeed() -> Int {
        if let l = h.lastFeed, let last = l.split(separator: ":").last, let ml = Int(last) { return ml }
        if let fm = h.feedMl, !fm.isEmpty { return fm[fm.count / 2] }
        return 90
    }
    var body: some View {
        // LOCK-E: today's four tiles, name on top, the lower part split into one-tap buttons
        let p3 = pump3(), fml = h.formulaMl ?? usualFeed(), bml = h.bmMl ?? usualFeed()
        let bar = h.sleepAt == nil && h.napFrom != nil && h.napTo != nil
        let th: CGFloat = bar ? 62 : 77
        VStack(spacing: 4) {
            if bar, let f = h.napFrom, let t = h.napTo { NapBar(from: f, to: t, now: h.napNow == true, late: h.napLate == true) }
            HStack(spacing: 4) {
                SplitTile(name: "Pump", since: h.pumpAt, note: note("pump"), tint: pumpPink, bg: pumpSoft,
                          parts: p3.map { SplitPart(kind: "pump:\($0)", big: pumpLbl($0), small: nil) }, chosen: h.chosen, height: th)
                SplitTile(name: "Diaper", since: h.diaperAt, note: note("diaper"), tint: diaperGold, bg: diaperSoft,
                          parts: [SplitPart(kind: "diaper:wet", big: "Pee", small: nil), SplitPart(kind: "diaper:dirty", big: "Poop", small: nil),
                                  SplitPart(kind: "diaper:both", big: "Both", small: nil)], chosen: h.chosen, height: th)
            }
            HStack(spacing: 4) {
                SplitTile(name: "Feed", since: h.feedAt, note: note("feed"), tint: feedRose, bg: feedSoft,
                          parts: [SplitPart(kind: "feed:formula:\(fml)", big: "Formula", small: h.formulaLbl ?? "\(fml) ml"),
                                  SplitPart(kind: "feed:breastmilk:\(bml)", big: "Pumped", small: h.bmLbl ?? "\(bml) ml"),
                                  SplitPart(kind: "bfstart", big: "Breast", small: "start timer")], chosen: h.chosen, height: th, small: true)
                if let since = h.sleepAt {
                    SplitTile(name: "Asleep", since: since, note: note("sleep"), tint: sleepBlue, bg: sleepDeep,
                              parts: [SplitPart(kind: "sleep:wake", big: "Woke up", small: nil)], chosen: nil, height: th, live: true)
                } else {
                    SplitTile(name: "Awake", since: h.wakeAt, note: note("sleep"), tint: sleepBlue, bg: napSoft,
                              parts: [SplitPart(kind: "sleep:start", big: "Start sleep", small: nil)], chosen: nil, height: th)
                }
            }
        }
    }
}

struct SplitPart { let kind: String, big: String, small: String? }

/// LOCK-E: one tile = name and time on top, one-tap buttons below. Tapped: that button turns green with ✓ while it
/// saves, then the tile glows gold with "✓ 10:42 · edit ›" (tapping the top line opens the app to fix it).
@available(iOS 16.2, *)
private struct SplitTile: View {
    let name: String, since: Date?, note: String?, tint: Color, bg: Color
    let parts: [SplitPart]
    var chosen: String?
    var height: CGFloat = 77
    var live = false
    var small = false
    var done: Bool { note?.hasPrefix("✓") == true }
    var body: some View {
        VStack(spacing: 3) {
            HStack(spacing: 5) {
                Text(name).font(.system(size: 13, weight: .black, design: .rounded)).foregroundColor(.white)
                if let n = note {
                    Text(n).font(.system(size: 12, weight: .heavy, design: .rounded)).foregroundColor(done ? goldGlow : .white.opacity(0.9))
                } else {
                    Since(at: since).font(.system(size: 12, weight: .heavy, design: .rounded)).monospacedDigit().foregroundColor(.white.opacity(0.8))
                }
                Spacer(minLength: 0)
            }
            .lineLimit(1).minimumScaleFactor(0.7)
            .padding(.horizontal, 8).padding(.top, 4)
            HStack(spacing: 3) {
                ForEach(Array(parts.enumerated()), id: \.offset) { _, p in
                    let on = chosen == p.kind
                    QuickButton(kind: p.kind) {
                        VStack(spacing: 0) {
                            Text(on ? "✓ " + p.big : p.big)
                                .font(.system(size: parts.count == 1 ? 18 : small ? 13 : 15, weight: .black, design: .rounded))
                                .foregroundColor(on ? ink : .white).lineLimit(1).minimumScaleFactor(0.6)
                            if let sm = p.small {
                                Text(sm).font(.system(size: 9.5, weight: .bold, design: .rounded))
                                    .foregroundColor(on ? ink.opacity(0.75) : .white.opacity(0.8)).lineLimit(1).minimumScaleFactor(0.7)
                            }
                        }
                        .padding(.horizontal, 2)
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .background(on ? doneGreen : Color.white.opacity(0.13), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
                    }
                }
            }
            .padding(.horizontal, 3).padding(.bottom, 3)
        }
        .frame(maxWidth: .infinity, minHeight: height, maxHeight: height)
        .background(RoundedRectangle(cornerRadius: 16, style: .continuous).fill(bg))
        .overlay(Paws(seed: name).clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous)).allowsHitTesting(false))
        .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).stroke(done || live ? goldGlow : tint.opacity(0.45), lineWidth: done || live ? 2.5 : 1.5).allowsHitTesting(false))
        .shadow(color: done || live ? goldGlow.opacity(0.6) : .clear, radius: 6)
    }
}

/// One tall button filling half a card: big icon, name, big time.
@available(iOS 16.2, *)
private struct BigTile: View {
    let kind: String, name: String, symbol: String, tint: Color, bg: Color, since: Date?, note: String?, live: Bool
    var body: some View {
        QuickButton(kind: kind) {
            VStack(spacing: 5) {
                ZStack {
                    Circle().fill(tint).frame(width: 62, height: 62)
                    Image(systemName: symbol).font(.system(size: 28, weight: .bold)).foregroundColor(ink)
                }
                Text(name).font(.system(size: 21, weight: .heavy, design: .rounded)).foregroundColor(.white.opacity(0.92)).lineLimit(1)
                Since(at: since).font(.system(size: 22, weight: .black, design: .rounded)).monospacedDigit()
                    .foregroundColor(.white).lineLimit(1).minimumScaleFactor(0.6).multilineTextAlignment(.center)
                if let note = note {
                    Text(note).font(.system(size: 11, weight: .bold, design: .rounded)).foregroundColor(.white.opacity(0.8)).lineLimit(1).minimumScaleFactor(0.7)
                }
            }
            .padding(.horizontal, 8)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(
                RoundedRectangle(cornerRadius: 20, style: .continuous)
                    .fill(bg)
            )
            .overlay(Paws(seed: kind + "big").clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous)))
            .overlay(RoundedRectangle(cornerRadius: 20, style: .continuous).stroke(live ? tint : tint.opacity(0.45), lineWidth: live ? 3 : 1.5))
        }
    }
}

/// A choice button inside an opened card (e.g. "60 ml"): one tap logs it.
@available(iOS 16.2, *)
private struct Choice: View {
    let action: String, big: String, small: String?, tint: Color, bg: Color
    var chosen = false           // just tapped: green with ✓ while it saves (nothing is highlighted before you tap)
    var body: some View {
        QuickButton(kind: action) {
            VStack(spacing: 1) {
                Text(chosen ? "✓ " + big : big).font(.system(size: 22, weight: .black, design: .rounded)).foregroundColor(chosen ? ink : .white).lineLimit(1).minimumScaleFactor(0.6)
                if let small = small {
                    Text(small).font(.system(size: 12, weight: .bold, design: .rounded)).foregroundColor(chosen ? ink.opacity(0.75) : .white.opacity(0.75)).lineLimit(1).minimumScaleFactor(0.7)
                }
            }
            .padding(.horizontal, 4)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(chosen ? doneGreen : bg, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            .overlay(Paws(seed: action).clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous)))
            .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).stroke(chosen ? doneGreen : tint.opacity(0.55), lineWidth: chosen ? 2.5 : 1.5))
        }
    }
}

private let doneGreen = Color(red: 0x3B/255, green: 0xD0/255, blue: 0x7A/255)

/// Feed card switch (Formula / Breastmilk, stacked on the left): tap to choose the type; the chosen one is
/// filled pink with ✓. Tapping an amount then logs that type.
@available(iOS 16.2, *)
private struct TypeTab: View {
    let type: String, label: String, symbol: String, on: Bool
    var body: some View {
        QuickButton(kind: "ftype:" + type) {
            VStack(spacing: 2) {
                Image(systemName: on ? "checkmark.circle.fill" : symbol).font(.system(size: 16, weight: .bold)).foregroundColor(on ? ink : feedRose)
                Text(label).font(.system(size: 12, weight: .heavy, design: .rounded)).foregroundColor(on ? ink : .white.opacity(0.75)).lineLimit(1).minimumScaleFactor(0.7)
            }
            .padding(.horizontal, 3)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(on ? feedRose : Color.white.opacity(0.08), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(on ? feedRose : Color.white.opacity(0.18), lineWidth: on ? 2.5 : 1.5))
        }
    }
}

/// ✕: close the choices without logging.
@available(iOS 16.2, *)
private struct CloseChoices: View {
    var body: some View {
        QuickButton(kind: "pick:none") {
            Image(systemName: "xmark").font(.system(size: 18, weight: .heavy)).foregroundColor(.white.opacity(0.85))
                .frame(width: 44).frame(maxHeight: .infinity)
                .background(Color.white.opacity(0.12), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
        }
    }
}

/// While breastfeeding the card shows only this: Left / Right (tap to switch, the active side glows gold
/// and counts up) and a big Done. Text is centred. After Done the normal grid comes back.
@available(iOS 16.2, *)
private struct BreastfeedPanel: View {
    let h: HoneyActivityAttributes.Hub
    func secs(_ s: String) -> Double { Double((s == "L" ? h.bfL : h.bfR) ?? 0) / 1000 }
    func clock(_ t: Double) -> String {
        let n = Int(t), hr = n / 3600, m = (n % 3600) / 60, s = n % 60
        return hr > 0 ? String(format: "%d:%02d:%02d", hr, m, s) : String(format: "%d:%02d", m, s)
    }
    var body: some View {
        let side = h.bfSide ?? "L", seg = h.bfSeg ?? Date()
        let total = seg.addingTimeInterval(-(secs("L") + secs("R")))
        VStack(spacing: 4) {
            HStack(spacing: 7) {
                Spacer(minLength: 0)
                Image("GoldieAwake").resizable().scaledToFill().frame(width: 26, height: 26).clipShape(Circle())
                    .overlay(Circle().stroke(feedRose, lineWidth: 2))
                Text("BREASTFEEDING ·").font(.system(size: 13, weight: .black, design: .rounded)).foregroundColor(.white.opacity(0.9))
                Text(timerInterval: total...Date.distantFuture, countsDown: false)
                    .font(.system(size: 17, weight: .black, design: .rounded)).monospacedDigit().foregroundColor(.white)
                    .frame(width: 66, alignment: .leading)
                Spacer(minLength: 0)
            }
            .frame(height: 28)
            HStack(spacing: 4) {
                sideButton("L", on: side == "L", seg: seg)
                sideButton("R", on: side == "R", seg: seg)
            }
            QuickButton(kind: "bf:done") {
                Text("Done")
                    .font(.system(size: 20, weight: .black, design: .rounded)).foregroundColor(ink)
                    .frame(maxWidth: .infinity, minHeight: 46, maxHeight: 46)
                    .background(feedRose, in: Capsule())
            }
        }
    }
    func sideButton(_ s: String, on: Bool, seg: Date) -> some View {
        QuickButton(kind: "bf:" + s) {
            VStack(spacing: 0) {
                Text(s == "L" ? "LEFT" : "RIGHT").font(.system(size: 13, weight: .black, design: .rounded))
                    .foregroundColor(on ? ink : .white.opacity(0.85))
                Group {
                    if on { Text(timerInterval: seg.addingTimeInterval(-secs(s))...Date.distantFuture, countsDown: false) }
                    else { Text(clock(secs(s))) }
                }
                .font(.system(size: 28, weight: .black, design: .rounded)).monospacedDigit()
                .multilineTextAlignment(.center).foregroundColor(on ? ink : .white)
                .lineLimit(1).minimumScaleFactor(0.6)
                Text(on ? "feeding now" : "tap to switch").font(.system(size: 11, weight: .bold, design: .rounded))
                    .foregroundColor(on ? ink.opacity(0.8) : .white.opacity(0.75))
            }
            .frame(maxWidth: .infinity, minHeight: 76, maxHeight: 76)
            .background(RoundedRectangle(cornerRadius: 18, style: .continuous).fill(on ? feedRose : feedSoft))
            .overlay(Paws(seed: "bf" + s).clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous)))
            .overlay(RoundedRectangle(cornerRadius: 18, style: .continuous).stroke(on ? goldGlow : feedRose.opacity(0.45), lineWidth: on ? 2.5 : 1.5))
            .shadow(color: on ? goldGlow.opacity(0.6) : .clear, radius: 6)
        }
    }
}

@available(iOS 16.2, *)
private struct HubView: View {
    let ctx: ActivityViewContext<HoneyActivityAttributes>
    var body: some View {
        // choices left open close by themselves after a few seconds (the card is marked stale): all buttons again
        let h: HoneyActivityAttributes.Hub = {
            var x = ctx.state.hub ?? HoneyActivityAttributes.Hub(feedLbl: "Feed", diaperLbl: "Diaper", pumpLbl: "Pump")
            if ctx.isStale { x.pick = nil; x.chosen = nil }   // LOCK-FIX: a choice still "saving" can't stay stuck either
            return x
        }()
        let note: (String) -> String? = { k in h.flashKind == k ? h.flash : nil }
        let sleeping = h.sleepAt != nil
        let fm = Array((h.feedMl ?? [30, 60, 90]).prefix(6)), fl = h.feedLbls ?? fm.map { "\($0) ml" }
        let pm = Array((h.pumpMl ?? [60, 120, 180]).prefix(4)), pl = h.pumpLbls ?? pm.map { "\($0) ml" }
        Group {
            if h.bfSide != nil {
                BreastfeedPanel(h: h)
            } else if h.pick == "feed" {
                // Feed opened: Formula / Breastmilk switch on the left (chosen one highlighted), two rows of
                // amounts (up to 6); tapping an amount logs it as the chosen type
                let ft = h.feedType ?? h.lastFeed?.split(separator: ":").first.map { String($0) } ?? "formula"
                let rows = [Array(fm.enumerated().prefix(3)), Array(fm.enumerated().dropFirst(3))].filter { !$0.isEmpty }
                HStack(spacing: 4) {
                    VStack(spacing: 4) {
                        TypeTab(type: "formula", label: "Formula", symbol: "takeoutbag.and.cup.and.straw.fill", on: ft == "formula")
                        TypeTab(type: "breastmilk", label: "Breastmilk", symbol: "drop.fill", on: ft == "breastmilk")
                    }
                    .frame(width: 80)
                    VStack(spacing: 4) {
                        ForEach(Array(rows.enumerated()), id: \.offset) { _, row in
                            HStack(spacing: 4) {
                                ForEach(row, id: \.offset) { i, ml in
                                    Choice(action: "feed:\(ft):\(ml)", big: i < fl.count ? fl[i] : "\(ml) ml", small: nil, tint: feedRose, bg: feedSoft, chosen: h.chosen == "feed:\(ft):\(ml)")
                                }
                            }
                        }
                    }
                    CloseChoices()
                }
            } else if h.pick == "diaper" {
                HStack(spacing: 4) {
                    Choice(action: "diaper:wet", big: "Pee", small: nil, tint: diaperGold, bg: diaperSoft, chosen: h.chosen == "diaper:wet")
                    Choice(action: "diaper:dirty", big: "Poop", small: nil, tint: diaperGold, bg: diaperSoft, chosen: h.chosen == "diaper:dirty")
                    Choice(action: "diaper:both", big: "Both", small: "Pee + Poop", tint: diaperGold, bg: diaperSoft, chosen: h.chosen == "diaper:both")
                    CloseChoices()
                }
            } else if h.pick == "pump" {
                HStack(spacing: 4) {
                    ForEach(Array(pm.enumerated()), id: \.offset) { i, ml in
                        Choice(action: "pump:\(ml)", big: i < pl.count ? pl[i] : "\(ml) ml", small: h.pumpSide, tint: pumpPink, bg: pumpSoft, chosen: h.chosen == "pump:\(ml)")
                    }
                    CloseChoices()
                }
            } else {
                HubGrid(h: h)
            }
        }
        .transition(.identity)          // switch menus instantly, no slow cross-fade
        .animation(nil, value: h.pick)
        .frame(height: 158)
        .padding(1)
        .environment(\.hbCfg, h.cfg ?? "")
    }
}

@available(iOS 16.1, *)
private struct LockView: View {
    let ctx: ActivityViewContext<HoneyActivityAttributes>
    var body: some View {
        let kind = ctx.attributes.kind
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .center, spacing: 12) {
                Image(kind == "sleep" ? "GoldieSleepy" : "GoldieAwake").resizable().scaledToFill()
                    .frame(width: 46, height: 46).clipShape(Circle())
                    .overlay(Circle().stroke(accent(kind), lineWidth: 2.5))
                VStack(alignment: .leading, spacing: 2) {
                    Text(ctx.state.title).font(.system(size: 16, weight: .bold, design: .rounded)).foregroundColor(.white)
                    Text(ctx.attributes.babyName.isEmpty ? "Goldfox" : ctx.attributes.babyName)
                        .font(.system(size: 13, weight: .semibold, design: .rounded)).foregroundColor(.white.opacity(0.65))
                }
                Spacer()
                Elapsed(since: ctx.state.startedAt)
                    .font(.system(size: 30, weight: .heavy, design: .rounded))
                    .foregroundColor(accent(kind))
                    .multilineTextAlignment(.trailing)
                    .frame(maxWidth: 130, alignment: .trailing)
            }
            Buttons(ctx: ctx)
        }
        .padding(16)
    }
}

@available(iOS 16.1, *)
struct HoneyLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: HoneyActivityAttributes.self) { ctx in
            Group {
                if ctx.attributes.kind.hasPrefix("hub") { HubView(ctx: ctx) } else { LockView(ctx: ctx) }
            }
                .activityBackgroundTint(Color(red: 0.09, green: 0.10, blue: 0.15).opacity(0.92))
                .activitySystemActionForegroundColor(honey)
                .widgetURL(URL(string: ctx.attributes.kind.hasPrefix("hub") ? "honeybee://log" : "honeybee://open"))
        } dynamicIsland: { ctx in
            let hubSleep = ctx.state.hub?.sleepAt
            let kind = ctx.attributes.kind.hasPrefix("hub") ? (hubSleep != nil ? "sleep" : "feed") : ctx.attributes.kind
            let since = ctx.attributes.kind.hasPrefix("hub") ? (hubSleep ?? ctx.state.hub?.feedAt ?? Date()) : ctx.state.startedAt
            let title = ctx.attributes.kind.hasPrefix("hub") ? (hubSleep != nil ? "Sleeping" : "Since last feed") : ctx.state.title
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Label { Text(title).font(.system(size: 15, weight: .bold, design: .rounded)) }
                        icon: { Image(systemName: icon(kind)).foregroundColor(accent(kind)) }
                        .padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Elapsed(since: since)
                        .font(.system(size: 22, weight: .heavy, design: .rounded))
                        .foregroundColor(accent(kind))
                        .frame(maxWidth: 110, alignment: .trailing)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    if ctx.attributes.kind.hasPrefix("hub"), let h = ctx.state.hub, h.bfSide != nil { BreastfeedPanel(h: h).padding(.top, 4).environment(\.hbCfg, h.cfg ?? "") }
                    else if ctx.attributes.kind.hasPrefix("hub"), let h = ctx.state.hub { HubGrid(h: h).padding(.top, 4).environment(\.hbCfg, h.cfg ?? "") }
                    else { Buttons(ctx: ctx).padding(.top, 4) }
                }
            } compactLeading: {
                Image(systemName: icon(kind)).foregroundColor(accent(kind))
            } compactTrailing: {
                Elapsed(since: since).frame(maxWidth: 56).foregroundColor(accent(kind)).font(.system(size: 14, weight: .bold, design: .rounded))
            } minimal: {
                Image(systemName: icon(kind)).foregroundColor(accent(kind))
            }
            .widgetURL(URL(string: "honeybee://open"))
        }
    }
}

// ---------- WIDGET-A: home-screen and lock-screen widgets (WIDGET-B keeps them fresh) ----------
// Data: the app's copy in the shared keychain (GFShare), topped up with the family's latest times (meta/now, one
// small read about once an hour, or right away after a silent push). Text is redrawn every minute ("1h 14m").

struct GFSnap {
    var feedAt: Date?, diaperAt: Date?, pumpAt: Date?, sleepAt: Date?, wakeAt: Date?
    var napFrom: Date?, napTo: Date?
    var feedNote = "Feed", diaperNote = "Diaper", pumpNote = "Pump"
    var ok = false
    static func from(_ o: [String: Any]) -> GFSnap {
        let h = o["hub"] as? [String: Any] ?? [:]
        func d(_ k: String) -> Date? { (h[k] as? NSNumber).map { Date(timeIntervalSince1970: $0.doubleValue / 1000) } }
        var s = GFSnap()
        s.feedAt = d("feedAt"); s.diaperAt = d("diaperAt"); s.pumpAt = d("pumpAt"); s.sleepAt = d("sleepAt"); s.wakeAt = d("wakeAt")
        s.napFrom = d("napFrom"); s.napTo = d("napTo")
        s.feedNote = (h["feedLbl"] as? String) ?? "Feed"
        s.diaperNote = (h["diaperLbl"] as? String) ?? "Diaper"
        s.pumpNote = (h["pumpLbl"] as? String) ?? "Pump"
        s.ok = !h.isEmpty
        return s
    }
    static var sample: GFSnap {
        let n = Date()
        var s = GFSnap()
        s.feedAt = n.addingTimeInterval(-74 * 60); s.diaperAt = n.addingTimeInterval(-32 * 60); s.pumpAt = n.addingTimeInterval(-125 * 60)
        s.wakeAt = n.addingTimeInterval(-48 * 60); s.feedNote = "Formula 70 ml"; s.diaperNote = "Pee"; s.ok = true
        return s
    }
}

struct GFEntry: TimelineEntry { let date: Date; let s: GFSnap }

struct GFProvider: TimelineProvider {
    func placeholder(in context: Context) -> GFEntry { GFEntry(date: Date(), s: .sample) }
    func getSnapshot(in context: Context, completion: @escaping (GFEntry) -> Void) {
        let s = GFSnap.from(GFShare.load())
        completion(GFEntry(date: Date(), s: s.ok ? s : .sample))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<GFEntry>) -> Void) {
        Task {
            var o = GFShare.load()
            // top up with the family's latest times (never saved back: the app's copy stays the source).
            // LOCK-FIX: not right after this phone changed them (a tap here, or the app just open): redraw at once
            let fresh = Date().timeIntervalSince1970 * 1000 - ((o["hubAt"] as? NSNumber)?.doubleValue ?? 0) < 120_000
            if !fresh, let now = await GFProvider.fetchNow(o["q"] as? [String: Any] ?? [:]) {
                o["hub"] = GFShare.merged(o["hub"] as? [String: Any] ?? [:], now: now, hubAt: o["hubAt"])
            }
            let s = GFSnap.from(o), start = Date()
            let entries = (0..<60).map { GFEntry(date: start.addingTimeInterval(Double($0) * 60), s: s) }
            completion(Timeline(entries: entries, policy: .atEnd))
        }
    }
    /// the family's latest times (families/<code>/meta/now, kept by the family program): one small read
    static func fetchNow(_ c: [String: Any]) async -> [String: Any]? {
        guard let p = c["project"] as? String, let fam = c["family"] as? String, !fam.isEmpty,
              var comp = URLComponents(string: "https://firestore.googleapis.com/v1/projects/\(p)/databases/(default)/documents/families/\(fam)/meta/now") else { return nil }
        if let k = c["apiKey"] as? String { comp.queryItems = [URLQueryItem(name: "key", value: k)] }
        guard let url = comp.url else { return nil }
        var req = URLRequest(url: url)
        req.timeoutInterval = 8
        if let t = await HoneyQuick.idToken(c) { req.setValue("Bearer \(t)", forHTTPHeaderField: "Authorization") }
        guard let (d, r) = try? await URLSession.shared.data(for: req), (r as? HTTPURLResponse)?.statusCode == 200,
              let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any], let f = o["fields"] as? [String: Any] else { return nil }
        var out: [String: Any] = [:]
        for (k, v) in f {
            guard let x = v as? [String: Any] else { continue }
            if let i = x["integerValue"] as? String, let n = Double(i) { out[k] = NSNumber(value: n) }
            else if let n = x["doubleValue"] as? Double { out[k] = NSNumber(value: n) }
        }
        return out
    }
}

/// "1h 14m" / "32m" / "–"
private func gfSince(_ d: Date?, _ now: Date) -> String {
    guard let d = d else { return "–" }
    let m = max(0, Int(now.timeIntervalSince(d) / 60)), h = m / 60
    return h > 0 ? "\(h)h \(String(format: "%02d", m % 60))m" : m == 0 ? "Now" : "\(m)m"   // "Now": the tap just logged it
}
/// "0:42" for a running sleep
private func gfClock(_ d: Date, _ now: Date) -> String {
    let m = max(0, Int(now.timeIntervalSince(d) / 60))
    return "\(m / 60):\(String(format: "%02d", m % 60))"
}
private func gfTime(_ d: Date) -> String { let f = DateFormatter(); f.timeStyle = .short; f.dateStyle = .none; return f.string(from: d) }

private struct GFTheme {
    let dark: Bool
    var bg: Color { dark ? Color(red: 0x1F/255, green: 0x28/255, blue: 0x36/255) : Color(red: 1, green: 0xF6/255, blue: 0xE9/255) }
    var fg: Color { dark ? Color(red: 1, green: 0xF6/255, blue: 0xE9/255) : Color(red: 0x2A/255, green: 0x23/255, blue: 0x40/255) }
    func tile(_ k: String) -> Color {
        switch k {
        case "feed": return dark ? feedSoft : Color(red: 1, green: 0xE0/255, blue: 0xE8/255)
        case "diaper": return dark ? diaperSoft : Color(red: 1, green: 0xF0/255, blue: 0xD2/255)
        case "pump": return dark ? pumpSoft : Color(red: 0xD7/255, green: 0xF6/255, blue: 0xFB/255)   // sleep:start and others: sleep colours
        default: return dark ? napSoft : Color(red: 0xEC/255, green: 0xE6/255, blue: 0xFF/255)
        }
    }
}

private struct GFDot: View {
    let symbol: String, tint: Color
    var size: CGFloat = 26
    var body: some View {
        ZStack {
            Circle().fill(tint).frame(width: size, height: size)
            Image(systemName: symbol).font(.system(size: size * 0.5, weight: .bold)).foregroundColor(ink)
        }
    }
}

private extension View {
    @ViewBuilder func gfBackground(_ c: Color, pad: Bool = true) -> some View {
        if #available(iOSApplicationExtension 17.0, *) { self.containerBackground(c, for: .widget) }
        else if pad { self.padding(12).background(c) }
        else { self.background(c) }
    }
}

/// running sleep: purple tile with the golden edge (widgets can't animate, so no moving shine here)
private struct GFSleepTile: View {
    let at: Date, now: Date
    var compact = false
    var body: some View {
        HStack(spacing: 8) {
            GFDot(symbol: "moon.zzz.fill", tint: .white.opacity(0.9), size: compact ? 24 : 30)
            VStack(alignment: .leading, spacing: 0) {
                Text("SLEEPING NOW").font(.system(size: compact ? 9 : 10.5, weight: .black, design: .rounded)).foregroundColor(.white.opacity(0.9))
                Text(gfClock(at, now)).font(.system(size: compact ? 20 : 26, weight: .black, design: .rounded)).monospacedDigit().foregroundColor(.white)
            }
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 10).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .background(RoundedRectangle(cornerRadius: 16, style: .continuous).fill(LinearGradient(colors: [sleepBlue, sleepDeep], startPoint: .topLeading, endPoint: .bottomTrailing)))
        .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).stroke(goldGlow, lineWidth: 2.5))
    }
}

private struct GFRow: View {
    let symbol: String, tint: Color, big: String, small: String, fg: Color
    var body: some View {
        HStack(spacing: 7) {
            GFDot(symbol: symbol, tint: tint)
            VStack(alignment: .leading, spacing: 0) {
                Text(big).font(.system(size: 17, weight: .black, design: .rounded)).monospacedDigit().foregroundColor(fg).lineLimit(1).minimumScaleFactor(0.7)
                Text(small).font(.system(size: 11, weight: .bold, design: .rounded)).foregroundColor(fg.opacity(0.7)).lineLimit(1).minimumScaleFactor(0.7)
            }
            Spacer(minLength: 0)
        }
    }
}

/// WIDGET-A1 · small "Since last"
struct GFSinceView: View {
    let e: GFEntry
    @Environment(\.colorScheme) var cs
    var body: some View {
        let t = GFTheme(dark: cs == .dark), s = e.s, now = e.date
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text(s.sleepAt != nil ? "SLEEPING" : "SINCE LAST").font(.system(size: 10, weight: .black, design: .rounded)).foregroundColor(t.fg.opacity(0.65))
                Spacer()
                Image(systemName: "chevron.right").font(.system(size: 10, weight: .black)).foregroundColor(t.fg.opacity(0.5))
            }
            if !s.ok {
                Spacer()
                Text("Open Goldfox once to start.").font(.system(size: 14, weight: .heavy, design: .rounded)).foregroundColor(t.fg)
                Spacer()
            } else if let sl = s.sleepAt {
                GFSleepTile(at: sl, now: now)
                GFRow(symbol: "drop.fill", tint: feedRose, big: gfSince(s.feedAt, now), small: "Feed", fg: t.fg)
            } else {
                GFRow(symbol: "drop.fill", tint: feedRose, big: gfSince(s.feedAt, now), small: s.feedNote, fg: t.fg)
                GFRow(symbol: "sun.max.fill", tint: sleepBlue, big: gfSince(s.wakeAt, now), small: "Awake", fg: t.fg)
                GFRow(symbol: "sparkles", tint: diaperGold, big: gfSince(s.diaperAt, now), small: s.diaperNote, fg: t.fg)
                Spacer(minLength: 0)
            }
        }
        .gfBackground(t.bg)
        .widgetURL(URL(string: "honeybee://log"))
    }
}

/// one tile on the wide widget: the whole tile is the button (logs straight away, like the lock screen)
private struct GFLogTile: View {
    let kind: String, symbol: String, tint: Color, big: String, small: String, t: GFTheme
    var body: some View {
        GFTap(kind: kind) {
            HStack(spacing: 7) {
                GFDot(symbol: symbol, tint: tint)
                VStack(alignment: .leading, spacing: 0) {
                    Text(big).font(.system(size: 16, weight: .black, design: .rounded)).monospacedDigit().foregroundColor(t.fg).lineLimit(1).minimumScaleFactor(0.7)
                    Text(small).font(.system(size: 10.5, weight: .bold, design: .rounded)).foregroundColor(t.fg.opacity(0.7)).lineLimit(1).minimumScaleFactor(0.7)
                }
                Spacer(minLength: 2)
                ZStack {
                    Circle().fill(t.fg.opacity(t.dark ? 0.16 : 0.09)).frame(width: 24, height: 24)
                    Image(systemName: "plus").font(.system(size: 12, weight: .black)).foregroundColor(t.fg)
                }
            }
            .padding(.horizontal, 7)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(t.tile(kind)))
        }
    }
}

private struct GFTap<Label: View>: View {
    let kind: String
    @ViewBuilder let label: () -> Label
    var body: some View {
        if #available(iOS 17.0, *) {
            Button(intent: QuickAddIntent(kind: kind, cfg: "")) { label() }.buttonStyle(.plain)
        } else {
            Link(destination: URL(string: "honeybee://add/\(kind)")!) { label() }
        }
    }
}

/// WIDGET-A2 · wide "Tap + to log"
struct GFLogView: View {
    let e: GFEntry
    @Environment(\.colorScheme) var cs
    var body: some View {
        let t = GFTheme(dark: cs == .dark), s = e.s, now = e.date
        VStack(spacing: 5) {
            HStack {
                Text("TAP + TO LOG").font(.system(size: 10, weight: .black, design: .rounded)).foregroundColor(t.fg.opacity(0.65))
                Spacer()
                Link(destination: URL(string: "honeybee://log")!) {
                    Text("Open ›").font(.system(size: 10, weight: .black, design: .rounded)).foregroundColor(t.fg.opacity(0.65))
                }
            }
            if s.sleepAt == nil, let f = s.napFrom, let to = s.napTo, to > now {
                Text(now >= f ? "Sleepy window now · until \(gfTime(to))" : "Sleepy window \(gfTime(f)) – \(gfTime(to))")
                    .font(.system(size: 11, weight: .heavy, design: .rounded)).foregroundColor(ink).lineLimit(1).minimumScaleFactor(0.7)
                    .frame(maxWidth: .infinity, minHeight: 18)
                    .background(LinearGradient(colors: [honey, Color(red: 1, green: 0xD6/255, blue: 0x6B/255), honey], startPoint: .leading, endPoint: .trailing), in: Capsule())
            }
            HStack(spacing: 5) {
                GFLogTile(kind: "feed", symbol: "drop.fill", tint: feedRose, big: gfSince(s.feedAt, now), small: "Feed", t: t)
                GFLogTile(kind: "diaper", symbol: "sparkles", tint: diaperGold, big: gfSince(s.diaperAt, now), small: "Diaper", t: t)
            }
            HStack(spacing: 5) {
                GFLogTile(kind: "pump", symbol: "bolt.heart.fill", tint: pumpPink, big: gfSince(s.pumpAt, now), small: "Pump", t: t)
                if let sl = s.sleepAt {
                    GFTap(kind: "sleep:wake") {
                        HStack(spacing: 6) {
                            GFSleepTile(at: sl, now: now, compact: true)
                        }
                    }
                } else {
                    GFLogTile(kind: "sleep:start", symbol: "sun.max.fill", tint: sleepBlue, big: gfSince(s.wakeAt, now), small: "Awake · start sleep", t: t)
                }
            }
        }
        .gfBackground(t.bg)
    }
}

/// WIDGET-A3 · under the clock (iPhone draws these in one colour)
struct GFLockView: View {
    let e: GFEntry
    @Environment(\.widgetFamily) var family
    var body: some View {
        let s = e.s, now = e.date
        Group {
            if family == .accessoryCircular {
                ZStack {
                    AccessoryWidgetBackground()
                    if let sl = s.sleepAt {
                        VStack(spacing: 0) {
                            Image(systemName: "moon.zzz.fill").font(.system(size: 11, weight: .bold))
                            Text(gfClock(sl, now)).font(.system(size: 14, weight: .black, design: .rounded)).monospacedDigit()
                        }
                    } else {
                        let p = s.feedAt.map { min(1, max(0, now.timeIntervalSince($0) / (3 * 3600))) } ?? 0
                        Circle().trim(from: 0, to: p).stroke(style: StrokeStyle(lineWidth: 4, lineCap: .round)).rotationEffect(.degrees(-90)).padding(3)
                        VStack(spacing: 0) {
                            Text(s.feedAt.map { gfClock($0, now) } ?? "–").font(.system(size: 14, weight: .black, design: .rounded)).monospacedDigit()
                            Text("feed").font(.system(size: 9, weight: .bold, design: .rounded))
                        }
                    }
                }
            } else {
                VStack(alignment: .leading, spacing: 1) {
                    if let sl = s.sleepAt {
                        Text("Asleep \(gfClock(sl, now))").font(.system(size: 15, weight: .black, design: .rounded))
                        Text("Feed \(gfSince(s.feedAt, now)) ago").font(.system(size: 13, weight: .bold, design: .rounded))
                    } else {
                        Text("Feed \(gfSince(s.feedAt, now)) ago").font(.system(size: 15, weight: .black, design: .rounded))
                        Text("Diaper \(gfSince(s.diaperAt, now)) · Awake \(gfSince(s.wakeAt, now))").font(.system(size: 13, weight: .bold, design: .rounded))
                    }
                }
                .lineLimit(1).minimumScaleFactor(0.7)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .gfBackground(.clear, pad: false)
        .widgetURL(URL(string: "honeybee://log"))
    }
}

struct GFSinceWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "gf.since", provider: GFProvider()) { GFSinceView(e: $0) }
            .configurationDisplayName("Since last")
            .description("Feed, sleep and diaper at a glance.")
            .supportedFamilies([.systemSmall])
    }
}
struct GFLogWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "gf.log", provider: GFProvider()) { GFLogView(e: $0) }
            .configurationDisplayName("Tap + to log")
            .description("Log a feed, diaper, pump or sleep without opening the app.")
            .supportedFamilies([.systemMedium])
    }
}
struct GFLockWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "gf.lock", provider: GFProvider()) { GFLockView(e: $0) }
            .configurationDisplayName("Goldfox")
            .description("Time since the last feed, under the clock.")
            .supportedFamilies([.accessoryCircular, .accessoryRectangular])
    }
}
