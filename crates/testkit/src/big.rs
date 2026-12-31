//! The big workspace: 10 000 items, among them a project with 2 000 issues, a table with 10 000
//! rows, a canvas with 2 000 shapes and a page with 1 000 blocks, and 4 GB of files. The same size
//! always makes the same workspace, byte for byte.

use std::fs::File;
use std::io::{self, Write};
use std::path::Path;

use mugai_store::rusqlite::{Transaction, params};
use mugai_store::{Kind, Store, StoreError};
use serde_json::json;
use yrs::{
    ClientID, Doc, Map, MapPrelim, Options, ReadTxn, StateVector, Text, Transact, XmlElementPrelim,
    XmlFragment, XmlTextPrelim, updates::encoder::Encode,
};

/// How much of everything. [`Size::BIG`] is the one that limits are measured with.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Size {
    /// All items, with the ones below among them.
    pub items: usize,
    pub issues: usize,
    pub rows: usize,
    pub shapes: usize,
    pub blocks: usize,
    pub file_bytes: u64,
}

impl Size {
    pub const BIG: Self = Self {
        items: 10_000,
        issues: 2_000,
        rows: 10_000,
        shapes: 2_000,
        blocks: 1_000,
        file_bytes: 4_000_000_000,
    };
    /// The same shape, small enough for every test run.
    pub const SMALL: Self = Self {
        items: 100,
        issues: 20,
        rows: 100,
        shapes: 20,
        blocks: 10,
        file_bytes: 40_000,
    };
    /// Everything big but the files, which only backups and sync need.
    pub const BIG_WITHOUT_FILES: Self = Self {
        file_bytes: 0,
        ..Self::BIG
    };
}

/// The things that tests open by name.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Big {
    pub project: String,
    pub page: String,
    pub canvas: String,
    pub table: String,
}

#[derive(Debug)]
pub enum Trouble {
    Store(StoreError),
    File(io::Error),
}

impl From<StoreError> for Trouble {
    fn from(e: StoreError) -> Self {
        Self::Store(e)
    }
}

impl From<mugai_store::rusqlite::Error> for Trouble {
    fn from(e: mugai_store::rusqlite::Error) -> Self {
        Self::Store(e.into())
    }
}

impl From<io::Error> for Trouble {
    fn from(e: io::Error) -> Self {
        Self::File(e)
    }
}

/// 28 December 2026, noon, UTC. Everything in the workspace is dated from here backwards.
const NOW: i64 = 1_798_459_200_000;
const MINUTE: i64 = 60_000;
const ME: &str = "person";
const FILES: u64 = 40;

const WORDS: [&str; 24] = [
    "menu", "kitchen", "order", "ticket", "printer", "table", "price", "dosa", "station",
    "delivery", "checkout", "cache", "queue", "retry", "budget", "festival", "notes", "design",
    "review", "supplier", "invoice", "launch", "report", "schedule",
];

/// Numbers that look random and are the same every time.
struct Dice(u64);

impl Dice {
    fn roll(&mut self, below: usize) -> usize {
        // SplitMix64
        self.0 = self.0.wrapping_add(0x9e37_79b9_7f4a_7c15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xbf58_476d_1ce4_e5b9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94d0_49bb_1331_11eb);
        ((z ^ (z >> 31)) % below as u64) as usize
    }

    fn words(&mut self, n: usize) -> String {
        let words: Vec<_> = (0..n).map(|_| WORDS[self.roll(WORDS.len())]).collect();
        words.join(" ")
    }

    fn title(&mut self) -> String {
        let n = 2 + self.roll(4);
        let words = self.words(n);
        words[..1].to_uppercase() + &words[1..]
    }
}

/// An id that looks like any other, a UUID of version 7, but is worked out from a number.
fn id(group: u16, n: usize) -> String {
    let at = (NOW - 200 * 24 * 60 * MINUTE) as u64 + n as u64;
    format!(
        "{:08x}-{:04x}-7{group:03x}-8000-{n:012x}",
        at >> 16,
        at & 0xffff
    )
}

/// Positions that sort in the order they were made.
fn position(n: usize) -> String {
    format!("a{n:06}")
}

fn document() -> Doc {
    // A fixed client id, so the same workspace has the same bytes.
    Doc::with_options(Options {
        client_id: ClientID::new(1),
        ..Options::default()
    })
}

fn save(tx: &Transaction, id: &str, doc: &Doc, text: &str) -> Result<(), StoreError> {
    let read = doc.transact();
    let state = read.encode_state_as_update_v1(&StateVector::default());
    let vector = read.state_vector().encode_v1();
    tx.prepare_cached("INSERT INTO docs (id, kind, state, vector, text, updated_at) VALUES (?1, 'item', ?2, ?3, ?4, ?5)")?
        .execute(params![id, state, vector, text, NOW])?;
    Ok(())
}

