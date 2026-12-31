//! Syncing through a folder, as small as it can be, to find out whether the way of doing it holds:
//! every device only writes files of its own, and never changes a segment once it is written.
//!
//! It is a test of the idea. Nothing in the app uses it.

use std::collections::{BTreeMap, BTreeSet};
use std::io;
use std::path::{Path, PathBuf};

use chacha20poly1305::aead::{Aead, Generate, KeyInit, Payload};
use chacha20poly1305::{XChaCha20Poly1305, XNonce};
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use yrs::updates::decoder::Decode;
use yrs::{Doc, GetString, ReadTxn, StateVector, Text, Transact, Update};

/// Where the files are: a folder that a cloud drive looks after, or one in memory.
pub trait Place {
    fn list(&self) -> io::Result<Vec<String>>;
    fn read(&self, path: &str) -> io::Result<Vec<u8>>;
    fn write(&mut self, path: &str, bytes: Vec<u8>) -> io::Result<()>;
    fn remove(&mut self, path: &str) -> io::Result<()>;
}

pub struct Folder(pub PathBuf);

impl Place for Folder {
    fn list(&self) -> io::Result<Vec<String>> {
        fn walk(folder: &Path, before: &str, found: &mut Vec<String>) -> io::Result<()> {
            for entry in std::fs::read_dir(folder)? {
                let entry = entry?;
                let path = format!("{before}{}", entry.file_name().to_string_lossy());
                if entry.file_type()?.is_dir() {
                    walk(&entry.path(), &format!("{path}/"), found)?;
                } else {
                    found.push(path);
                }
            }
            Ok(())
        }
        let mut found = vec![];
        if self.0.exists() {
            walk(&self.0, "", &mut found)?;
        }
        Ok(found)
    }
    fn read(&self, path: &str) -> io::Result<Vec<u8>> {
        std::fs::read(self.0.join(path))
    }
    fn write(&mut self, path: &str, bytes: Vec<u8>) -> io::Result<()> {
        let to = self.0.join(path);
        std::fs::create_dir_all(to.parent().unwrap_or(&self.0))?;
        let beside = to.with_extension("tmp");
        std::fs::write(&beside, bytes)?;
        std::fs::rename(beside, to)
    }
    fn remove(&mut self, path: &str) -> io::Result<()> {
        std::fs::remove_file(self.0.join(path))
    }
}

pub type DeviceId = u32;

/// Milliseconds, a counter for what happens within one, and the device: never the same twice.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
pub struct Clock(pub u64, pub u32, pub DeviceId);

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub enum Change {
    /// The later one counts.
    Field(String, String),
    /// Adding to a list or taking out of it.
    Entry(String, String, bool),
    /// A Yjs update.
    Words(String, Vec<u8>),
}

#[derive(Serialize, Deserialize)]
struct Segment {
    v: u32,
    n: u64,
    rows: Vec<(Clock, Change)>,
}

#[derive(Serialize, Deserialize)]
struct About {
    v: u32,
    wrote: u64,
    read: Read,
}

#[derive(Serialize, Deserialize)]
struct Snapshot {
    v: u32,
    has: Read,
    fields: BTreeMap<String, (Clock, String)>,
    lists: BTreeMap<(String, String), (Clock, bool)>,
    docs: BTreeMap<String, Vec<u8>>,
}

/// For each device its last segment that was taken in without a gap before it.
type Read = BTreeMap<DeviceId, u64>;

fn covers(a: &Read, b: &Read) -> bool {
    b.iter().all(|(d, n)| a.get(d).copied().unwrap_or(0) >= *n)
}

/// Which snapshots of its own a device may take away.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Tidy {
    /// Once two newer ones exist.
    TwoNewer,
    /// Once two others exist that each hold everything it holds.
    TwoThatHoldIt,
}

pub struct Device {
    pub id: DeviceId,
    key: [u8; 32],
    clock: Clock,
    fields: BTreeMap<String, (Clock, String)>,
    lists: BTreeMap<(String, String), (Clock, bool)>,
    docs: BTreeMap<String, Doc>,
    waiting: Vec<(Clock, Change)>,
    wrote: u64,
    read: Read,
    since_snapshot: usize,
    pub snapshot_every: usize,
    pub tidy: Tidy,
}

