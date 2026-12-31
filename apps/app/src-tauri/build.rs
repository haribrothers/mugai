fn main() {
    // Only commands that are named here can be allowed to a window, in `capabilities`.
    let commands = tauri_build::AppManifest::new().commands(&["run", "drawn"]);
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(commands))
        .expect("the app's settings are right");
}
