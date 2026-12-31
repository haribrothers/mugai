//! Works out what a line's numbers, names and signs say together.

use num_traits::ToPrimitive;

use super::lines::Above;
use super::read::{Kind, Token};
use super::{Names, Trouble, Unit, Value, sign_of};
use crate::days::Day;
use crate::fraction::{Fraction, Rounding};

type Result<T> = std::result::Result<T, Trouble>;

/// Words that mean something between two amounts, so they are never skipped as a remark.
const JOINS: [&str; 22] = [
    "of",
    "on",
    "off",
    "in",
    "to",
    "at",
    "as",
    "with",
    "without",
    "excluding",
    "plus",
    "minus",
    "less",
    "times",
    "by",
    "divided",
    "for",
    "from",
    "between",
    "and",
    "inside",
    "until",
];

pub(crate) fn is_join(low: &str) -> bool {
    JOINS.contains(&low)
}

/// What a word such as "sum" or "avg" asks for.
pub(crate) fn total_word(low: &str) -> Option<&'static str> {
    Some(match low {
        "total" | "sum" => "total",
        "subtotal" => "subtotal",
        "average" | "mean" | "avg" => "average",
        "count" => "count",
        "highest" | "max" => "highest",
        "lowest" | "min" => "lowest",
        "previous" | "prev" => "previous",
        _ => return None,
    })
}

fn unit(low: &str) -> Option<(Unit, i64)> {
    Some(match low {
        "day" | "days" => (Unit::Day, 1),
        "week" | "weeks" => (Unit::Day, 7),
        "month" | "months" => (Unit::Month, 1),
        "year" | "years" | "yr" | "yrs" => (Unit::Month, 12),
        _ => return None,
    })
}

/// An amount in another currency, by the rate that was written in either direction.
pub(crate) fn swap(
    names: &Names,
    v: &Fraction,
    from: &'static str,
    to: &'static str,
) -> Result<Fraction> {
    if from == to {
        return Ok(v.clone());
    }
    if let Some(rate) = names.rates.get(&(from, to)) {
        return Ok(v * rate);
    }
    if let Some(rate) = names.rates.get(&(to, from)) {
        return Ok(v.divided_by(rate)?);
    }
    let sign = |c| sign_of(c).trim().to_owned();
    Err(Trouble {
        code: "sayRateFirst",
        facts: vec![sign(from), sign(to)],
    })
}

pub(crate) struct Sums<'a> {
    pub i: usize,
    /// Lines of this block that the result is made from, in the order they were read.
    pub uses: Vec<usize>,
    pub parts: usize,
    note: String,
    tokens: &'a [Token],
    names: &'a Names,
    above: &'a Above<'a>,
    block: Option<&'a str>,
    today: Day,
    depth: usize,
}

impl<'a> Sums<'a> {
    pub fn new(
        tokens: &'a [Token],
        names: &'a Names,
        above: &'a Above<'a>,
        block: Option<&'a str>,
        today: Day,
    ) -> Self {
        Self {
            i: 0,
            uses: vec![],
            parts: 0,
            note: String::new(),
            tokens,
            names,
            above,
            block,
            today,
            depth: 0,
        }
    }

