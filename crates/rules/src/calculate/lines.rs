//! Goes through a block line by line: labels, names, totals and remarks.

use serde::Serialize;

use super::read::{Kind, Token, is_figure, is_letter, is_mark, read};
use super::sums::{Sums, fraction, is_join, swap, total_word};
use super::{Known, Names, Settings, Totals, Trouble, Value, code, currency_of, key, show};
use crate::days::Day;
use crate::fraction::Fraction;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum LineKind {
    Blank,
    Note,
    Head,
    Result,
    Error,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum MarkKind {
    Label,
    Name,
    Note,
    Op,
    Word,
    Head,
}

/// A stretch of the line for the editor to colour, counted in UTF-16 like the editor's own text.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
pub struct Mark(pub usize, pub usize, pub MarkKind);

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
pub enum Role {
    #[serde(rename = "total")]
    Total,
    #[serde(rename = "subtotal")]
    Subtotal,
    #[serde(rename = "grand total")]
    GrandTotal,
    #[serde(rename = "other")]
    Other,
}

impl Role {
    fn of(label: &str) -> Self {
        let low = label.to_lowercase();
        if low.starts_with("sub") {
            Self::Subtotal
        } else if low.starts_with("grand") {
            Self::GrandTotal
        } else if low.starts_with("total") || low.starts_with("sum") {
            Self::Total
        } else {
            Self::Other
        }
    }

    fn word(self) -> &'static str {
        match self {
            Self::Total => "total",
            Self::Subtotal => "subtotal",
            Self::GrandTotal => "grand total",
            Self::Other => "other",
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Line {
    pub kind: LineKind,
    /// What the line is called, by itself or before the amount.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub label: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub value: Option<Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub text: Option<String>,
    /// Only an amount, with nothing worked out.
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    pub plain: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<Trouble>,
    /// Something worth a second look, such as a total that doesn't match.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub warn: Option<Trouble>,
    /// Lines of this block that the result is made from.
    pub uses: Vec<usize>,
    /// `rate = 18%` only gives something a name, so it stays out of totals.
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    pub set: bool,
    /// Totals are never added into other totals.
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    pub total: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub role: Option<Role>,
    /// Everything so far in this part.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub running: Option<String>,
    pub marks: Vec<Mark>,
}

impl Line {
    fn new(kind: LineKind) -> Self {
        Self {
            kind,
            label: None,
            value: None,
            text: None,
            plain: false,
            error: None,
            warn: None,
            uses: vec![],
            set: false,
            total: false,
            role: None,
            running: None,
            marks: vec![],
        }
    }

    fn error(label: Option<String>, why: Trouble) -> Self {
        Self {
            label,
            error: Some(why),
            ..Self::new(LineKind::Error)
        }
    }

    /// Whether a part ends here, so that totals start again below.
    fn ends_part(&self) -> bool {
        matches!(self.kind, LineKind::Blank | LineKind::Head)
    }

    /// An amount that a total adds up.
    fn counts(&self) -> bool {
        matches!(self.value, Some(Value::Number { .. })) && !self.total && !self.set
    }

    fn number(&self) -> Fraction {
        self.value.as_ref().map_or_else(Fraction::zero, fraction)
    }
}

/// The lines above the one that is being worked out.
pub(crate) struct Above<'a> {
    lines: &'a [Line],
    settings: &'a Settings,
}

impl Above<'_> {
    fn counted(&self, from: usize) -> Vec<usize> {
        (from..self.lines.len())
            .filter(|k| self.lines[*k].counts())
            .collect()
    }

    fn add_up(&self, list: &[usize], names: &Names) -> Result<Value, Trouble> {
        let (mut sum, mut currency) = (Fraction::zero(), None);
        for k in list {
            let Some(Value::Number { v, currency: own }) = &self.lines[*k].value else {
                continue;
            };
            let mut v = match self.settings.total {
                Totals::Exact => v.clone(),
                Totals::Shown => v.rounded(self.settings.places as i32, self.settings.round),
            };
            if let (Some(from), Some(to)) = (*own, currency) {
                v = swap(names, &v, from, to)?;
            }
            currency = currency.or(*own);
            sum = &sum + &v;
        }
        Ok(Value::number(sum, currency))
    }

    /// What a word such as "total" stands for here, and the lines it is made from. Inside a sum,
    /// "18% on subtotal" means the subtotal that is written above.
    pub fn total(
        &self,
        what: &str,
        inside: bool,
        names: &Names,
    ) -> Result<(Value, Vec<usize>), Trouble> {
        let at = self.lines.len();
        let taken = |k: usize| {
            let value = self.lines[k]
                .value
                .clone()
                .unwrap_or_else(|| Value::plain(Fraction::zero()));
            (value, vec![k])
        };
        if inside && what.contains("total") {
            let written = (0..at)
                .rev()
                .take_while(|k| what == "grand total" || !self.lines[*k].ends_part())
                .find(|k| {
                    self.lines[*k].total && self.lines[*k].role.is_some_and(|r| r.word() == what)
                });
            if let Some(k) = written {
                return Ok(taken(k));
            }
        }
        if what == "previous" {
            let last = (0..at)
                .rev()
                .find(|k| self.lines[*k].kind == LineKind::Result);
            return last.map(taken).ok_or(Trouble::new("noResultAbove"));
        }
        let mut start = if what == "grand total" { 0 } else { at };
        while start > 0
            && !self.lines[start - 1].ends_part()
            && !(what == "subtotal" && self.lines[start - 1].total)
        {
            start -= 1;
        }
        let list = self.counted(start);
        if list.is_empty() && what != "count" {
            let named = |l: &Line| l.set && matches!(l.value, Some(Value::Number { .. }));
            let only_named = self.lines[start..].iter().any(named);
            return Err(Trouble::new(if only_named {
                "onlyNamesAbove"
            } else {
                "nothingAbove"
            }));
        }
        let better = |a: usize, b: usize| {
            let order = self.lines[a].number().cmp(&self.lines[b].number());
            let order = if what == "highest" {
                order
            } else {
                order.reverse()
            };
            if order.is_ge() { a } else { b }
        };
        Ok(match what {
            "count" => (Value::plain(Fraction::whole(list.len())), list),
            "average" => {
                let Value::Number { v, currency } = self.add_up(&list, names)? else {
                    unreachable!("amounts add up to an amount")
                };
                (
                    Value::number(v.divided_by(&Fraction::whole(list.len()))?, currency),
                    list,
                )
            }
            "highest" | "lowest" => taken(list.into_iter().reduce(better).expect("one at least")),
            _ => (self.add_up(&list, names)?, list),
        })
    }
}

/// `total`, `grand total due`, `sub-total` or `sum`
fn is_total(text: &str) -> bool {
    let low = text.trim().to_lowercase();
    if low == "sum" {
        return true;
    }
    let rest = low.strip_prefix("grand ").unwrap_or_else(|| {
        low.strip_prefix("sub")
            .map_or(&*low, |r| r.strip_prefix([' ', '-']).unwrap_or(r))
    });
    rest.strip_prefix("total")
        .is_some_and(|r| !r.starts_with(|c: char| c.is_ascii_alphanumeric() || c == '_'))
}

/// Words that already mean something, so nothing else can be called that.
fn is_reserved(key: &str) -> bool {
    is_join(key)
        || total_word(key).is_some()
        || matches!(
            key,
            "grand total" | "sub total" | "x" | "today" | "tomorrow" | "yesterday"
        )
}

/// Words that start a sum, so an amount may begin with them after a label.
const STARTS: [&str; 14] = [
    "grand", "loan", "monthly", "emi", "simple", "compound", "working", "days", "margin", "markup",
    "change", "round", "sqrt", "today",
];

const COLOURED: [&str; 12] = [
    "grand", "loan", "payment", "emi", "interest", "simple", "compound", "margin", "markup",
    "round", "sqrt", "today",
];

fn is_time_word(low: &str) -> bool {
    matches!(
        low.strip_suffix('s').unwrap_or(low),
        "day" | "week" | "month" | "year"
    )
}

/// What an amount was made of, to tell a sum from a name with a remark.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Only {
    Number,
    Name,
    Word,
}

