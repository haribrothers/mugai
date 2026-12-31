//! Which crate may use which. `cargo metadata` knows it, so nobody has to remember it.

use std::collections::{BTreeMap, BTreeSet};
use std::process::Command;

use serde_json::Value;

type Uses = BTreeMap<String, BTreeSet<String>>;

/// What each of our crates uses outside of its own tests.
fn uses() -> Uses {
    let out = Command::new(env!("CARGO"))
        .args(["metadata", "--format-version=1", "--no-deps", "--locked"])
        .current_dir(env!("CARGO_MANIFEST_DIR"))
        .output()
        .expect("cargo metadata runs");
    assert!(
        out.status.success(),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    let all: Value = serde_json::from_slice(&out.stdout).expect("cargo metadata is JSON");
    let list = |v: &Value| v.as_array().cloned().unwrap_or_default();
    let name = |v: &Value| v["name"].as_str().unwrap_or_default().to_owned();
    list(&all["packages"])
        .iter()
        .map(|p| {
            let used = list(&p["dependencies"])
                .iter()
                .filter(|d| d["kind"] != "dev")
                .map(name)
                .collect();
            (name(p), used)
        })
        .collect()
}

fn ours(uses: &Uses, of: &str) -> BTreeSet<String> {
    uses[of]
        .iter()
        .filter(|name| uses.contains_key(*name))
        .cloned()
        .collect()
}

#[test]
fn only_one_crate_uses_the_database_and_one_the_network() {
    for (name, used) in uses() {
        assert!(
            name == "mugai-store" || !used.contains("rusqlite"),
            "{name} uses rusqlite"
        );
        assert!(
            name == "mugai-net" || !used.contains("reqwest"),
            "{name} uses reqwest"
        );
    }
}

#[test]
fn the_lowest_crates_use_none_of_ours() {
    let uses = uses();
    for name in ["mugai-contract", "mugai-rules", "mugai-vault"] {
        if uses.contains_key(name) {
            assert_eq!(ours(&uses, name), BTreeSet::new(), "{name}");
        }
    }
}

#[test]
fn the_core_uses_only_what_is_below_it() {
    let allowed = ["store", "rules", "vault", "contract"].map(|n| format!("mugai-{n}"));
    let uses = uses();
    for name in ours(&uses, "mugai-core") {
        assert!(allowed.contains(&name), "mugai-core uses {name}");
    }
}

/// The commands over HTTP are for work on Mugai. Nothing that is shipped may turn them on.
#[test]
fn no_crate_turns_on_the_commands_over_http() {
    let out = Command::new(env!("CARGO"))
        .args([
            "tree",
            "--workspace",
            "--locked",
            "--edges=normal",
            "--prefix=none",
        ])
        .args(["--format={p} [{f}]", "--exclude=mugai-testkit"])
        .current_dir(env!("CARGO_MANIFEST_DIR"))
        .output()
        .expect("cargo tree runs");
    let tree = String::from_utf8_lossy(&out.stdout);
    assert!(
        tree.contains("mugai-core "),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    assert!(!tree.contains("dev-web"), "dev-web is on");
    assert!(
        !tree.contains("axum "),
        "axum is part of a build without dev-web"
    );
}
