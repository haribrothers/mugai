//! The shell around the core: it starts the core and passes the commands of the screens on to it.

use std::io::Write;
use std::sync::{Arc, Once};

use mugai_contract::app::{Ability, Platform};
use mugai_contract::{Error, ErrorCode, Reply};
use mugai_core::{Caller, Core, Shell};
use serde_json::Value;
use tauri::{Manager, State};

/// The core, or why it didn't start. The screens then say so instead of staying empty.
struct Started(Result<Arc<Core>, Error>);

#[tauri::command]
async fn run(started: State<'_, Started>, command: String, input: Value) -> Result<Reply, ()> {
    let core = match &started.0 {
        Ok(core) => Arc::clone(core),
        Err(error) => return Ok(Reply::Failed(error.clone())),
    };
    // Commands use the disk, so they don't hold up the thread that draws.
    let work = move || core.run(Caller::Device, &command, input);
    let reply = tauri::async_runtime::spawn_blocking(work).await;
    Ok(reply.unwrap_or(Reply::Failed(ErrorCode::Broken.into())))
}

/// The first screen stands. The start tests wait for this line.
#[tauri::command]
fn drawn() {
    static ONCE: Once = Once::new();
    ONCE.call_once(|| {
        let version = env!("CARGO_PKG_VERSION");
        // Nobody may be listening, which is no reason to stop.
        let _ = writeln!(std::io::stdout(), "Mugai {version} runs");
    });
}

fn platform() -> Platform {
    if cfg!(target_os = "macos") {
        Platform::Mac
    } else if cfg!(windows) {
        Platform::Windows
    } else if cfg!(target_os = "ios") {
        apple_phone_or_tablet()
    } else if cfg!(target_os = "android") {
        Platform::Android
    } else {
        Platform::Linux
    }
}

#[cfg(target_os = "ios")]
fn apple_phone_or_tablet() -> Platform {
    use objc2_ui_kit::{UIDevice, UIUserInterfaceIdiom};
    // The system only tells it on the main thread, where the setup runs.
    let tablet = objc2::MainThreadMarker::new().is_some_and(|main| {
        UIDevice::currentDevice(main).userInterfaceIdiom() == UIUserInterfaceIdiom::Pad
    });
    if tablet {
        Platform::Ipad
    } else {
        Platform::Iphone
    }
}

#[cfg(not(target_os = "ios"))]
fn apple_phone_or_tablet() -> Platform {
    Platform::Iphone
}

/// The page keeps clear of the clock and the home bar itself. Left alone, the web view takes them off the page's
/// height as well, and an empty strip stays below it.
#[cfg(target_os = "ios")]
fn fill_the_screen(app: &tauri::App) -> tauri::Result<()> {
    use objc2::{msg_send, rc::Retained, runtime::NSObject};
    use objc2_ui_kit::{UIScrollView, UIScrollViewContentInsetAdjustmentBehavior};
    let Some(window) = app.get_webview_window("main") else {
        return Ok(());
    };
    window.with_webview(|view| {
        // SAFETY: Tauri hands over its living WKWebView, on the main thread, and every WKWebView has a scroll view.
        #[expect(unsafe_code)]
        let scroll: Retained<UIScrollView> = unsafe {
            let view: &NSObject = &*view.inner().cast();
            msg_send![view, scrollView]
        };
        scroll.setContentInsetAdjustmentBehavior(UIScrollViewContentInsetAdjustmentBehavior::Never);
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run_app() {
    tauri::Builder::default()
        .setup(|app| {
            #[cfg(target_os = "ios")]
            fill_the_screen(app)?;
            let shell = Shell {
                data: app.path().app_data_dir()?,
                version: app.package_info().version.to_string(),
                platform: platform(),
                can: if cfg!(desktop) {
                    vec![Ability::Terminal]
                } else {
                    vec![]
                },
            };
            app.manage(Started(Core::start(shell).map(Arc::new)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![run, drawn])
        .run(tauri::generate_context!())
        .expect("the app starts");
}
