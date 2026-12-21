#if TRANSFER_LAB && AUTH_PROOF
// BR1220 合成データ専用のiOS試作。privacy.cjs の非抽出鍵(vault)と codec の暗号処理を置き換える。
// 鍵はこのファイル内だけで扱い、戻り値・エラー・ログに含めない。JavaScriptへ渡さないこと。
// 想定外の状態はすべて throw。呼び出し側は起動を止める(自動で作り直さない)。
import CryptoKit
import Foundation
import Security

enum AuthProofVaultError: Error {
    case blocked               // 鍵の重複・欠落・属性違い・改ざん・不正な入力
    case keychain(OSStatus)    // 端末ロック中などのKeychainエラー
}

enum AuthProofVault {
    // セッション用の保存領域(yt-session_)とは別の専用サービス。ログアウト処理では消えない。
    private static let service = "club.yuruippo.transferlab.auth-verified.v1"
    private static let account = "auth-verified-key-v1"
    // 用途・検証環境・合成ユーザーに固定。privacy.cjs の tag と同じ内容。
    private static let aad = Data(
        #"["lab-auth-verified-v1","knftduojdalnawvkbelt","auth-proof"]"#.utf8)
    private static let maxPlaintext = 16 * 1024 * 1024
    private static let overhead = 12 + 16 // nonce + tag
    private static let lock = NSLock()

    /// 新しい鍵を作って暗号化する。鍵が既にあれば上書きせず停止。戻り値は nonce + 暗号文 + tag。
    /// 鍵の保存後に失敗した場合、鍵は残る。自動で消去せず停止する。
    static func createAndSeal(_ plaintext: Data) throws -> Data {
        lock.lock()
        defer { lock.unlock() }
        guard !plaintext.isEmpty, plaintext.count <= maxPlaintext, try !keyExists() else {
            throw AuthProofVaultError.blocked
        }
        let key = SymmetricKey(size: .bits256)
        guard let sealed = try? AES.GCM.seal(plaintext, using: key, authenticating: aad).combined else {
            throw AuthProofVaultError.blocked
        }
        var item = identity(synchronizable: kCFBooleanFalse as Any)
        item[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        item[kSecValueData as String] = key.withUnsafeBytes { Data($0) }
        // 追加のみ。errSecDuplicateItem でも更新しない。
        let status = SecItemAdd(item as CFDictionary, nil)
        guard status == errSecSuccess else { throw AuthProofVaultError.keychain(status) }
        // Keychainから読み直した鍵で元に戻せることを確認してから返す。
        guard try decrypt(sealed) == plaintext else { throw AuthProofVaultError.blocked }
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
        guard status == errSecSuccess else { throw AuthProofVaultError.keychain(status) }
        guard let items = result as? [[String: Any]], items.count == 1, let item = items.first,
              (item[kSecAttrSynchronizable as String] as? NSNumber)?.boolValue != true,
              item[kSecAttrAccessible as String] as? String
                == kSecAttrAccessibleWhenUnlockedThisDeviceOnly as String
        else { throw AuthProofVaultError.blocked }
        return true
    }

    private static func decrypt(_ sealed: Data) throws -> Data {
        guard sealed.count > overhead, sealed.count <= maxPlaintext + overhead, try keyExists() else {
            throw AuthProofVaultError.blocked
        }
        var query = identity(synchronizable: kCFBooleanFalse as Any)
        query[kSecMatchLimit as String] = kSecMatchLimitOne
        query[kSecReturnData as String] = true
        var result: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        guard status == errSecSuccess else { throw AuthProofVaultError.keychain(status) }
        guard let raw = result as? Data, raw.count == 32,
              let box = try? AES.GCM.SealedBox(combined: sealed),
              let plaintext = try? AES.GCM.open(box, using: SymmetricKey(data: raw), authenticating: aad)
        else { throw AuthProofVaultError.blocked }
        return plaintext
    }
}

#endif
