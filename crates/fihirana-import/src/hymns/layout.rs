use super::model::RawStanza;
use crate::text::{clean_inline, clean_lines, fold};
use regex::Regex;
use std::sync::LazyLock;

static EMBEDDED_NUMBER: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"^(\d+)\s*-\s*(\S.*)$").expect("regex valide"));
static CREDIT: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\(([^()]*)\)\s*$").expect("regex valide"));

/// « ----oOo---- »
const ORNAMENT: &str = "—\u{A0}oOo";
const NEXT_HEADINGS: [&str; 4] = ["(Manaraka ", "Fizarana ", "Vakiteny ", "Vakio "];

#[derive(Debug, PartialEq)]
pub struct Block {
    pub number: u32,
    pub is_refrain: bool,
    pub lines: Vec<String>,
}

fn label_end(line: &str) -> Option<usize> {
    let lower = line.to_lowercase();
    ["fiverenany", "fiv"]
        .into_iter()
        .find(|l| lower.starts_with(l) && !lower[l.len()..].starts_with(char::is_alphabetic))
        .map(str::len)
}

fn strip_refrain_label(lines: &mut [String]) {
    if let Some(first) = lines.first_mut()
        && let Some(end) = label_end(first)
    {
        *first = first[end..]
            .trim_start_matches([' ', ':', '.', '\u{A0}', '\u{202F}'])
            .to_owned();
    }
}

fn trim_blank_end(lines: &mut Vec<String>) {
    while lines.last().is_some_and(String::is_empty) {
        lines.pop();
    }
}

/// La source colle parfois au texte d’une strophe le refrain ou la strophe qui suit.
pub fn split(raw: &RawStanza) -> Vec<Block> {
    let mut blocks = vec![Block {
        number: raw.number,
        is_refrain: raw.is_refrain,
        lines: Vec::new(),
    }];
    for line in clean_lines(&raw.text) {
        let current = blocks.last_mut().expect("au moins un bloc");
        let after_blank = current.lines.last().is_some_and(String::is_empty);
        if after_blank && !current.is_refrain {
            let next = EMBEDDED_NUMBER
                .captures(&line)
                .filter(|c| c[1].parse() == Ok(current.number + 1));
            if next.is_some() || label_end(&line).is_some() {
                trim_blank_end(&mut current.lines);
                let block = Block {
                    number: current.number + u32::from(next.is_some()),
                    is_refrain: next.is_none(),
                    lines: vec![next.map_or(line.clone(), |c| c[2].to_owned())],
                };
                blocks.push(block);
                continue;
            }
        }
        current.lines.push(line);
    }
    for block in blocks.iter_mut().filter(|b| b.is_refrain) {
        strip_refrain_label(&mut block.lines);
    }
    blocks
}

fn is_page_debris(line: &str) -> bool {
    let letters = line.chars().filter(|c| c.is_alphabetic()).count();
    let is_section = letters > 2 && !line.starts_with('(') && line.to_uppercase() == line;
    letters == 0 || is_section || line.starts_with(ORNAMENT)
}

/// La source colle à la fin d’un chant le titre de la section suivante du livre ou un ornement.
pub fn strip_page_debris(lines: &mut Vec<String>) -> bool {
    let Some(blank) = lines.iter().rposition(String::is_empty) else {
        return false;
    };
    let tail = &lines[blank + 1..];
    let debris = !tail.is_empty() && tail.iter().all(|l| is_page_debris(l));
    if debris {
        lines.truncate(blank);
        trim_blank_end(lines);
    }
    debris
}

fn unwrap_mention(line: &str) -> String {
    let inner = line.strip_prefix('(').and_then(|l| l.strip_suffix(')'));
    inner.unwrap_or(line).trim().to_owned()
}

/// La source compte comme première strophe la mention imprimée sous le numéro du chant.
pub fn leading_mention(stanzas: &[RawStanza]) -> Option<String> {
    let [first, _, ..] = stanzas else {
        return None;
    };
    match clean_lines(&first.text).as_slice() {
        [line] if !first.is_refrain && !line.is_empty() => Some(unwrap_mention(line)),
        _ => None,
    }
}

/// L’intertitre de la strophe suivante, collé à la fin de celle qui la précède.
pub fn take_next_heading(lines: &mut Vec<String>) -> Option<String> {
    let [.., blank, last] = lines.as_slice() else {
        return None;
    };
    let is_heading = NEXT_HEADINGS.iter().any(|h| last.starts_with(h));
    if !blank.is_empty() || !is_heading {
        return None;
    }
    let heading = unwrap_mention(last);
    lines.pop();
    trim_blank_end(lines);
    Some(heading)
}

/// Une note « * … » détachée après la dernière strophe ou après le rappel du refrain.
pub fn take_footnote(lines: &mut Vec<String>) -> Option<String> {
    let blank = lines.iter().rposition(String::is_empty)?;
    let note = lines[blank + 1..].join(" ");
    if !note.starts_with('*') {
        return None;
    }
    lines.truncate(blank);
    trim_blank_end(lines);
    Some(note)
}

