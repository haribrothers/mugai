//! Known answers for calculations. The same files are checked against the WebAssembly build.

use std::collections::BTreeMap;

use mugai_rules::calculate::{Line, LineKind, Names, Settings, Trouble, calculate, show};
use mugai_rules::days::Day;
use mugai_rules::fraction::{Fraction, Rounding};
use proptest::prelude::*;
use serde_json::{Value, json};

const WRITTEN: &str = include_str!("../../../fixtures/rules/calculations.json");
const EXACT: &str = include_str!("../../../fixtures/rules/calculations-exact.json");
const WORDS: &str = include_str!("../../../packages/copy/calculation.json");

fn today() -> Day {
    Day::from_iso("2026-12-31").unwrap()
}

fn run(text: &str, settings: &Settings) -> Vec<Line> {
    calculate(text, settings, &mut Names::default(), None, today())
}

fn say(words: &BTreeMap<String, String>, t: &Trouble) -> String {
    let mut out = words
        .get(t.code)
        .unwrap_or_else(|| panic!("no words for {}", t.code))
        .clone();
    for (i, fact) in t.facts.iter().enumerate() {
        out = out.replace(&format!("{{{i}}}"), fact);
    }
    out
}

/// A line as the known answers write it, with words in place of codes.
fn plain(words: &BTreeMap<String, String>, line: &Line) -> Value {
    let mut out = serde_json::to_value(line).unwrap();
    for (name, trouble) in [("error", &line.error), ("warn", &line.warn)] {
        if let Some(t) = trouble {
            out[name] = json!(say(words, t));
        }
    }
    out
}

#[test]
fn written_cases() {
    let words: BTreeMap<String, String> = serde_json::from_str(WORDS).unwrap();
    let file: Value = serde_json::from_str(WRITTEN).unwrap();
    let mut wrong = vec![];
    for case in file["cases"].as_array().unwrap() {
        let settings = case.get("settings").map_or_else(Settings::default, |s| {
            serde_json::from_value(s.clone()).unwrap()
        });
        let text = case["text"].as_str().unwrap();
        let got: Vec<Value> = run(text, &settings)
            .iter()
            .map(|l| plain(&words, l))
            .collect();
        let want = case["lines"].as_array().unwrap();
        for (i, (g, w)) in got.iter().zip(want).enumerate() {
            if g != w {
                wrong.push(format!("{text:?}, line {i}\n  got  {g}\n  want {w}"));
            }
        }
        assert_eq!(got.len(), want.len(), "{text:?}");
    }
    assert!(
        wrong.is_empty(),
        "{} wrong\n{}",
        wrong.len(),
        wrong.join("\n")
    );
}

#[test]
fn exact_sums_and_loans() {
    let file: Value = serde_json::from_str(EXACT).unwrap();
    let settings = Settings {
        fixed: true,
        ..Settings::default()
    };
    for case in file["cases"].as_array().unwrap() {
        let (text, want) = (case[0].as_str().unwrap(), case[1].as_str().unwrap());
        let line = &run(text, &settings)[0];
        let got = match (&line.error, &line.value) {
            (Some(t), _) if t.code == "dividesByZero" => "zero".to_owned(),
            (_, Some(v)) => show(v, &settings).replace(',', "").replace('−', "-"),
            _ => format!("{:?}", line.error),
        };
        assert_eq!(got, want, "{text}");
    }
}

#[test]
fn names_carry_on_to_the_next_block() {
    let (settings, mut names) = (Settings::default(), Names::default());
    calculate("bill = 500", &settings, &mut names, Some("a"), today());
    let next = calculate("bill × 2", &settings, &mut names, Some("b"), today());
    assert_eq!(
        (next[0].text.as_deref(), next[0].uses.len()),
        (Some("1,000"), 0)
    );
}

#[test]
fn a_long_line_of_brackets_is_refused() {
    let line = &run(
        &format!("{}1{}", "(".repeat(5000), ")".repeat(5000)),
        &Settings::default(),
    )[0];
    assert_eq!(line.error.as_ref().unwrap().code, "tooManyBrackets");
    let powers = &run(&vec!["2"; 5000].join("^"), &Settings::default())[0];
    assert!(powers.error.is_some());
}

#[test]
fn an_indented_equals_sign_alone_is_a_note() {
    let line = &run("\t=\t", &Settings::default())[0];
    assert_eq!(line.kind, LineKind::Note);
    assert!(line.marks.iter().all(|m| m.0 <= m.1));
}

proptest! {
    /// Whatever somebody types, every line gets an answer and marks that lie inside it.
    #[test]
    fn nothing_typed_breaks_it(text in "[ 0-9a-zA-Z+×÷^=:,.()%₹$#/\\-\\n\\t]{0,60}|\\PC{0,40}") {
        let lines = run(&text, &Settings::default());
        prop_assert_eq!(lines.len(), text.split('\n').count());
        for (line, raw) in lines.iter().zip(text.split('\n')) {
            let long = raw.encode_utf16().count();
            prop_assert!(line.marks.iter().all(|m| m.0 <= m.1 && m.1 <= long));
        }
    }

    #[test]
    fn sums_are_exact(a in -9999i64..9999, b in 1i64..9999, c in -9999i64..9999, d in 1i64..9999) {
        let (x, y) = (Fraction::new(a, b), Fraction::new(c, d));
        prop_assert_eq!(&(&x + &y) - &y, x.clone());
        if c != 0 {
            prop_assert_eq!(&x.divided_by(&y).unwrap() * &y, x);
        }
    }

    #[test]
    fn rounding_never_moves_further_than_one_step(n in -99999i64..99999, d in 1i64..999, places in 0i32..5) {
        let x = Fraction::new(n, d);
        for how in [Rounding::Half, Rounding::Even, Rounding::Up, Rounding::Down] {
            let off = &x.rounded(places, how) - &x;
            let step = Fraction::new(1, 10i64.pow(places as u32));
            prop_assert!(off < step && -&off < step);
        }
    }
}
