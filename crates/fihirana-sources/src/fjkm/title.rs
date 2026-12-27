//! Titres des jours, que la FJKM abrège de mille façons : « 24 | Alah.IIIman.Epifania-FFKM ».

use fihirana_core::text::fold;
use regex_lite::Regex;
use std::sync::LazyLock;

/// Toujours en capitales, même dans un titre qui ne l’est pas.
pub(super) const ACRONYMS: [&str; 3] = ["FJKM", "FFPM", "FFKM"];
const LINKS: [&str; 5] = ["ny", "sy", "amin’ny", "manaraka", "ho"];

static NUMBER: LazyLock<Regex> = LazyLock::new(|| regex(r"^(?:[^|]*?(\d+)[^|]*\||(\d+)\s*\.?)\s*"));
static SUNDAY: LazyLock<Regex> = LazyLock::new(|| {
    regex(concat!(
        r"(?i)^al(?:a(?:h(?:ad(?:y|in\W?ny))?)?)?\W*(?:faha\s*)?([IVXl]*)\W*",
        r"(m[an]*(?:araka)?|amin)?\W*(?:ny\s)?\s*",
        r"(tr?in[a-zé]*|epif[a-z]*|paska|krismasy|advento|karemy)[\s\d.,;:/–-]*(.*)$"
    ))
});
static SEASON: LazyLock<Regex> =
    LazyLock::new(|| regex(r"(?i)^(advento|karemy)\W*([IVXl]+)\b[\s.,;:/–-]*(.*)$"));
static FEAST: LazyLock<Regex> = LazyLock::new(|| {
    regex(concat!(
        r"(?i)^(taom\W?baovao|(?:alahadin\W?ny\s+)?sampan\W?drofia|andro\s+niakarana",
        r"|krismasy|paska|pentekosta|epifania)\b[\s.,;:/–-]*(.*)$"
    ))
});
static OTHER: LazyLock<Regex> = LazyLock::new(|| regex(r"^(.*?)\s*(?:\s[–/,-]|[–/-]\s)\s*(.*)$"));

/// Abréviations des branches et des œuvres, dans l’ordre où elles se développent.
static SHORTENED: LazyLock<Vec<(Regex, &str)>> = LazyLock::new(|| {
    [
        (r"([a-z]{3})\.?([A-Z])", "$1 $2"),
        (r"\b([A-Z])\.\s?([A-Z])\.\s?([A-Z])\b\.?", "$1$2$3"),
        (r"(?i)\bsamp(?:an)?\W?\s*asa\b", "Sampan’asa"),
        (r"(?i)^s\.\s*|\bsamp\b\.?\s*", "Sampana "),
        (r"(?i)\bfiv\b\.?\s*", "Fivondronana "),
        (r"(?i)^al\W+", "Alahadin’ny "),
        (r"(?i)\baum[a-zô]*\W*na[ts][a-z]*\.?", "Aumônerie Nationale"),
        (
            r"(?i)\bfitantanana\s+(?:[mn]y\s+)?fananana",
            "Fitantanana ny Fananana",
        ),
        (r"(?i)\bmaritiora|\bmartiora", "Maritiora"),
        (
            r"(?i)\b(?:stk|sampana\s+tk)\b\W*",
            "Sampana Tanora Kristiana ",
        ),
        (
            r"(?i)\b(?:sfl|sampana\s+sl)\b\W*",
            "Sampana Fivondronana Laika ",
        ),
        (r"(?i)\bsvm\b\W*", "Sampana Vokovoko Manga "),
        (r"(?i)\bslk\b\W*", "Sampana Lehilahy Kristiana "),
        (r"\s*\(\s*", " ("),
        (r"\s+\)", ")"),
    ]
    .map(|(pattern, whole)| (regex(pattern), whole))
    .into()
});
/// « SeFaLa », « AkaFiTa »
static MIXED: LazyLock<Regex> = LazyLock::new(|| regex(r"^[A-Z][a-z]{1,2}(?:[A-Z][a-z]{0,2})+$"));

fn regex(pattern: &str) -> Regex {
    Regex::new(pattern).expect("regex valide")
}

pub struct Title {
    /// Quantième écrit devant le titre.
    pub day: Option<u32>,
    pub name: String,
    /// Ce que l’Église fête ce jour-là en plus.
    pub cause: Option<String>,
}