/// Un second bloc refrain d’une ligne, au même début, rappelle le premier ; il peut porter l’auteur.
pub fn refrain_recall(lines: &[String], refrain: &[String]) -> Option<Option<String>> {
    let joined = lines.join(" ");
    let credit = CREDIT
        .captures(&joined)
        .map(|c| format!("({})", clean_inline(&c[1])));
    let text = CREDIT.replace(&joined, "");
    let start = |s: &str| {
        fold(s)
            .split(' ')
            .take(2)
            .map(str::to_owned)
            .collect::<Vec<_>>()
    };
    let one_line = fold(&text) == fold(lines.first()?);
    (one_line && start(&text) == start(refrain.first()?)).then_some(credit)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn lines(l: &[&str]) -> Vec<String> {
        l.iter().map(|s| s.to_string()).collect()
    }

    fn raw(number: u32, text: &str) -> RawStanza {
        RawStanza {
            number,
            text: text.into(),
            is_refrain: false,
        }
    }

    #[test]
    fn embedded_stanza_is_split() {
        let blocks = split(&raw(2, "Ny trano\nDia aoka ..sns.\n\n3-Na ety\nNa maro"));
        assert_eq!(blocks.len(), 2);
        assert_eq!(blocks[0].lines, lines(&["Ny trano", "Dia aoka… sns."]));
        assert_eq!((blocks[1].number, blocks[1].is_refrain), (3, false));
        assert_eq!(blocks[1].lines, lines(&["Na ety", "Na maro"]));
    }

    #[test]
    fn unrelated_numbers_and_words_are_kept() {
        assert_eq!(split(&raw(3, "A\n\n1. NY FIHAVIANY")).len(), 1);
        assert_eq!(split(&raw(2, "A\n\nfivorianay !")).len(), 1);
    }

    #[test]
    fn inline_refrain_is_split() {
        let blocks = split(&raw(1, "Tsy vitam-po\n\nFiv : Na onena\nNa tomany"));
        assert!(blocks[1].is_refrain);
        assert_eq!(blocks[1].lines, lines(&["Na onena", "Na tomany"]));
    }

    #[test]
    fn single_line_opening_is_a_mention() {
        let hymn = [raw(1, "( Hira Paska )"), raw(2, "Ry foko,\nMitsangàna")];
        assert_eq!(leading_mention(&hymn).as_deref(), Some("Hira Paska"));
        assert_eq!(leading_mention(&hymn[1..]), None);
        assert_eq!(leading_mention(&hymn[..1]), None);
    }

    #[test]
    fn heading_of_the_next_stanza_is_taken() {
        let mut stanza = lines(&["Mihainoa", "", "Fizarana II"]);
        assert_eq!(
            take_next_heading(&mut stanza).as_deref(),
            Some("Fizarana II")
        );
        assert_eq!(stanza, lines(&["Mihainoa"]));
        let mut reading = lines(&["Paradisanao !", "", "Vakiteny 3"]);
        assert_eq!(
            take_next_heading(&mut reading).as_deref(),
            Some("Vakiteny 3")
        );
        assert_eq!(
            take_next_heading(&mut lines(&["Amena", "", "(FEO II)"])),
            None
        );
    }

    #[test]
    fn page_debris_is_stripped() {
        let mut title = lines(&["Amena", "", "", "JESOSY KRISTY", "1. NY FIHAVIANY"]);
        assert!(strip_page_debris(&mut title));
        assert_eq!(title, lines(&["Amena"]));
        let mut ornament = lines(&["Mihainoa", "", &clean_inline("----oOo----")]);
        assert!(strip_page_debris(&mut ornament));
        for kept in ["Vakiteny 1", "* na Haniraka", "(FEO II)"] {
            let mut stanza = lines(&["Amena", "", kept]);
            assert!(!strip_page_debris(&mut stanza), "{kept}");
            assert_eq!(stanza.len(), 3);
        }
        assert!(!strip_page_debris(&mut lines(&[
            "Izaho mino ny",
            "MPANAVOTRA"
        ])));
    }

    #[test]
    fn trailing_blank_is_not_debris() {
        assert!(!strip_page_debris(&mut lines(&["Amena", ""])));
    }

    #[test]
    fn footnote_after_recall() {
        let mut l = lines(&["A", "Hosana, ..sns.", "", "*Ho an’ny feo"]);
        assert_eq!(take_footnote(&mut l).as_deref(), Some("*Ho an’ny feo"));
        assert_eq!(l, lines(&["A", "Hosana, ..sns."]));
        let mut variant = lines(&["Raiso re, ..sns.", "Ho voninahitrao."]);
        assert_eq!(take_footnote(&mut variant), None);
    }

    #[test]
    fn second_refrain_block_as_recall() {
        let refrain = lines(&["Endrey ny fiainana", "anilan-dRay,"]);
        let recall = lines(&["Endrey ny fiainanay", "(RAHAGALAHY", "ANDRIA)"]);
        assert_eq!(
            refrain_recall(&recall, &refrain),
            Some(Some("(RAHAGALAHY ANDRIA)".into()))
        );
        assert_eq!(
            refrain_recall(&lines(&["Hafa", "tanteraka"]), &refrain),
            None
        );
    }
}
