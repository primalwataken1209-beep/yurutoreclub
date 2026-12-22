#if TRANSFER_LAB && RENAME_TRANSFER_QA
import Foundation
import Capacitor
@objc(RenameVaultPlugin)
public final class RenameVaultPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "RenameVaultPlugin"
    public let jsName = "RenameVault"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "exists", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "createAndSeal", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "snapshot", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "replace", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finish", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise)
    ]
    private let queue = DispatchQueue(label: "club.yuruippo.transferlab.vault")
    private func perform(_ call: CAPPluginCall, _ fn: @escaping () throws -> JSObject) {
        guard Bundle.main.bundleIdentifier == "club.yuruippo.transferlab",
              let url = webView?.url, url.scheme == "capacitor", url.host == "localhost" else {
            call.reject("blocked"); return
        }
        queue.async {
            do { call.resolve(try fn()) } catch { call.reject("blocked") }
        }
    }
    @objc func exists(_ call: CAPPluginCall) {
        perform(call) { ["present": try RenameVault.exists()] }
    }
    @objc func createAndSeal(_ call: CAPPluginCall) {
        guard let text = call.getString("text"), let before = call.getString("before") else { call.reject("blocked"); return }
        perform(call) { ["blob": try RenameVault.createAndSeal(Data(text.utf8), before).base64EncodedString()] }
    }
    @objc func snapshot(_ call: CAPPluginCall) {
        perform(call) { ["value": try RenameVault.snapshot()] }
    }
    @objc func replace(_ call: CAPPluginCall) {
        guard let before = call.getString("before"), let value = call.getString("value") else { call.reject("blocked"); return }
        perform(call) { ["value": try RenameVault.replace(before, value)] }
    }
    @objc func finish(_ call: CAPPluginCall) {
        guard let before = call.getString("before"), let text = call.getString("text") else { call.reject("blocked"); return }
        perform(call) { ["done": try RenameVault.finish(before, text)] }
    }
    @objc func open(_ call: CAPPluginCall) {
        guard let blob = call.getString("blob"), blob.utf8.count <= 22369660,
              let bytes = Data(base64Encoded: blob) else { call.reject("blocked"); return }
        perform(call) {
            guard let text = String(data: try RenameVault.open(bytes), encoding: .utf8) else { throw RenameVaultError.blocked }
            return ["text":text]
        }
    }
}
#endif
