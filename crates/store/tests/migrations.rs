use mugai_store::rusqlite::Connection;
use mugai_store::{Kind, Store, StoreError};

const KINDS: [Kind; 2] = [Kind::Device, Kind::Workspace];

#[test]
fn a_new_file_gets_the_newest_schema_and_opens_again() {
    let dir = tempfile::tempdir().unwrap();
    for kind in KINDS {
        let path = dir.path().join(format!("{kind:?}.db"));
        let first = Store::open(&path, kind).unwrap().version().unwrap();
        assert!(first > 0);
        assert_eq!(Store::open(&path, kind).unwrap().version().unwrap(), first);
    }
}

#[test]
fn a_file_from_a_newer_version_is_refused_and_not_changed() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("workspace.db");
    let known = Store::open(&path, Kind::Workspace)
        .unwrap()
        .version()
        .unwrap();
    let c = Connection::open(&path).unwrap();
    c.pragma_update(None, "journal_mode", "DELETE").unwrap();
    c.pragma_update(None, "user_version", known + 1).unwrap();
    drop(c);
    let before = std::fs::read(&path).unwrap();
    let error = Store::open(&path, Kind::Workspace).unwrap_err();
    assert!(
        matches!(error, StoreError::Newer { found, .. } if found == known + 1),
        "{error:?}"
    );
    assert_eq!(std::fs::read(&path).unwrap(), before);
}

#[test]
fn a_file_that_is_something_else_is_refused() {
    let dir = tempfile::tempdir().unwrap();
    let device = dir.path().join("device.db");
    Store::open(&device, Kind::Device).unwrap();
    assert!(matches!(
        Store::open(&device, Kind::Workspace),
        Err(StoreError::Damaged)
    ));

    let other = dir.path().join("other.db");
    Connection::open(&other)
        .unwrap()
        .execute_batch("CREATE TABLE theirs (a)")
        .unwrap();
    assert!(matches!(
        Store::open(&other, Kind::Workspace),
        Err(StoreError::Damaged)
    ));

    let text = dir.path().join("text.db");
    std::fs::write(
        &text,
        "This is only a text, and long enough to be looked at as a database. ".repeat(20),
    )
    .unwrap();
    assert!(matches!(
        Store::open(&text, Kind::Workspace),
        Err(StoreError::Damaged)
    ));
}

#[test]
fn a_write_that_fails_leaves_nothing_behind() {
    let mut store = Store::in_memory(Kind::Device).unwrap();
    let failed: Result<(), StoreError> = store.write(|tx| {
        tx.execute(
            "INSERT INTO device_settings VALUES ('mode', '\"dark\"')",
            [],
        )?;
        tx.execute(
            "INSERT INTO device_settings VALUES ('contrast', 'not json')",
            [],
        )?;
        Ok(())
    });
    assert!(failed.is_err());
    assert_eq!(store.device_setting("mode").unwrap(), None);
}