pub(super) fn capitalized(word: &str) -> String {
    let mut letters = word.chars();
    letters.next().map_or_else(String::new, |first| {
        first.to_uppercase().chain(letters).collect()
    })
}

/// « ZOMA MASINA », « Zoma masina » : chaque mot prend sa majuscule, sauf les mots de liaison.
fn proper(words: &str) -> String {
    let shouted = !words.chars().any(char::is_lowercase);
    let written = words.split_whitespace().enumerate().map(|(rank, word)| {
        let (upper, lower) = (word.to_uppercase(), word.to_lowercase());
        if ACRONYMS.contains(&upper.as_str()) {
            upper
        } else if rank > 0 && LINKS.contains(&lower.as_str()) {
            lower
        } else {
            capitalized(if shouted { &lower } else { word })
        }
    });
    written.collect::<Vec<_>>().join(" ")
}

/// Un « l » écrit pour un « I », et les minuscules.
fn rank(written: &str) -> String {
    written.to_uppercase().replace('L', "I")
}

fn season(written: &str) -> &'static str {
    match fold(written).get(..2) {
        Some("ep") => "Epifania",
        Some("pa") => "Paska",
        Some("kr") => "Krismasy",
        Some("ad") => "Advento",
        Some("ka") => "Karemy",
        _ => "Trinite",
    }
}

fn sunday(rank: &str, after: bool, season: &str) -> String {
    let link = match season {
        "Advento" | "Karemy" => "amin’ny",
        _ => "manaraka ny",
    };
    match rank {
        "" if after => format!("Alahady {link} {season}"),
        "" => format!("Alahadin’ny {season}"),
        _ => format!("Alahady {rank} {link} {season}"),
    }
}

fn feast(written: &str) -> &'static str {
    let folded = fold(written).replace(' ', "");
    match folded.as_str() {
        "taombaovao" => "Taom-baovao",
        "androniakarana" => "Andro Niakarana",
        "krismasy" => "Krismasy",
        "paska" => "Paska",
        "pentekosta" => "Pentekosta",
        "epifania" => "Epifania",
        _ => "Alahadin’ny Sampandrofia",
    }
}

fn cause(written: &str) -> Option<String> {
    let written = written.trim_matches([' ', '.', ',', '-', '–']);
    if let Some(found) = SUNDAY.captures(written) {
        return Some(sunday(
            &rank(&found[1]),
            found.get(2).is_some(),
            season(&found[3]),
        ));
    }
    let whole = SHORTENED
        .iter()
        .fold(written.to_owned(), |text, (shortened, whole)| {
            shortened.replace_all(&text, *whole).into_owned()
        });
    let words = whole.split_whitespace().map(|word| {
        if MIXED.is_match(word) {
            word.to_uppercase()
        } else {
            word.to_owned()
        }
    });
    let whole = capitalized(&words.collect::<Vec<_>>().join(" "));
    (!whole.is_empty()).then_some(whole)
}

