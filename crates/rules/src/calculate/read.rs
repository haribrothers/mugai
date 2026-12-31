//! Splits a line into numbers, names, words and signs.

use unicode_general_category::{GeneralCategory as C, get_general_category};

use super::{DateOrder, Names, Settings, Trouble, Value, code, currency_of, key};
use crate::days::Day;
use crate::fraction::{Fraction, ten_to};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Kind {
    Number,
    Currency,
    Sign,
    Word,
    Name,
    Date,
    Other,
}

#[derive(Clone, Debug)]
pub(crate) struct Token {
    pub kind: Kind,
    pub text: String,
    /// The same in small letters.
    pub low: String,
    pub from: usize,
    pub to: usize,
    pub value: Option<Value>,
    /// Digits only, so it may be a code or a number of something.
    pub whole: bool,
    /// Something empty stands before it.
    pub gap: bool,
}

const MONTHS: [&str; 12] = [
    "january",
    "february",
    "march",
    "april",
    "may",
    "june",
    "july",
    "august",
    "september",
    "october",
    "november",
    "december",
];

pub(crate) fn is_letter(c: char) -> bool {
    use C::*;
    matches!(
        get_general_category(c),
        UppercaseLetter | LowercaseLetter | TitlecaseLetter | ModifierLetter | OtherLetter
    )
}

pub(crate) fn is_mark(c: char) -> bool {
    matches!(
        get_general_category(c),
        C::NonspacingMark | C::SpacingMark | C::EnclosingMark
    )
}

pub(crate) fn is_figure(c: char) -> bool {
    matches!(
        get_general_category(c),
        C::DecimalNumber | C::LetterNumber | C::OtherNumber
    )
}

fn in_word(c: char) -> bool {
    is_letter(c) || is_figure(c) || c == '_'
}

fn lower(c: char) -> char {
    c.to_lowercase().next().unwrap_or(c)
}

/// How many ASCII figures stand at the start, `most` at most.
fn figures(s: &[char], most: usize) -> usize {
    s.iter()
        .take(most)
        .take_while(|c| c.is_ascii_digit())
        .count()
}

fn number(s: &[char]) -> u32 {
    s.iter()
        .fold(0, |n, c| n * 10 + c.to_digit(10).unwrap_or(0))
}

fn starts(s: &[char], with: &str) -> bool {
    let mut at = s.iter();
    with.chars().all(|c| at.next() == Some(&c))
}

fn day(year: u32, month: u32, day: u32) -> Result<Value, Trouble> {
    Day::from_date(year.into(), month, day)
        .map(Value::Date)
        .ok_or(Trouble::new("noSuchDate"))
}

/// `2026-12-28`
fn iso_date(s: &[char]) -> Option<(usize, u32, u32, u32)> {
    let fits = figures(s, 5) == 4
        && s.get(4) == Some(&'-')
        && figures(&s[5..], 3) == 2
        && s.get(7) == Some(&'-')
        && figures(&s[8..], 3) == 2;
    fits.then(|| (10, number(&s[..4]), number(&s[5..7]), number(&s[8..10])))
}

/// `28/12/2026`, `28.12.2026` or `28-12-2026`: the three numbers in their order.
fn short_date(s: &[char]) -> Option<(usize, u32, u32, u32)> {
    let between = |i: usize| matches!(s.get(i), Some('/' | '.' | '-'));
    let a = figures(s, 2);
    if a == 0 || !between(a) {
        return None;
    }
    let b = figures(&s[a + 1..], 2);
    let at = a + 1 + b;
    if b == 0 || !between(at) || figures(&s[at + 1..], 5) != 4 {
        return None;
    }
    let end = at + 5;
    Some((
        end,
        number(&s[..a]),
        number(&s[a + 1..at]),
        number(&s[at + 1..end]),
    ))
}

/// `1 Apr 2026`, `3rd March`: length, day, month, year.
fn long_date(s: &[char]) -> Option<(usize, u32, u32, Option<u32>)> {
    let d = figures(s, 2);
    if d == 0 {
        return None;
    }
    let mut at = d;
    let ending: String = s[at..].iter().take(2).map(|c| lower(*c)).collect();
    if matches!(ending.as_str(), "st" | "nd" | "rd" | "th") {
        at += 2;
    }
    if !matches!(s.get(at), Some(' ' | '-')) {
        return None;
    }
    at += 1;
    let word: String = s[at..]
        .iter()
        .take_while(|c| c.is_ascii_alphabetic())
        .map(|c| lower(*c))
        .collect();
    if !(3..=9).contains(&word.len()) {
        return None;
    }
    let month = MONTHS.iter().position(|m| m.starts_with(&word))?;
    at += word.len();
    let free = |i: usize| {
        s.get(i)
            .is_none_or(|c| !is_letter(*c) && !c.is_ascii_digit())
    };
    let dot = usize::from(s.get(at) == Some(&'.'));
    let mut year = at + dot;
    if s.get(year) == Some(&',') {
        year += 1;
    }
    if matches!(s.get(year), Some(' ' | '-')) && figures(&s[year + 1..], 5) == 4 && free(year + 5) {
        let y = number(&s[year + 1..year + 5]);
        return Some((year + 5, number(&s[..d]), month as u32 + 1, Some(y)));
    }
    let end = if free(at + dot) { at + dot } else { at };
    free(end).then(|| (end, number(&s[..d]), month as u32 + 1, None))
}