impl Device {
    pub fn new(id: DeviceId, key: [u8; 32]) -> Self {
        Self {
            id,
            key,
            clock: Clock(0, 0, id),
            fields: BTreeMap::new(),
            lists: BTreeMap::new(),
            docs: BTreeMap::new(),
            waiting: vec![],
            wrote: 0,
            read: Read::new(),
            since_snapshot: 0,
            snapshot_every: 500,
            tidy: Tidy::TwoThatHoldIt,
        }
    }

    fn tick(&mut self, now: u64) -> Clock {
        self.clock = if now > self.clock.0 {
            Clock(now, 0, self.id)
        } else {
            Clock(self.clock.0, self.clock.1 + 1, self.id)
        };
        self.clock
    }

    pub fn set(&mut self, now: u64, field: &str, value: &str) -> Clock {
        self.change(now, Change::Field(field.into(), value.into()))
    }

    pub fn entry(&mut self, now: u64, list: &str, entry: &str, there: bool) -> Clock {
        self.change(now, Change::Entry(list.into(), entry.into(), there))
    }

    fn change(&mut self, now: u64, change: Change) -> Clock {
        let clock = self.tick(now);
        self.apply(clock, &change);
        self.waiting.push((clock, change));
        clock
    }

    /// Writes words into a document. `at` is a part of its length, from 0 to 1.
    pub fn write_words(&mut self, now: u64, doc: &str, at: f64, words: &str) {
        let clock = self.tick(now);
        let id = u64::from(self.id);
        let page = self.docs.entry(doc.into()).or_insert_with(|| page(id));
        let text = page.get_or_insert_text("text");
        let mut txn = page.transact_mut();
        // Between two words, so that no other word is cut.
        let now = text.get_string(&txn);
        let spaces: Vec<_> = now.match_indices(' ').map(|(i, _)| i as u32 + 1).collect();
        let place = spaces.get((at * spaces.len() as f64) as usize).copied();
        text.insert(&mut txn, place.unwrap_or(0), &format!("{words} "));
        let update = txn.encode_update_v1();
        drop(txn);
        self.waiting
            .push((clock, Change::Words(doc.into(), update)));
    }

    fn apply(&mut self, clock: Clock, change: &Change) {
        match change {
            Change::Field(name, value) => {
                let old = self.fields.entry(name.clone()).or_default();
                if clock > old.0 {
                    *old = (clock, value.clone());
                }
            }
            Change::Entry(list, entry, there) => {
                let old = self.lists.entry((list.clone(), entry.clone())).or_default();
                if clock > old.0 {
                    *old = (clock, *there);
                }
            }
            Change::Words(doc, update) => self.merge(doc, update),
        }
        if clock > self.clock {
            self.clock = Clock(clock.0, clock.1, self.id);
        }
    }

    fn merge(&mut self, doc: &str, update: &[u8]) {
        let id = u64::from(self.id);
        let page = self.docs.entry(doc.into()).or_insert_with(|| page(id));
        let update = Update::decode_v1(update).expect("a file that opened holds a whole update");
        page.transact_mut()
            .apply_update(update)
            .expect("an update can be applied");
    }

    fn lock(&self, path: &str, what: &impl Serialize) -> Vec<u8> {
        let mut plain = vec![];
        ciborium::into_writer(what, &mut plain).expect("it can be written");
        let small = zstd::encode_all(&plain[..], 3).expect("it can be packed");
        let nonce = XNonce::generate();
        let cipher = XChaCha20Poly1305::new(&self.key.into());
        let load = Payload {
            msg: &small,
            aad: path.as_bytes(),
        };
        let sealed = cipher.encrypt(&nonce, load).expect("it can be locked");
        [b"MGS1", &nonce[..], &sealed].concat()
    }

