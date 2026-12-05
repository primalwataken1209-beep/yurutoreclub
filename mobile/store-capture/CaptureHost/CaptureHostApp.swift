import SwiftUI

// Empty host required by the UI test bundle. The tests drive the separately installed app (club.yurutore.app);
// this host shows nothing and is never captured.
@main
struct CaptureHostApp: App {
    var body: some Scene {
        WindowGroup { Text("Store capture host") }
    }
}
