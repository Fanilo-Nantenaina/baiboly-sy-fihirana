//! « Mofon’aina », publié chaque matin : son titre, ce qu’il fait lire et chanter, et l’adresse de sa page.

use super::date::date;
use crate::html::{between, text};
use crate::references::{Numbering, Reader};
use fihirana_core::calendar::Date;
use fihirana_core::devotion::Devotion;
use fihirana_core::punctuation::french;
use fihirana_core::shelf::Entry;
use regex_lite::Regex;
use std::sync::LazyLock;

const SITE: &str = "https://www.fjkm.mg/";
const LIST: &str = "https://www.fjkm.mg/fampianarana/ny-teninao-no-fahamarinana/mofonaina/";

/// « Hira 67:1,2 », « Hira: FF47:1 », « HF 48 », « FFPM 790. 1, 2 »
static HYMN: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)^(hira)?\W*(ffpm|ff|hf|antema)?\W*(\d+)(.*)$").expect("regex valide")
});
static STANZAS: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(\d+)(?:\s*[-–]\s*(\d+))?").expect("regex valide"));
/// « Sal. 39-4-11 »
static HYPHENED: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(\d+)-(\d+)-(\d+)").expect("regex valide"));

/// « Sal 24.7-10 / Hira 460/1,2 / Vavaka » : la barre sépare aussi un chant de ses strophes.
fn pieces(line: &str) -> Vec<String> {
    let mut pieces: Vec<String> = Vec::new();
    for piece in line
        .trim_matches(['(', ')'])
        .split(['/', '|'])
        .map(str::trim)
    {
        match pieces.last_mut() {
            Some(last) if piece.starts_with(|c: char| c.is_ascii_digit()) => {
                *last = format!("{last}:{piece}");
            }
            _ => pieces.push(piece.to_owned()),
        }
    }
    pieces
}

fn stanzas(written: &str) -> String {
    let ranges = STANZAS.captures_iter(written).map(|range| {
        let end = range.get(2).map(|end| format!("-{}", end.as_str()));
        format!("{}{}", &range[1], end.unwrap_or_default())
    });
    ranges.collect::<Vec<_>>().join(", ")
}

fn hymn(piece: &str) -> Option<Entry> {
    let parts = HYMN.captures(piece)?;
    let hymnal = parts.get(2).map(|name| name.as_str().to_lowercase());
    let (hymnal, name) = match hymnal.as_deref() {
        Some("ff" | "hf") => ("fanampiny", "Fanampiny"),
        Some("antema") => ("antema", "Antema"),
        Some(_) => ("ffpm", "FFPM"),
        None => parts.get(1).map(|_| ("ffpm", "FFPM"))?,
    };
    let number = &parts[3];
    let stanzas = match stanzas(&parts[4]) {
        sung if sung.is_empty() => sung,
        sung => format!(":{sung}"),
    };
    Some(Entry {
        query: format!("{hymnal} {number}"),
        label: format!("{name} {number}{stanzas}"),
        detail: None,
    })
}

/// Un passage, ou un chapitre entier : « Sal. 100 ».
fn reading(written: &str, reader: &Reader<'_>) -> Option<Entry> {
    let written = HYPHENED.replace(written, "$1:$2-$3");
    let passage = reader.tidy(&written, Numbering::Malagasy);
    let reference = match passage {
        Some(tidy) => tidy.reference,
        None => reader.chapter(&written)?,
    };
    Some(Entry {
        query: reference.clone(),
        label: reference,
        detail: None,
    })
}

fn announced(article: &str, reader: &Reader<'_>) -> Option<Devotion> {
    let title = between(article, "<h2", "</h2>")?;
    let page = between(title, "href=\"", "\"")?;
    let date = text(between(article, "fa-calendar-alt\"></i>", "</span>")?);
    let line = text(between(article, "<strong>", "</strong>").unwrap_or_default());
    let pieces = pieces(&line);
    let (first, others) = pieces.split_first()?;
    let links = reading(first, reader).into_iter();
    page.starts_with(SITE).then_some(Devotion {
        date: self::date(&date)?,
        title: french(&text(between(title, "<a", "</a>")?.split_once('>')?.1)),
        page: page.to_owned(),
        links: links.chain(others.iter().filter_map(|p| hymn(p))).collect(),
    })
}