pub fn read(title: &str) -> Title {
    let day = NUMBER
        .captures(title)
        .and_then(|found| found.get(1).or(found.get(2))?.as_str().parse().ok());
    let title = NUMBER.replace(title, "");
    let (name, rest) = if let Some(found) = SUNDAY.captures(&title) {
        let name = sunday(&rank(&found[1]), found.get(2).is_some(), season(&found[3]));
        (name, found[4].to_owned())
    } else if let Some(found) = SEASON.captures(&title) {
        (
            sunday(&rank(&found[2]), false, season(&found[1])),
            found[3].to_owned(),
        )
    } else if let Some(found) = FEAST.captures(&title) {
        (feast(&found[1]).to_owned(), found[2].to_owned())
    } else if let Some(found) = OTHER.captures(&title) {
        (proper(&found[1]), found[2].to_owned())
    } else {
        (proper(&title), String::new())
    };
    Title {
        day,
        name,
        cause: cause(&rest),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_are_written_in_full() {
        for (title, expected) in [
            (
                "10 | Alah. I man. Epifania",
                "Alahady I manaraka ny Epifania",
            ),
            ("03 | Alah. Epifania", "Alahadin’ny Epifania"),
            ("Alah. iv man. epifania", "Alahady IV manaraka ny Epifania"),
            ("03. Alah.IVman.Epifania", "Alahady IV manaraka ny Epifania"),
            (
                "26 | Ala. Vill man. Trinite",
                "Alahady VIII manaraka ny Trinite",
            ),
            ("06. Ala.XVIII.Trinite", "Alahady XVIII manaraka ny Trinite"),
            (
                "03. AlaXXII man.Trinite",
                "Alahady XXII manaraka ny Trinite",
            ),
            (
                "22. Ala XXIV man.Tinite -KPMS",
                "Alahady XXIV manaraka ny Trinite",
            ),
            ("16. Ala.ImanPaska", "Alahady I manaraka ny Paska"),
            (
                "22. Al IV man Paska-Alahady FFPM",
                "Alahady IV manaraka ny Paska",
            ),
            (
                "05. Alahady faha V manaraka ny Paska",
                "Alahady V manaraka ny Paska",
            ),
            (
                "11. Ala. man.Paska -Sampana Dorkasy",
                "Alahady manaraka ny Paska",
            ),
            ("Ala. 13 Des. | Advento III", "Alahady III amin’ny Advento"),
            ("25. KAREMYII.", "Alahady II amin’ny Karemy"),
            ("31 | Ala. Trinite", "Alahadin’ny Trinite"),
            ("29 | SAMPANDROFIA", "Alahadin’ny Sampandrofia"),
            ("25. KRISMASY", "Krismasy"),
            ("01. Taombaovao-Ala-Epifania", "Taom-baovao"),
            ("14 | Andro niakarana", "Andro Niakarana"),
            ("03 | ZOMA MASINA", "Zoma Masina"),
            ("Alar. 23 Des. | Alarobia Sambatra", "Alarobia Sambatra"),
            ("22 | Zoman’ny Fanahy Masina", "Zoman’ny Fanahy Masina"),
            ("18 | Tsingeritaona FJKM", "Tsingeritaona FJKM"),
            (
                "29. Alahadin’ny Fiantsoana ,SEFALA",
                "Alahadin’ny Fiantsoana",
            ),
        ] {
            let name = read(title).name;
            assert_eq!(name, expected, "{title}");
            assert_eq!(read(&name).name, name);
        }
    }

    #[test]
    fn causes_are_written_in_full() {
        for (title, expected) in [
            ("22 | Talata Sambatra", None),
            ("24 | Alah. III man. Epifania – FFKM", Some("FFKM")),
            (
                "27 | Ala. man. Krismasy – Fiantsoana – SeFaLa",
                Some("Fiantsoana – SEFALA"),
            ),
            ("01. Taombaovao-Ala-Epifania", Some("Alahadin’ny Epifania")),
            (
                "1. Ala. V man. Paska – S. Lehilahy Kristiana",
                Some("Sampana Lehilahy Kristiana"),
            ),
            (
                "1. Ala. V man. Trinite/Samp. Fiv.Laika",
                Some("Sampana Fivondronana Laika"),
            ),
            (
                "1. Ala. V man. Trinite Samp VokovokoManga",
                Some("Sampana Vokovoko Manga"),
            ),
            (
                "14. Alah.IV man.Trinite/STK-FJKM",
                Some("Sampana Tanora Kristiana FJKM"),
            ),
            (
                "12. Alah III man Paska SLK foibe",
                Some("Sampana Lehilahy Kristiana foibe"),
            ),
            (
                "1. Ala. X man. Trinite Sampanasa F.F.P.",
                Some("Sampan’asa FFP"),
            ),
            (
                "1. Ala. V man. Epifania/ Al’Baiboly",
                Some("Alahadin’ny Baiboly"),
            ),
            (
                "1. Ala. X man. Trinite Aumonerie Nas",
                Some("Aumônerie Nationale"),
            ),
            (
                "9. Ala. X man. Trinite – KFTM( Martiora )",
                Some("KFTM (Maritiora)"),
            ),
            (
                "08 | Ala. XXIII man Trinite-Fitantanana my Fananana FJKM (FIFA)",
                Some("Fitantanana ny Fananana FJKM (FIFA)"),
            ),
        ] {
            assert_eq!(read(title).cause.as_deref(), expected, "{title}");
        }
    }

    #[test]
    fn reads_the_day_of_the_month() {
        assert_eq!(read("10 | Alah. I man. Epifania").day, Some(10));
        assert_eq!(read("Ala. 27 Des. | Ala. man. Krismasy").day, Some(27));
        assert_eq!(read("06. Karemy V").day, Some(6));
        assert_eq!(read("Pentekosta").day, None);
    }
}
