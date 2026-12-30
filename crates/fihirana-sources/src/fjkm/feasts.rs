//! La page de l’Église se trompe parfois de mois : une fête liée à Pâques ou à l’Avent se date
//! d’elle-même.

use fihirana_core::calendar::{Date, advent, easter};

const FROM_EASTER: [(&str, i64); 12] = [
    ("Alahady I amin’ny Karemy", -42),
    ("Alahady II amin’ny Karemy", -35),
    ("Alahady III amin’ny Karemy", -28),
    ("Alahady IV amin’ny Karemy", -21),
    ("Alahady V amin’ny Karemy", -14),
    ("Alahadin’ny Sampandrofia", -7),
    ("Alakamisy Masina", -3),
    ("Zoma Masina", -2),
    ("Paska", 0),
    ("Andro Niakarana", 39),
    ("Pentekosta", 49),
    ("Alahadin’ny Trinite", 56),
];
const FROM_ADVENT: [(&str, i64); 4] = [
    ("Alahady I amin’ny Advento", 0),
    ("Alahady II amin’ny Advento", 7),
    ("Alahady III amin’ny Advento", 14),
    ("Alahady IV amin’ny Advento", 21),
];

fn own_date(name: &str, year: i32) -> Option<Date> {
    let after = |start: Date, feasts: &[(&str, i64)]| {
        let (_, days) = feasts.iter().find(|(known, _)| *known == name)?;
        Some(start.plus(*days))
    };
    after(easter(year), &FROM_EASTER).or_else(|| after(advent(year), &FROM_ADVENT))
}

/// `day` est le quantième écrit dans le titre, qui tranche en cas de désaccord.
pub fn dated(name: &str, published: Date, day: Option<u32>) -> Date {
    own_date(name, published.year)
        .filter(|own| day.is_none_or(|day| day == own.day))
        .unwrap_or(published)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_feast_knows_its_own_date() {
        for (name, (year, month, day), written, own) in [
            ("Andro Niakarana", (2018, 4, 10), None, (2018, 5, 10)),
            ("Paska", (2018, 5, 1), None, (2018, 4, 1)),
            (
                "Alahady V amin’ny Karemy",
                (2025, 4, 27),
                Some(6),
                (2025, 4, 6),
            ),
            (
                "Alahady I amin’ny Advento",
                (2023, 11, 3),
                Some(3),
                (2023, 12, 3),
            ),
            (
                "Alahady I amin’ny Karemy",
                (2026, 3, 1),
                Some(1),
                (2026, 3, 1),
            ),
            ("Alahady", (2018, 5, 6), None, (2018, 5, 6)),
        ] {
            let published = Date::new(year, month, day);
            let (year, month, day) = own;
            let found = dated(name, published, written);
            assert_eq!(found, Date::new(year, month, day), "{name}");
        }
    }
}