/// 1,234 or 12,34,567, but not 1,2.
fn commas_fit(whole: &str) -> bool {
    let parts: Vec<_> = whole.split(',').collect();
    let last = parts.len() - 1;
    parts.iter().enumerate().all(|(i, p)| match i {
        i if i == last => p.len() == 3,
        0 => (1..=3).contains(&p.len()),
        _ => (2..=3).contains(&p.len()),
    })
}

/// `12.5 lakh`, `12k`: how long the word is, and how many zeros it adds.
fn scale(s: &[char]) -> Option<(usize, u32)> {
    const WORDS: [(&str, u32); 14] = [
        ("thousand", 3),
        ("lakhs", 5),
        ("lakh", 5),
        ("lacs", 5),
        ("lac", 5),
        ("crores", 7),
        ("crore", 7),
        ("million", 6),
        ("billion", 9),
        ("mn", 6),
        ("bn", 9),
        ("cr", 7),
        ("k", 3),
        ("l", 5),
    ];
    let space = usize::from(s.first() == Some(&' '));
    let s = &s[space..];
    let (word, zeros) = WORDS.into_iter().find(|(w, _)| {
        let fits = starts(s, w) || matches!((*w, s.first()), ("k", Some('K')) | ("l", Some('L')));
        fits && s
            .get(w.len())
            .is_none_or(|c| !is_letter(*c) && !c.is_ascii_digit())
    })?;
    // "5 k" may be five of something that is called k.
    (word.len() > 1 || space == 0).then_some((space + word.len(), zeros))
}

fn percent(s: &[char]) -> Option<usize> {
    let space = usize::from(s.first() == Some(&' '));
    let s = &s[space..];
    let word = |w: &str| starts(s, w) && s.get(w.len()).is_none_or(|c| !is_letter(*c));
    if starts(s, "%") {
        Some(space + 1)
    } else if word("percent") {
        Some(space + 7)
    } else {
        word("per cent").then_some(space + 8)
    }
}

/// `rs`, `rs.` or three letters that may be a currency.
fn code_length(s: &[char]) -> Option<usize> {
    let free = |i: usize| s.get(i).is_none_or(|c| !is_letter(*c));
    let rs = matches!(s.first(), Some('r' | 'R')) && matches!(s.get(1), Some('s' | 'S'));
    if rs && s.get(2) == Some(&'.') && free(3) {
        return Some(3);
    }
    if rs && free(2) {
        return Some(2);
    }
    (s.len() >= 3 && s[..3].iter().all(char::is_ascii_alphabetic) && free(3)).then_some(3)
}

/// `day`, `weeks` and so on, as a whole word.
fn is_unit(low: &[char]) -> bool {
    ["day", "week", "month", "year", "yr"].into_iter().any(|u| {
        let end = u.len() + usize::from(low.get(u.len()) == Some(&'s'));
        starts(low, u) && low.get(end).is_none_or(|c| !in_word(*c))
    })
}

fn word_length(s: &[char]) -> usize {
    let mut n = 1;
    while let Some(c) = s.get(n) {
        let inside = in_word(*c) || is_mark(*c) || matches!(c, '\'' | '’');
        let joins = matches!(c, '-' | '.' | '&' | '/')
            && s.get(n + 1).is_some_and(|c| is_letter(*c) || *c == '_');
        if !inside && !joins {
            break;
        }
        n += 1;
    }
    n
}

struct Reader<'a> {
    s: &'a [char],
    i: usize,
    out: Vec<Token>,
}

