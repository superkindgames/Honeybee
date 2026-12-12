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
private func accent(_ kind: String) -> Color { kind == "sleep" ? goldGlow : kind == "contr" ? contrCoral : feedRose }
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
private let diaperCoral = Color(red: 0xFF/255, green: 0x7A/255, blue: 0x57/255)   // Diaper coral (DIAPER-E)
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

// ---------- LOCKTAP-A: four big tiles (Pump · Diaper · Feed · Sleep); a tap shows that tile's choices ----------
// MIDTONE-B: rich gradients with white words, the same as the tiles in the app
private func hexC(_ v: Int) -> Color {
    Color(red: Double((v >> 16) & 0xFF) / 255, green: Double((v >> 8) & 0xFF) / 255, blue: Double(v & 0xFF) / 255)
}
private func brightGrad(_ k: String) -> LinearGradient {
    let c: [Color]
    switch k {
    case "feed", "breast": c = [hexC(0x9C4964), hexC(0x773D53)]
    case "diaper": c = [hexC(0xA8503A), hexC(0x7E3E2F)]
    case "pump": c = [hexC(0x1C8297), hexC(0x1A6577)]
    default: c = [hexC(0x5E51A4), hexC(0x4A4281)]
    }
    return LinearGradient(colors: c, startPoint: UnitPoint(x: 0.35, y: 0), endPoint: UnitPoint(x: 0.65, y: 1))
}
private let brightOff = hexC(0x5A3346)   // the breastfeeding side that isn't running
// SLEEPGOLD-A: while baby sleeps the sleep box is deep gold with white words and a cream icon circle
private let sleepGold = LinearGradient(colors: [hexC(0xE9A912), hexC(0xC07A06)], startPoint: UnitPoint(x: 0.35, y: 0), endPoint: UnitPoint(x: 0.65, y: 1))
private let sleepCream = hexC(0xFFF1C2)
private let goldEdge = hexC(0xFFD45C)
private let goldShade = Color(red: 0.31, green: 0.16, blue: 0).opacity(0.45)
/// the category's bright colour (icon circles, like the app)
private func kindColor(_ k: String) -> Color {
    switch k {
    case "feed", "breast": return feedRose
    case "diaper": return diaperCoral
    case "pump": return pumpPink
    default: return sleepBlue
    }
}

/// the app's own line icons (the Home tiles), drawn dark on the bright category colour
private struct KindIcon: View {
    let kind: String
    var size: CGFloat = 42
    var gold = false
    var body: some View {
        let n = kind == "feed" ? "GFIcFeed" : kind == "diaper" ? "GFIcDiaper" : kind == "pump" ? "GFIcPump" : kind == "breast" ? "GFIcHeart" : "GFIcSleep"
        ZStack {
            Circle().fill(gold ? sleepCream : kindColor(kind)).frame(width: size, height: size)
            Image(n).renderingMode(.template).resizable().scaledToFit()
                .frame(width: size * 0.58, height: size * 0.58).foregroundColor(ink)
        }
    }
}

