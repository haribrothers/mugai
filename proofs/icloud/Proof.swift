// Two questions: does CloudKit work for a Mac app that is signed for outside the App Store, and does a
// key that such an app puts into iCloud Keychain reach an iPhone app of the same developer?
import CloudKit
import Security
import SwiftUI

@main
struct Proof: App {
    var body: some Scene { WindowGroup { Buttons() } }
}

struct Buttons: View {
    @State private var lines: [String] = []

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Button("Write to CloudKit") { say { try await Cloud.write() } }
            Button("Read from CloudKit") { say { try await Cloud.read() } }
            Button("Put a new key into iCloud Keychain") { say { try Keychain.write() } }
            Button("Look for the key") { say { try Keychain.read() } }
            ScrollView { Text(lines.joined(separator: "\n")).textSelection(.enabled).monospaced() }
        }
        .padding().frame(minWidth: 340, minHeight: 420, alignment: .topLeading)
    }

    private func say(_ work: @escaping () async throws -> String) {
        Task {
            let time = Date.now.formatted(date: .omitted, time: .standard)
            do { lines.insert("\(time)  \(try await work())", at: 0) }
            catch { lines.insert("\(time)  No: \(error)", at: 0) }
        }
    }
}

enum Cloud {
    static var database: CKDatabase { CKContainer(identifier: "iCloud.com.h4loom.mugai.proof").privateCloudDatabase }
    static let zone = CKRecordZone(zoneName: "w-proof")
    static let id = CKRecord.ID(recordName: "changes/1/1.bin", zoneID: zone.zoneID)

    static func write() async throws -> String {
        _ = try await database.modifyRecordZones(saving: [zone], deleting: [])
        let record = CKRecord(recordType: "Segment", recordID: id)
        let bytes = Data((0..<1000).map { _ in UInt8.random(in: 0...255) })
        record["data"] = bytes
        _ = try await database.modifyRecords(saving: [record], deleting: [], savePolicy: .allKeys)
        return "Written, mark \(mark(bytes))"
    }
    static func read() async throws -> String {
        guard let bytes = try await database.record(for: id)["data"] as? Data else { return "The record is empty" }
        return "Read, mark \(mark(bytes))"
    }
}

enum Keychain {
    struct Refused: Error { let status: OSStatus }
    static var item: [CFString: Any] {
        [
            kSecClass: kSecClassGenericPassword,
            kSecAttrService: "com.h4loom.mugai.proof",
            kSecAttrAccount: "sync key",
            kSecAttrSynchronizable: true,
            kSecUseDataProtectionKeychain: true,
        ]
    }
    static func write() throws -> String {
        let key = Data((0..<16).map { _ in UInt8.random(in: 0...255) })
        SecItemDelete(item as CFDictionary)
        let new = item.merging([kSecValueData: key, kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlock]) { $1 }
        let status = SecItemAdd(new as CFDictionary, nil)
        guard status == errSecSuccess else { throw Refused(status: status) }
        return "Key kept, mark \(mark(key))"
    }
    static func read() throws -> String {
        var found: CFTypeRef?
        let status = SecItemCopyMatching(item.merging([kSecReturnData: true]) { $1 } as CFDictionary, &found)
        if status == errSecItemNotFound { return "No key here yet" }
        guard status == errSecSuccess, let key = found as? Data else { throw Refused(status: status) }
        return "Key found, mark \(mark(key))"
    }
}

/// Enough to compare two devices with, without showing what it stands for.
func mark(_ data: Data) -> String {
    String(data.reduce(UInt32(2_166_136_261)) { ($0 ^ UInt32($1)) &* 16_777_619 }, radix: 16)
}
