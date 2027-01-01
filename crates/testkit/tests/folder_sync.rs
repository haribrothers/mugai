//! Five devices and a late one sync through a cloud drive that delays files, brings them in any
//! order, shows them half finished and puts copies beside them. Two devices are away for a long time.

use std::collections::{BTreeMap, BTreeSet};
use std::io;

use mugai_testkit::folder_sync::{Clock, Device, Folder, Place, State, Tidy};

/// Random numbers that are the same for the same seed, so a run that fails can be run again.
struct Dice(u64);
impl Dice {
    fn next(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }
    fn below(&mut self, n: u64) -> u64 {
        self.next() % n
    }
    fn chance(&mut self, percent: u64) -> bool {
        self.below(100) < percent
    }
}

/// One device's copy of the folder.
#[derive(Default)]
struct Local {
    files: BTreeMap<String, Vec<u8>>,
    /// Written or removed here, and not yet in the cloud.
    news: BTreeSet<String>,
    /// Which version of a file is here in whole.
    whole: BTreeMap<String, u64>,
}

impl Place for Local {
    fn list(&self) -> io::Result<Vec<String>> {
        Ok(self.files.keys().cloned().collect())
    }
    fn read(&self, path: &str) -> io::Result<Vec<u8>> {
        self.files
            .get(path)
            .cloned()
            .ok_or(io::ErrorKind::NotFound.into())
    }
    fn write(&mut self, path: &str, bytes: Vec<u8>) -> io::Result<()> {
        self.files.insert(path.into(), bytes);
        self.news.insert(path.into());
        Ok(())
    }
    fn remove(&mut self, path: &str) -> io::Result<()> {
        self.files.remove(path);
        self.news.insert(path.into());
        Ok(())
    }
}

#[derive(Default)]
struct Cloud {
    /// The version, and what is in the file. Nothing if it was removed.
    files: BTreeMap<String, (u64, Option<Vec<u8>>)>,
    version: u64,
}

impl Cloud {
    /// Moves some files up and down. `all` is what a good connection does in the end.
    fn carry(&mut self, local: &mut Local, dice: &mut Dice, all: bool) {
        for path in std::mem::take(&mut local.news) {
            if !all && dice.chance(40) {
                local.news.insert(path);
                continue;
            }
            self.version += 1;
            let file = local.files.get(&path).cloned();
            local.whole.insert(path.clone(), self.version);
            self.files.insert(path, (self.version, file));
        }
        for (path, (version, file)) in &self.files {
            let here = local.whole.get(path) == Some(version) || local.news.contains(path);
            if here || (!all && dice.chance(50)) {
                continue;
            }
            match file {
                None => {
                    local.files.remove(path);
                }
                Some(bytes) if !all && dice.chance(15) => {
                    // Half of it is there, or a copy with another name beside it.
                    let half = bytes[..bytes.len() / 2].to_vec();
                    local.files.insert(path.clone(), half);
                    let copy = path.replace(".bin", " (1).bin");
                    local.files.insert(copy, bytes.clone());
                    continue;
                }
                Some(bytes) => {
                    local.files.insert(path.clone(), bytes.clone());
                }
            }
            local.whole.insert(path.clone(), *version);
        }
    }
}

/// What has to be there in the end, whoever wrote it and whenever it arrived.
#[derive(Default)]
struct Truth {
    fields: BTreeMap<String, (Clock, String)>,
    entries: BTreeMap<(String, String), (Clock, bool)>,
    words: BTreeMap<String, BTreeSet<String>>,
}

impl Truth {
    fn check(&self, state: &State) -> Result<(), String> {
        for (name, (_, value)) in &self.fields {
            if state.fields.get(name) != Some(value) {
                return Err(format!(
                    "{name} is {:?}, not {value}",
                    state.fields.get(name)
                ));
            }
        }
        for (entry, (_, there)) in &self.entries {
            if state.entries.contains(entry) != *there {
                return Err(format!("{entry:?} should be there: {there}"));
            }
        }
        for (doc, words) in &self.words {
            let mut found: Vec<_> = state
                .words
                .get(doc)
                .map_or(vec![], |t| t.split_whitespace().map(String::from).collect());
            found.sort();
            if !found.iter().eq(words) {
                let lost = words.iter().filter(|w| !found.contains(w)).count();
                return Err(format!(
                    "{doc}: {} words, not {}; {lost} lost",
                    found.len(),
                    words.len()
                ));
            }
        }
        Ok(())
    }
}