/// one of the four big tiles: icon, name, time since, and what a tap does ("Log ›" opens its choices)
@available(iOS 16.2, *)
private struct KindTile: View {
    let kind: String, name: String, since: Date?, note: String?, pill: String, action: String
    var live = false
    var compact = false
    var done: Bool { note?.hasPrefix("✓") == true }
    var body: some View {
        QuickButton(kind: action) {
            VStack(spacing: compact ? 2 : 4) {
                if !compact { KindIcon(kind: kind, size: 42, gold: live) }
                Text(name).font(.system(size: compact ? 14 : 16, weight: .black, design: .rounded))
                    .foregroundColor(.white).lineLimit(1).minimumScaleFactor(0.7)
                    .shadow(color: live ? goldShade : .clear, radius: 1.5, x: 0, y: 1)
                if live, let s = since {
                    // SLEEPGOLD-A: the sleep so far, big and bold
                    Text(timerInterval: s...Date.distantFuture, countsDown: false)
                        .font(.system(size: compact ? 15 : 20, weight: .black, design: .rounded)).monospacedDigit()
                        .foregroundColor(.white).lineLimit(1).minimumScaleFactor(0.6).multilineTextAlignment(.center).frame(maxWidth: .infinity)
                        .shadow(color: goldShade, radius: 1.5, x: 0, y: 1)
                } else {
                    Group {
                        if let n = note { Text(n) } else { Since(at: since) }
                    }
                    .font(.system(size: compact ? 11 : 12.5, weight: .heavy, design: .rounded)).monospacedDigit()
                    .foregroundColor(Color.white.opacity(0.78)).lineLimit(1).minimumScaleFactor(0.55).multilineTextAlignment(.center)
                }
                Text(pill).font(.system(size: compact ? 11 : 12, weight: .black, design: .rounded)).foregroundColor(live ? ink : .white)
                    .lineLimit(1).minimumScaleFactor(0.7)
                    .padding(.horizontal, 8).padding(.vertical, 3)
                    .background(live ? Color.white : Color.white.opacity(0.2), in: Capsule())
            }
            .padding(.horizontal, 3)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(RoundedRectangle(cornerRadius: 16, style: .continuous).fill(live ? sleepGold : brightGrad(kind)))
            .overlay(Paws(seed: kind).clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous)).allowsHitTesting(false))
            .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous)
                .stroke(live ? goldEdge : done ? goldGlow : Color.white.opacity(0.18), lineWidth: done || live ? 3 : 1).allowsHitTesting(false))
            .shadow(color: done || live ? goldGlow.opacity(live ? 0.75 : 0.6) : .clear, radius: live ? 8 : 6)
        }
    }
}

@available(iOS 16.2, *)
private struct HubGrid: View {
    let h: HoneyActivityAttributes.Hub
    var compact = false
    func note(_ k: String) -> String? { h.flashKind == k ? h.flash : nil }
    var body: some View {
        // the sleepy window sits above the tiles while baby is awake (not in the small Dynamic Island view)
        let bar = !compact && h.sleepAt == nil && h.napFrom != nil && h.napTo != nil
        VStack(spacing: 4) {
            if bar, let f = h.napFrom, let t = h.napTo { NapBar(from: f, to: t, now: h.napNow == true, late: h.napLate == true) }
            HStack(spacing: 4) {
                KindTile(kind: "pump", name: "Pump", since: h.pumpAt, note: note("pump"), pill: "Log ›", action: "pick:pump", compact: compact)
                KindTile(kind: "diaper", name: "Diaper", since: h.diaperAt, note: note("diaper"), pill: "Log ›", action: "pick:diaper", compact: compact)
                KindTile(kind: "feed", name: "Feed", since: h.feedAt, note: note("feed"), pill: "Log ›", action: "pick:feed", compact: compact)
                if let since = h.sleepAt {
                    KindTile(kind: "sleep", name: "Asleep", since: since, note: note("sleep"), pill: "Woke up", action: "sleep:wake", live: true, compact: compact)
                } else {
                    KindTile(kind: "sleep", name: "Awake", since: h.wakeAt, note: note("sleep"), pill: "Start sleep", action: "sleep:start", compact: compact)
                }
            }
        }
    }
}

/// a big choice inside an opened tile: one tap logs it (green with ✓ while it saves)
@available(iOS 16.2, *)
private struct BigChoice: View {
    let kind: String, action: String, big: String, small: String?
    var chosen = false
    var body: some View {
        QuickButton(kind: action) {
            VStack(spacing: 1) {
                Text(chosen ? "✓ " + big : big).font(.system(size: big.count > 4 ? 18 : 24, weight: .black, design: .rounded))
                    .foregroundColor(.white).lineLimit(1).minimumScaleFactor(0.55)
                if let s = small {
                    Text(s).font(.system(size: 12.5, weight: .heavy, design: .rounded)).foregroundColor(Color.white.opacity(0.75))
                        .lineLimit(1).minimumScaleFactor(0.6)
                }
            }
            .padding(.horizontal, 3)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(RoundedRectangle(cornerRadius: 16, style: .continuous)
                .fill(chosen ? LinearGradient(colors: [doneGreen, doneGreen], startPoint: .top, endPoint: .bottom) : brightGrad(kind)))
            .overlay(Paws(seed: action).clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous)).allowsHitTesting(false))
            .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous)
                .stroke(chosen ? doneGreen : Color.white.opacity(0.2), lineWidth: chosen ? 2.5 : 1).allowsHitTesting(false))
        }
    }
}

