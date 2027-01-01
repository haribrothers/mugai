//! `dev-web [port] [folder]`: the core over HTTP on this computer.

use std::sync::Arc;

use mugai_contract::app::{Ability, Platform};
use mugai_core::{Core, Shell, dev_web};

#[tokio::main]
async fn main() -> std::io::Result<()> {
    let mut args = std::env::args().skip(1);
    let port = args.next().and_then(|p| p.parse().ok()).unwrap_or(4850);
    let data = args
        .next()
        .map_or_else(|| std::env::temp_dir().join("mugai-dev-web"), Into::into);
    let platform = if cfg!(target_os = "macos") {
        Platform::Mac
    } else if cfg!(windows) {
        Platform::Windows
    } else {
        Platform::Linux
    };
    let version = env!("CARGO_PKG_VERSION").to_owned();
    let shell = Shell {
        data,
        version,
        platform,
        can: vec![Ability::Terminal],
    };
    let core = Core::start(shell).map_err(|e| std::io::Error::other(e.code.code()))?;
    dev_web::serve(Arc::new(core), port, |port| {
        println!("http://127.0.0.1:{port}")
    })
    .await
}