struct Worked {
    v: Value,
    uses: Vec<usize>,
    tokens: Vec<Token>,
    /// Set when the stretch held one thing and nothing was worked out with it.
    only: Option<Only>,
}

struct LineReader<'a> {
    body: Vec<char>,
    above: Above<'a>,
    names: &'a Names,
    block: Option<&'a str>,
    today: Day,
    marks: Vec<Mark>,
    /// The first reason why the line didn't work out.
    why: Option<Trouble>,
}

fn text(chars: &[char]) -> String {
    chars.iter().collect()
}

fn trimmed(chars: &[char]) -> String {
    text(chars).trim().to_owned()
}

fn empty_at_start(chars: &[char]) -> usize {
    chars.iter().take_while(|c| c.is_whitespace()).count()
}

impl LineReader<'_> {
    fn read(&self, from: usize, to: usize) -> Result<Vec<Token>, Trouble> {
        read(
            &self.body[from..to],
            self.names,
            self.above.settings,
            self.today,
        )
    }

    /// Runs a try. What it marked goes again when it fails.
    fn attempt<T>(&mut self, f: impl FnOnce(&mut Self) -> Result<T, Trouble>) -> Option<T> {
        let marks = self.marks.len();
        match f(self) {
            Ok(v) => Some(v),
            Err(why) => {
                self.marks.truncate(marks);
                self.why.get_or_insert(why);
                None
            }
        }
    }

    /// Works out one stretch of the line, and marks the words it understood.
    fn work(&mut self, from: usize, to: usize) -> Result<Worked, Trouble> {
        let tokens = self.read(from, to)?;
        let mut sums = Sums::new(&tokens, self.names, &self.above, self.block, self.today);
        let v = sums.all()?;
        let (uses, parts, left) = (sums.uses.clone(), sums.parts, &tokens[sums.i..]);
        if let Some(first) = left.first() {
            let remark = left.iter().all(|t| {
                matches!(t.kind, Kind::Word | Kind::Other)
                    || (t.kind == Kind::Name && is_join(&first.low))
            });
            let of_name =
                matches!(&*first.low, "on" | "of") && left.iter().any(|t| t.kind == Kind::Name);
            if !remark || of_name {
                return Err(if first.text == ")" {
                    Trouble::new("bracketTooMany")
                } else if is_join(&first.low) || first.kind == Kind::Sign {
                    Trouble::about("doesntFit", &first.text)
                } else {
                    Trouble::about("missingBefore", &first.text)
                });
            }
        }
        for t in &tokens {
            let understood = is_join(&t.low)
                || total_word(&t.low).is_some()
                || COLOURED.contains(&&*t.low)
                || is_time_word(&t.low);
            let kind = match t.kind {
                Kind::Name => MarkKind::Name,
                Kind::Sign => MarkKind::Op,
                Kind::Word if understood => MarkKind::Word,
                Kind::Word => MarkKind::Note,
                _ => continue,
            };
            self.marks.push(Mark(from + t.from, from + t.to, kind));
        }
        let only = tokens.first().filter(|_| parts == 1).map(|t| match t.kind {
            Kind::Name => Only::Name,
            Kind::Word => Only::Word,
            _ => Only::Number,
        });
        Ok(Worked {
            v,
            uses,
            tokens,
            only,
        })
    }

    /// Accountants write a negative amount in brackets: `(1,200.50)`.
    fn bracket(&mut self, from: usize) -> Result<Option<Worked>, Trouble> {
        let s = &self.body[from..];
        let open = empty_at_start(s);
        let close = s.iter().rposition(|c| !c.is_whitespace()).unwrap_or(0);
        if s.get(open) != Some(&'(') || s.get(close) != Some(&')') {
            return Ok(None);
        }
        let start = open + 1 + empty_at_start(&s[open + 1..close]);
        let end = close
            - s[start..close]
                .iter()
                .rev()
                .take_while(|c| c.is_whitespace())
                .count();
        let mut rest = &s[start..end];
        if let Some(('₹' | '$' | '€' | '£' | '¥', after)) = rest.split_first() {
            rest = &after[empty_at_start(after)..];
        }
        if rest.is_empty()
            || !rest
                .iter()
                .all(|c| c.is_ascii_digit() || matches!(c, ',' | '.'))
        {
            return Ok(None);
        }
        let r = self.work(from + start, from + end)?;
        Ok(match r.v {
            Value::Number { v, currency } => Some(Worked {
                v: Value::number(-&v, currency),
                ..r
            }),
            _ => None,
        })
    }

    fn amount(&mut self, from: usize) -> Option<Worked> {
        self.attempt(|l| match l.bracket(from)? {
            Some(r) => Ok(r),
            None => l.work(from, l.body.len()),
        })
    }

    fn result(&self, label: Option<String>, r: Worked, is_sum: bool, set: bool) -> Line {
        let mut line = Line {
            text: Some(show(&r.v, self.above.settings)),
            plain: r.only == Some(Only::Number),
            uses: r.uses,
            set,
            total: is_sum,
            role: is_sum.then(|| Role::of(label.as_deref().unwrap_or_default())),
            label: label.filter(|l| !l.is_empty()),
            value: Some(r.v),
            ..Line::new(LineKind::Result)
        };
        // "Total 160" was typed, so it is compared with what stands above it.
        if let (Some(role), Some(Value::Number { v, .. }), true) =
            (line.role, &line.value, line.plain)
            && let Ok((sum, from)) = self.above.total(role.word(), false, self.names)
        {
            line.uses = from;
            if fraction(&sum) != *v {
                line.warn = Some(Trouble::about(
                    "linesAddUpTo",
                    show(&sum, self.above.settings),
                ));
            }
        }
        line
    }

    /// Where an amount may start after a label. Wide gaps and tabs say it most clearly.
    fn spots(&mut self) -> Vec<usize> {
        let b = &self.body;
        let mut out = vec![];
        let mut i = 0;
        while i < b.len() {
            let gap = empty_at_start(&b[i..]);
            let after = i + gap;
            if i > 0 && after < b.len() && (gap > 1 || (gap == 1 && b[i] == '\t')) {
                out.push(after);
            }
            i = after + 1;
        }
        let tokens = match self.read(0, self.body.len()) {
            Ok(tokens) => tokens,
            Err(why) => {
                self.why.get_or_insert(why);
                return out;
            }
        };
        // "12,400 invoice 2041" could mean either number, so it is asked. "4100 Rent 42,000" starts
        // with a code.
        if out.is_empty()
            && tokens
                .first()
                .is_some_and(|t| t.kind == Kind::Number && !t.whole)
        {
            return out;
        }
        let (mut depth, mut words, mut signs) = (0, false, false);
        for (k, t) in tokens.iter().enumerate() {
            let next = tokens.get(k + 1);
            let is_amount = |t: &Token| matches!(t.kind, Kind::Number | Kind::Currency);
            let opens = match t.kind {
                Kind::Number | Kind::Currency | Kind::Date | Kind::Name => true,
                Kind::Word => k > 0 && (total_word(&t.low).is_some() || STARTS.contains(&&*t.low)),
                _ => {
                    t.text == "("
                        || (t.text == "-" && t.gap && next.is_some_and(|n| is_amount(n) && !n.gap))
                }
            };
            let after = k.checked_sub(1).map(|k| &tokens[k]);
            let free = after.is_some_and(|p| {
                (p.kind != Kind::Sign || p.text == ")") && p.kind != Kind::Currency
            });
            if words && depth == 0 && !signs && opens && free {
                out.push(t.from);
            }
            match (&*t.text, t.kind) {
                ("(", _) => depth += 1,
                (")", _) => depth -= 1,
                (_, Kind::Word | Kind::Name) => words = true,
                (sign, Kind::Sign) => {
                    let hyphen =
                        sign == "-" && !t.gap && next.is_some_and(|n| n.kind == Kind::Word);
                    signs |= !hyphen;
                }
                _ => {}
            }
        }
        out
    }
}

