#if TRANSFER_LAB && RENAME_TRANSFER_QA
import CryptoKit
import Foundation
import Security

enum RenameVaultError: Error {
    case blocked               // 鍵の重複・欠落・属性違い・改ざん・不正な入力
    case keychain(OSStatus)    // 端末ロック中などのKeychainエラー
}

enum RenameVault {
    // セッション用の保存領域(yt-session_)とは別の専用サービス。ログアウト処理では消えない。
    private static let service = "club.yuruippo.transferlab.cleanup.v6"
    private static let account = "cleanup-proof-v6"
    private static let aad = Data("lab-cleanup-v6".utf8)
    private static let maxPlaintext = 16 * 1024 * 1024
    private static let overhead = 12 + 16 // nonce + tag
    private static let lock = NSLock()

    /// 新しい鍵を作って暗号化する。鍵が既にあれば上書きせず停止。戻り値は nonce + 暗号文 + tag。
    static func createAndSeal(_ plaintext: Data, _ before: String) throws -> Data {
        lock.lock()
        defer { lock.unlock() }
        guard !plaintext.isEmpty, plaintext.count <= maxPlaintext, try readFile() == before,
              let intent = try JSONSerialization.jsonObject(with: Data(before.utf8)) as? [String: Any],
              intent["phase"] as? String == "preparing", intent["blob"] is NSNull else {
            throw RenameVaultError.blocked
        }
        // Interrupted after creation: reuse only this device's matching lab key.
        if try keyExists() {
            let raw = try record()
            guard raw.suffix(32) == Data(SHA256.hash(data: plaintext)),
                  let retry = try AES.GCM.seal(plaintext, using: SymmetricKey(data: raw.prefix(32)), authenticating: aad).combined,
                  try decrypt(retry) == plaintext else { throw RenameVaultError.blocked }
            return retry
        }
        let key = SymmetricKey(size: .bits256)
        guard let sealed = try? AES.GCM.seal(plaintext, using: key, authenticating: aad).combined else {
            throw RenameVaultError.blocked
        }
        var item = identity(synchronizable: kCFBooleanFalse as Any)
        item[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        item[kSecValueData as String] = key.withUnsafeBytes { Data($0) } + Data(SHA256.hash(data: plaintext))
        // 追加のみ。errSecDuplicateItem でも更新しない。
        let status = SecItemAdd(item as CFDictionary, nil)
        guard status == errSecSuccess else { throw RenameVaultError.keychain(status) }
        // Keychainから読み直した鍵で元に戻せることを確認してから返す。
        guard try decrypt(sealed) == plaintext else { throw RenameVaultError.blocked }
        return sealed
    }

    static func open(_ sealed: Data) throws -> Data {
        lock.lock()
        defer { lock.unlock() }
        return try decrypt(sealed)
    }

    /// 「ない」と確認できた場合だけ false。読めない・属性が違う場合は throw。
    static func exists() throws -> Bool {
        lock.lock()
        defer { lock.unlock() }
        return try keyExists()
    }

    // MARK: - 内部処理(lock取得後に呼ぶ)

    private static func identity(synchronizable: Any) -> [String: Any] {
        [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecAttrSynchronizable as String: synchronizable
        ]
    }

    private static func keyExists() throws -> Bool {
        // 同期項目も含めて探し、1件だけ・同期なし・ThisDeviceOnly でなければ停止。
        var query = identity(synchronizable: kSecAttrSynchronizableAny)
        query[kSecMatchLimit as String] = kSecMatchLimitAll
        query[kSecReturnAttributes as String] = true
        var result: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        if status == errSecItemNotFound { return false }
        guard status == errSecSuccess else { throw RenameVaultError.keychain(status) }
        guard let items = result as? [[String: Any]], items.count == 1, let item = items.first,
              (item[kSecAttrSynchronizable as String] as? NSNumber)?.boolValue != true,
              item[kSecAttrAccessible as String] as? String
                == kSecAttrAccessibleWhenUnlockedThisDeviceOnly as String
        else { throw RenameVaultError.blocked }
        return true
    }

    private static func decrypt(_ sealed: Data) throws -> Data {
        guard sealed.count > overhead, sealed.count <= maxPlaintext + overhead, try keyExists() else {
            throw RenameVaultError.blocked
        }
        let raw = try record()
        let box = try AES.GCM.SealedBox(combined: sealed)
        let text = try AES.GCM.open(box, using: SymmetricKey(data: raw.prefix(32)), authenticating: aad)
        guard raw.suffix(32) == Data(SHA256.hash(data: text)) else { throw RenameVaultError.blocked }
        return text
    }


    private static func location() throws -> URL {
        let dir = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask,
                                              appropriateFor: nil, create: true)
        return dir.appendingPathComponent("transfer-cleanup-6.json")
    }