    /// Nothing if the file is only half there, isn't ours or was put in another's place.
    fn open<T: DeserializeOwned>(&self, place: &dyn Place, path: &str) -> Option<T> {
        let bytes = place.read(path).ok()?;
        let (nonce, sealed) = bytes.strip_prefix(b"MGS1")?.split_at_checked(24)?;
        let load = Payload {
            msg: sealed,
            aad: path.as_bytes(),
        };
        let cipher = XChaCha20Poly1305::new(&self.key.into());
        let small = cipher.decrypt(&XNonce::try_from(nonce).ok()?, load).ok()?;
        ciborium::from_reader(&zstd::decode_all(&small[..]).ok()?[..]).ok()
    }

    /// One round: write what is new here, take in what is new there, tidy up.
    pub fn sync(&mut self, place: &mut dyn Place) -> io::Result<()> {
        if !self.waiting.is_empty() {
            self.wrote += 1;
            let path = segment(self.id, self.wrote);
            let rows = std::mem::take(&mut self.waiting);
            let file = self.lock(
                &path,
                &Segment {
                    v: 1,
                    n: self.wrote,
                    rows,
                },
            );
            place.write(&path, file)?;
            self.read.insert(self.id, self.wrote);
            self.since_snapshot += 1;
        }

        let files: BTreeSet<_> = place.list()?.into_iter().collect();
        self.take_in(place, &files);

        let about = About {
            v: 1,
            wrote: self.wrote,
            read: self.read.clone(),
        };
        let path = format!("devices/{}.bin", self.id);
        // Only when it says something else than before, or every round would make work for the others.
        if self
            .open::<About>(place, &path)
            .is_none_or(|a| a.read != about.read || a.wrote != about.wrote)
        {
            let file = self.lock(&path, &about);
            place.write(&path, file)?;
        }
        if self.since_snapshot > self.snapshot_every {
            self.write_snapshot(place)?;
        }
        self.tidy_up(place)
    }

    fn take_in(&mut self, place: &dyn Place, files: &BTreeSet<String>) {
        let mut last = Read::new();
        for path in files {
            if let Some((device, n)) = read_segment(path) {
                let known = last.entry(device).or_default();
                *known = n.max(*known);
            }
        }
        // What was tidied up before this device had read it is in a snapshot.
        let gap = last.iter().any(|(device, n)| {
            let next = self.read.get(device).copied().unwrap_or(0) + 1;
            next <= *n && !files.contains(&segment(*device, next))
        });
        let new = self.read.is_empty() || self.read.keys().eq([&self.id]);
        if gap || new {
            for path in files.iter().filter(|p| p.starts_with("snapshots/")) {
                if let Some(snapshot) = self.open::<Snapshot>(place, path) {
                    self.take_in_snapshot(snapshot);
                }
            }
        }
        last.remove(&self.id);
        for device in last.into_keys() {
            loop {
                let next = self.read.get(&device).copied().unwrap_or(0) + 1;
                let path = segment(device, next);
                // A file that can't be opened yet stops its own device and nothing else.
                let Some(found) = files
                    .contains(&path)
                    .then(|| self.open::<Segment>(place, &path))
                    .flatten()
                else {
                    break;
                };
                for (clock, change) in &found.rows {
                    self.apply(*clock, change);
                }
                self.read.insert(device, next);
                self.since_snapshot += 1;
            }
        }
    }

    fn take_in_snapshot(&mut self, snapshot: Snapshot) {
        if covers(&self.read, &snapshot.has) {
            return;
        }
        for (name, (clock, value)) in snapshot.fields {
            self.apply(clock, &Change::Field(name, value));
        }
        for ((list, entry), (clock, there)) in snapshot.lists {
            self.apply(clock, &Change::Entry(list, entry, there));
        }
        for (doc, state) in snapshot.docs {
            self.merge(&doc, &state);
        }
        for (device, n) in snapshot.has {
            let known = self.read.entry(device).or_default();
            *known = n.max(*known);
        }
    }