impl Reader<'_> {
    fn push(&mut self, kind: Kind, len: usize) -> &mut Token {
        let text: String = self.s[self.i..self.i + len].iter().collect();
        self.out.push(Token {
            kind,
            low: text.to_lowercase(),
            text,
            from: self.i,
            to: self.i + len,
            value: None,
            whole: false,
            gap: self.i == 0 || self.s[self.i - 1].is_whitespace(),
        });
        self.i += len;
        self.out.last_mut().expect("one was just added")
    }

    fn push_as(&mut self, kind: Kind, len: usize, text: &str) {
        let token = self.push(kind, len);
        token.text = text.into();
        token.low = text.to_lowercase();
    }

    /// Whether what stands before is an amount, so that an x after it means times.
    fn after_amount(&self) -> bool {
        self.out.last().is_some_and(|t| {
            matches!(t.kind, Kind::Number | Kind::Name) || matches!(t.text.as_str(), ")" | "%")
        })
    }

    fn number(&mut self, len: usize) -> Result<(), Trouble> {
        let rest = &self.s[self.i..];
        let text: String = rest[..len].iter().collect();
        let text = text.trim_end_matches(',');
        let whole = text.split('.').next().unwrap_or_default();
        if whole.contains(',') && !commas_fit(whole) {
            return Err(Trouble::about("checkCommas", text));
        }
        let mut v = Fraction::from_digits(text);
        let mut len = text.len();
        if let Some((more, zeros)) = scale(&rest[len..]) {
            v = &v * &Fraction::whole(ten_to(zeros));
            len += more;
        }
        if let Some(more) = percent(&rest[len..]) {
            let v = v.divided_by(&Fraction::whole(100))?;
            self.push(Kind::Number, len + more).value = Some(Value::Percent(v));
            return Ok(());
        }
        let only_figures = text.bytes().all(|b| b.is_ascii_digit());
        let token = self.push(Kind::Number, len);
        token.value = Some(Value::plain(v));
        token.whole = only_figures;
        self.times();
        Ok(())
    }

    /// `12 x 450`: an x between two amounts.
    fn times(&mut self) {
        let empty = |s: &[char]| s.iter().take_while(|c| c.is_whitespace()).count();
        let rest = &self.s[self.i..];
        let before = empty(rest);
        if !matches!(rest.get(before), Some('x' | 'X')) {
            return;
        }
        let after = &rest[before + 1..];
        let next = after.get(empty(after));
        if next
            .is_some_and(|c| c.is_ascii_digit() || matches!(c, '(' | '₹' | '$' | '€' | '£' | '¥'))
        {
            self.i += before;
            self.push_as(Kind::Sign, 1, "×");
        }
    }
}

pub(crate) fn read(
    s: &[char],
    names: &Names,
    settings: &Settings,
    today: Day,
) -> Result<Vec<Token>, Trouble> {
    let mut r = Reader {
        s,
        i: 0,
        out: Vec::new(),
    };
    let mut known: Vec<Vec<char>> = names.known.keys().map(|k| k.chars().collect()).collect();
    known.sort_by_key(|k| std::cmp::Reverse(k.len()));
    while r.i < s.len() {
        let (rest, c) = (&s[r.i..], s[r.i]);
        if c.is_whitespace() {
            r.i += 1;
            continue;
        }
        if let Some((len, y, m, d)) = iso_date(rest) {
            r.push(Kind::Date, len).value = Some(day(y, m, d)?);
            continue;
        }
        if let Some((len, a, b, y)) = short_date(rest) {
            let (d, m) = if settings.dates == DateOrder::Dmy {
                (a, b)
            } else {
                (b, a)
            };
            r.push(Kind::Date, len).value = Some(day(y, m, d)?);
            continue;
        }
        if let Some((len, d, m, y)) = long_date(rest) {
            let y = y.unwrap_or(today.year() as u32);
            r.push(Kind::Date, len).value = Some(day(y, m, d)?);
            continue;
        }
        let point = c == '.' && rest.get(1).is_some_and(char::is_ascii_digit);
        if c.is_ascii_digit() || point {
            let mut len = rest
                .iter()
                .take_while(|c| !point && (c.is_ascii_digit() || **c == ','))
                .count();
            let part = rest
                .get(len + 1..)
                .map_or(0, |after| figures(after, usize::MAX));
            if rest.get(len) == Some(&'.') && part > 0 {
                len += 1 + part;
            }
            r.number(len)?;
            continue;
        }
        if let Some(currency) = currency_of(c.encode_utf8(&mut [0; 4])) {
            r.push_as(Kind::Currency, 1, currency);
            continue;
        }
        if let Some(len) = code_length(rest) {
            let text: String = rest[..len].iter().collect();
            let found = currency_of(&text.to_lowercase())
                .or_else(|| code(&text).filter(|_| !names.known.contains_key(&key(&text))));
            if let Some(currency) = found {
                r.push_as(Kind::Currency, len, currency);
                continue;
            }
        }
        if is_letter(c) || c == '_' {
            let low: Vec<char> = rest
                .iter()
                .map(|c| if c.is_whitespace() { ' ' } else { lower(*c) })
                .collect();
            let unit = r.out.last().is_some_and(|t| t.kind == Kind::Number) && is_unit(&low);
            let name = known.iter().find(|k| {
                !unit && low.starts_with(k) && low.get(k.len()).is_none_or(|c| !in_word(*c))
            });
            if let Some(name) = name {
                r.push(Kind::Name, name.len());
                continue;
            }
            let len = word_length(rest);
            if len == 1 && matches!(c, 'x' | 'X') && r.after_amount() {
                r.push_as(Kind::Sign, 1, "×");
            } else {
                r.push(Kind::Word, len);
            }
            continue;
        }
        let sign = match c {
            '−' | '–' => '-',
            '*' | '·' => '×',
            '/' => '÷',
            ';' => ',',
            '+' | '-' | '×' | '÷' | '^' | '(' | ')' | ',' | '%' | '=' => c,
            _ => {
                r.push(Kind::Other, 1);
                continue;
            }
        };
        r.push_as(Kind::Sign, 1, sign.encode_utf8(&mut [0; 4]));
    }
    Ok(r.out)
}