/// La plus récente à ce jour. Le passage médité n’est écrit que dans sa page.
pub fn latest<E>(
    reader: &Reader<'_>,
    today: Date,
    mut page: impl FnMut(&str) -> Result<String, E>,
) -> Result<Option<Devotion>, E> {
    let list = page(LIST)?;
    let articles = list.split("<article").skip(1);
    let known = articles
        .filter_map(|article| announced(article, reader))
        .filter(|devotion| devotion.date <= today);
    let Some(mut devotion) = known.max_by_key(|devotion| devotion.date) else {
        return Ok(None);
    };
    let article = page(&devotion.page)?;
    let passage = between(&article, "soratra-masina", "</h5>").and_then(|it| it.split_once("<h5>"));
    if let Some(passage) = passage.and_then(|(_, written)| reading(&text(written), reader))
        && !devotion.links.contains(&passage)
    {
        let sung = |link: &Entry| link.query.starts_with(|c: char| c.is_ascii_lowercase());
        let after_the_psalm = devotion.links.iter().position(sung);
        let place = after_the_psalm.unwrap_or(devotion.links.len());
        devotion.links.insert(place, passage);
    }
    Ok(Some(devotion))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::references::tests::books;

    fn article(slug: &str, title: &str, line: &str, date: &str) -> String {
        format!(
            r#"<article class="post"><h2 class="x"><a
                href="{LIST}{slug}/">{title}</a></h2>
            <p class=""><strong>{line}</strong></p><p></p><p>"KRISTY" Sambatra…</p>
            <span><i class="far fa-calendar-alt"></i> {date}     </span></article>"#
        )
    }

    const PAGE: &str = r#"<h5>Mofonaina anio: Zoma, faha 01 Janoary 2027</h5>
        <div class="soratra-masina mb-3"><h5>Lioka 13,16 - 17</h5><p>16. Fa sambatra</p></div>"#;

    fn links(line: &str) -> Vec<String> {
        let books = books();
        let article = article("iray", "Iray", line, "Zoma, faha 01 Janoary 2027");
        let found = announced(&article, &Reader::new(&books)).unwrap();
        found.links.into_iter().map(|link| link.label).collect()
    }

    #[test]
    fn every_way_of_announcing_a_psalm_and_hymns() {
        for (line, expected) in [
            (
                "Sal 119.9-16 / Hira 746 / Vavaka /Mofonaina / Vavaka /Hira 334",
                &["Sal. 119:9-16", "FFPM 746", "FFPM 334"][..],
            ),
            (
                "Sal. 39-4-11 / HF 48 / Vavaka / Mofonaina / Vavaka / Hira 488:2",
                &["Sal. 39:4-11", "Fanampiny 48", "FFPM 488:2"],
            ),
            (
                "Sal. 117 /Hira: FF47:1 / Vavaka / Mofonaina / Vavaka / HF47:2",
                &["Sal. 117", "Fanampiny 47:1", "Fanampiny 47:2"],
            ),
            (
                "Sal. 69:1-4 | Hira; 460/1,2 | Vavaka | Mofonaina | Vavaka | Hira: 460/3,4",
                &["Sal. 69:1-4", "FFPM 460:1, 2", "FFPM 460:3, 4"],
            ),
            (
                "(Sal103.1-6/Hira18, 1-2/Vavaka/Mofonaina/Vavaka/FFPM 790. 1, 3)",
                &["Sal. 103:1-6", "FFPM 18:1-2", "FFPM 790:1, 3"],
            ),
            (
                "Lio.1:68-75 / Antema 5 / Navaka / Mofonaina / Vavaka / Hira: 639:1.2",
                &["Lio. 1:68-75", "Antema 5", "FFPM 639:1, 2"],
            ),
            ("Apo 15. 36, 4 / Hira 194: 1 / Vavaka", &["FFPM 194:1"]),
        ] {
            assert_eq!(links(line), expected, "{line}");
        }
    }

    #[test]
    fn the_latest_one_comes_with_the_passage_of_its_page() {
        let books = books();
        let line = "Sal 23 / Hira 1 / Vavaka / Mofonaina / Vavaka / Hira 2:1";
        let list = [
            article(
                "rahampitso",
                "Ampitso",
                line,
                "Asabotsy, faha 02 Janoary 2027",
            ),
            article("anio", "Ilay Mahery!", line, "Zoma, faha 01 Janoary 2027"),
            article("omaly", "Omaly", line, "Alakamisy, faha 31 Desambra 2026"),
        ];
        let mut asked = Vec::new();
        let today = Date::new(2027, 1, 1);
        let found = latest::<()>(&Reader::new(&books), today, |address| {
            asked.push(address.to_owned());
            Ok(if address == LIST {
                list.concat()
            } else {
                PAGE.into()
            })
        });
        let found = found.unwrap().unwrap();
        assert_eq!(asked, [LIST.to_owned(), format!("{LIST}anio/")]);
        assert_eq!(
            (found.date, found.title.as_str()),
            (today, "Ilay Mahery\u{202F}!")
        );
        let queries: Vec<_> = found.links.iter().map(|link| link.query.as_str()).collect();
        assert_eq!(queries, ["Sal. 23", "Lio. 13:16-17", "ffpm 1", "ffpm 2"]);
    }

    #[test]
    fn a_page_elsewhere_or_undated_is_left_out() {
        let books = books();
        let reader = Reader::new(&books);
        let right = article("anio", "Anio", "Sal 23", "Zoma, faha 01 Janoary 2027");
        for (from, to) in [(SITE, "https://hafa.mg/"), ("Janoary", "Jan")] {
            assert_eq!(announced(&right.replace(from, to), &reader), None);
        }
        let none = latest::<()>(&reader, Date::new(2027, 1, 1), |_| Ok(String::new()));
        assert_eq!(none, Ok(None));
    }
}
