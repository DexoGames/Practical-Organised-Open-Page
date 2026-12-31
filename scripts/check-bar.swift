// Clicks project names, as a visitor would, and looks for a sliver of the section's colour between the
// top bar and the sheet that scrolls into place under it. In Safari's engine, because Chrome rounds
// the scroll differently and never shows it. Build and preview the site, then: npm run check:bar
import AppKit
import WebKit

let site = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "http://localhost:4173"

@MainActor func check() async {
  let web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1512, height: 860))
  // count the hidden window as visible, so that it scrolls and draws as usual
  let occlusion = NSSelectorFromString("_setWindowOcclusionDetectionEnabled:")
  if web.responds(to: occlusion) {
    typealias Set = @convention(c) (AnyObject, Selector, Bool) -> Void
    unsafeBitCast(web.method(for: occlusion), to: Set.self)(web, occlusion, false)
  }
  let window = NSWindow(contentRect: web.frame, styleMask: [.borderless], backing: .buffered, defer: false)
  window.contentView = web
  window.setFrameOrigin(NSPoint(x: -9000, y: -9000))
  window.orderBack(nil)
  var checked = 0, bad = 0
  for zoom in [1.0, 1.1, 1.25] {
    // afresh each time, before the bomb goes off and shakes everything
    web.load(URLRequest(url: URL(string: site)!))
    try? await Task.sleep(nanoseconds: 3_000_000_000)
    for (w, h) in [(1512, 860), (1440, 789), (1280, 713), (1728, 1003), (1919, 971), (1100, 747)] {
      web.pageZoom = zoom
      window.setContentSize(NSSize(width: w, height: h))
      try? await Task.sleep(nanoseconds: 250_000_000)
      for section in ["projects", "games"] {
        for name in 0..<2 {
          let js = """
          const sheet = document.querySelector("#\(section) article"), bar = document.querySelector("nav");
          document.documentElement.style.scrollBehavior = "auto";
          document.querySelectorAll("#\(section) article h3 button")[\(name)].click();
          await new Promise((r) => setTimeout(r, 700));
          const rgb = (c) => c.match(/[\\d.]+/g).slice(0, 3).map(Number);
          return { edge: bar.getBoundingClientRect().bottom, gap: sheet.getBoundingClientRect().top - bar.getBoundingClientRect().bottom, parked: Math.abs(sheet.getBoundingClientRect().top - bar.getBoundingClientRect().bottom) < 8,
            sheet: rgb(getComputedStyle(sheet).backgroundColor), bar: rgb(getComputedStyle(bar).backgroundColor) };
          """
          guard let at = try? await web.callAsyncJavaScript(js, contentWorld: .page) as? [String: Any], at["parked"] as? Bool == true,
            let edge = at["edge"] as? Double, let sheet = at["sheet"] as? [Double], let bar = at["bar"] as? [Double] else { continue }
          let shot = WKSnapshotConfiguration()
          shot.afterScreenUpdates = true
          shot.rect = NSRect(x: 0, y: 0, width: 8, height: edge * zoom + 12)
          guard let image = try? await web.takeSnapshot(configuration: shot), let data = image.tiffRepresentation,
            let picture = NSBitmapImageRep(data: data)?.converting(to: .sRGB, renderingIntent: .default) else { continue }
          checked += 1
          let scale = Double(picture.pixelsHigh) / (edge * zoom + 12)
          let middle = Int(edge * zoom * scale)
          for y in (middle - 6)...(middle + 6) {
            guard let c = picture.colorAt(x: 3, y: y) else { continue }
            let seen = [c.redComponent, c.greenComponent, c.blueComponent].map { Double($0) * 255 }
            // anything brighter than both the bar and the sheet has come from behind them
            if (0..<3).contains(where: { seen[$0] > max(sheet[$0], bar[$0]) + 4 }) {
              bad += 1
              print("sliver at \(zoom)x, \(w)x\(h), #\(section), name \(name), gap \(at["gap"] ?? "?"): rgb(\(seen.map { Int($0) }))")
              break
            }
          }
        }
      }
    }
  }
  print(checked == 0 ? "Nothing was checked: the sheets never parked" : "\(checked) checked, \(bad) with a sliver")
  exit(bad > 0 || checked == 0 ? 1 : 0)
}

setvbuf(stdout, nil, _IOLBF, 0)
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
Task { @MainActor in await check() }
app.run()
