//! The sums behind calculation blocks: a line of text in, an exact amount out.
//!
//! What can't be worked out is said with a [`Trouble`], a code with its facts. The words for it are
//! with all the other words of the app.

mod lines;
mod read;
mod sums;

pub use lines::{Line, LineKind, Mark, MarkKind, Role, calculate};

use std::collections::HashMap;

use num_bigint::BigInt;
use serde::{Deserialize, Serialize};

use crate::days::Day;
use crate::fraction::{Fraction, NoAnswer, Rounding};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Grouping {
    /// 12,34,567
    #[default]
    Lakh,
    /// 1,234,567
    Million,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Totals {
    /// Adds the amounts as they are shown, so a column adds up on paper.
    #[default]
    Shown,
    /// Adds the exact amounts behind them.
    Exact,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Negative {
    #[default]
    Minus,
    Brackets,
}

/// How 01/04/2026 is read.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum DateOrder {
    #[default]
    Dmy,
    Mdy,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default, deny_unknown_fields)]
pub struct Settings {
    pub group: Grouping,
    /// Decimals, 0 to 4.
    pub places: u32,
    /// Show the decimals even when they are all zero.
    pub fixed: bool,
    pub round: Rounding,
    pub total: Totals,
    pub negative: Negative,
    pub dates: DateOrder,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            group: Grouping::default(),
            places: 2,
            fixed: false,
            round: Rounding::default(),
            total: Totals::default(),
            negative: Negative::default(),
            dates: DateOrder::default(),
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Unit {
    Day,
    Month,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Value {
    Number {
        v: Fraction,
        currency: Option<&'static str>,
    },
    Percent(Fraction),
    Date(Day),
    Span {
        v: Fraction,
        unit: Unit,
    },
}

impl Value {
    pub(crate) fn number(v: Fraction, currency: Option<&'static str>) -> Self {
        Self::Number { v, currency }
    }

    pub(crate) fn plain(v: Fraction) -> Self {
        Self::Number { v, currency: None }
    }
}

/// Why a line can't be worked out, or what is odd about it.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct Trouble {
    pub code: &'static str,
    /// What the words name, in their order.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub facts: Vec<String>,
}

impl Trouble {
    pub(crate) fn new(code: &'static str) -> Self {
        Self {
            code,
            facts: Vec::new(),
        }
    }

    pub(crate) fn about(code: &'static str, fact: impl Into<String>) -> Self {
        Self {
            code,
            facts: vec![fact.into()],
        }
    }
}

impl From<NoAnswer> for Trouble {
    fn from(why: NoAnswer) -> Self {
        Self::new(match why {
            NoAnswer::DividesByZero => "dividesByZero",
            NoAnswer::NoRoot => "noRoot",
            NoAnswer::PowerTooLarge => "powerTooLarge",
            NoAnswer::NumberTooLarge => "numberTooLarge",
        })
    }
}

/// An amount that has a name.
#[derive(Clone, Debug)]
pub struct Known {
    pub value: Value,
    pub label: String,
    pub block: Option<String>,
    pub line: usize,
}

/// Names and rates, which carry on from one block to the blocks below it.
#[derive(Clone, Debug, Default)]
pub struct Names {
    pub(crate) known: HashMap<String, Known>,
    pub(crate) rates: HashMap<(&'static str, &'static str), Fraction>,
}

impl Names {
    pub fn get(&self, name: &str) -> Option<&Known> {
        self.known.get(&key(name))
    }
}

pub(crate) fn key(name: &str) -> String {
    name.split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase()
}

const CODES: [&str; 23] = [
    "INR", "USD", "EUR", "GBP", "JPY", "AED", "SAR", "SGD", "AUD", "CAD", "NZD", "CHF", "CNY",
    "HKD", "LKR", "MYR", "THB", "ZAR", "SEK", "NOK", "DKK", "BRL", "MXN",
];

pub(crate) fn code(text: &str) -> Option<&'static str> {
    CODES.into_iter().find(|c| *c == text)
}

/// The currency that a sign stands for.
pub(crate) fn currency_of(sign: &str) -> Option<&'static str> {
    Some(match sign {
        "₹" | "rs" | "rs." => "INR",
        "$" => "USD",
        "€" => "EUR",
        "£" => "GBP",
        "¥" => "JPY",
        _ => return None,
    })
}

