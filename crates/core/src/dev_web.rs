//! The commands over HTTP on this computer, for a browser and for tests.
//!
//! It offers what only the person at the device may do, so it listens on 127.0.0.1 alone and
//! answers only pages that come from this computer: without that check any website that is open in
//! a browser could call it. A release is built without this file.

use std::net::Ipv4Addr;
use std::sync::Arc;

use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode, header};
use axum::response::{IntoResponse, Response};
use axum::routing::post;
use axum::{Json, Router};
use mugai_contract::{Error, ErrorCode, Reply};

use crate::{Caller, Core};

pub fn router(core: Arc<Core>) -> Router {
    Router::new()
        .route("/rpc/{command}", post(run))
        .with_state(core)
}

/// Serves until the program ends. Port 0 takes any free one; `ready` hears which it is.
pub async fn serve(core: Arc<Core>, port: u16, ready: impl FnOnce(u16)) -> std::io::Result<()> {
    let listener = tokio::net::TcpListener::bind((Ipv4Addr::LOCALHOST, port)).await?;
    ready(listener.local_addr()?.port());
    axum::serve(listener, router(core)).await
}

async fn run(
    State(core): State<Arc<Core>>,
    Path(command): Path<String>,
    headers: HeaderMap,
    body: Bytes,
) -> Response {
    if !is_from_here(&headers) {
        return answer(Reply::Failed(ErrorCode::Forbidden.into()));
    }
    let input = if body.is_empty() {
        Ok(serde_json::Value::Null)
    } else {
        serde_json::from_slice(&body)
    };
    let Ok(input) = input else {
        return answer(Reply::Failed(Error::invalid("input")));
    };
    // Commands use the disk, so they don't hold up the thread that listens.
    let done = tokio::task::spawn_blocking(move || core.run(Caller::Device, &command, input)).await;
    answer(done.unwrap_or(Reply::Failed(ErrorCode::Broken.into())))
}

fn answer(reply: Reply) -> Response {
    let status = match &reply {
        Reply::Done { .. } => StatusCode::OK,
        Reply::Failed(e) => {
            StatusCode::from_u16(e.code.http()).unwrap_or(StatusCode::INTERNAL_SERVER_ERROR)
        }
    };
    (status, Json(reply)).into_response()
}

/// Whether both the address that was called and the page that calls are on this computer. The first
/// keeps out a website whose name was pointed at 127.0.0.1.
fn is_from_here(headers: &HeaderMap) -> bool {
    let text = |name| headers.get(name).map(|v| v.to_str().unwrap_or("?"));
    let host = text(header::HOST).is_some_and(is_local);
    let origin =
        text(header::ORIGIN).is_none_or(|o| o.strip_prefix("http://").is_some_and(is_local));
    host && origin
}

fn is_local(host: &str) -> bool {
    let name = host.rsplit_once(':').map_or(host, |(name, port)| {
        if port.bytes().all(|b| b.is_ascii_digit()) {
            name
        } else {
            ""
        }
    });
    matches!(name, "127.0.0.1" | "localhost")
}