struct LockOpt { let action: String, big: String, small: String? }

/// LOCKTAP-A: an opened tile: the tile on the left, its three choices big, ✕ on the far right
@available(iOS 16.2, *)
private struct ChoiceRow: View {
    let h: HoneyActivityAttributes.Hub
    let kind: String
    var compact = false
    func opts() -> [LockOpt] {
        if kind == "feed" {
            let f = h.formulaMl ?? 90, b = h.bmMl ?? 90
            return [LockOpt(action: "feed:formula:\(f)", big: "Formula", small: h.formulaLbl ?? "\(f) ml"),
                    LockOpt(action: "feed:breastmilk:\(b)", big: "Pumped", small: h.bmLbl ?? "\(b) ml"),
                    LockOpt(action: "bfstart", big: "Breast", small: h.bfNext == "R" ? "starts Right" : "starts Left")]
        }
        if kind == "diaper" {
            return [LockOpt(action: "diaper:wet", big: "Pee", small: nil), LockOpt(action: "diaper:dirty", big: "Poop", small: nil),
                    LockOpt(action: "diaper:both", big: "Both", small: nil)]
        }
        let pm: [Int] = Array((h.pumpMl ?? [180, 200, 220]).prefix(3)), pl: [String] = h.pumpLbls ?? []
        var out: [LockOpt] = []
        for i in 0..<pm.count {
            let lbl = i < pl.count ? pl[i] : "\(pm[i]) ml"
            let parts = lbl.split(separator: " ", maxSplits: 1).map(String.init)
            out.append(LockOpt(action: "pump:\(pm[i])", big: parts.first ?? "\(pm[i])", small: parts.count > 1 ? parts[1] : nil))
        }
        return out
    }
    var body: some View {
        let name = kind == "feed" ? "Feed" : kind == "diaper" ? "Diaper" : "Pump"
        let since = kind == "feed" ? h.feedAt : kind == "diaper" ? h.diaperAt : h.pumpAt
        let list = opts()
        HStack(spacing: 4) {
            VStack(spacing: 3) {
                if !compact { KindIcon(kind: kind, size: 34) }
                Text(name).font(.system(size: 14, weight: .black, design: .rounded)).foregroundColor(.white).lineLimit(1).minimumScaleFactor(0.7)
                Since(at: since).font(.system(size: 11, weight: .heavy, design: .rounded)).monospacedDigit()
                    .foregroundColor(Color.white.opacity(0.75)).lineLimit(2).minimumScaleFactor(0.6).multilineTextAlignment(.center)
            }
            .padding(.horizontal, 3)
            .frame(width: 74).frame(maxHeight: .infinity)
            .background(RoundedRectangle(cornerRadius: 16, style: .continuous).fill(brightGrad(kind)))
            .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).stroke(Color.white.opacity(0.18), lineWidth: 1))
            ForEach(0..<list.count, id: \.self) { i in
                BigChoice(kind: kind, action: list[i].action, big: list[i].big, small: list[i].small, chosen: h.chosen == list[i].action)
            }
            CloseChoices()
        }
    }
}

private let doneGreen = Color(red: 0x3B/255, green: 0xD0/255, blue: 0x7A/255)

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

