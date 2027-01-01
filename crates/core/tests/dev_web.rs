//! The commands over HTTP on this computer.
#![cfg(feature = "dev-web")]

use std::io::{Read, Write};
use std::net::TcpStream;
use std::sync::{Arc, mpsc};

use mugai_contract::app::Platform;
use mugai_core::{Core, Shell, dev_web};

fn ask(port: u16, headers: &str, body: &str) -> (u16, String) {
    let mut s = TcpStream::connect(("127.0.0.1", port)).unwrap();
    let long = body.len();
    write!(s, "POST /rpc/app.get HTTP/1.1\r\n{headers}Content-Length: {long}\r\nConnection: close\r\n\r\n{body}").unwrap();
    let mut out = String::new();
    s.read_to_string(&mut out).unwrap();
    let status = out.split(' ').nth(1).unwrap().parse().unwrap();
    (status, out.split_once("\r\n\r\n").unwrap().1.to_owned())
}

#[test]
fn it_answers_this_computer_and_nobody_else() {
    let dir = tempfile::tempdir().unwrap();
    let shell = Shell {
        data: dir.path().into(),
        version: "1".into(),
        platform: Platform::Mac,
        can: vec![],
    };
    let core = Arc::new(Core::start(shell).unwrap());
    let (tell, told) = mpsc::channel();
    std::thread::spawn(move || {
        let runtime = tokio::runtime::Builder::new_multi_thread()
            .enable_all()
            .build()
            .unwrap();
        runtime
            .block_on(dev_web::serve(core, 0, |port| tell.send(port).unwrap()))
            .unwrap();
    });
    let port = told.recv().unwrap();

    let (status, body) = ask(port, "Host: 127.0.0.1:1\r\n", "");
    assert_eq!(status, 200);
    assert!(
        body.contains(r#""ok":true"#) && body.contains(r#""platform":"mac""#),
        "{body}"
    );
    assert_eq!(
        ask(
            port,
            "Host: localhost:1\r\nOrigin: http://localhost:5173\r\n",
            "{}"
        )
        .0,
        200
    );

    for headers in [
        "Host: 127.0.0.1\r\nOrigin: https://example.com\r\n",
        "Host: 127.0.0.1\r\nOrigin: http://localhost.example.com\r\n",
        "Host: 127.0.0.1\r\nOrigin: null\r\n",
        "Host: example.com\r\n",
    ] {
        let (status, body) = ask(port, headers, "{}");
        assert_eq!(status, 403, "{headers}");
        assert!(!body.contains("version"), "{body}");
    }
    assert_eq!(ask(port, "Host: localhost\r\n", "{").0, 400);
}
