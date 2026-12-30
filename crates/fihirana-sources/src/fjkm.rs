//! Périkopa que la FJKM publie au fil des mois sur ses sites.

mod feasts;
mod misprints;
pub mod theme;
pub mod title;

use crate::html::{between, text};
use crate::references::{Numbering, Reader};
use fihirana_core::calendar::Date;
use fihirana_core::lectionary::{DatedDay, NamedReading, Reading};
use fihirana_core::punctuation::french;
use fihirana_core::text::fold;
use title::Title;

/// La paroisse de Brest publie le mois entier d’avance ; le site de l’Église, lu ensuite, prévaut.
const SITES: [&str; 2] = [
    "https://fjkmbrest.fr/perikopa/page/",
    "https://www.fjkm.mg/perikopa/page/",
];

/// Une année tient en sept pages environ.
const PAGES_READ: u32 = 12;

/// Au-delà, l’année est une faute de frappe.
const FARTHEST: i64 = 400;

const MONTHS: [&str; 12] = [
    "janoary",
    "febroary",
    "martsa",
    "aprily",
    "mey",
    "jona",
    "jolay",
    "aogositra",
    "septambra",
    "oktobra",
    "novambra",
    "desambra",
];

/// « Alahady, faha 29 Novambra 2026 »
fn date(written: &str) -> Option<Date> {
    let folded = fold(written);
    let mut words = folded.split(' ').rev();
    let year = words.next()?.parse().ok()?;
    let month = words.next()?;
    let month = MONTHS.iter().position(|name| *name == month)? as u32 + 1;
    let day = words.next()?.parse().ok()?;
    Some(Date::new(year, month, day))
}

fn theme(article: &str) -> Option<String> {
    let block = between(article, "perikopa-themes", "</div>")?;
    let theme = text(block.split_once('>')?.1);
    let theme = theme.rsplit_once('–').map_or(theme.as_str(), |(t, _)| t);
    Some(french(&theme::read(theme.trim()))).filter(|t| !t.is_empty())
}

fn reading(date: Date, published: &str, reader: &Reader<'_>) -> Option<NamedReading> {
    let published = misprints::corrected(date, published);
    let reference = reader.tidy(published, Numbering::Malagasy)?.reference;
    Some(NamedReading {
        kind: reader.testament(&reference)?.into(),
        reading: Reading {
            reference,
            ..Default::default()
        },
        ..Default::default()
    })
}

/// Où, et quoi.
type Unread = (String, String);

/// Un article, ou ce qui empêche de le comprendre.
fn day(article: &str, reader: &Reader<'_>, unread: &mut Vec<Unread>) -> Option<DatedDay> {
    let title = between(article, "<h2", "</h2>").and_then(|h2| between(h2, ">", "</a>"));
    let title = text(title.unwrap_or_default());
    let written = between(article, "fa-calendar-alt\"></i>", "</span>");
    let written = text(written.unwrap_or_default());
    let Some(date) = date(&written) else {
        unread.push((title, format!("date « {written} »")));
        return None;
    };
    let Title { day, name, cause } = title::read(&title);
    let date = feasts::dated(&name, date, day);
    let mut readings = Vec::new();
    let references = text(between(article, "<p>", "</p>").unwrap_or_default());
    for reference in references.split('|').filter(|r| !r.trim().is_empty()) {
        match reading(date, reference, reader) {
            Some(reading) => readings.push(reading),
            None => unread.push((written.clone(), format!("lecture « {} »", reference.trim()))),
        }
    }
    let misdated = day.is_some_and(|day| day != date.day)
        || (name.starts_with("Alahad") && date.weekday() != 0);
    if misdated {
        unread.push((written, format!("titre « {title} »")));
    }
    (!readings.is_empty() && !misdated).then(|| DatedDay {
        date,
        name: french(&name),
        cause: cause.as_deref().map(french),
        theme: theme(article),
        readings,
    })
}

#[derive(Default)]
pub struct Page {
    pub days: Vec<DatedDay>,
    /// Ce que l’on n’a pas compris.
    pub unread: Vec<Unread>,
}

pub fn read(page: &str, reader: &Reader<'_>) -> Page {
    let mut unread = Vec::new();
    let days = page
        .split("<article")
        .skip(1)
        .filter_map(|article| day(article, reader, &mut unread))
        .collect();
    Page { days, unread }
}