/// While breastfeeding the card shows only this: the feed so far, Left / Right (tap to switch; the running side
/// glows gold and counts up) and a big gold Done. After Done the four tiles come back.
@available(iOS 16.2, *)
private struct BreastfeedPanel: View {
    let h: HoneyActivityAttributes.Hub
    var compact = false
    func secs(_ s: String) -> Double { Double((s == "L" ? h.bfL : h.bfR) ?? 0) / 1000 }
    func clock(_ t: Double) -> String {
        let n = Int(t), hr = n / 3600, m = (n % 3600) / 60, s = n % 60
        return hr > 0 ? String(format: "%d:%02d:%02d", hr, m, s) : String(format: "%d:%02d", m, s)
    }
    var body: some View {
        let side = h.bfSide ?? "L", seg = h.bfSeg ?? Date()
        let total = seg.addingTimeInterval(-(secs("L") + secs("R")))
        HStack(spacing: 4) {
            VStack(spacing: 3) {
                if !compact { KindIcon(kind: "breast", size: 34) }
                Text("Feeding").font(.system(size: 13, weight: .black, design: .rounded)).foregroundColor(.white).lineLimit(1).minimumScaleFactor(0.7)
                Text(timerInterval: total...Date.distantFuture, countsDown: false)
                    .font(.system(size: compact ? 16 : 20, weight: .black, design: .rounded)).monospacedDigit().foregroundColor(.white)
                    .multilineTextAlignment(.center).lineLimit(1).minimumScaleFactor(0.6)
            }
            .padding(.horizontal, 3)
            .frame(width: 80).frame(maxHeight: .infinity)
            .background(RoundedRectangle(cornerRadius: 16, style: .continuous).fill(brightGrad("feed")))
            .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).stroke(Color.white.opacity(0.18), lineWidth: 1))
            sideButton("L", on: side == "L", seg: seg)
            sideButton("R", on: side == "R", seg: seg)
            QuickButton(kind: "bf:done") {
                Text("Done").font(.system(size: 20, weight: .black, design: .rounded)).foregroundColor(ink)
                    .frame(width: 66).frame(maxHeight: .infinity)
                    .background(goldGlow, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            }
        }
    }
    func sideButton(_ s: String, on: Bool, seg: Date) -> some View {
        QuickButton(kind: "bf:" + s) {
            VStack(spacing: 1) {
                Text(s == "L" ? "LEFT" : "RIGHT").font(.system(size: 13, weight: .black, design: .rounded)).foregroundColor(Color.white.opacity(0.8))
                Group {
                    if on { Text(timerInterval: seg.addingTimeInterval(-secs(s))...Date.distantFuture, countsDown: false) }
                    else { Text(clock(secs(s))) }
                }
                .font(.system(size: compact ? 22 : 28, weight: .black, design: .rounded)).monospacedDigit()
                .multilineTextAlignment(.center).foregroundColor(.white)
                .lineLimit(1).minimumScaleFactor(0.6)
                Text(on ? "feeding now" : "tap to switch").font(.system(size: 11, weight: .heavy, design: .rounded)).foregroundColor(on ? ink : .white)
                    .lineLimit(1).minimumScaleFactor(0.7)
                    .padding(.horizontal, 7).padding(.vertical, 2)
                    .background(on ? goldGlow : Color.white.opacity(0.2), in: Capsule())
            }
            .padding(.horizontal, 3)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(RoundedRectangle(cornerRadius: 16, style: .continuous)
                .fill(on ? brightGrad("feed") : LinearGradient(colors: [brightOff, brightOff], startPoint: .top, endPoint: .bottom)))
            .overlay(Paws(seed: "bf" + s).clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous)).allowsHitTesting(false))
            .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous)
                .stroke(on ? goldGlow : Color.white.opacity(0.2), lineWidth: on ? 2.5 : 1).allowsHitTesting(false))
            .shadow(color: on ? goldGlow.opacity(0.6) : .clear, radius: 6)
        }
    }
}

/// choices left open close by themselves after a few seconds (the card is marked stale): the four tiles again
@available(iOS 16.1, *)
private func shownHub(_ hub: HoneyActivityAttributes.Hub?, stale: Bool) -> HoneyActivityAttributes.Hub {
    var x = hub ?? HoneyActivityAttributes.Hub(feedLbl: "Feed", diaperLbl: "Diaper", pumpLbl: "Pump")
    if stale { x.pick = nil; x.chosen = nil }   // LOCK-FIX: a choice still "saving" can't stay stuck either
    return x
}

/// what the card shows: a running breastfeed, an opened tile's choices, or the four tiles
@available(iOS 16.2, *)
private struct HubContent: View {
    let h: HoneyActivityAttributes.Hub
    var compact = false
    var body: some View {
        Group {
            if h.bfSide != nil {
                BreastfeedPanel(h: h, compact: compact)
            } else if h.pick == "feed" || h.pick == "diaper" || h.pick == "pump" {
                ChoiceRow(h: h, kind: h.pick ?? "pump", compact: compact)
            } else {
                HubGrid(h: h, compact: compact)
            }
        }
        .transition(.identity)          // switch instantly, no slow cross-fade
        .animation(nil, value: h.pick)
        .environment(\.hbCfg, h.cfg ?? "")
    }
}

