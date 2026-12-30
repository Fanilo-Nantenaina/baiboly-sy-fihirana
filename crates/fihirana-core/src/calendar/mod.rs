pub mod roman;

use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
#[serde(try_from = "Written")]
pub struct Date {
    pub year: i32,
    pub month: u32,
    pub day: u32,
}

#[derive(Deserialize)]
struct Written {
    year: i32,
    month: u32,
    day: u32,
}

impl TryFrom<Written> for Date {
    type Error = String;

    fn try_from(Written { year, month, day }: Written) -> Result<Self, String> {
        let date = Self::new(year, month, day);
        let exists = (1..=9999).contains(&year) && Self::from_days(date.days()) == date;
        exists
            .then_some(date)
            .ok_or_else(|| format!("date impossible : {year}-{month}-{day}"))
    }
}

impl Date {
    pub fn new(year: i32, month: u32, day: u32) -> Self {
        Self { year, month, day }
    }

    pub fn days(self) -> i64 {
        let y = i64::from(self.year) - i64::from(self.month <= 2);
        let era = y.div_euclid(400);
        let yoe = y - era * 400;
        let m = i64::from(self.month);
        let doy = (153 * (if m > 2 { m - 3 } else { m + 9 }) + 2) / 5 + i64::from(self.day) - 1;
        let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
        era * 146_097 + doe - 719_468
    }

    pub fn from_days(z: i64) -> Self {
        let z = z + 719_468;
        let era = z.div_euclid(146_097);
        let doe = z - era * 146_097;
        let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
        let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
        let mp = (5 * doy + 2) / 153;
        let day = (doy - (153 * mp + 2) / 5 + 1) as u32;
        let month = if mp < 10 { mp + 3 } else { mp - 9 } as u32;
        let year = (yoe + era * 400 + i64::from(month <= 2)) as i32;
        Self { year, month, day }
    }

    pub fn plus(self, days: i64) -> Self {
        Self::from_days(self.days() + days)
    }

    pub fn weekday(self) -> i64 {
        (self.days() + 4).rem_euclid(7)
    }

    fn sunday_on_or_after(self) -> Self {
        self.plus((7 - self.weekday()) % 7)
    }
}

pub fn easter(year: i32) -> Date {
    let a = year % 19;
    let b = year / 100;
    let c = year % 100;
    let d = b / 4;
    let e = b % 4;
    let f = (b + 8) / 25;
    let g = (b - f + 1) / 3;
    let h = (19 * a + b - d - g + 15) % 30;
    let i = c / 4;
    let k = c % 4;
    let l = (32 + 2 * e + 2 * i - h - k) % 7;
    let m = (a + 11 * h + 22 * l) / 451;
    let month = (h + l - 7 * m + 114) / 31;
    let day = (h + l - 7 * m + 114) % 31 + 1;
    Date::new(year, month as u32, day as u32)
}

pub fn advent(year: i32) -> Date {
    Date::new(year, 11, 27).sunday_on_or_after()
}