const KEY: [u8; 32] = [7; 32];

fn run(seed: u64, tidy: Tidy) -> Result<(), String> {
    let mut dice = Dice(seed);
    let mut cloud = Cloud::default();
    let mut truth = Truth::default();
    let make = |id| {
        let mut device = Device::new(id, KEY);
        device.snapshot_every = 12;
        device.tidy = tidy;
        (device, Local::default())
    };
    let mut devices: Vec<_> = (1..=5).map(make).collect();
    let rounds = 160;
    let late = 60 + dice.below(80);
    for round in 0..rounds {
        if round == late {
            devices.push(make(6));
        }
        for (i, (device, local)) in devices.iter_mut().enumerate() {
            // Clocks of real devices are never quite the same.
            let now = round * 1000 + i as u64 * 137 + dice.below(900);
            for _ in 0..dice.below(3) {
                let doc = format!("page {}", dice.below(3));
                match dice.below(3) {
                    0 => {
                        let name = format!("title {}", dice.below(6));
                        let value = format!("{} at {now}", device.id);
                        let clock = device.set(now, &name, &value);
                        let last = truth.fields.entry(name).or_default();
                        if clock > last.0 {
                            *last = (clock, value);
                        }
                    }
                    1 => {
                        let entry = ("labels".to_owned(), format!("label {}", dice.below(8)));
                        let there = dice.chance(60);
                        let clock = device.entry(now, &entry.0, &entry.1, there);
                        let last = truth.entries.entry(entry).or_default();
                        if clock > last.0 {
                            *last = (clock, there);
                        }
                    }
                    _ => {
                        let words = truth.words.entry(doc.clone()).or_default();
                        let word = format!("w{}x{round}x{}", device.id, words.len());
                        device.write_words(now, &doc, dice.below(100) as f64 / 100.0, &word);
                        words.insert(word);
                    }
                }
            }
            device.sync(local).map_err(|e| e.to_string())?;
            // Two are away for most of the time, and they come back at different times.
            let away =
                (i == 1 && (20..110).contains(&round)) || (i == 3 && (35..140).contains(&round));
            if !away && dice.chance(80) {
                cloud.carry(local, &mut dice, false);
            }
        }
    }
    // Everybody is back, and the drive has time to finish.
    for _ in 0..6 {
        for (device, local) in &mut devices {
            cloud.carry(local, &mut dice, true);
            device.sync(local).map_err(|e| e.to_string())?;
            cloud.carry(local, &mut dice, true);
        }
    }
    // One more that only has what is left in the place.
    devices.push(make(7));
    let (device, local) = devices.last_mut().expect("it was just added");
    cloud.carry(local, &mut dice, true);
    device.sync(local).map_err(|e| e.to_string())?;

    let first = devices[0].0.state();
    for (device, _) in &devices {
        let state = device.state();
        truth
            .check(&state)
            .map_err(|e| format!("seed {seed}, device {}: {e}", device.id))?;
        if state != first {
            return Err(format!(
                "seed {seed}: device {} has another order of words",
                device.id
            ));
        }
    }
    // The place stays small: most segments are gone again.
    let segments = cloud
        .files
        .iter()
        .filter(|(p, (_, f))| p.starts_with("changes/") && f.is_some())
        .count();
    let written = cloud
        .files
        .keys()
        .filter(|p| p.starts_with("changes/"))
        .count();
    if segments * 2 > written {
        return Err(format!(
            "seed {seed}: {segments} of {written} segments are still there"
        ));
    }
    Ok(())
}

fn many(tidy: Tidy, seeds: std::ops::Range<u64>) -> Vec<String> {
    let threads = std::thread::available_parallelism()
        .map_or(4, |n| n.get() as u64 / 2)
        .max(1);
    std::thread::scope(|scope| {
        let parts: Vec<_> = (0..threads)
            .map(|t| {
                let seeds = seeds.clone();
                scope.spawn(move || {
                    seeds
                        .filter(|s| s % threads == t)
                        .filter_map(|s| run(s, tidy).err())
                        .collect::<Vec<_>>()
                })
            })
            .collect();
        parts
            .into_iter()
            .flat_map(|p| p.join().expect("no device stopped"))
            .collect()
    })
}

