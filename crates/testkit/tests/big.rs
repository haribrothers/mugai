use mugai_store::rusqlite::Connection;
use mugai_testkit::big::{Size, make};
use yrs::updates::decoder::Decode;
use yrs::{Doc, Map, ReadTxn, Transact, Update, XmlFragment};

fn count(c: &Connection, sql: &str) -> usize {
    c.query_row(sql, [], |r| r.get::<_, i64>(0)).unwrap() as usize
}

fn state(c: &Connection, id: &str) -> Doc {
    let state: Vec<u8> = c
        .query_row("SELECT state FROM docs WHERE id = ?1", [id], |r| r.get(0))
        .unwrap();
    let doc = Doc::new();
    doc.transact_mut()
        .apply_update(Update::decode_v1(&state).unwrap())
        .unwrap();
    doc
}

#[test]
fn it_holds_what_it_promises() {
    let dir = tempfile::tempdir().unwrap();
    let (size, big) = (Size::SMALL, make(dir.path(), Size::SMALL).unwrap());
    let c = Connection::open(dir.path().join("workspace.db")).unwrap();
    assert_eq!(count(&c, "SELECT count(*) FROM items"), size.items);
    let issues = "SELECT count(*) FROM issues JOIN items ON id = item_id WHERE project_id = (SELECT id FROM projects WHERE name = 'Ordering app')";
    assert_eq!(count(&c, issues), size.issues);
    assert_eq!(
        count(&c, "SELECT count(DISTINCT number) FROM issues"),
        size.issues
    );
    assert_eq!(count(&c, "SELECT count(*) FROM table_rows"), size.rows);
    assert_eq!(count(&c, "SELECT count(*) FROM table_cells"), size.rows * 5);
    assert_eq!(
        count(&c, "SELECT sum(size) FROM files") as u64,
        size.file_bytes
    );
    let on_disk: u64 = std::fs::read_dir(dir.path().join("files"))
        .unwrap()
        .map(|f| f.unwrap().metadata().unwrap().len())
        .sum();
    assert_eq!(on_disk, size.file_bytes);

    let canvas = state(&c, &big.canvas);
    let read = canvas.transact();
    assert_eq!(
        read.get_map("things").unwrap().len(&read) as usize,
        size.shapes
    );
    assert_eq!(
        read.get_map("lines").unwrap().len(&read) as usize,
        size.shapes - 1
    );
    let page = state(&c, &big.page);
    let read = page.transact();
    assert_eq!(
        read.get_xml_fragment("default").unwrap().len(&read) as usize,
        size.blocks
    );
}

#[test]
fn it_is_the_same_every_time() {
    let all = |c: &Connection| -> Vec<(String, String, Vec<u8>)> {
        let sql = "SELECT items.id, title, state FROM items LEFT JOIN docs USING (id) WHERE state IS NOT NULL ORDER BY items.id";
        let mut q = c.prepare(sql).unwrap();
        let rows = q
            .query_map([], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))
            .unwrap();
        rows.map(Result::unwrap).collect()
    };
    let read = || {
        let dir = tempfile::tempdir().unwrap();
        make(dir.path(), Size::SMALL).unwrap();
        all(&Connection::open(dir.path().join("workspace.db")).unwrap())
    };
    let first = read();
    assert!(!first.is_empty());
    assert!(first == read());
}