/// What stands before an amount in this currency.
pub(crate) fn sign_of(code: &str) -> String {
    match code {
        "INR" => "₹".into(),
        "USD" => "$".into(),
        "EUR" => "€".into(),
        "GBP" => "£".into(),
        "JPY" => "¥".into(),
        _ => format!("{code} "),
    }
}

fn threes(whole: &str) -> String {
    let mut out = String::with_capacity(whole.len() + whole.len() / 3);
    for (i, c) in whole.chars().enumerate() {
        if i > 0 && (whole.len() - i).is_multiple_of(3) {
            out.push(',');
        }
        out.push(c);
    }
    out
}

fn grouped(digits: &str, how: Grouping) -> String {
    let digits = digits.trim_start_matches('-');
    let (whole, part) = match digits.split_once('.') {
        Some((w, p)) => (w, format!(".{p}")),
        None => (digits, String::new()),
    };
    if how == Grouping::Million || whole.len() <= 3 {
        return threes(whole) + &part;
    }
    let (front, last) = whole.split_at(whole.len() - 3);
    let mut out = String::new();
    for (i, c) in front.chars().enumerate() {
        if i > 0 && (front.len() - i).is_multiple_of(2) {
            out.push(',');
        }
        out.push(c);
    }
    format!("{out},{last}{part}")
}

/// `12.50` becomes `12.5`, and `12.00` becomes `12`.
fn trimmed(digits: &str) -> &str {
    if digits.contains('.') {
        digits.trim_end_matches('0').trim_end_matches('.')
    } else {
        digits
    }
}

/// A value the way the person asked to see it.
pub fn show(value: &Value, s: &Settings) -> String {
    let wrap = |digits: &str, text: String| match (digits.starts_with('-'), s.negative) {
        (false, _) => text,
        (true, Negative::Brackets) => format!("({text})"),
        (true, Negative::Minus) => format!("−{text}"),
    };
    match value {
        Value::Date(day) => day.words(),
        Value::Percent(v) => {
            let digits = (v * &Fraction::whole(100)).digits(s.places.max(2), s.round);
            let digits = trimmed(&digits);
            wrap(digits, format!("{}%", grouped(digits, s.group)))
        }
        Value::Span { v, unit } => {
            let years: BigInt = v.numerator() / 12;
            if *unit == Unit::Month && !v.is_zero() && v.is_whole() && &years * 12 == *v.numerator()
            {
                let digits = years.to_string();
                let (minus, n) = digits
                    .strip_prefix('-')
                    .map_or(("", &*digits), |n| ("−", n));
                return format!("{minus}{n} year{}", if n == "1" { "" } else { "s" });
            }
            let digits = v.digits(2, s.round);
            let digits = trimmed(&digits);
            let unit = if *unit == Unit::Day { "day" } else { "month" };
            let many = if matches!(digits, "1" | "-1") {
                ""
            } else {
                "s"
            };
            wrap(digits, format!("{} {unit}{many}", grouped(digits, s.group)))
        }
        Value::Number { v, currency } => {
            let digits = v.digits(s.places, s.round);
            let short = match digits.split_once('.') {
                Some((whole, part)) if !s.fixed && part.bytes().all(|b| b == b'0') => whole,
                _ => &digits,
            };
            let sign = currency.map(sign_of).unwrap_or_default();
            wrap(&digits, format!("{sign}{}", grouped(short, s.group)))
        }
    }
}

impl Serialize for Value {
    fn serialize<S: serde::Serializer>(&self, to: S) -> Result<S::Ok, S::Error> {
        #[derive(Serialize)]
        #[serde(tag = "kind", rename_all = "camelCase")]
        enum Out<'a> {
            Number {
                n: String,
                d: String,
                #[serde(skip_serializing_if = "Option::is_none")]
                currency: Option<&'a str>,
            },
            Percent {
                n: String,
                d: String,
            },
            Date {
                on: String,
            },
            Span {
                n: String,
                d: String,
                unit: Unit,
            },
        }
        let (n, d) = match self {
            Self::Number { v, .. } | Self::Percent(v) | Self::Span { v, .. } => {
                (v.numerator().to_string(), v.denominator().to_string())
            }
            Self::Date(_) => Default::default(),
        };
        match self {
            Self::Number { currency, .. } => Out::Number {
                n,
                d,
                currency: *currency,
            },
            Self::Percent(_) => Out::Percent { n, d },
            Self::Date(day) => Out::Date { on: day.iso() },
            Self::Span { unit, .. } => Out::Span { n, d, unit: *unit },
        }
        .serialize(to)
    }
}
