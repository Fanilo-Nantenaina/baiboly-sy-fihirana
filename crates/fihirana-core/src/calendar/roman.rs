//! Dimanches et fêtes du calendrier romain, tel que l’Église catholique le suit à Madagascar.

use super::{Celebration, Date, advent, easter, liturgical_year, roman as numeral};

pub const YEARS: [char; 3] = ['A', 'B', 'C'];

/// Rang de l’année A, B ou C qui commence à l’Avent de `liturgical_year`.
pub fn year(liturgical_year: i32) -> usize {
    liturgical_year.rem_euclid(3) as usize
}

/// Fêtes à date fixe ; celles du second groupe ne se fêtent ici que si elles tombent un dimanche.
fn fixed(date: Date) -> Option<&'static str> {
    let name = match (date.month, date.day) {
        (12, 8) => "Maria tsy azon-keloka tamin’ny fototra",
        (12, 25) => "Noely, Fahaterahan’ny Tompo",
        (1, 1) => "Maria Renin’Andriamanitra",
        (3, 19) => "Masindahy Josefa, vadin’i Maria",
        (3, 25) => "Nanambarana tamin’i Maria",
        (6, 24) => "Nahaterahan’i Masindahy Joany Batista",
        (6, 29) => "Masindahy Piera sy Paoly",
        (8, 15) => "Nampiakarana an’i Maria ho any an-danitra",
        (11, 1) => "Olomasina rehetra",
        (11, 2) => "Fahatsiarovana ny maty",
        _ if date.weekday() != 0 => return None,
        (2, 2) => "Nanolorana ny Tompo",
        (8, 6) => "Niovan’ny Tompo tarehy",
        (9, 14) => "Fanandratana ny Hazo Fijaliana",
        (11, 9) => "Fitokanana ny Bazilikan’i Latran",
        _ => return None,
    };
    Some(name)
}

/// Dimanches et jours qu’aucune fête à date fixe ne remplace.
fn privileged(date: Date) -> Option<String> {
    let start = liturgical_year(date);
    let today = date.days();
    let offset = today - easter(start + 1).days();
    let named = match offset {
        -46 => "Alarobian’ny lavenona",
        -7 => "Alahadin’ny sampankazo",
        -3 => "Alakamisy masina",
        -2 => "Zoma masina",
        -1 => "Asabotsy masina",
        0 => "Alahadin’ny Paka",
        1 => "Alatsinainin’ny Paka",
        39 => "Niakaran’ny Tompo",
        49 => "Pentekôsta",
        56 => "Trinité Masina",
        63 => "Vatana sy Ran’i Kristy",
        68 => "Fo Masin’i Jesoa",
        _ => "",
    };
    if !named.is_empty() {
        return Some(named.into());
    }
    if date.weekday() != 0 {
        return None;
    }
    let from_advent = today - advent(start).days();
    match offset {
        _ if from_advent < 28 => Some(format!(
            "Alahady {} amin’ny Fiaviana",
            numeral(from_advent / 7 + 1)
        )),
        -42..-7 => Some(format!(
            "Alahady {} amin’ny Karemy",
            numeral((offset + 42) / 7 + 1)
        )),
        1..49 => Some(format!("Alahady {} amin’ny Paka", numeral(offset / 7 + 1))),
        _ => None,
    }
}

fn christmas_time(date: Date) -> Option<String> {
    let epiphany = Date::new(liturgical_year(date) + 1, 1, 2).sunday_on_or_after();
    let after = date.days() - epiphany.days();
    let baptism = if epiphany.day >= 7 { 1 } else { 7 };
    let name = match after {
        0 => "Epifania",
        _ if after == baptism => "Batemin’ny Tompo",
        _ if date.month == 12 && date.day > 25 && date.weekday() == 0 => "Fianakaviana Masina",
        _ if (date.month, date.day) == (12, 30) && date.weekday() == 5 => "Fianakaviana Masina",
        _ => return None,
    };
    Some(name.into())
}

/// Avant le carême on compte depuis le Baptême, après la Pentecôte à rebours depuis l’Avent.
fn ordinary(date: Date) -> Option<String> {
    if date.weekday() != 0 {
        return None;
    }
    let start = liturgical_year(date);
    let lent = easter(start + 1).days() - 46;
    let week = if date.days() < lent {
        let epiphany = Date::new(start + 1, 1, 2).sunday_on_or_after().days();
        let baptism = if Date::from_days(epiphany).day >= 7 {
            epiphany
        } else {
            epiphany + 7
        };
        (date.days() - baptism) / 7 + 1
    } else {
        35 - (advent(start + 1).days() - date.days()) / 7
    };
    Some(match week {
        34 => "Kristy Mpanjakan’izao rehetra izao".into(),
        _ => format!("Alahady {} mandavan-taona", numeral(week)),
    })
}

