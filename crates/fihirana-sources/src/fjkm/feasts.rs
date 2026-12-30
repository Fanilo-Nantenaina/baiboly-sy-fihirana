//! La page de l’Église se trompe parfois de mois : une fête liée à Pâques se date d’elle-même.

use fihirana_core::calendar::easter;
use fihirana_core::lectionary::DatedDay;

const FROM_EASTER: [(&str, i64); 4] = [
    ("Alakamisy Masina", -3),
    ("Zoma Masina", -2),
    ("Paska", 0),
    ("Andro Niakarana", 39),
];

pub fn corrected(day: DatedDay) -> DatedDay {
    let feast = FROM_EASTER.iter().find(|(name, _)| *name == day.name);
    let date = feast.map_or(day.date, |(_, days)| easter(day.date.year).plus(*days));
    DatedDay { date, ..day }
}

#[cfg(test)]
mod tests {
    use super::*;
    use fihirana_core::calendar::Date;

    #[test]
    fn ascension_is_always_forty_days_after_easter() {
        let day = |name: &str, month, day| DatedDay {
            date: Date::new(2018, month, day),
            name: name.into(),
            cause: None,
            theme: None,
            readings: vec![],
        };
        assert_eq!(
            corrected(day("Andro Niakarana", 4, 10)).date,
            Date::new(2018, 5, 10)
        );
        assert_eq!(corrected(day("Paska", 5, 1)).date, Date::new(2018, 4, 1));
        assert_eq!(corrected(day("Alahady", 5, 6)).date, Date::new(2018, 5, 6));
    }
}
