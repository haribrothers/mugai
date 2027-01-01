//! Exact fractions with whole numbers of any size, so 0.1 + 0.2 is 0.3 and nothing drifts.

use std::cmp::Ordering;
use std::ops::{Add, Mul, Neg, Sub};
use std::sync::LazyLock;

use num_bigint::BigInt;
use num_integer::Integer;
use num_traits::{One, Signed, Zero};
use serde::{Deserialize, Serialize};

/// How a number is rounded when it is shown.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Rounding {
    #[default]
    Half,
    Even,
    Up,
    Down,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Fraction {
    n: BigInt,
    d: BigInt,
}

/// Why a power or a root has no answer.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum NoAnswer {
    DividesByZero,
    NoRoot,
    PowerTooLarge,
    NumberTooLarge,
}

static LONG: LazyLock<BigInt> = LazyLock::new(|| ten_to(600));
static KEEP: LazyLock<BigInt> = LazyLock::new(|| ten_to(200));
/// More bits than a number may have after a power.
const MOST_BITS: u64 = 16_000;

pub(crate) fn ten_to(places: u32) -> BigInt {
    BigInt::from(10).pow(places)
}

impl Fraction {
    /// `d` must not be zero.
    pub fn new(n: impl Into<BigInt>, d: impl Into<BigInt>) -> Self {
        let (mut n, mut d) = (n.into(), d.into());
        if d.is_negative() {
            n = -n;
            d = -d;
        }
        let g = n.gcd(&d);
        if !g.is_one() && !g.is_zero() {
            n /= &g;
            d /= &g;
        }
        // Years of compound interest make very long fractions. Two hundred decimals are kept.
        if d > *LONG {
            return Self::new(n * &*KEEP / d, KEEP.clone());
        }
        Self { n, d }
    }

    pub fn whole(n: impl Into<BigInt>) -> Self {
        Self {
            n: n.into(),
            d: BigInt::one(),
        }
    }

    pub fn zero() -> Self {
        Self::whole(0)
    }

    pub fn one() -> Self {
        Self::whole(1)
    }

    pub fn numerator(&self) -> &BigInt {
        &self.n
    }

    pub fn denominator(&self) -> &BigInt {
        &self.d
    }

    pub fn is_zero(&self) -> bool {
        self.n.is_zero()
    }

    pub fn is_negative(&self) -> bool {
        self.n.is_negative()
    }

    pub fn is_whole(&self) -> bool {
        self.d.is_one()
    }

    /// Digits with an optional point. Commas are left out.
    pub fn from_digits(text: &str) -> Self {
        let clean: String = text.chars().filter(|c| *c != ',').collect();
        let (whole, part) = clean.split_once('.').unwrap_or((&clean, ""));
        let digits = format!("{whole}{part}");
        let n = digits.parse::<BigInt>().unwrap_or_else(|_| BigInt::zero());
        Self::new(n, ten_to(part.len() as u32))
    }

    pub fn divided_by(&self, other: &Self) -> Result<Self, NoAnswer> {
        if other.is_zero() {
            return Err(NoAnswer::DividesByZero);
        }
        Ok(Self::new(&self.n * &other.d, &self.d * &other.n))
    }

    /// Written out with a number of decimals.
    pub fn digits(&self, places: u32, rounding: Rounding) -> String {
        let minus = self.n.is_negative();
        let (mut q, rest) = (self.n.abs() * ten_to(places)).div_rem(&self.d);
        let twice: BigInt = rest * 2;
        let up = !Zero::is_zero(&twice)
            && match rounding {
                Rounding::Up => true,
                Rounding::Down => false,
                Rounding::Half => twice >= self.d,
                Rounding::Even => twice > self.d || (twice == self.d && q.is_odd()),
            };
        if up {
            q += 1;
        }
        let sign = if minus && !q.is_zero() { "-" } else { "" };
        let places = places as usize;
        let digits = format!("{:0>width$}", q.to_string(), width = places + 1);
        if places == 0 {
            return format!("{sign}{digits}");
        }
        let (whole, part) = digits.split_at(digits.len() - places);
        format!("{sign}{whole}.{part}")
    }

    /// Rounded to a number of decimals; below zero to tens, hundreds and so on.
    pub fn rounded(&self, places: i32, rounding: Rounding) -> Self {
        if places >= 0 {
            let text = self.digits(places as u32, rounding);
            return match text.strip_prefix('-') {
                Some(rest) => -&Self::from_digits(rest),
                None => Self::from_digits(&text),
            };
        }
        let step = ten_to(places.unsigned_abs());
        let small = Self::new(self.n.clone(), &self.d * &step).rounded(0, rounding);
        &small * &Self::whole(step)
    }

    /// The `k`th root, with 60 decimals.
    pub fn root(&self, k: u32) -> Result<Self, NoAnswer> {
        if self.is_negative() {
            return Err(NoAnswer::NoRoot);
        }
        let one = ten_to(60);
        let x = &self.n * one.pow(k) / &self.d;
        Ok(Self::new(x.nth_root(k), one))
    }

    pub fn power(&self, by: &Self) -> Result<Self, NoAnswer> {
        if by.is_negative() {
            return Self::one().divided_by(&self.power(&-by)?);
        }
        if by.d > BigInt::from(1000) || by.n > BigInt::from(100_000) {
            return Err(NoAnswer::PowerTooLarge);
        }
        let mut e = u32::try_from(&by.n).map_err(|_| NoAnswer::PowerTooLarge)?;
        if !by.is_whole() {
            let k = u32::try_from(&by.d).map_err(|_| NoAnswer::PowerTooLarge)?;
            return self.power(&Self::whole(e))?.root(k);
        }
        let (mut out, mut base) = (Self::one(), self.clone());
        while e > 0 {
            if e & 1 == 1 {
                out = &out * &base;
            }
            e >>= 1;
            if e > 0 {
                // What is this long is still to be multiplied in, so the answer would be longer.
                if base.n.bits() > MOST_BITS {
                    return Err(NoAnswer::NumberTooLarge);
                }
                base = &base * &base;
            }
            if out.n.bits() > MOST_BITS {
                return Err(NoAnswer::NumberTooLarge);
            }
        }
        Ok(out)
    }
}

impl Add for &Fraction {
    type Output = Fraction;
    fn add(self, o: &Fraction) -> Fraction {
        Fraction::new(&self.n * &o.d + &o.n * &self.d, &self.d * &o.d)
    }
}

impl Sub for &Fraction {
    type Output = Fraction;
    fn sub(self, o: &Fraction) -> Fraction {
        self + &-o
    }
}

impl Mul for &Fraction {
    type Output = Fraction;
    fn mul(self, o: &Fraction) -> Fraction {
        Fraction::new(&self.n * &o.n, &self.d * &o.d)
    }
}

impl Neg for &Fraction {
    type Output = Fraction;
    fn neg(self) -> Fraction {
        Fraction {
            n: -&self.n,
            d: self.d.clone(),
        }
    }
}

impl PartialOrd for Fraction {
    fn partial_cmp(&self, o: &Self) -> Option<Ordering> {
        Some(self.cmp(o))
    }
}

impl Ord for Fraction {
    fn cmp(&self, o: &Self) -> Ordering {
        (&self.n * &o.d).cmp(&(&o.n * &self.d))
    }
}
