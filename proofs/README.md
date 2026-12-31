# Proofs

Small programs that answer a question before much is built on the answer. Nothing in the app uses them, and each is deleted once its question is settled.

| Question | Program | What counts as yes |
| --- | --- | --- |
| Is a web view good enough for ink and for typing on a phone or a tablet? | [`phone`](phone) | 95% of the ink within a frame or two of the pen, and typing without a wait, on a real iPad with a Pencil and a real Android phone with a stylus |
| Does CloudKit work for a Mac app from outside the App Store? | [`icloud`](icloud) | Another device reads the same mark that this one wrote |
| Does a key in iCloud Keychain get from such an app to an iPhone app? | [`icloud`](icloud) | "Look for the key" shows the Mac's mark on the iPhone |
| Does syncing through a folder hold when devices are away? | [`folder_sync`](../crates/testkit/examples/folder_sync.rs) | In the end every device prints the same mark, with all the words of each |
| Does a canvas move well on Linux under Wayland? | [`linux-canvas`](linux-canvas) | More than 30 frames a second with 500 shapes |
| Can a desktop app sign in to Google without a client secret? | [`google-sign-in`](google-sign-in) | Both lines say yes |

The phone page doesn't cover a widget and Face ID yet. Both need the app's own signing, so they follow with it.

## How to run them
**Phone.** The page runs in the app's own shell. With a signed-in developer team and the device plugged in:

```sh
cd apps/app
APPLE_DEVELOPMENT_TEAM=… pnpm tauri ios build --debug --config ../../proofs/phone/tauri.json
pnpm tauri android build --debug --apk --config ../../proofs/phone/tauri.json
```

**iCloud.** Needs `xcodegen`. In Xcode, choose Developer ID signing for the Mac app when you export it, and open the exported app, not the one Xcode starts:

```sh
cd proofs/icloud && TEAM=… xcodegen && open ICloudProof.xcodeproj
```

**Folder.** On each computer with the same shared folder and another number. Take some of them off the network in between:

```sh
cargo run --release -p mugai-testkit --example folder_sync -- ~/Dropbox 1
```

**Linux.** `python3 proofs/linux-canvas/window.py`, on a computer with Wayland. It also runs each night, on a machine without a graphics card.

**Google.** With the client id of a "Desktop app": `node proofs/google-sign-in/sign-in.mjs <client id>`