pub(crate) fn roman(n: i64) -> String {
    const R: [(i64, &str); 5] = [(10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I")];
    let mut n = n;
    let mut s = String::new();
    for (v, r) in R.iter() {
        while n >= *v {
            s.push_str(r);
            n -= v;
        }
    }
    s
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct Celebration {
    pub date: Date,
    pub name: String,
    pub liturgical_year: i32,
}

pub fn liturgical_year(date: Date) -> i32 {
    if date >= advent(date.year) {
        date.year
    } else {
        date.year - 1
    }
}

fn fixed(date: Date) -> Option<String> {
    let name = match (date.month, date.day) {
        (12, 25) => "Andro Noely I",
        (12, 26) => "Andro Noely II",
        (1, 1) => "Taom-baovao",
        (1, 6) => "Epifania",
        (11, 1) => "Fetin’ny Filazantsara (1 Novambra)",
        _ => return None,
    };
    Some(name.to_owned())
}

fn movable(date: Date) -> Option<String> {
    let year = liturgical_year(date);
    let easter = easter(year + 1).days();
    let offset = date.days() - easter;
    let named = match offset {
        -7 => Some("Alahadin’ny Sampan-drofia".to_owned()),
        -3 => Some("Alakamisy Masina".to_owned()),
        -2 => Some("Zoma Masina".to_owned()),
        0 => Some("Andro Paska I".to_owned()),
        1 => Some("Andro Paska II".to_owned()),
        39 => Some("Andro Niakarana".to_owned()),
        49 => Some("Andro Pentekosta I".to_owned()),
        50 => Some("Andro Pentekosta II".to_owned()),
        56 => Some("Alahadin’ny Trinite".to_owned()),
        _ => None,
    };
    if named.is_some() || date.weekday() != 0 {
        return named;
    }
    let advent_start = advent(year).days();
    let next_advent = advent(year + 1).days();
    let today = date.days();
    if (advent_start..advent_start + 28).contains(&today) {
        return Some(format!(
            "Alahady {} amin’ny Advento",
            roman((today - advent_start) / 7 + 1)
        ));
    }
    if (-63..-7).contains(&offset) {
        return Some(format!("Alahady {} alohan’ny Paska", roman(-offset / 7)));
    }
    if (7..49).contains(&offset) {
        return Some(format!("Alahady {} manaraka ny Paska", roman(offset / 7)));
    }
    if (57..next_advent - easter).contains(&offset) {
        /* Le 1er novembre a sa propre fête : quand il est un dimanche, celle-ci vient huit jours après. */
        let remembrance = Date::new(year + 1, 11, 2).sunday_on_or_after();
        if date == remembrance {
            return Some("Alahady fahatsiarovana ny olo-masina".to_owned());
        }
        return Some(format!(
            "Alahady {} manaraka ny Trinite",
            roman(((offset - 56) / 7).min(27))
        ));
    }
    let epiphany = Date::new(year + 1, 1, 6).days();
    if today > epiphany && offset < -63 {
        return Some(format!(
            "Alahady {} manaraka ny Epifania",
            roman(((today - epiphany - 1) / 7 + 1).min(6))
        ));
    }
    if (Date::new(year, 12, 27).days()..=Date::new(year, 12, 31).days()).contains(&today) {
        return Some("Alahady manaraka ny Noely".to_owned());
    }
    if (Date::new(year + 1, 1, 2).days()..epiphany).contains(&today) {
        return Some("Alahadin’ny Epifania".to_owned());
    }
    None
}

pub fn celebration(date: Date) -> Option<Celebration> {
    let name = fixed(date).or_else(|| movable(date))?;
    Some(Celebration {
        date,
        name,
        liturgical_year: liturgical_year(date),
    })
}

pub fn next(from: Date) -> Celebration {
    (0..8)
        .find_map(|d| celebration(from.plus(d)))
        .expect("un dimanche par semaine")
}

pub fn previous(from: Date) -> Celebration {
    (0..8)
        .find_map(|d| celebration(from.plus(-d)))
        .expect("un dimanche par semaine")
}

pub fn series(liturgical_year: i32, reference_year: i32, reference_series: u8) -> u8 {
    let shift = i64::from(liturgical_year) - i64::from(reference_year);
    ((i64::from(reference_series) - 1 + shift).rem_euclid(3) + 1) as u8
}

#[cfg(test)]
mod tests {
    use super::*;

    fn name(y: i32, m: u32, d: u32) -> String {
        celebration(Date::new(y, m, d))
            .map(|c| c.name)
            .unwrap_or_default()
    }

    #[test]
    fn date_arithmetic() {
        let d = Date::new(2026, 12, 18);
        assert_eq!(Date::from_days(d.days()), d);
        assert_eq!(d.weekday(), 5);
        assert_eq!(Date::new(2027, 2, 28).plus(1), Date::new(2027, 3, 1));
    }

    #[test]
    fn easter_dates() {
        assert_eq!(easter(2025), Date::new(2025, 4, 20));
        assert_eq!(easter(2026), Date::new(2026, 4, 5));
        assert_eq!(easter(2027), Date::new(2027, 3, 28));
    }

    #[test]
    fn church_year_2026_2027() {
        assert_eq!(name(2026, 11, 29), "Alahady I amin’ny Advento");
        assert_eq!(name(2026, 12, 20), "Alahady IV amin’ny Advento");
        assert_eq!(name(2026, 12, 25), "Andro Noely I");
        assert_eq!(name(2026, 12, 27), "Alahady manaraka ny Noely");
        assert_eq!(name(2027, 1, 3), "Alahadin’ny Epifania");
        assert_eq!(name(2027, 1, 6), "Epifania");
        assert_eq!(name(2027, 1, 10), "Alahady I manaraka ny Epifania");
        assert_eq!(name(2027, 1, 24), "Alahady IX alohan’ny Paska");
        assert_eq!(name(2027, 3, 21), "Alahadin’ny Sampan-drofia");
        assert_eq!(name(2027, 3, 28), "Andro Paska I");
        assert_eq!(name(2027, 4, 4), "Alahady I manaraka ny Paska");
        assert_eq!(name(2027, 5, 6), "Andro Niakarana");
        assert_eq!(name(2027, 5, 16), "Andro Pentekosta I");
        assert_eq!(name(2027, 5, 23), "Alahadin’ny Trinite");
        assert_eq!(name(2027, 5, 30), "Alahady I manaraka ny Trinite");
        assert_eq!(name(2027, 11, 7), "Alahady fahatsiarovana ny olo-masina");
        assert_eq!(name(2027, 11, 21), "Alahady XXVI manaraka ny Trinite");
    }

    #[test]
    fn walking_day_by_day_misses_no_celebration() {
        let names: Vec<String> = std::iter::successors(Some(next(Date::new(2026, 12, 21))), |c| {
            Some(next(c.date.plus(1)))
        })
        .take(4)
        .map(|c| c.name)
        .collect();
        assert_eq!(
            names,
            [
                "Andro Noely I",
                "Andro Noely II",
                "Alahady manaraka ny Noely",
                "Taom-baovao"
            ]
        );
        assert_eq!(
            previous(Date::new(2026, 12, 24)).name,
            "Alahady IV amin’ny Advento"
        );
    }

    #[test]
    fn every_sunday_has_a_name() {
        let first = advent(2026);
        let unnamed: Vec<Date> = (0..52 * 60)
            .map(|week| first.plus(week * 7))
            .filter(|sunday| celebration(*sunday).is_none())
            .collect();
        assert_eq!(unnamed, []);
    }

    #[test]
    fn next_and_series() {
        assert_eq!(
            next(Date::new(2026, 12, 18)).name,
            "Alahady IV amin’ny Advento"
        );
        assert_eq!(series(2026, 2026, 2), 2);
        assert_eq!(series(2027, 2026, 3), 1);
        assert_eq!(series(2024, 2026, 1), 2);
        assert_eq!(series(2026, 2026, 0), 3);
    }

    /// Pâques au plus tôt et au plus tard, Noël un dimanche, 27 dimanches après la Trinité.
    #[test]
    fn church_years_at_their_limits() {
        for ((y, m, d), expected) in [
            ((2008, 3, 23), "Andro Paska I"),
            ((2008, 1, 13), "Alahady I manaraka ny Epifania"),
            ((2008, 1, 20), "Alahady IX alohan’ny Paska"),
            ((2008, 11, 23), "Alahady XXVII manaraka ny Trinite"),
            ((2038, 4, 25), "Andro Paska I"),
            ((2038, 2, 14), "Alahady VI manaraka ny Epifania"),
            ((2038, 2, 21), "Alahady IX alohan’ny Paska"),
            ((2038, 6, 20), "Alahadin’ny Trinite"),
            ((2022, 11, 27), "Alahady I amin’ny Advento"),
            ((2022, 12, 25), "Andro Noely I"),
            ((2023, 1, 1), "Taom-baovao"),
            ((2023, 1, 8), "Alahady I manaraka ny Epifania"),
            ((2024, 1, 7), "Alahady I manaraka ny Epifania"),
            ((2024, 11, 3), "Alahady fahatsiarovana ny olo-masina"),
            ((2026, 11, 1), "Fetin’ny Filazantsara (1 Novambra)"),
            ((2026, 11, 8), "Alahady fahatsiarovana ny olo-masina"),
            ((2026, 11, 15), "Alahady XXIV manaraka ny Trinite"),
            ((2037, 11, 8), "Alahady fahatsiarovana ny olo-masina"),
        ] {
            assert_eq!(name(y, m, d), expected, "{y}-{m}-{d}");
        }
    }
}