    fn write_snapshot(&mut self, place: &mut dyn Place) -> io::Result<()> {
        let docs = self.docs.iter().map(|(name, doc)| {
            let state = doc
                .transact()
                .encode_state_as_update_v1(&StateVector::default());
            (name.clone(), state)
        });
        let snapshot = Snapshot {
            v: 1,
            has: self.read.clone(),
            fields: self.fields.clone(),
            lists: self.lists.clone(),
            docs: docs.collect(),
        };
        let Clock(ms, count, _) = self.clock;
        let path = format!("snapshots/{ms:015}.{count:05}-{}.bin", self.id);
        let file = self.lock(&path, &snapshot);
        place.write(&path, file)?;
        self.since_snapshot = 0;
        Ok(())
    }

    fn tidy_up(&self, place: &mut dyn Place) -> io::Result<()> {
        let files = place.list()?;
        let mut snapshots: Vec<_> = files
            .iter()
            .filter(|p| p.starts_with("snapshots/"))
            .collect();
        snapshots.sort();
        // Only what can be read back counts.
        let snapshots: Vec<(&String, Read)> = snapshots
            .into_iter()
            .filter_map(|p| Some((p, self.open::<Snapshot>(place, p)?.has)))
            .collect();

        let mut held: Vec<u64> = snapshots
            .iter()
            .map(|(_, has)| has.get(&self.id).copied().unwrap_or(0))
            .collect();
        held.sort_unstable();
        let in_two = held.iter().rev().nth(1).copied().unwrap_or(0);
        let mut read_by_all = self.wrote;
        for path in files
            .iter()
            .filter(|p| p.starts_with("devices/") && read_device(p).is_some())
        {
            let read = self
                .open::<About>(place, path)
                .and_then(|a| a.read.get(&self.id).copied());
            read_by_all = read_by_all.min(read.unwrap_or(0));
        }
        for path in &files {
            if let Some((device, n)) = read_segment(path)
                && device == self.id
                && n <= in_two.min(read_by_all)
            {
                place.remove(path)?;
            }
        }

        let mine = format!("-{}.bin", self.id);
        // The oldest first, and one at a time, so that two don't count each other.
        for (i, (path, has)) in snapshots.iter().enumerate() {
            let newer = &snapshots[i + 1..];
            let enough = match self.tidy {
                Tidy::TwoNewer => newer.len() >= 2,
                Tidy::TwoThatHoldIt => {
                    newer.iter().filter(|(_, other)| covers(other, has)).count() >= 2
                }
            };
            if path.ends_with(&mine) && enough {
                place.remove(path)?;
            }
        }
        Ok(())
    }

    /// Everything this device knows, to compare it with another.
    pub fn state(&self) -> State {
        State {
            fields: self
                .fields
                .iter()
                .map(|(k, (_, v))| (k.clone(), v.clone()))
                .collect(),
            entries: self
                .lists
                .iter()
                .filter(|(_, (_, there))| *there)
                .map(|(k, _)| k.clone())
                .collect(),
            words: self
                .docs
                .iter()
                .map(|(name, doc)| {
                    let text = doc.get_or_insert_text("text");
                    (name.clone(), text.get_string(&doc.transact()))
                })
                .collect(),
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Hash)]
pub struct State {
    pub fields: BTreeMap<String, String>,
    pub entries: BTreeSet<(String, String)>,
    pub words: BTreeMap<String, String>,
}

fn page(id: u64) -> Doc {
    Doc::with_client_id(id)
}

fn segment(device: DeviceId, n: u64) -> String {
    format!("changes/{device}/{n}.bin")
}

/// Only names as Mugai writes them. A cloud drive may put a second copy beside one.
fn read_segment(path: &str) -> Option<(DeviceId, u64)> {
    let (device, n) = path
        .strip_prefix("changes/")?
        .strip_suffix(".bin")?
        .split_once('/')?;
    let found = (device.parse().ok()?, n.parse().ok()?);
    (segment(found.0, found.1) == path).then_some(found)
}

fn read_device(path: &str) -> Option<DeviceId> {
    path.strip_prefix("devices/")?
        .strip_suffix(".bin")?
        .parse()
        .ok()
}