/// A page of paragraphs, with a heading before every tenth.
fn page(tx: &Transaction, id: &str, blocks: usize, dice: &mut Dice) -> Result<(), StoreError> {
    let doc = document();
    let body = doc.get_or_insert_xml_fragment("default");
    let mut all = String::new();
    {
        let mut write = doc.transact_mut();
        for n in 0..blocks {
            let heading = n % 10 == 0;
            let long = if heading { 3 } else { 12 + dice.roll(30) };
            let words = dice.words(long);
            let name = if heading { "heading" } else { "paragraph" };
            let block = body.push_back(&mut write, XmlElementPrelim::empty(name));
            block.push_back(&mut write, XmlTextPrelim::new(words.as_str()));
            all += &words;
            all.push('\n');
        }
    }
    save(tx, id, &doc, &all)
}

/// Shapes in a grid, each joined to the next.
fn canvas(tx: &Transaction, id: &str, shapes: usize, dice: &mut Dice) -> Result<(), StoreError> {
    const KINDS: [&str; 4] = ["round", "rect", "diamond", "ellipse"];
    const FILLS: [&str; 5] = ["paper", "green", "blue", "marigold", "violet"];
    let doc = document();
    let (things, lines) = (
        doc.get_or_insert_map("things"),
        doc.get_or_insert_map("lines"),
    );
    let mut all = String::new();
    {
        let mut write = doc.transact_mut();
        let wide = (shapes as f64).sqrt().ceil() as usize;
        for n in 0..shapes {
            let words = dice.words(2);
            let thing = things.insert(&mut write, format!("t{n}"), MapPrelim::default());
            thing.insert(&mut write, "kind", "shape");
            thing.insert(&mut write, "shape", KINDS[dice.roll(4)]);
            thing.insert(&mut write, "fill", FILLS[dice.roll(5)]);
            thing.insert(&mut write, "x", ((n % wide) * 200) as f64);
            thing.insert(&mut write, "y", ((n / wide) * 140) as f64);
            thing.insert(&mut write, "w", 140.0);
            thing.insert(&mut write, "h", 80.0);
            thing.insert(&mut write, "z", position(n));
            let text = thing.insert(&mut write, "text", yrs::TextPrelim::new(""));
            text.insert(&mut write, 0, &words);
            all += &words;
            all.push('\n');
            if n > 0 {
                let line = lines.insert(&mut write, format!("l{n}"), MapPrelim::default());
                for (name, thing) in [("from", n - 1), ("to", n)] {
                    let end = line.insert(&mut write, name, MapPrelim::default());
                    end.insert(&mut write, "thing", format!("t{thing}"));
                    end.insert(&mut write, "side", "right");
                }
                line.insert(&mut write, "route", "curve");
                line.insert(&mut write, "end", "arrow");
            }
        }
    }
    save(tx, id, &doc, &all)
}

fn table(tx: &Transaction, id_: &str, rows: usize, dice: &mut Dice) -> Result<(), StoreError> {
    let columns = [
        ("Name", "text", json!({})),
        ("Price", "number", json!({ "currency": "INR" })),
        (
            "Stage",
            "select",
            json!({ "options": ["New", "Tried", "Kept"] }),
        ),
        ("Since", "date", json!({})),
        ("On the menu", "checkbox", json!({})),
    ];
    for (n, (name, kind, config)) in columns.iter().enumerate() {
        tx.execute(
            "INSERT INTO table_columns (id, table_id, name, type, config, position) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![id(5, n), id_, name, kind, config.to_string(), position(n)],
        )?;
    }
    let mut row = tx.prepare("INSERT INTO table_rows (id, table_id, position, created_by, created_at) VALUES (?1, ?2, ?3, ?4, ?5)")?;
    let mut cell =
        tx.prepare("INSERT INTO table_cells (row_id, column_id, value) VALUES (?1, ?2, ?3)")?;
    for n in 0..rows {
        let row_id = id(6, n);
        row.execute(params![
            row_id,
            id_,
            position(n),
            ME,
            NOW - n as i64 * MINUTE
        ])?;
        let day = format!("2026-{:02}-{:02}", 1 + dice.roll(12), 1 + dice.roll(28));
        let price = format!("{}.{:02}", 20 + dice.roll(900), dice.roll(100));
        let values = [
            json!(dice.title()),
            json!(price),
            json!(["New", "Tried", "Kept"][dice.roll(3)]),
            json!(day),
            json!(dice.roll(2) == 1),
        ];
        for (c, value) in values.iter().enumerate() {
            cell.execute(params![row_id, id(5, c), value.to_string()])?;
        }
    }
    Ok(())
}