/// Saint Joseph, l’Annonciation et l’Immaculée quittent un dimanche privilégié ou la semaine sainte.
fn moved(date: Date) -> Option<&'static str> {
    let from_easter = date.days() - easter(date.year).days();
    let was_kept_out = |m, d| {
        let feast = Date::new(date.year, m, d);
        privileged(feast).is_some().then_some(feast)
    };
    let in_holy_week = |feast: Date| (-7..8).contains(&(feast.days() - easter(date.year).days()));
    for (month, day) in [(3, 25), (12, 8)] {
        let feast = Date::new(date.year, month, day);
        if month == 3 && in_holy_week(feast) {
            if from_easter == 8 {
                return fixed(feast);
            }
        } else if was_kept_out(month, day).is_some_and(|feast| feast.plus(1) == date) {
            return fixed(feast);
        }
    }
    let joseph = Date::new(date.year, 3, 19);
    if in_holy_week(joseph) {
        return (from_easter == -8).then(|| fixed(joseph)).flatten();
    }
    (joseph.weekday() == 0 && joseph.plus(1) == date)
        .then(|| fixed(joseph))
        .flatten()
}

fn kept(date: Date) -> Option<&'static str> {
    let from_easter = date.days() - easter(date.year).days();
    if (-7..8).contains(&from_easter) {
        return None;
    }
    fixed(date)
}

pub fn celebration(date: Date) -> Option<Celebration> {
    let name = privileged(date)
        .or_else(|| moved(date).map(str::to_owned))
        .or_else(|| kept(date).map(str::to_owned))
        .or_else(|| christmas_time(date))
        .or_else(|| ordinary(date))?;
    Some(Celebration {
        date,
        name,
        liturgical_year: liturgical_year(date),
    })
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
    fn the_years_follow_each_other() {
        assert_eq!([2025, 2026, 2027].map(|y| YEARS[year(y)]), ['A', 'B', 'C']);
    }

    #[test]
    fn known_days() {
        for ((y, m, d), expected) in [
            ((2024, 2, 14), "Alarobian’ny lavenona"),
            ((2024, 2, 18), "Alahady I amin’ny Karemy"),
            ((2024, 3, 24), "Alahadin’ny sampankazo"),
            ((2024, 3, 31), "Alahadin’ny Paka"),
            ((2024, 4, 7), "Alahady II amin’ny Paka"),
            ((2024, 5, 19), "Pentekôsta"),
            ((2024, 6, 2), "Vatana sy Ran’i Kristy"),
            ((2024, 6, 9), "Alahady X mandavan-taona"),
            ((2024, 11, 24), "Kristy Mpanjakan’izao rehetra izao"),
            ((2024, 12, 1), "Alahady I amin’ny Fiaviana"),
            ((2024, 12, 29), "Fianakaviana Masina"),
            ((2025, 1, 5), "Epifania"),
            ((2025, 1, 12), "Batemin’ny Tompo"),
            ((2025, 1, 19), "Alahady II mandavan-taona"),
            ((2025, 2, 2), "Nanolorana ny Tompo"),
            ((2025, 6, 29), "Masindahy Piera sy Paoly"),
            ((2025, 8, 10), "Alahady XIX mandavan-taona"),
            ((2025, 11, 2), "Fahatsiarovana ny maty"),
            ((2025, 11, 9), "Fitokanana ny Bazilikan’i Latran"),
            ((2022, 12, 30), "Fianakaviana Masina"),
            ((2023, 1, 8), "Epifania"),
            ((2023, 1, 9), "Batemin’ny Tompo"),
            ((2023, 1, 15), "Alahady II mandavan-taona"),
        ] {
            assert_eq!(name(y, m, d), expected, "{y}-{m}-{d}");
        }
    }

    #[test]
    fn feasts_leave_the_days_that_outrank_them() {
        for ((y, m, d), expected) in [
            // Annonciation : semaine sainte, dimanche de Pâques, dimanche de carême.
            ((2024, 4, 8), "Nanambarana tamin’i Maria"),
            ((2035, 4, 2), "Nanambarana tamin’i Maria"),
            ((2029, 4, 9), "Nanambarana tamin’i Maria"),
            ((2029, 3, 25), "Alahadin’ny sampankazo"),
            ((2012, 3, 26), "Nanambarana tamin’i Maria"),
            // Saint Joseph : dimanche de carême, semaine sainte.
            ((2023, 3, 20), "Masindahy Josefa, vadin’i Maria"),
            ((2008, 3, 15), "Masindahy Josefa, vadin’i Maria"),
            // Immaculée Conception : dimanche de l’Avent.
            ((2024, 12, 8), "Alahady II amin’ny Fiaviana"),
            ((2024, 12, 9), "Maria tsy azon-keloka tamin’ny fototra"),
        ] {
            assert_eq!(name(y, m, d), expected, "{y}-{m}-{d}");
        }
    }

    #[test]
    fn every_sunday_has_a_name() {
        let first = advent(2020);
        let unnamed: Vec<Date> = (0..52 * 60)
            .map(|week| first.plus(week * 7))
            .filter(|sunday| celebration(*sunday).is_none())
            .collect();
        assert_eq!(unnamed, []);
    }
}