@available(iOS 16.2, *)
private struct HubView: View {
    let ctx: ActivityViewContext<HoneyActivityAttributes>
    var body: some View {
        HubContent(h: shownHub(ctx.state.hub, stale: ctx.isStale))
            .frame(height: 158)
            .padding(1)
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
                    // the same tiles as the lock screen, smaller (no icons): a tap opens that tile's choices here too
                    if ctx.attributes.kind.hasPrefix("hub"), ctx.state.hub != nil {
                        HubContent(h: shownHub(ctx.state.hub, stale: ctx.isStale), compact: true).frame(height: 96).padding(.top, 4)
                    }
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

/// running sleep: SLEEPGOLD-A deep gold tile, white words (widgets can't animate, so no moving shine here)
private struct GFSleepTile: View {
    let at: Date, now: Date
    var compact = false
    var body: some View {
        HStack(spacing: 8) {
            KindIcon(kind: "sleep", size: compact ? 24 : 30, gold: true)
            VStack(alignment: .leading, spacing: 0) {
                Text("SLEEPING NOW").font(.system(size: compact ? 9 : 10.5, weight: .black, design: .rounded)).foregroundColor(.white).shadow(color: goldShade, radius: 1.5, x: 0, y: 1)
                Text(gfClock(at, now)).font(.system(size: compact ? 20 : 26, weight: .black, design: .rounded)).monospacedDigit().foregroundColor(.white).shadow(color: goldShade, radius: 1.5, x: 0, y: 1)
            }
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 10).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .background(RoundedRectangle(cornerRadius: 16, style: .continuous).fill(sleepGold))
        .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).stroke(goldEdge, lineWidth: 3))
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
                GFRow(symbol: "sparkles", tint: diaperCoral, big: gfSince(s.diaperAt, now), small: s.diaperNote, fg: t.fg)
                Spacer(minLength: 0)
            }
        }
        .gfBackground(t.bg)
        .widgetURL(URL(string: "honeybee://log"))
    }
}

/// one tile on the wide widget (MIDTONE-B colours, white words): the whole tile is the button (logs straight away, like the lock screen)
private struct GFLogTile: View {
    let kind: String, big: String, small: String
    var look: String { kind.hasPrefix("sleep") ? "sleep" : kind }   // MIDTONE-B colour and icon
    var body: some View {
        GFTap(kind: kind) {
            HStack(spacing: 7) {
                KindIcon(kind: look, size: 26)
                VStack(alignment: .leading, spacing: 0) {
                    Text(big).font(.system(size: 16, weight: .black, design: .rounded)).monospacedDigit().foregroundColor(.white).lineLimit(1).minimumScaleFactor(0.7)
                    Text(small).font(.system(size: 10.5, weight: .bold, design: .rounded)).foregroundColor(.white.opacity(0.85)).lineLimit(1).minimumScaleFactor(0.7)
                }
                Spacer(minLength: 2)
                ZStack {
                    Circle().fill(Color.white.opacity(0.2)).frame(width: 24, height: 24)
                    Image(systemName: "plus").font(.system(size: 12, weight: .black)).foregroundColor(.white)
                }
            }
            .padding(.horizontal, 7)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(brightGrad(look)))
            .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(Color.white.opacity(0.18), lineWidth: 1))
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
                GFLogTile(kind: "pump", big: gfSince(s.pumpAt, now), small: "Pump")
                GFLogTile(kind: "diaper", big: gfSince(s.diaperAt, now), small: "Diaper")
            }
            HStack(spacing: 5) {
                GFLogTile(kind: "feed", big: gfSince(s.feedAt, now), small: "Feed")
                if let sl = s.sleepAt {
                    GFTap(kind: "sleep:wake") {
                        HStack(spacing: 6) {
                            GFSleepTile(at: sl, now: now, compact: true)
                        }
                    }
                } else {
                    GFLogTile(kind: "sleep:start", big: gfSince(s.wakeAt, now), small: "Awake · start sleep")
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
