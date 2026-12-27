//! Signes du livre imprimé, que le site imite avec ceux du clavier.

use regex::{Captures, Regex};
use std::sync::LazyLock;

/// « >> » et « -"- » reprennent les mots de la ligne du dessus.
const DITTO: &str = " — ″ — ";

static DITTOS: LazyLock<Regex> =
    LazyLock::new(|| regex(r#"\s*(?:>>(?:\s*>>)*|-[-\s]*["“”]\s*-+\.?)\s*"#));
static LAST_DASH: LazyLock<Regex> = LazyLock::new(|| regex(r"(?:([\s.,!?])-|--)-*[\s.]*$"));
static TIMES: LazyLock<Regex> = LazyLock::new(|| regex(r"\b([Ii]n)\s*-?\s*(\d)"));
/// « (x2) », « (2X) » : « (in-2) », écrit à la française.
static TIMES_CROSS: LazyLock<Regex> = LazyLock::new(|| regex(r"\((?:[xX]\s*(\d)|(\d)\s*[xX])\)"));
/// « @’ Ray », « @ ireo Apôstôly » : « amin’ny », abrégé.
static AT: LazyLock<Regex> = LazyLock::new(|| regex(r"@['’]?\s*(?:(ireo)\b|(?:ny\b\s*)?)"));
static LOST_REPEAT: LazyLock<Regex> = LazyLock::new(|| regex(r"^\s*,\s*:\s*"));
static MENTION: LazyLock<Regex> = LazyLock::new(|| regex(r"\((?:in-?\p{L}*\d*|\d+x|x\d+)\)\.?$"));

fn regex(pattern: &str) -> Regex {
    Regex::new(pattern).expect("regex valide")
}

pub fn spelled_out(line: &str) -> String {
    let line = line.trim().trim_end_matches('\\');
    let line = match line.strip_prefix(['.', '?']) {
        Some(rest) if !rest.starts_with(['.', '?']) => rest,
        _ => line,
    };
    let line = line.replace('{', "(").replace('}', ")");
    let line = DITTOS.replace_all(&line, DITTO);
    let line = LAST_DASH.replace(&line, "$1");
    let line = LOST_REPEAT.replace(&line, ":,: ");
    let line = TIMES.replace_all(&line, "$1-$2");
    let line = TIMES_CROSS.replace_all(&line, "(in-$1$2)");
    AT.replace_all(&line, |found: &Captures| {
        if found.get(1).is_some() {
            "amin’ireo"
        } else {
            "amin’ny "
        }
    })
    .into_owned()
}

struct Verse {
    text: String,
    braced: bool,
    /// « (indroa) », écrit au milieu de l’accolade ou au bout.
    mention: String,
}

/// Retire les parenthèses que rien n’ouvre ; ce qui suit la dernière est la mention.
fn verse(line: &str, mut opened: usize) -> Verse {
    let mut text = String::new();
    let mut mention_at = None;
    for c in line.chars() {
        match c {
            '(' => opened += 1,
            ')' if opened == 0 => {
                mention_at = Some(text.len());
                continue;
            }
            ')' => opened -= 1,
            _ => {}
        }
        text.push(c);
    }
    let mut mention = mention_at.map_or(String::new(), |at| text.split_off(at));
    if is_open(&mention) {
        mention.push(')');
    }
    let mention = mention.trim();
    Verse {
        text: text.trim_end().to_owned(),
        braced: mention_at.is_some(),
        mention: if mention.is_empty() || mention.starts_with('(') {
            mention.to_owned()
        } else {
            format!("({mention})")
        },
    }
}

fn is_open(line: &str) -> bool {
    line.matches('(').count() > line.matches(')').count()
}

fn closed(line: &str, next: Option<&String>) -> String {
    let closes_later =
        next.is_some_and(|next| next.matches(')').count() > next.matches('(').count());
    if !is_open(line) || closes_later {
        return line.to_owned();
    }
    let end = line.trim_end_matches(['.', ']']);
    format!("{end})")
}

impl Verse {
    /// « (indroa) », « (2x) », et non « (feo 3) » qui nomme une voix.
    fn names_a_voice(&self) -> bool {
        let told = self.mention.trim_start_matches('(');
        !told.is_empty() && !told.starts_with(|c: char| "ixb".contains(c) || c.is_ascii_digit())
    }

    fn alone(&self) -> String {
        format!("{} {}", self.text, self.mention)
            .trim_end()
            .to_owned()
    }
}

/// L’accolade porte sa mention au milieu ou au bout ; la suivante commence après une mention.
fn group_end(verses: &[Verse], start: usize) -> usize {
    let braced = verses[start..].iter().take_while(|v| v.braced).count();
    let end = start + braced;
    let ends_unbraced = verses.get(end).is_some_and(|v| MENTION.is_match(&v.text));
    let mut mentions = (start..end).filter(|&at| !verses[at].mention.is_empty());
    match (mentions.next(), mentions.next()) {
        (Some(first), Some(_)) => first + 1,
        (Some(first), None) if ends_unbraced => first + 1,
        (None, _) if ends_unbraced && braced > 0 => end + 1,
        _ => end.max(start + 1),
    }
}

fn written(group: &[Verse]) -> Vec<String> {
    let mut lines: Vec<String> = group.iter().map(|v| v.text.clone()).collect();
    let mut mention = group.iter().map(|v| v.mention.clone()).collect::<String>();
    let grouped = group.len() > 1;
    let last = lines.last_mut().expect("un vers au moins");
    if grouped
        && mention.is_empty()
        && let Some(at) = last.rfind('(').filter(|_| MENTION.is_match(last))
    {
        mention = last.split_off(at);
        last.truncate(last.trim_end().len());
    }
    if mention.is_empty() {
        return lines;
    }
    if let Some(told) = last.strip_suffix(&mention) {
        *last = told.trim_end().to_owned();
    }
    *last += if grouped { "] " } else { " " };
    *last += &mention;
    if grouped {
        lines[0].insert(0, '[');
    }
    lines
}

/// Le livre réunit par une accolade les vers qu’on répète ; le site ferme une parenthèse à chacun.
pub fn bracketed(lines: &[String]) -> Vec<String> {
    let whole: Vec<String> = lines
        .iter()
        .enumerate()
        .map(|(rank, line)| closed(line, lines.get(rank + 1)))
        .collect();
    let verses: Vec<Verse> = whole
        .iter()
        .enumerate()
        .map(|(rank, line)| {
            let opened = rank > 0 && is_open(&whole[rank - 1]);
            verse(line, usize::from(opened))
        })
        .collect();
    let mut out = Vec::with_capacity(verses.len());
    let mut at = 0;
    while at < verses.len() {
        let brace = verses[at..].iter().take_while(|v| v.braced).count();
        let sung = &verses[at..at + brace];
        if sung.iter().any(Verse::names_a_voice) {
            out.extend(sung.iter().map(Verse::alone));
            at += brace;
            continue;
        }
        let end = group_end(&verses, at);
        out.extend(written(&verses[at..end]));
        at = end;
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    fn read(lines: &[&str]) -> Vec<String> {
        bracketed(&lines.iter().map(|l| (*l).to_owned()).collect::<Vec<_>>())
    }

    #[test]
    fn keyboard_signs_are_spelled_out() {
        for (written, expected) in [
            ("Mitsaoka Anao izahay, >>", "Mitsaoka Anao izahay, — ″ — "),
            ("Amin'ny fahavalo,   >>    >>", "Amin'ny fahavalo, — ″ — "),
            ("Maria Madelena -“-", "Maria Madelena — ″ — "),
            ("lalana,  -- --- \" ---", "lalana, — ″ — "),
            ("Ry Fañahy --", "Ry Fañahy "),
            ("ny voaary. -- .", "ny voaary. "),
            ("mandra-", "mandra-"),
            ("Ho any @’ Ray", "Ho any amin’ny Ray"),
            ("avy @ ny Tompo", "avy amin’ny Tompo"),
            ("tao @ ireo Apôstôly", "tao amin’ireo Apôstôly"),
            ("anay ( In -2)", "anay ( In-2)"),
            ("?ny feony", "ny feony"),
            ("... hisy", "... hisy"),
            (",: Aleloia", ":,: Aleloia"),
        ] {
            assert_eq!(spelled_out(written), expected, "{written}");
        }
    }

    #[test]
    fn a_brace_groups_the_repeated_verses() {
        assert_eq!(
            read(&[
                "Feno aho, Tompo,",
                "Ianao no fitiavako,)",
                "Ianao no lovako.) (indroa)"
            ]),
            [
                "Feno aho, Tompo,",
                "[Ianao no fitiavako,",
                "Ianao no lovako.] (indroa)"
            ]
        );
        assert_eq!(
            read(&["A,)", "B,)", "C,) (indroa)", "D.)"]),
            ["[A,", "B,", "C,", "D.] (indroa)"]
        );
        assert_eq!(
            read(&["A)", "B) (indroa)", "C)", "D. (inefatra)"]),
            ["[A", "B] (indroa)", "[C", "D.] (inefatra)"]
        );
    }

    #[test]
    fn a_mention_is_closed_and_said_once() {
        assert_eq!(
            read(&["A,)", "B. (indroa)) (indroa"]),
            ["[A,", "B.] (indroa)"]
        );
    }

    #[test]
    fn a_brace_on_one_verse_or_without_mention_says_nothing() {
        assert_eq!(
            read(&["Ry Zañahary e,) (indroa)"]),
            ["Ry Zañahary e, (indroa)"]
        );
        assert_eq!(read(&["A,)", "B.)"]), ["A,", "B."]);
        assert_eq!(read(&["(Mitehafa tanana))"]), ["(Mitehafa tanana)"]);
        assert_eq!(read(&["A,)", "B.) feo 3"]), ["A,", "B. (feo 3)"]);
    }

    #[test]
    fn a_bracket_left_open_is_closed() {
        assert_eq!(read(&["ny fitavana. (Rm. 5:5"]), ["ny fitavana. (Rm. 5:5)"]);
        assert_eq!(read(&["(Fil. 2:9-11]"]), ["(Fil. 2:9-11)"]);
        assert_eq!(
            read(&["(Izahay rehetra", "hidera Anao)"]),
            ["(Izahay rehetra", "hidera Anao)"]
        );
    }
}