/// Lit les pages, de la plus récente à la plus ancienne, jusqu’aux jours déjà passés.
fn since<E>(
    site: &str,
    reader: &Reader<'_>,
    today: Date,
    page: &mut impl FnMut(&str) -> Result<String, E>,
) -> Result<Vec<DatedDay>, E> {
    let mut found = Vec::new();
    for number in 1..=PAGES_READ {
        let read = read(&page(&format!("{site}{number}/"))?, reader).days;
        let reached_the_past = read.iter().any(|day| day.date < today) || read.is_empty();
        found.extend(read);
        if reached_the_past {
            break;
        }
    }
    Ok(found)
}

/// Un site muet n’empêche pas de lire l’autre.
pub fn published<E>(
    reader: &Reader<'_>,
    today: Date,
    mut page: impl FnMut(&str) -> Result<String, E>,
) -> Result<Vec<DatedDay>, E> {
    let mut found = Vec::new();
    let mut failure = None;
    for site in SITES {
        match since(site, reader, today, &mut page) {
            Ok(days) => {
                let near = |day: &DatedDay| (day.date.days() - today.days()).abs() <= FARTHEST;
                found.extend(days.into_iter().filter(near));
            }
            Err(error) => failure = Some(error),
        }
    }
    match failure {
        Some(error) if found.is_empty() => Err(error),
        _ => Ok(found),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::references::tests::books;

    const ARTICLE: &str = r##"<article class="post"><h2 class="x"> <a href="#">13 | Advento III – Sampana Sekoly Alahady</a></h2>
        <div class="perikopa-themes mb-2"><span >IAINO NY FIADANAN&#039;NY TOMPO – Desambra 2026</span></div> <p>
        Malakia 3. 19-24 | Lioka13.22-30 | Filipiana 4. 4-7 </p>
        <span><i class="far fa-calendar-alt"></i> Alahady, faha 13 Desambra 2026 </span></article>"##;

    #[test]
    fn reads_a_published_day() {
        let books = books();
        let Page { mut days, unread } = read(ARTICLE, &Reader::new(&books));
        assert!(unread.is_empty());
        let day = days.remove(0);
        assert_eq!(day.date, Date::new(2026, 12, 13));
        assert_eq!(day.name, "Alahady III amin’ny Advento");
        assert_eq!(day.cause.as_deref(), Some("Sampana Sekoly Alahady"));
        assert_eq!(day.theme.as_deref(), Some("Iaino ny fiadanan’ny Tompo"));
        let kinds: Vec<_> = day.readings.iter().map(|r| r.kind.as_str()).collect();
        assert_eq!(kinds, ["Testamenta Taloha", "Filazantsara", "Epistily"]);
        assert_eq!(day.readings[1].reading.reference, "Lio. 13:22-30");
    }

    #[test]
    fn a_title_that_contradicts_its_date_is_left_out() {
        let books = books();
        let reader = Reader::new(&books);
        for (from, to) in [("13 |", "06 |"), ("13", "14")] {
            let page = read(&ARTICLE.replace(from, to), &reader);
            assert_eq!((page.days.len(), page.unread.len()), (0, 1));
        }
    }

    #[test]
    fn what_is_not_understood_is_told() {
        let books = books();
        let reader = Reader::new(&books);
        let page = read(&ARTICLE.replace("Malakia 3.", "Malakia 13."), &reader);
        assert_eq!(page.days[0].readings.len(), 2);
        assert_eq!(
            page.unread,
            [(
                "Alahady, faha 13 Desambra 2026".into(),
                "lecture « Malakia 13. 19-24 »".into()
            )]
        );
        let page = read(&ARTICLE.replace("faha 13 Desambra 2026", "13/12"), &reader);
        assert_eq!((page.days.len(), page.unread.len()), (0, 1));
    }

    #[test]
    fn a_year_too_far_is_left_out() {
        let books = books();
        let read = published::<()>(&Reader::new(&books), Date::new(2025, 1, 1), |_| {
            Ok(ARTICLE.into())
        });
        assert_eq!(read, Ok(vec![]));
    }

    #[test]
    fn stops_once_the_past_is_reached() {
        let books = books();
        let mut asked = 0;
        let read = published::<()>(&Reader::new(&books), Date::new(2026, 12, 14), |_| {
            asked += 1;
            Ok(ARTICLE.into())
        });
        assert_eq!((read.unwrap().len(), asked), (2, 2));
    }

    #[test]
    fn one_silent_site_is_enough_to_go_on() {
        let books = books();
        let reader = Reader::new(&books);
        let today = Date::new(2026, 12, 14);
        let answers = |silent: &str| {
            published(&reader, today, |address| {
                if address.contains(silent) {
                    Err("muet")
                } else {
                    Ok(ARTICLE.into())
                }
            })
        };
        assert_eq!(answers("brest").unwrap().len(), 1);
        assert_eq!(answers("fjkm"), Err("muet"));
    }
}
