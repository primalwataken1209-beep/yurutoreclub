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
    private static let service = "club.yuruippo.transferlab.resume.v1"
    private static let account = "resume-proof-only"
    private static let aad = Data("lab-resume-v1".utf8)
    private static let maxPlaintext = 16 * 1024 * 1024
    private static let overhead = 12 + 16 // nonce + tag
    private static let lock = NSLock()

    /// 新しい鍵を作って暗号化する。鍵が既にあれば上書きせず停止。戻り値は nonce + 暗号文 + tag。
    static func createAndSeal(_ plaintext: Data) throws -> Data {
        lock.lock()
        defer { lock.unlock() }
        guard !plaintext.isEmpty, plaintext.count <= maxPlaintext, try !keyExists() else {
            throw RenameVaultError.blocked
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

    // Only retry a matching journal. Never overwrite an existing key.
    static func resumeSeal(_ text: Data) throws -> Data {
        lock.lock()
        defer { lock.unlock() }
        guard !text.isEmpty, text.count <= maxPlaintext, try keyExists() else { throw RenameVaultError.blocked }
        let raw = try record()
        guard raw.suffix(32) == Data(SHA256.hash(data: text)),
              let blob = try AES.GCM.seal(text, using: SymmetricKey(data: raw.prefix(32)), authenticating: aad).combined,
              try decrypt(blob) == text else { throw RenameVaultError.blocked }
        return blob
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
