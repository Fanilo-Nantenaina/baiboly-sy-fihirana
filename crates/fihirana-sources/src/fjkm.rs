//! Périkopa que la FJKM publie au fil des mois sur ses sites.

use crate::html::{between, text};
use crate::references::{Numbering, Reader};
use fihirana_core::calendar::Date;
use fihirana_core::lectionary::{DatedDay, NamedReading, Reading};
use fihirana_core::text::fold;
use regex_lite::Regex;
use std::sync::LazyLock;

/// La paroisse de Brest publie le mois entier d’avance ; le site de l’Église, lu ensuite, prévaut.
const SITES: [&str; 2] = [
    "https://fjkmbrest.fr/perikopa/page/",
    "https://www.fjkm.mg/perikopa/page/",
];

/// Une année tient en sept pages environ.
const PAGES_READ: u32 = 12;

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

static DAY_NUMBER: LazyLock<Regex> = LazyLock::new(|| regex(r"^(?:[^|]*\d[^|]*\||\d+\s*\.?)\s*"));
static NUMBERED: LazyLock<Regex> = LazyLock::new(|| {
    regex(
        r"(?i)^ala(?:hady)?\W*(?:faha\s*)?([IVXl]*)\W*(?:ma\w*\W+)?(?:man\W*)?(?:ny\s+)?(trinite|epifania|paska|krismasy)\b\W*(.*)$",
    )
});
static SEASON: LazyLock<Regex> =
    LazyLock::new(|| regex(r"(?i)^(advento|karemy)\W*([IVXl]+)\b\W*(.*)$"));
static FEAST: LazyLock<Regex> = LazyLock::new(|| regex(r"^(.*?)\s*(?:\s[–/-]|[–/-]\s)\s*(.*)$"));

fn regex(pattern: &str) -> Regex {
    Regex::new(pattern).expect("regex valide")
}

fn capitalized(name: &str) -> String {
    let lower = name.to_lowercase();
    let mut letters = lower.chars();
    letters.next().map_or_else(String::new, |first| {
        first.to_uppercase().chain(letters).collect()
    })
}

/// « 25 | Ala. XXI man. Trinite -SAFIF » : le nom du jour, puis ce que l’Église y fête.
fn name(title: &str) -> (String, Option<String>) {
    let title = DAY_NUMBER.replace(title, "");
    let ordinal = |written: &str| written.replace('l', "I");
    let (name, cause) = if let Some(found) = NUMBERED.captures(&title) {
        let season = capitalized(&found[2]);
        let name = match (ordinal(&found[1]).as_str(), season.as_str()) {
            ("", "Epifania") => season,
            ("", "Trinite") if !fold(&title).contains("man") => format!("Alahadin’ny {season}"),
            ("", _) => format!("Alahady manaraka ny {season}"),
            (rank, _) => format!("Alahady {rank} manaraka ny {season}"),
        };
        (name, found[3].to_owned())
    } else if let Some(found) = SEASON.captures(&title) {
        let season = capitalized(&found[1]);
        let rank = ordinal(&found[2]);
        (
            format!("Alahady {rank} amin’ny {season}"),
            found[3].to_owned(),
        )
    } else if let Some(found) = FEAST.captures(&title) {
        (capitalized(&found[1]), found[2].to_owned())
    } else {
        (capitalized(&title), String::new())
    };
    let cause = cause.trim().to_owned();
    (name, (!cause.is_empty()).then_some(cause))
}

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

fn day(article: &str, reader: &Reader<'_>) -> Option<DatedDay> {
    let title = text(between(between(article, "<h2", "</h2>")?, ">", "</a>")?);
    let date = date(&text(between(
        article,
        "fa-calendar-alt\"></i>",
        "</span>",
    )?))?;
    let theme = between(article, "perikopa-themes", "</div>").and_then(|block| {
        let theme = text(block.split_once('>')?.1);
        let theme = theme.rsplit_once('–').map_or(theme.as_str(), |(t, _)| t);
        Some(theme.trim().to_owned()).filter(|t| !t.is_empty())
    });
    let references = text(between(article, "<p>", "</p>")?);
    let readings: Vec<NamedReading> = references
        .split('|')
        .filter_map(|reference| {
            let reference = reader.tidy(reference, Numbering::Malagasy)?.reference;
            Some(NamedReading {
                kind: reader.testament(&reference)?.into(),
                reading: Reading {
                    reference,
                    ..Default::default()
                },
                ..Default::default()
            })
        })
        .collect();
    let (name, cause) = name(&title);
    (!readings.is_empty()).then_some(DatedDay {
        date,
        name,
        cause,
        theme,
        readings,
    })
}

pub fn days(page: &str, reader: &Reader<'_>) -> Vec<DatedDay> {
    page.split("<article")
        .skip(1)
        .filter_map(|article| day(article, reader))
        .collect()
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
        let read = days(&page(&format!("{site}{number}/"))?, reader);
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
            Ok(days) => found.extend(days),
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
        let day = days(ARTICLE, &Reader::new(&books)).remove(0);
        assert_eq!(day.date, Date::new(2026, 12, 13));
        assert_eq!(day.name, "Alahady III amin’ny Advento");
        assert_eq!(day.cause.as_deref(), Some("Sampana Sekoly Alahady"));
        assert_eq!(day.theme.as_deref(), Some("IAINO NY FIADANAN’NY TOMPO"));
        let kinds: Vec<_> = day.readings.iter().map(|r| r.kind.as_str()).collect();
        assert_eq!(kinds, ["Testamenta Taloha", "Filazantsara", "Epistily"]);
        assert_eq!(day.readings[1].reading.reference, "Lio. 13.22-30");
    }

    #[test]
    fn day_names() {
        for (title, expected, cause) in [
            ("22 | Talata Sambatra", "Talata sambatra", None),
            ("25. KRISMASY", "Krismasy", None),
            (
                "Alak. 24 Des | Alakamisy Sambatra",
                "Alakamisy sambatra",
                None,
            ),
            (
                "Ala. 27 Des. | Ala. man. Krismasy – SEFALA",
                "Alahady manaraka ny Krismasy",
                Some("SEFALA"),
            ),
            ("04 Ala. Epifania", "Epifania", None),
            ("15. Ala. Trinite", "Alahadin’ny Trinite", None),
            ("16. Ala.ImanPaska", "Alahady I manaraka ny Paska", None),
            (
                "16. Ala. Ill man. Trinite",
                "Alahady III manaraka ny Trinite",
                None,
            ),
            (
                "05. Alahady faha V manaraka ny Paska",
                "Alahady V manaraka ny Paska",
                None,
            ),
            (
                "29. Ala. man Krismasy – SeFaLa",
                "Alahady manaraka ny Krismasy",
                Some("SeFaLa"),
            ),
            (
                "18 | Ala. II man. Epifania / FFKM",
                "Alahady II manaraka ny Epifania",
                Some("FFKM"),
            ),
            (
                "28. PENTEKOSTA -Alahady FFPM",
                "Pentekosta",
                Some("Alahady FFPM"),
            ),
        ] {
            let (name, found) = name(title);
            assert_eq!(
                (name.as_str(), found.as_deref()),
                (expected, cause),
                "{title}"
            );
        }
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
        let read = |silent: &str| {
            published(&reader, today, |address| {
                if address.contains(silent) {
                    Err("muet")
                } else {
                    Ok(ARTICLE.into())
                }
            })
        };
        assert_eq!(read("brest").unwrap().len(), 1);
        assert_eq!(read("fjkm"), Err("muet"));
    }
}
