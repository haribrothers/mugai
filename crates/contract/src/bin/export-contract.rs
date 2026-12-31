//! Writes the made files of `packages/contract`. With `--check` it only says whether they are current.

use std::path::Path;
use std::process::ExitCode;

fn main() -> ExitCode {
    let check = std::env::args().any(|a| a == "--check");
    let to = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../packages/contract/src/made");
    let mut old = vec![];
    for (name, text) in mugai_contract::export::files() {
        let path = to.join(name);
        // Git on Windows may have changed the line ends.
        let now = std::fs::read_to_string(&path)
            .unwrap_or_default()
            .replace("\r\n", "\n");
        if now == text {
            continue;
        }
        old.push(name);
        if !check {
            std::fs::create_dir_all(&to).expect("the folder can be made");
            std::fs::write(&path, text).expect("the file can be written");
        }
    }
    match (old.is_empty(), check) {
        (true, _) => println!("The contract is current."),
        (false, false) => println!("Written: {}", old.join(", ")),
        (false, true) => {
            eprintln!("Not current: {}. Run `pnpm contract`.", old.join(", "));
            return ExitCode::FAILURE;
        }
    }
    ExitCode::SUCCESS
}
