import WidgetKit
import SwiftUI

@main
struct HoneyWidgetsBundle: WidgetBundle {
    var body: some Widget {
        HoneyLiveActivity()
        GFSinceWidget()
        GFLogWidget()
        GFLockWidget()
    }
}
