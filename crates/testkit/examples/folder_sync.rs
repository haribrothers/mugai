//! Syncs through a real folder that Dropbox, iCloud Drive or Google Drive looks after.
//!
//! Start it on each computer with the same folder and another number from 1 to 9:
//!   cargo run --release -p mugai-testkit --example folder_sync -- <folder> <number> [minutes]
//! It writes for that long (10 by default) and then goes on reading. Take a computer or two off the
//! network in between. In the end every computer has to print the same mark, and none may be lost.

use std::hash::{DefaultHasher, Hash, Hasher};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use mugai_testkit::folder_sync::{Device, Folder};

fn main() -> std::io::Result<()> {
    let mut args = std::env::args().skip(1);
    let folder = args.next();
    let id = args
        .next()
        .and_then(|n| n.parse().ok())
        .filter(|n| (1..=9).contains(n));
    let (Some(folder), Some(id)) = (folder, id) else {
        eprintln!("folder_sync <folder> <number from 1 to 9> [minutes]");
        std::process::exit(2);
    };
    let minutes = args.next().and_then(|n| n.parse().ok()).unwrap_or(10.0);
    let mut place = Folder(std::path::Path::new(&folder).join("mugai-sync-proof"));
    if place.0.join(format!("changes/{id}")).exists() {
        eprintln!(
            "Number {id} was used in this folder. Take another, or remove {}.",
            place.0.display()
        );
        std::process::exit(2);
    }
    // Nothing of worth is in there, so the key may be known.
    let mut device = Device::new(id, [42; 32]);
    device.snapshot_every = 50;

    let start = Instant::now();
    let mut mine = 0;
    loop {
        let writes = start.elapsed() < Duration::from_secs_f64(minutes * 60.0);
        let now = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map_or(0, |t| t.as_millis() as u64);
        if writes {
            mine += 1;
            device.write_words(
                now,
                "page",
                (mine % 10) as f64 / 10.0,
                &format!("{id}-{mine}"),
            );
            device.set(now, "title", &format!("{id}-{mine}"));
        }
        device.sync(&mut place)?;
        let state = device.state();
        let mut hasher = DefaultHasher::new();
        state.hash(&mut hasher);
        let words = state.words.get("page").map_or("", String::as_str);
        let from = |n: u32| {
            words
                .split(' ')
                .filter(|w| w.starts_with(&format!("{n}-")))
                .count()
        };
        let each: Vec<_> = (1..=9)
            .map(|n| (n, from(n)))
            .filter(|(_, c)| *c > 0)
            .map(|(n, c)| format!("{n}: {c}"))
            .collect();
        println!(
            "{:>5} s  {}  written here: {mine}  words from {}  mark {:08x}",
            start.elapsed().as_secs(),
            if writes { "writing" } else { "reading" },
            each.join(", "),
            hasher.finish() as u32
        );
        std::thread::sleep(Duration::from_secs(5));
    }
}
