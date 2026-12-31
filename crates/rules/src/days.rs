//! Days without a time, counted from 1 January 1970.

const MONTHS: [&str; 12] = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/// A day in the calendar that is used everywhere today. Years go from 1 to 9999.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct Day(i64);

impl Day {
    /// Nothing for a date that doesn't exist, such as 31 February.
    pub fn from_date(year: i64, month: u32, day: u32) -> Option<Self> {
        let real = (1..=9999).contains(&year)
            && (1..=12).contains(&month)
            && (1..=days_in(year, month)).contains(&day);
        real.then(|| Self(count(year, month, day)))
    }

    /// `2026-12-28`
    pub fn from_iso(text: &str) -> Option<Self> {
        let (y, rest) = text.split_once('-')?;
        let (m, d) = rest.split_once('-')?;
        let digits = |s: &str, n: usize| s.len() == n && s.bytes().all(|b| b.is_ascii_digit());
        if !(digits(y, 4) && digits(m, 2) && digits(d, 2)) {
            return None;
        }
        Self::from_date(y.parse().ok()?, m.parse().ok()?, d.parse().ok()?)
    }

    pub fn number(self) -> i64 {
        self.0
    }

    /// Year, month from 1, day from 1.
    pub fn date(self) -> (i64, u32, u32) {
        // Counted in eras of 400 years that begin in March, so a leap day is the last day of a year.
        let z = self.0 + 719_468;
        let era = z.div_euclid(146_097);
        let of_era = z.rem_euclid(146_097);
        let year = (of_era - of_era / 1460 + of_era / 36_524 - of_era / 146_096) / 365;
        let of_year = of_era - (365 * year + year / 4 - year / 100);
        let from_march = (5 * of_year + 2) / 153;
        let day = (of_year - (153 * from_march + 2) / 5 + 1) as u32;
        let month = if from_march < 10 {
            from_march + 3
        } else {
            from_march - 9
        } as u32;
        (year + era * 400 + i64::from(month <= 2), month, day)
    }

    pub fn year(self) -> i64 {
        self.date().0
    }

    /// Nothing when it leaves the years 1 to 9999.
    pub fn plus_days(self, n: i64) -> Option<Self> {
        let day = Self(self.0.checked_add(n)?);
        // The bounds first: they are cheap, and keep the sums below from running over.
        let first = count(1, 1, 1);
        let last = count(9999, 12, 31);
        (first..=last).contains(&day.0).then_some(day)
    }

    /// The same day of another month, or that month's last day when it is shorter.
    pub fn plus_months(self, n: i64) -> Option<Self> {
        let (year, month, day) = self.date();
        let months = (year * 12 + i64::from(month) - 1).checked_add(n)?;
        let (year, month) = (months.div_euclid(12), months.rem_euclid(12) as u32 + 1);
        if !(1..=9999).contains(&year) {
            return None;
        }
        Self::from_date(year, month, day.min(days_in(year, month)))
    }

    pub fn is_weekend(self) -> bool {
        // 1 January 1970 was a Thursday.
        matches!((self.0 + 4).rem_euclid(7), 0 | 6)
    }

    pub fn iso(self) -> String {
        let (y, m, d) = self.date();
        format!("{y:04}-{m:02}-{d:02}")
    }

    /// `1 Apr 2026`
    pub fn words(self) -> String {
        let (y, m, d) = self.date();
        format!("{d} {} {y}", MONTHS[m as usize - 1])
    }
}

fn is_leap(year: i64) -> bool {
    year % 4 == 0 && (year % 100 != 0 || year % 400 == 0)
}

fn days_in(year: i64, month: u32) -> u32 {
    match month {
        2 if is_leap(year) => 29,
        2 => 28,
        4 | 6 | 9 | 11 => 30,
        _ => 31,
    }
}

fn count(year: i64, month: u32, day: u32) -> i64 {
    let y = if month <= 2 { year - 1 } else { year };
    let era = y.div_euclid(400);
    let of_era = y.rem_euclid(400);
    let from_march = i64::from((month + 9) % 12);
    let of_year = (153 * from_march + 2) / 5 + i64::from(day) - 1;
    era * 146_097 + of_era * 365 + of_era / 4 - of_era / 100 + of_year - 719_468
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_day_goes_there_and_back() {
        let mut day = Day::from_date(1, 1, 1).unwrap();
        let mut n = 1;
        while let Some(next) = day.plus_days(1) {
            let (y, m, d) = next.date();
            assert_eq!(Day::from_date(y, m, d), Some(next));
            assert!(next.date() > day.date());
            day = next;
            n += 1;
        }
        assert_eq!((day.iso().as_str(), n), ("9999-12-31", 3_652_059));
    }

    #[test]
    fn known_days() {
        assert_eq!(Day::from_iso("1970-01-01").unwrap().number(), 0);
        assert_eq!(Day::from_iso("2026-12-31").unwrap().words(), "31 Dec 2026");
        assert_eq!(Day::from_iso("2027-02-29"), None);
        assert_eq!(
            Day::from_iso("2028-02-29")
                .unwrap()
                .plus_months(12)
                .unwrap()
                .iso(),
            "2029-02-28"
        );
        assert!(Day::from_iso("2027-01-02").unwrap().is_weekend());
        assert!(!Day::from_iso("2027-01-04").unwrap().is_weekend());
    }
}
