fn main() {
    // The page is put into the program. Checks and tests of the Rust code do without it.
    std::fs::create_dir_all("../dist").expect("the folder of the page can be made");
    // Only commands that are named here can be allowed to a window, in `capabilities`.
    let commands = tauri_build::AppManifest::new().commands(&["run", "drawn"]);
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(commands))
        .expect("the app's settings are right");
}
