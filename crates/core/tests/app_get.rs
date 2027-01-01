use mugai_contract::app::{Ability, Platform};
use mugai_contract::{ErrorCode, Reply};
use mugai_core::{Caller, Core, Shell};
use serde_json::{Value, json};

fn core(dir: &tempfile::TempDir) -> Core {
    let shell = Shell {
        data: dir.path().join("new/folder"),
        version: "0.1.2".into(),
        platform: Platform::Linux,
        can: vec![Ability::Terminal, Ability::Tray],
    };
    Core::start(shell).unwrap()
}

#[test]
fn it_says_what_the_app_is_and_can() {
    let dir = tempfile::tempdir().unwrap();
    for input in [Value::Null, json!({})] {
        let Reply::Done { value, undo } = core(&dir).run(Caller::Device, "app.get", input) else {
            panic!("it failed")
        };
        assert!(value["region"].as_str().is_some_and(|r| !r.is_empty()));
        assert_eq!(undo, None);
        assert_eq!(value["version"], "0.1.2");
        assert_eq!(value["platform"], "linux");
        assert_eq!(value["name"], Value::Null);
        assert_eq!(value["can"], json!(["terminal", "tray"]));
    }
}

#[test]
fn it_refuses_what_it_doesnt_know() {
    let dir = tempfile::tempdir().unwrap();
    let core = core(&dir);
    let code = |command, input| match core.run(Caller::Device, command, input) {
        Reply::Failed(e) => e.code,
        Reply::Done { value, .. } => panic!("{value}"),
    };
    assert_eq!(code("app.get", json!({ "more": 1 })), ErrorCode::Invalid);
    assert_eq!(code("app.get", json!([1])), ErrorCode::Invalid);
    assert_eq!(code("app.nothing", json!({})), ErrorCode::NotFound);
}

#[test]
fn a_reply_has_the_shape_of_the_contract() {
    let dir = tempfile::tempdir().unwrap();
    let failed = serde_json::to_value(core(&dir).run(Caller::Device, "x", Value::Null)).unwrap();
    assert_eq!(
        failed,
        json!({ "ok": false, "error": { "code": "E_NOT_FOUND", "facts": { "what": "command" } } })
    );
}