    fn peek(&self, k: usize) -> Option<&'a Token> {
        self.tokens.get(self.i + k)
    }

    fn low(&self, k: usize) -> &'a str {
        self.peek(k).map_or("", |t| &t.low)
    }

    fn is(&self, words: &[&str]) -> bool {
        self.peek(0).is_some_and(|t| {
            matches!(t.kind, Kind::Word | Kind::Name | Kind::Sign) && words.contains(&&*t.low)
        })
    }

    fn eat(&mut self, words: &[&str]) -> bool {
        let found = self.is(words);
        self.i += usize::from(found);
        found
    }

    fn need(&mut self, words: &[&str], code: &'static str) -> Result<()> {
        if self.eat(words) {
            Ok(())
        } else {
            Err(Trouble::new(code))
        }
    }

    /// Two or more words in a row, such as "loan payment".
    fn phrase(&mut self, list: &[&'static str]) -> Option<&'static str> {
        let found = list
            .iter()
            .find(|p| p.split(' ').enumerate().all(|(k, w)| self.low(k) == w))?;
        self.i += found.split(' ').count();
        Some(found)
    }

    /// Words after an amount are a remark: "12 boxes × 450 each".
    fn remark(&mut self) {
        let mut said: Vec<&str> = vec![];
        while let Some(t) = self.peek(0) {
            if t.kind == Kind::Other || (t.kind == Kind::Word && !is_join(&t.low)) {
                said.push(&t.low);
                self.i += 1;
                continue;
            }
            if t.text != "(" {
                break;
            }
            let mut k = 1;
            while self
                .peek(k)
                .is_some_and(|t| matches!(t.kind, Kind::Word | Kind::Other | Kind::Name))
            {
                k += 1;
            }
            let closed = self.peek(k).is_some_and(|t| t.text == ")");
            if k == 1 || !closed || self.peek(1).is_some_and(|t| t.kind == Kind::Name) {
                break;
            }
            self.i += k + 1;
        }
        self.note = said.join(" ");
    }

    fn uses(&mut self, line: usize) {
        if !self.uses.contains(&line) {
            self.uses.push(line);
        }
    }

    fn moved(day: Day, v: &Fraction, unit: Unit) -> Result<Value> {
        if !v.is_whole() {
            return Err(Trouble::new("wholeDaysWithDate"));
        }
        let n = v.numerator().to_i64();
        n.and_then(|n| {
            if unit == Unit::Day {
                day.plus_days(n)
            } else {
                day.plus_months(n)
            }
        })
        .map(Value::Date)
        .ok_or(Trouble::new("dateTooFar"))
    }

    fn plus(&self, a: Value, b: Value, minus: bool) -> Result<Value> {
        use Value::*;
        let by = |v: &Fraction| if minus { -v } else { v.clone() };
        Ok(match (a, b) {
            (Number { v: a, currency: ca }, Number { v: b, currency: cb }) => {
                let b = match (ca, cb) {
                    (Some(to), Some(from)) => swap(self.names, &b, from, to)?,
                    _ => b,
                };
                Value::number(&a + &by(&b), ca.or(cb))
            }
            (Number { v, currency }, Percent(p)) => {
                Value::number(&v * &(&Fraction::one() + &by(&p)), currency)
            }
            (Percent(a), Percent(b)) => Percent(&a + &by(&b)),
            (Date(day), Span { v, unit }) => Self::moved(day, &by(&v), unit)?,
            (Date(a), Date(b)) if minus => days_between(b, a),
            (Span { v: a, unit: ua }, Span { v: b, unit: ub }) if ua == ub => Span {
                v: &a + &by(&b),
                unit: ua,
            },
            (Date(_), Number { .. }) => return Err(Trouble::new("addDaysToDate")),
            (Percent(_), _) | (_, Percent(_)) => return Err(Trouble::new("numberAndPercentage")),
            _ => return Err(Trouble::new("cantBeAdded")),
        })
    }

    fn times(a: Value, b: Value) -> Result<Value> {
        use Value::*;
        let currency = match (&a, &b) {
            (
                Number {
                    currency: Some(c), ..
                },
                _,
            ) => Some(*c),
            (_, Number { currency, .. }) => *currency,
            _ => None,
        };
        Ok(match (a, b) {
            (Date(_), _) | (_, Date(_)) => return Err(Trouble::new("dateMultiplied")),
            (Percent(a), Percent(b)) => Percent(&a * &b),
            (a, b) => Value::number(&fraction(&a) * &fraction(&b), currency),
        })
    }

    fn over(&self, a: Value, b: Value) -> Result<Value> {
        use Value::*;
        Ok(match (a, b) {
            (Date(_), _) | (_, Date(_)) => return Err(Trouble::new("dateDivided")),
            (
                Number {
                    v: a,
                    currency: Some(to),
                },
                Number {
                    v: b,
                    currency: Some(from),
                },
            ) => Value::plain(a.divided_by(&swap(self.names, &b, from, to)?)?),
            (
                Percent(a),
                Number {
                    v: b,
                    currency: None,
                },
            ) => Percent(a.divided_by(&b)?),
            (
                Span { v: a, unit },
                Number {
                    v: b,
                    currency: None,
                },
            ) => Span {
                v: a.divided_by(&b)?,
                unit,
            },
            (a, b) => {
                let currency = if let Number { currency, .. } = a {
                    currency
                } else {
                    None
                };
                Value::number(fraction(&a).divided_by(&fraction(&b))?, currency)
            }
        })
    }

    fn percent(&mut self, code: &'static str) -> Result<Fraction> {
        match self.power()? {
            Value::Percent(v) => Ok(v),
            _ => Err(Trouble::new(code)),
        }
    }

    fn date(&mut self) -> Result<Day> {
        match self.power()? {
            Value::Date(day) => Ok(day),
            _ => Err(Trouble::new("needsDate")),
        }
    }

    fn amount(&mut self, code: &'static str) -> Result<(Fraction, Option<&'static str>)> {
        match self.sum()? {
            Value::Number { v, currency } => Ok((v, currency)),
            _ => Err(Trouble::new(code)),
        }
    }

    pub fn all(&mut self) -> Result<Value> {
        // Every bracket comes through here, so a line of nothing but brackets can't use up the stack.
        self.depth += 1;
        if self.depth > 100 {
            return Err(Trouble::new("tooManyBrackets"));
        }
        let out = self.whole();
        self.depth -= 1;
        out
    }

    fn whole(&mut self) -> Result<Value> {
        let one = Fraction::one();
        let mut a = self.sum()?;
        loop {
            if self.eat(&["without", "excluding"]) {
                let p = self.percent("sayWithout")?;
                let Value::Number { v, currency } = a else {
                    return Err(Trouble::new("taxOutOfAmount"));
                };
                a = Value::number(v.divided_by(&(&one + &p))?, currency);
                self.skip_names();
            } else if self.eat(&["with"]) {
                let p = self.percent("sayWith")?;
                let Value::Number { v, currency } = a else {
                    return Err(Trouble::new("taxOnAmount"));
                };
                a = Value::number(&v * &(&one + &p), currency);
                self.skip_names();
            } else if self.eat(&["at"]) {
                a = self.at(a)?;
            } else if self.eat(&["as"]) {
                self.eat(&["a"]);
                if !matches!(self.low(0), "%" | "percent" | "percentage") {
                    return Err(Trouble::new("writeAsPercent"));
                }
                self.i += 1;
                self.need(&["of"], "writeAsPercent")?;
                let b = self.sum()?;
                a = Value::Percent(fraction(&self.over(a, b)?));
            } else if self.is(&["in"]) && self.peek(1).is_some_and(|t| t.kind == Kind::Currency) {
                let to = super::code(&self.peek(1).expect("looked at above").text);
                self.i += 2;
                let Value::Number { v, currency } = a else {
                    return Err(Trouble::new("onlyAmountInCurrency"));
                };
                let v = match (currency, to) {
                    (Some(from), Some(to)) => swap(self.names, &v, from, to)?,
                    _ => v,
                };
                a = Value::number(v, to);
                self.remark();
            } else if let Value::Date(from) = a
                && self.eat(&["to", "until"])
            {
                a = days_between(from, self.date()?);
            } else {
                return Ok(a);
            }
        }
    }

    /// `40 boxes at ₹450`, `800 at 20% margin`
    fn at(&mut self, a: Value) -> Result<Value> {
        let b = self.power()?;
        let said = self.note.clone();
        let Value::Percent(p) = b else {
            let Value::Number { v: b, currency: cb } = b else {
                return Err(Trouble::new("priceAfterAt"));
            };
            return match a {
                Value::Number { v, currency } => Ok(Value::number(&v * &b, cb.or(currency))),
                Value::Span { v, .. } => Ok(Value::number(&v * &b, cb)),
                _ => Err(Trouble::new("priceAfterAt")),
            };
        };
        let Value::Number { v, currency } = a else {
            return Err(Trouble::new("marginNeedsAmount"));
        };
        let one = Fraction::one();
        if said.starts_with("margin") {
            if p >= one {
                return Err(Trouble::new("marginUnderHundred"));
            }
            Ok(Value::number(v.divided_by(&(&one - &p))?, currency))
        } else if said.starts_with("markup") || said.starts_with("mark-up") {
            Ok(Value::number(&v * &(&one + &p), currency))
        } else {
            Err(Trouble::new("sayMarginOrMarkup"))
        }
    }

    /// "18% GST": the word after a percentage says what it is, even when it is also a name.
    fn skip_names(&mut self) {
        while self.peek(0).is_some_and(|t| t.kind == Kind::Name) {
            self.i += 1;
            self.remark();
        }
    }

    fn sum(&mut self) -> Result<Value> {
        let mut a = self.term()?;
        loop {
            let minus = if self.eat(&["+", "plus"]) {
                false
            } else if self.eat(&["-", "minus", "less"]) {
                true
            } else {
                return Ok(a);
            };
            let b = self.term()?;
            a = self.plus(a, b, minus)?;
        }
    }

    fn term(&mut self) -> Result<Value> {
        let mut a = self.power()?;
        loop {
            if self.eat(&["×", "times"]) {
                a = Self::times(a, self.power()?)?;
            } else if self.eat(&["divided"]) {
                self.need(&["by"], "writeDividedBy")?;
                let b = self.power()?;
                a = self.over(a, b)?;
            } else if self.eat(&["÷"]) {
                let b = self.power()?;
                a = self.over(a, b)?;
            } else {
                return Ok(a);
            }
        }
    }

    fn power(&mut self) -> Result<Value> {
        let (mut minus, mut negated) = (false, false);
        while self.is(&["-", "+"]) {
            if self.eat(&["-"]) {
                minus = !minus;
                negated = true;
            } else {
                self.i += 1;
            }
        }
        let a = self.one()?;
        let a = if self.eat(&["^"]) {
            self.depth += 1;
            if self.depth > 100 {
                return Err(Trouble::new("numberTooLarge"));
            }
            let b = self.power()?;
            self.depth -= 1;
            let Value::Number { v: b, .. } = b else {
                return Err(Trouble::new("onlyNumberToPower"));
            };
            match a {
                Value::Number { v, currency } => Value::number(v.power(&b)?, currency),
                Value::Percent(v) => Value::plain(v.power(&b)?),
                _ => return Err(Trouble::new("onlyNumberToPower")),
            }
        } else {
            a
        };
        match a {
            Value::Date(_) if negated => Err(Trouble::new("dateNegative")),
            Value::Number { v, currency } if minus => Ok(Value::number(-&v, currency)),
            Value::Percent(v) if minus => Ok(Value::Percent(-&v)),
            Value::Span { v, unit } if minus => Ok(Value::Span { v: -&v, unit }),
            a => Ok(a),
        }
    }

    fn done(&mut self, v: Value) -> Result<Value> {
        self.parts += 1;
        self.remark();
        Ok(v)
    }

    fn one(&mut self) -> Result<Value> {
        let Some(t) = self.peek(0) else {
            return Err(match self.i.checked_sub(1) {
                Some(last) => Trouble::about("missingAfter", &self.tokens[last].text),
                None => Trouble::new("nothingToWorkOut"),
            });
        };
        if t.kind == Kind::Currency {
            self.i += 1;
            let minus = self.eat(&["-"]);
            let Some(Value::Number { v, .. }) = self.peek(0).and_then(|t| t.value.as_ref()) else {
                return Err(Trouble::new("numberAfterCurrency"));
            };
            self.i += 1;
            let v = if minus { -v } else { v.clone() };
            return self.done(Value::number(v, super::code(&t.text)));
        }
        if t.kind == Kind::Number {
            self.i += 1;
            return match t.value.clone().expect("a number has a value") {
                Value::Percent(v) => self.part_of(v),
                value => self.counted(value),
            };
        }
        if let (Kind::Date, Some(value)) = (t.kind, &t.value) {
            self.i += 1;
            return self.done(value.clone());
        }
        if self.eat(&["("]) {
            let a = self.all()?;
            self.need(&[")"], "bracketOpen")?;
            return self.done(a);
        }
        if t.kind == Kind::Sign {
            return Err(if t.text == ")" {
                Trouble::new("bracketTooMany")
            } else {
                Trouble::about("missingBefore", &t.text)
            });
        }
        if t.kind == Kind::Other {
            return Err(Trouble::about("cantWorkOutSign", &t.text));
        }
        if let Some(v) = self.formula()? {
            return self.done(v);
        }
        if t.kind == Kind::Name {
            let known = self
                .names
                .get(&t.text)
                .ok_or_else(|| Trouble::about("notAName", &t.text))?;
            self.i += 1;
            if known.block.as_deref() == self.block {
                self.uses(known.line);
            }
            return self.done(known.value.clone());
        }
        let what = if let Some(all) = self.phrase(&["grand total"]) {
            Some(all)
        } else if self.phrase(&["sub total"]).is_some() {
            Some("subtotal")
        } else {
            let word = total_word(&t.low);
            self.i += usize::from(word.is_some());
            word
        };
        if let Some(what) = what {
            let inside = self
                .tokens
                .iter()
                .any(|t| !matches!(t.kind, Kind::Word | Kind::Other));
            let (v, from) = self.above.total(what, inside, self.names)?;
            from.into_iter().for_each(|line| self.uses(line));
            return self.done(v);
        }
        let days = match &*t.low {
            "today" => 0,
            "tomorrow" => 1,
            "yesterday" => -1,
            _ => return Err(Trouble::about("notAName", &t.text)),
        };
        self.i += 1;
        let day = self
            .today
            .plus_days(days)
            .ok_or(Trouble::new("dateTooFar"))?;
        self.done(Value::Date(day))
    }

    /// `18% of 12,400`, or a percentage by itself.
    fn part_of(&mut self, p: Fraction) -> Result<Value> {
        const HOW: [&str; 4] = ["of", "on", "off", "inside"];
        self.parts += 1;
        self.remark();
        let (said, was) = (self.note.clone(), self.i);
        if self.peek(0).is_some_and(|t| t.kind == Kind::Name) && HOW.contains(&self.low(1)) {
            self.i += 1;
        }
        if !self.is(&HOW) {
            self.i = was;
            self.skip_names();
            if !said.is_empty() {
                self.note = said;
            }
            return Ok(Value::Percent(p));
        }
        let how = self.low(0);
        self.i += 1;
        let b = self.power()?;
        self.note = said;
        let one = Fraction::one();
        match b {
            Value::Percent(b) => Ok(Value::Percent(&p * &b)),
            Value::Number { v, currency } => {
                let share = match how {
                    "off" => &one - &p,
                    "inside" => p.divided_by(&(&one + &p))?,
                    _ => p,
                };
                Ok(Value::number(&v * &share, currency))
            }
            _ => Err(Trouble::new("percentageNeedsAmount")),
        }
    }

    /// A number with what it counts: `3 days`, `120 USD`.
    fn counted(&mut self, value: Value) -> Result<Value> {
        let v = fraction(&value);
        let next = self.peek(0);
        if let Some((unit, times)) = next
            .filter(|t| t.kind == Kind::Word)
            .and_then(|t| unit(&t.low))
        {
            self.i += 1;
            return self.done(Value::Span {
                v: &v * &Fraction::whole(times),
                unit,
            });
        }
        if let Some(t) = next.filter(|t| t.kind == Kind::Currency) {
            self.i += 1;
            return self.done(Value::number(v, super::code(&t.text)));
        }
        self.done(value)
    }

    fn arguments(&mut self) -> Result<Vec<Value>> {
        let mut out = vec![self.all()?];
        while self.eat(&[","]) {
            out.push(self.all()?);
        }
        self.need(&[")"], "bracketOpen")?;
        Ok(out)
    }

    fn formula(&mut self) -> Result<Option<Value>> {
        const CALLS: [&str; 10] = [
            "round",
            "roundup",
            "rounddown",
            "sqrt",
            "abs",
            "min",
            "max",
            "average",
            "avg",
            "sum",
        ];
        let word = self.low(0);
        if CALLS.contains(&word) && self.peek(1).is_some_and(|t| t.text == "(") {
            self.i += 2;
            let list = self.arguments()?;
            return called(word, &list).map(Some);
        }
        if let Some(kind) = self.phrase(&[
            "loan payment",
            "monthly payment",
            "emi",
            "loan interest",
            "total interest",
        ]) {
            return self.loan(kind.contains("interest")).map(Some);
        }
        if let Some(kind) = self.phrase(&["simple interest", "compound interest"]) {
            return self.interest(kind.starts_with("simple")).map(Some);
        }
        if let Some(kind) = self.phrase(&[
            "working days from",
            "working days between",
            "days from",
            "days between",
        ]) {
            return self.days(kind.starts_with("working")).map(Some);
        }
        let changes = [
            "margin from",
            "markup from",
            "change from",
            "increase from",
            "decrease from",
        ];
        if let Some(kind) = self.phrase(&changes) {
            return self.change(kind).map(Some);
        }
        Ok(None)
    }

    fn loan(&mut self, only_interest: bool) -> Result<Value> {
        self.eat(&["on", "for", "of"]);
        let (amount, currency) = self.amount("loanNeedsAmount")?;
        self.need(&["at"], "sayLoanRate")?;
        let p = self.percent("sayLoanRatePercent")?;
        let monthly = self.note.contains("month");
        self.need(&["for"], "sayLoanTime")?;
        let months = match self.power()? {
            Value::Span {
                v,
                unit: Unit::Month,
            } if v.is_whole() && v >= Fraction::one() && v <= Fraction::whole(1200) => v,
            _ => return Err(Trouble::new("sayLoanMonths")),
        };
        let rate = if monthly {
            p
        } else {
            p.divided_by(&Fraction::whole(12))?
        };
        let one = Fraction::one();
        let pay = if rate.is_zero() {
            amount.divided_by(&months)?
        } else {
            (&amount * &rate).divided_by(&(&one - &(&one + &rate).power(&-&months)?))?
        };
        Ok(Value::number(
            if only_interest {
                &(&pay * &months) - &amount
            } else {
                pay
            },
            currency,
        ))
    }

    fn interest(&mut self, simple: bool) -> Result<Value> {
        self.eat(&["on", "for", "of"]);
        let (amount, currency) = self.amount("interestNeedsAmount")?;
        self.need(&["at"], "sayInterestRate")?;
        let p = self.percent("sayInterestRatePercent")?;
        let said = self.note.clone();
        self.need(&["for"], "sayInterestTime")?;
        let Value::Span { v, unit } = self.power()? else {
            return Err(Trouble::new("sayInterestTime"));
        };
        let years = v.divided_by(&Fraction::whole(if unit == Unit::Month { 12 } else { 365 }))?;
        if simple {
            return Ok(Value::number(&(&amount * &p) * &years, currency));
        }
        let words = format!("{said} {}", self.note);
        let has = |w: &str| words.contains(w);
        let times = Fraction::whole(match () {
            () if has("half") => 2,
            () if has("quarter") => 4,
            () if has("month") => 12,
            () if has("dai") || has("day") => 365,
            () => 1,
        });
        let one = Fraction::one();
        let grown = (&one + &p.divided_by(&times)?).power(&(&years * &times))?;
        Ok(Value::number(&amount * &(&grown - &one), currency))
    }

    fn days(&mut self, working: bool) -> Result<Value> {
        let a = self.date()?;
        self.need(&["to", "and", "until"], "sayBothDates")?;
        let b = self.date()?;
        if !working {
            return Ok(days_between(a, b));
        }
        let long = b.number() - a.number();
        if !(0..=80_000).contains(&long) {
            return Err(Trouble::new("earlierDateFirst"));
        }
        let n = (0..=long)
            .filter(|k| a.plus_days(*k).is_some_and(|d| !d.is_weekend()))
            .count();
        Ok(Value::Span {
            v: Fraction::whole(n),
            unit: Unit::Day,
        })
    }

    fn change(&mut self, kind: &str) -> Result<Value> {
        let (a, ca) = self.amount("sayBothAmounts")?;
        self.need(&["to"], "sayBothAmounts")?;
        let (b, cb) = self.amount("sayBothAmounts")?;
        let b = match (ca, cb) {
            (Some(to), Some(from)) => swap(self.names, &b, from, to)?,
            _ => b,
        };
        let up = &b - &a;
        let up = if kind.starts_with("decrease") {
            -&up
        } else {
            up
        };
        Ok(Value::Percent(up.divided_by(
            if kind.starts_with("margin") { &b } else { &a },
        )?))
    }
}

fn days_between(a: Day, b: Day) -> Value {
    Value::Span {
        v: Fraction::whole(b.number() - a.number()),
        unit: Unit::Day,
    }
}

/// The number behind a value. A date has none.
pub(crate) fn fraction(value: &Value) -> Fraction {
    match value {
        Value::Number { v, .. } | Value::Percent(v) | Value::Span { v, .. } => v.clone(),
        Value::Date(_) => Fraction::zero(),
    }
}

fn called(word: &str, list: &[Value]) -> Result<Value> {
    if !list
        .iter()
        .all(|v| matches!(v, Value::Number { .. } | Value::Percent(_)))
    {
        return Err(Trouble::new("numbersOnly"));
    }
    let numbers: Vec<Fraction> = list.iter().map(fraction).collect();
    let first = &numbers[0];
    let like_first = |v| match &list[0] {
        Value::Number { currency, .. } => Value::number(v, *currency),
        _ => Value::Percent(v),
    };
    let places = || {
        let n = numbers
            .get(1)
            .map_or(Some(0), |v| (v.numerator() / v.denominator()).to_i32());
        n.filter(|n| n.abs() <= 12)
            .ok_or(Trouble::new("roundPlaces"))
    };
    Ok(match word {
        "sqrt" => Value::plain(first.root(2)?),
        "abs" => like_first(if first.is_negative() {
            -first
        } else {
            first.clone()
        }),
        "round" => like_first(first.rounded(places()?, Rounding::Half)),
        "roundup" => like_first(first.rounded(places()?, Rounding::Up)),
        "rounddown" => like_first(first.rounded(places()?, Rounding::Down)),
        "min" => like_first(numbers.iter().min().expect("one at least").clone()),
        "max" => like_first(numbers.iter().max().expect("one at least").clone()),
        _ => {
            let all = numbers.iter().fold(Fraction::zero(), |a, b| &a + b);
            let many = Fraction::whole(numbers.len());
            like_first(if word == "sum" {
                all
            } else {
                all.divided_by(&many)?
            })
        }
    })
}