#[test]
fn nothing_is_lost_or_doubled() {
    let runs = std::env::var("SYNC_RUNS")
        .ok()
        .and_then(|n| n.parse().ok())
        .unwrap_or(6);
    let wrong = many(Tidy::TwoThatHoldIt, 0..runs);
    assert!(
        wrong.is_empty(),
        "{} of {runs}:\n{}",
        wrong.len(),
        wrong.join("\n")
    );
}

#[test]
fn a_real_folder_carries_it_too() {
    let folder = tempfile::tempdir().expect("a folder");
    let mut place = Folder(folder.path().into());
    let (mut a, mut b) = (Device::new(1, KEY), Device::new(2, KEY));
    a.write_words(1, "page", 0.0, "one");
    b.write_words(1, "page", 0.0, "two");
    for _ in 0..2 {
        a.sync(&mut place).expect("a writes and reads");
        b.sync(&mut place).expect("b writes and reads");
    }
    assert_eq!(a.state(), b.state());
    assert_eq!(a.state().words["page"].split_whitespace().count(), 2);
    let mut stranger = Device::new(3, [8; 32]);
    stranger.sync(&mut place).expect("it can look");
    assert!(
        stranger.state().words.is_empty(),
        "another key opens nothing"
    );
}

/// Why a snapshot isn't taken away just because two newer ones exist: these may come from a device
/// that hadn't read everything yet. A new device then finds the older changes nowhere.
#[test]
fn two_newer_snapshots_are_not_enough() {
    let found_by_a_new_device = |tidy| {
        let mut dice = Dice(1);
        let mut cloud = Cloud::default();
        let make = |id, snapshot_every| {
            let mut device = Device::new(id, KEY);
            device.snapshot_every = snapshot_every;
            device.tidy = tidy;
            (device, Local::default())
        };
        let (mut a, mut here) = make(1, 1);
        let (mut b, mut there) = make(2, 1);
        // Both know of each other.
        for _ in 0..2 {
            a.sync(&mut here).expect("a syncs");
            cloud.carry(&mut here, &mut dice, true);
            b.sync(&mut there).expect("b syncs");
            cloud.carry(&mut there, &mut dice, true);
        }
        // Without a connection each writes, and makes two snapshots of its own, those of b later.
        for i in 0..4 {
            a.set(100 + i, &format!("from a {i}"), "yes");
            a.sync(&mut here).expect("a syncs");
        }
        for i in 0..4 {
            b.set(200 + i, &format!("from b {i}"), "yes");
            b.sync(&mut there).expect("b syncs");
        }
        // They meet again, take everything in and tidy up. Nobody writes anything more.
        a.snapshot_every = 500;
        b.snapshot_every = 500;
        cloud.carry(&mut here, &mut dice, true);
        cloud.carry(&mut there, &mut dice, true);
        b.sync(&mut there).expect("b syncs");
        cloud.carry(&mut there, &mut dice, true);
        // Snapshots are the largest files, so those of b arrive after its small ones.
        let large: Vec<_> = cloud
            .files
            .extract_if(.., |path, _| path.ends_with("-2.bin"))
            .collect();
        for held_back in [true, false] {
            if !held_back {
                cloud.files.extend(large.clone());
            }
            cloud.carry(&mut here, &mut dice, true);
            a.sync(&mut here).expect("a syncs");
            cloud.carry(&mut here, &mut dice, true);
        }
        cloud.carry(&mut there, &mut dice, true);
        b.sync(&mut there).expect("b syncs");
        cloud.carry(&mut there, &mut dice, true);
        assert_eq!(a.state(), b.state());
        let (mut new, mut local) = make(3, 500);
        cloud.carry(&mut local, &mut dice, true);
        new.sync(&mut local).expect("the new one syncs");
        (new.state().fields.len(), a.state().fields.len())
    };
    assert_eq!(found_by_a_new_device(Tidy::TwoThatHoldIt), (8, 8));
    let (found, all) = found_by_a_new_device(Tidy::TwoNewer);
    assert!(found < all, "the simpler rule would do as well");
}