/// `$1`, `1 USD` or `€`, before the = of a rate.
fn rate_of(left: &str) -> Option<&'static str> {
    let left = left.strip_prefix('1').map_or(left, str::trim_start);
    let find = |t: &str| code(t).or_else(|| currency_of(t).filter(|_| t.chars().count() == 1));
    find(left).or_else(|| find(left.strip_suffix('1')?.trim_end()))
}

fn fits_as_name(name: &str) -> bool {
    let mut chars = name.chars();
    chars.next().is_some_and(|c| is_letter(c) || c == '_')
        && chars.all(|c| {
            is_letter(c)
                || is_mark(c)
                || is_figure(c)
                || matches!(
                    c,
                    '_' | ' ' | '\'' | '’' | '&' | '.' | '/' | '(' | ')' | '-'
                )
        })
}

/// What a line teaches the lines below it.
enum Learnt {
    Nothing,
    Name(String),
    Rate(&'static str),
}

/// One line that isn't empty, with what it teaches.
fn read_line(l: &mut LineReader, raw: &[char]) -> (Line, Learnt) {
    let nothing = |line| (line, Learnt::Nothing);
    let lead = empty_at_start(raw);
    let full = raw.len();
    if raw[lead..].starts_with(&['/', '/']) {
        l.marks.push(Mark(lead, full, MarkKind::Note));
        return nothing(Line::new(LineKind::Note));
    }
    if raw[lead] == '#' {
        l.marks.push(Mark(lead, full, MarkKind::Head));
        let label = text(&raw[lead..])
            .trim_start_matches('#')
            .trim_start()
            .to_owned();
        return nothing(Line {
            label: Some(label),
            ..Line::new(LineKind::Head)
        });
    }
    let cut = raw
        .windows(3)
        .position(|w| w[0].is_whitespace() && w[1..] == ['/', '/']);
    let mut line = &raw[..cut.unwrap_or(full)];
    if let Some(cut) = cut {
        l.marks.push(Mark(cut + 1, full, MarkKind::Note));
    }
    line = line.trim_empty_end();
    if let Some((_, rest)) = line.split_last().filter(|(c, _)| **c == '=') {
        line = rest.trim_empty_end();
    }
    if let Some((_, before)) = line.split_last().filter(|(c, _)| **c == ':') {
        if !is_total(&text(before)) {
            l.marks.push(Mark(lead, line.len(), MarkKind::Head));
            let label = trimmed(before);
            return nothing(Line {
                label: Some(label),
                ..Line::new(LineKind::Head)
            });
        }
        l.body = before.to_vec();
    } else {
        l.body = line.to_vec();
    }
    // An indented = on its own leaves nothing of the line.
    let line_end = line.len().max(lead);
    let only_note = |l: &mut LineReader| {
        l.marks.push(Mark(lead, line_end, MarkKind::Note));
        nothing(Line::new(LineKind::Note))
    };

    // name = amount, and $1 = ₹84.20
    if let Some(eq) = l.body.iter().position(|c| *c == '=').filter(|eq| *eq > 0) {
        return named(l, lead, eq);
    }
    // Label: amount
    let colon = l
        .body
        .windows(2)
        .position(|w| w[0] == ':' && w[1].is_whitespace());
    if let Some(colon) = colon.filter(|c| *c > 0)
        && let Some(r) = l.amount(colon + 1)
    {
        let label = trimmed(&l.body[..colon]);
        l.marks.push(Mark(lead, colon + 1, MarkKind::Label));
        let is_sum = is_total(&label);
        return (
            l.result(Some(label.clone()), r, is_sum, false),
            Learnt::Name(label),
        );
    }
    // A sum on its own
    let has_figure = l.body.iter().any(char::is_ascii_digit);
    let mut asked = false;
    if !has_figure && let Some(tokens) = l.attempt(|l| l.read(0, l.body.len())) {
        let words = tokens
            .iter()
            .all(|t| matches!(t.kind, Kind::Word | Kind::Other) || t.text == "-");
        if words && let Some(first) = tokens.first() {
            let second = tokens.get(1).map_or("", |t| &t.low);
            let two = matches!((&*first.low, second), ("grand" | "sub", "total"));
            asked = if matches!(&*first.low, "today" | "tomorrow" | "yesterday") {
                tokens.len() == 1
            } else {
                (total_word(&first.low).is_some() && tokens.len() < 3) || (two && tokens.len() < 4)
            };
            if !asked {
                return only_note(l);
            }
        }
    }
    if let Some(r) = l.amount(0) {
        let has = |kinds: &[Kind]| r.tokens.iter().any(|t| kinds.contains(&t.kind));
        // "bill is paid" only talks about the bill.
        if r.only == Some(Only::Name)
            && has(&[Kind::Word])
            && !has(&[Kind::Sign, Kind::Number, Kind::Date])
        {
            l.marks.clear();
            return only_note(l);
        }
        let start: Vec<_> = r.tokens.iter().take(2).map(|t| &*t.text).collect();
        let is_word = r.only == Some(Only::Word);
        let is_sum =
            is_word && (is_total(&start.join(" ")) || total_word(&r.tokens[0].low).is_some());
        let label = is_sum.then(|| trimmed(&l.body));
        return nothing(l.result(label, r, is_sum, false));
    }
    // Label, then an amount
    for from in l.spots() {
        let label = trimmed(&l.body[..from]);
        let last = label
            .split_whitespace()
            .last()
            .unwrap_or_default()
            .to_lowercase();
        // "GST on 1,200" has lost its percentage. It must not become an amount called "GST on".
        if !label.chars().any(is_letter) || is_join(&last) {
            continue;
        }
        if let Some(r) = l.amount(from) {
            l.marks
                .push(Mark(lead, lead + label.chars().count(), MarkKind::Label));
            let is_sum = is_total(&label);
            return (
                l.result(Some(label.clone()), r, is_sum, false),
                Learnt::Name(label),
            );
        }
    }
    let has_sign = l
        .body
        .iter()
        .any(|c| matches!(c, '+' | '×' | '*' | '÷' | '^' | '='));
    if !asked && !has_figure && !has_sign {
        return only_note(l);
    }
    let why = l.why.take().unwrap_or(Trouble::new("cantWorkOut"));
    nothing(Line::error(None, why))
}

fn named(l: &mut LineReader, lead: usize, eq: usize) -> (Line, Learnt) {
    let left = trimmed(&l.body[..eq]);
    let from = rate_of(&left);
    let r = l.amount(eq + 1);
    let kind = if from.is_some() {
        MarkKind::Word
    } else {
        MarkKind::Label
    };
    l.marks.push(Mark(lead, lead + left.chars().count(), kind));
    l.marks.push(Mark(eq, eq + 1, MarkKind::Op));
    let Some(r) = r else {
        let why = l.why.take().unwrap_or(Trouble::new("cantWorkOut"));
        return (Line::error(Some(left), why), Learnt::Nothing);
    };
    if let Some(from) = from {
        let real = matches!(&r.v, Value::Number { v, currency: Some(_) } if !v.is_zero());
        if !real {
            return (
                Line::error(None, Trouble::new("sayBothCurrencies")),
                Learnt::Nothing,
            );
        }
        let line = Line {
            text: Some(show(&r.v, l.above.settings)),
            value: Some(r.v),
            set: true,
            label: Some(format!("1 {from}")),
            ..Line::new(LineKind::Result)
        };
        return (line, Learnt::Rate(from));
    }
    if is_reserved(&key(&left)) {
        return (
            Line::error(None, Trouble::about("nameTaken", left)),
            Learnt::Nothing,
        );
    }
    if !fits_as_name(&left) {
        return (
            Line::error(None, Trouble::new("nameStartsWithLetter")),
            Learnt::Nothing,
        );
    }
    (
        l.result(Some(left.clone()), r, false, true),
        Learnt::Name(left),
    )
}

trait TrimEnd {
    fn trim_empty_end(&self) -> &[char];
}

impl TrimEnd for [char] {
    fn trim_empty_end(&self) -> &[char] {
        let end = self
            .iter()
            .rposition(|c| !c.is_whitespace())
            .map_or(0, |i| i + 1);
        &self[..end]
    }
}

/// Works out every line of a block. Names and rates carry on into `names`, for the blocks below.
pub fn calculate(
    block_text: &str,
    settings: &Settings,
    names: &mut Names,
    block: Option<&str>,
    today: Day,
) -> Vec<Line> {
    let mut out: Vec<Line> = vec![];
    for (at, raw) in block_text.split('\n').enumerate() {
        if raw.trim().is_empty() {
            out.push(Line::new(LineKind::Blank));
            continue;
        }
        let raw: Vec<char> = raw.chars().collect();
        let mut reader = LineReader {
            body: vec![],
            above: Above {
                lines: &out,
                settings,
            },
            names,
            block,
            today,
            marks: vec![],
            why: None,
        };
        let (mut line, learnt) = read_line(&mut reader, &raw);
        line.marks = in_utf16(&reader.marks, &raw);
        match (learnt, &line.value) {
            (Learnt::Name(label), Some(value)) => {
                let k = key(&label);
                let fits = k.chars().count() <= 60 && k.chars().any(is_letter);
                if fits && !is_reserved(&k) && !is_total(&k) {
                    let block = block.map(str::to_owned);
                    names.known.insert(
                        k,
                        Known {
                            value: value.clone(),
                            label,
                            block,
                            line: at,
                        },
                    );
                }
            }
            (
                Learnt::Rate(from),
                Some(Value::Number {
                    v,
                    currency: Some(to),
                }),
            ) => {
                names.rates.insert((from, *to), v.clone());
            }
            _ => {}
        }
        out.push(line);
    }
    add_running(&mut out, settings, names);
    out
}

/// The running total of each part.
fn add_running(lines: &mut [Line], settings: &Settings, names: &Names) {
    let mut start = 0;
    for k in 0..lines.len() {
        if lines[k].ends_part() {
            start = k + 1;
        } else if lines[k].counts() {
            let above = Above {
                lines: &lines[..=k],
                settings,
            };
            // Two currencies without a rate have no running total.
            let sum = above.add_up(&above.counted(start), names).ok();
            lines[k].running = sum.map(|v| show(&v, settings));
        }
    }
}

fn in_utf16(marks: &[Mark], raw: &[char]) -> Vec<Mark> {
    let place = |to: usize| raw[..to].iter().map(|c| c.len_utf16()).sum();
    marks
        .iter()
        .map(|m| Mark(place(m.0), place(m.1), m.2))
        .collect()
}