    private static func readFile() throws -> String {
        let url = try location()
        do {
            let data = try Data(contentsOf: url)
            guard !data.isEmpty, data.count <= 8192, let value = String(data: data, encoding: .utf8)
            else { throw RenameVaultError.blocked }
            return value
        } catch let error as CocoaError where error.code == .fileReadNoSuchFile {
            return ""
        }
    }

    static func snapshot() throws -> String {
        lock.lock()
        defer { lock.unlock() }
        return try readFile()
    }

    static func replace(_ expected: String, _ value: String) throws -> String {
        lock.lock()
        defer { lock.unlock() }
        guard !value.isEmpty, value.utf8.count <= 8192, try readFile() == expected,
              let next = try JSONSerialization.jsonObject(with: Data(value.utf8)) as? [String: Any],
              let phase = next["phase"] as? String else { throw RenameVaultError.blocked }
        let has = try keyExists()
        if expected.isEmpty {
            guard !has, phase == "preparing", next["blob"] is NSNull else { throw RenameVaultError.blocked }
        } else {
            guard let old = try JSONSerialization.jsonObject(with: Data(expected.utf8)) as? [String: Any],
                  let prior = old["phase"] as? String else { throw RenameVaultError.blocked }
            if prior == "preparing" {
                guard has, phase == "committed", let blob = next["blob"] as? String,
                      let bytes = Data(base64Encoded: blob), try !decrypt(bytes).isEmpty
                else { throw RenameVaultError.blocked }
            } else if has {
                guard prior == "committed", phase == "deleting",
                      let blob = old["blob"] as? String, blob == (next["blob"] as? String)
                else { throw RenameVaultError.blocked }
            } else {
                guard prior == "deleting", phase == "done", next["blob"] is NSNull
                else { throw RenameVaultError.blocked }
            }
        }
        var url = try location()
        try Data(value.utf8).write(to: url, options: [.atomic, .completeFileProtection])
        var flags = URLResourceValues()
        flags.isExcludedFromBackup = true
        try url.setResourceValues(flags)
        guard try readFile() == value else { throw RenameVaultError.blocked }
        return value
    }

    static func finish(_ expected: String, _ text: String) throws -> Bool {
        lock.lock()
        defer { lock.unlock() }
        guard !expected.isEmpty, try readFile() == expected,
              let payload = try JSONSerialization.jsonObject(with: Data(expected.utf8)) as? [String: Any],
              payload["phase"] as? String == "deleting",
              let encoded = payload["blob"] as? String, let sealed = Data(base64Encoded: encoded),
              try decrypt(sealed) == Data(text.utf8) else { throw RenameVaultError.blocked }
        let query = identity(synchronizable: kCFBooleanFalse as Any)
        guard SecItemDelete(query as CFDictionary) == errSecSuccess, try !keyExists()
        else { throw RenameVaultError.blocked }
        return true
    }

    private static func record() throws -> Data {
        var query = identity(synchronizable: kCFBooleanFalse as Any)
        query[kSecMatchLimit as String] = kSecMatchLimitOne
        query[kSecReturnData as String] = true
        var result: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        guard status == errSecSuccess else { throw RenameVaultError.keychain(status) }
        guard let raw = result as? Data, raw.count == 64 else { throw RenameVaultError.blocked }
        return raw
    }
}
#endif
