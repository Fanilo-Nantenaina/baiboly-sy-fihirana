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
