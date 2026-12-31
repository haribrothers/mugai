//! `big-workspace <folder> [--no-files]`: writes the workspace that limits are measured with.

use std::path::Path;
use std::process::ExitCode;
use std::time::Instant;

use mugai_testkit::big::{Size, make};

fn main() -> ExitCode {
    let args: Vec<_> = std::env::args().skip(1).collect();
    let Some(folder) = args.iter().find(|a| !a.starts_with("--")).map(Path::new) else {
        eprintln!("Say where: big-workspace <folder> [--no-files]");
        return ExitCode::FAILURE;
    };
    if folder.join("workspace.db").exists() {
        eprintln!("There is a workspace in {} already.", folder.display());
        return ExitCode::FAILURE;
    }
    let size = if args.iter().any(|a| a == "--no-files") {
        Size::BIG_WITHOUT_FILES
    } else {
        Size::BIG
    };
    let start = Instant::now();
    match make(folder, size) {
        Ok(big) => println!("{big:#?}\nMade in {:.1} s", start.elapsed().as_secs_f32()),
        Err(e) => {
            eprintln!("{e:?}");
            return ExitCode::FAILURE;
        }
    }
    ExitCode::SUCCESS
}
