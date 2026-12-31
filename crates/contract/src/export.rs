//! Writes the TypeScript side: one file for each router, and one with what they share.

use std::collections::BTreeMap;
use std::fmt::Write;

use ts_rs::{Config, TS};

use crate::app;
use crate::{Command, Error, ErrorCode, Level, Undo};

const HEAD: &str = "// Made from crates/contract by `pnpm contract`. Changes here are lost.\n\n";

struct Entry {
    name: &'static str,
    level: Level,
    input: String,
    output: String,
}

fn entry<C: Command>(config: &Config) -> Entry {
    Entry {
        name: C::NAME,
        level: C::LEVEL,
        input: C::Input::inline(config),
        output: C::Output::name(config),
    }
}

fn declared<T: TS>(config: &Config) -> String {
    let docs = T::docs()
        .map(|d| d.trim_end().to_owned() + "\n")
        .unwrap_or_default();
    format!("{docs}export {}\n\n", T::decl(config))
}

/// Every file of the TypeScript package that is made from Rust, by its name.
pub fn files() -> BTreeMap<&'static str, String> {
    let config = Config::default();
    let mut out = BTreeMap::new();

    let mut shared = HEAD.to_owned();
    shared += &declared::<ErrorCode>(&config);
    shared += &declared::<Error>(&config);
    shared += &declared::<Undo>(&config);
    shared += "export type Reply<T> = { ok: true; value: T; undo?: Undo } | { ok: false; error: Error };\n";
    out.insert("shared.ts", shared);

    let mut text = HEAD.to_owned();
    text += &declared::<app::Platform>(&config);
    text += &declared::<app::Ability>(&config);
    text += &declared::<app::App>(&config);
    let commands = [entry::<app::Get>(&config)];
    router(&mut text, "App", &commands);
    out.insert("app.ts", text);
    out
}

fn router(text: &mut String, name: &str, commands: &[Entry]) {
    let _ = writeln!(text, "export interface {name}Commands {{");
    for c in commands {
        let level = format!("{:?}", c.level).to_lowercase();
        let _ = writeln!(text, "  /** Level: {level} */");
        let _ = writeln!(
            text,
            "  \"{}\": {{ input: {}; output: {} }};",
            c.name, c.input, c.output
        );
    }
    text.push_str("}\n");
}