/// Fills an empty folder with `workspace.db` and `files/`.
pub fn make(folder: &Path, size: Size) -> Result<Big, Trouble> {
    std::fs::create_dir_all(folder)?;
    let mut store = Store::open(&folder.join("workspace.db"), Kind::Workspace)?;
    let big = Big {
        project: id(1, 0),
        page: id(2, 0),
        canvas: id(2, 1),
        table: id(2, 2),
    };
    store.write(|tx| fill(tx, &big, size))?;
    files(&mut store, folder, size.file_bytes)?;
    Ok(big)
}

fn fill(tx: &Transaction, big: &Big, size: Size) -> Result<(), StoreError> {
    let dice = &mut Dice(7);
    tx.execute("INSERT INTO people (id, name, color, role, joined_at) VALUES (?1, 'Asha', 'green', 'owner', ?2)", params![ME, NOW])?;
    let projects = 12;
    for n in 0..projects {
        let name = if n == 0 {
            "Ordering app".into()
        } else {
            dice.title()
        };
        tx.execute(
            "INSERT INTO projects (id, name, position, lead_id) VALUES (?1, ?2, ?3, ?4)",
            params![id(1, n), name, position(n), ME],
        )?;
    }
    let states = [
        ("Backlog", "backlog"),
        ("To do", "unstarted"),
        ("In progress", "started"),
        ("Done", "completed"),
    ];
    for (n, (name, group)) in states.iter().enumerate() {
        tx.execute(
            "INSERT INTO project_statuses (id, project_id, name, \"group\", color, position) VALUES (?1, ?2, ?3, ?4, 'grey', ?5)",
            params![id(3, n), big.project, name, group, position(n)],
        )?;
    }
    let mut item = tx.prepare(
        "INSERT INTO items (id, type, title, project_id, position, created_by, created_at, updated_at, updated_by)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7, ?6)",
    )?;
    let mut issue = tx.prepare("INSERT INTO issues (item_id, number, status_id, priority, due_on) VALUES (?1, ?2, ?3, ?4, ?5)")?;
    for n in 0..size.items {
        let kind = match n {
            0 => "page",
            1 => "canvas",
            2 => "table",
            n if n < 3 + size.issues => "issue",
            n => ["page", "page", "page", "pad", "runbook"][n % 5],
        };
        let at = NOW - dice.roll(180 * 24 * 60) as i64 * MINUTE;
        let project = if n < 3 + size.issues {
            0
        } else {
            dice.roll(projects)
        };
        let item_id = id(2, n);
        item.execute(params![
            item_id,
            kind,
            dice.title(),
            id(1, project),
            position(n),
            ME,
            at
        ])?;
        match kind {
            "issue" => {
                let due = (dice.roll(3) == 0)
                    .then(|| format!("2027-{:02}-{:02}", 1 + dice.roll(12), 1 + dice.roll(28)));
                issue.execute(params![
                    item_id,
                    n as i64 - 2,
                    id(3, dice.roll(4)),
                    dice.roll(5) as i64,
                    due
                ])?;
            }
            "canvas" => canvas(tx, &item_id, size.shapes, dice)?,
            "table" => table(tx, &item_id, size.rows, dice)?,
            _ if n == 0 => page(tx, &item_id, size.blocks, dice)?,
            _ => {
                let blocks = 1 + dice.roll(6);
                page(tx, &item_id, blocks, dice)?;
            }
        }
    }
    Ok(())
}

/// Files that can't be made smaller, like pictures and recordings.
fn files(store: &mut Store, folder: &Path, bytes: u64) -> Result<(), Trouble> {
    if bytes == 0 {
        return Ok(());
    }
    let to = folder.join("files");
    std::fs::create_dir_all(&to)?;
    let each = bytes / FILES;
    let mut dice = Dice(11);
    let mut noise = vec![0u8; 1 << 20];
    noise
        .chunks_mut(8)
        .for_each(|c| c.copy_from_slice(&(dice.roll(usize::MAX) as u64).to_le_bytes()));
    for n in 0..FILES {
        let hash = format!("{n:064x}");
        let mut file = File::create(to.join(&hash))?;
        let mut left = each;
        while left > 0 {
            // A different start in every piece, so no two files hold the same bytes.
            noise[..8].copy_from_slice(&(n << 32 | left).to_le_bytes());
            let now = left.min(noise.len() as u64);
            file.write_all(&noise[..now as usize])?;
            left -= now;
        }
        store.write(|tx| -> Result<(), StoreError> {
            tx.execute(
                "INSERT INTO files (id, name, mime, size, hash) VALUES (?1, ?2, 'application/octet-stream', ?3, ?4)",
                params![id(4, n as usize), format!("File {n}"), each as i64, hash],
            )?;
            Ok(())
        })?;
    }
    Ok(())
}
