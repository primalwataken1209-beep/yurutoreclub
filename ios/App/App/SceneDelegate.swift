import UIKit
import Capacitor
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let ws = scene as? UIWindowScene, Bundle.main.bundleIdentifier == "club.yuruippo.transferlab" else { return }
        window = UIWindow(windowScene: ws)
        window?.rootViewController = LabController()
        window?.makeKeyAndVisible()
    }
}
final class LabController: CAPBridgeViewController {
 override func capacitorDidLoad() { super.capacitorDidLoad(); bridge?.registerPluginInstance(RenameVaultPlugin()) }
}
