import UIKit
@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        guard Bundle.main.bundleIdentifier == "club.yuruippo.transferlab" else { fatalError("Wrong test target") }
        return true
    }
}