//! Remet en forme les balises `<n>[…]</n>` abîmées et retire les chiffres parasites de la source.

use regex::Regex;
use std::sync::LazyLock;

const OPEN: &str = "<n>";
const CLOSE: &str = "</n>";

static SENTENCE_END: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\.\s+\p{Lu}").expect("regex valide"));
static PAGE_HEADER: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\s*\p{Lu}\p{Ll}+ \d+:\d*\s*$").expect("regex valide"));
static DIGIT_FOR_I: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"'1 (\p{Lu})").expect("regex valide"));
static DIGITS_IN_GENITIVE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"'\d+ (ny )").expect("regex valide"));
static LOWERED_NAME: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"'i(siraely|saka)\b").expect("regex valide"));
static DIGITS: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\d+").expect("regex valide"));

#[derive(Debug, PartialEq)]
pub enum Tags {
    Clean,
    Repaired,
    Damaged,
}

fn close_heading(rest: &str) -> Option<String> {
    let cut = SENTENCE_END.find(rest)?;
    let (heading, text) = rest.split_at(cut.start());
    Some(format!("{heading}]{CLOSE}{}", &text[1..]))
}

fn orphan_close(before: &mut String, after: &str) -> Tags {
    if before.ends_with(']') {
        before.pop();
    }
    let in_reference = before.rfind('(') > before.rfind(')');
    if in_reference && !after.contains(')') {
        before.push(')');
        return Tags::Repaired;
    }
    if after.starts_with(char::is_alphanumeric) {
        return Tags::Damaged;
    }
    Tags::Repaired
}

pub fn normalize(raw: &str) -> (String, Tags) {
    let mut out = String::with_capacity(raw.len());
    let mut state = Tags::Clean;
    let mut open = false;
    let mut rest = raw;
    while let Some(i) = rest.find('<') {
        out.push_str(&rest[..i]);
        rest = &rest[i..];
        if let Some(after) = rest.strip_prefix(OPEN) {
            rest = after;
            if open {
                state = Tags::Repaired;
                out.push(' ');
                continue;
            }
            let unclosed = !after.contains(CLOSE);
            if unclosed
                && out.trim().is_empty()
                && let Some(closed) = close_heading(after)
            {
                return (format!("{out}{OPEN}{closed}"), Tags::Repaired);
            }
            out.push_str(OPEN);
            open = true;
        } else if let Some(after) = rest.strip_prefix(CLOSE) {
            rest = after;
            if open {
                out.push_str(CLOSE);
                open = false;
            } else {
                let found = orphan_close(&mut out, after);
                state = if state == Tags::Damaged { state } else { found };
            }
        } else {
            out.push('<');
            rest = &rest[1..];
        }
    }
    out.push_str(rest);
    if open {
        out.push_str(CLOSE);
        state = Tags::Damaged;
    }
    (out, state)
}

fn clean_digits(text: &str) -> String {
    let text = PAGE_HEADER.replace(text, "");
    let text = DIGIT_FOR_I.replace_all(&text, "'i $1");
    let text = DIGITS_IN_GENITIVE.replace_all(&text, "'$1");
    DIGITS.replace_all(&text, "").into_owned()
}

/// Le texte de la 1865 écrit les nombres en lettres : hors notes et parenthèses, un chiffre est un déchet.
pub fn strip_stray_digits(tagged: &str) -> Option<String> {
    let mut out = String::with_capacity(tagged.len());
    let mut rest = tagged;
    while !rest.is_empty() {
        let start = [OPEN, "("].iter().filter_map(|m| rest.find(m)).min();
        let (text, protected) = rest.split_at(start.unwrap_or(rest.len()));
        out.push_str(&clean_digits(text));
        let close = if protected.starts_with('(') {
            ")"
        } else {
            CLOSE
        };
        let end = protected
            .find(close)
            .map_or(protected.len(), |i| i + close.len());
        out.push_str(&protected[..end]);
        rest = &protected[end..];
    }
    (out != tagged).then_some(out)
}

/// La source écrit souvent « an'isaka », « Zanak'isiraely », et tantôt « Seïra », tantôt « Seira ».
pub fn uniform_names(text: &str) -> Option<String> {
    let named = LOWERED_NAME.replace_all(text, "'I$1").replace('ï', "i");
    (named != text).then_some(named)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn repaired(raw: &str) -> String {
        let (out, state) = normalize(raw);
        assert_eq!(state, Tags::Repaired, "{raw}");
        out
    }

    #[test]
    fn sound_tags_are_untouched() {
        let raw = "<n>[Ny Mpiandry]</n> Jehovah. <n>[Na: tsy]</n>";
        assert_eq!(normalize(raw), (raw.to_owned(), Tags::Clean));
    }

    #[test]
    fn unclosed_heading_ends_with_its_sentence() {
        assert_eq!(
            repaired("<n>[Ny niaingana. Ary tamin'ny andro. Dia."),
            "<n>[Ny niaingana]</n> Ary tamin'ny andro. Dia."
        );
    }

    #[test]
    fn nested_note_is_one_note() {
        assert_eq!(
            repaired("rano. <n>[ Ampio hoe: <n>[izay vakina]</n>"),
            "rano. <n>[ Ampio hoe:  [izay vakina]</n>"
        );
    }

    #[test]
    fn orphan_close_ends_the_reference_or_disappears() {
        assert_eq!(repaired("izy\" (Sal. 95. 11]</n>."), "izy\" (Sal. 95. 11).");
        assert_eq!(repaired("aho\" (Deo]</n>. 9.19)."), "aho\" (Deo. 9.19).");
        assert_eq!(repaired("tarehin'anjely. ]</n>"), "tarehin'anjely. ");
    }

    #[test]
    fn unknown_damage_is_flagged() {
        assert_eq!(normalize("azy i]</n>ay anjely").1, Tags::Damaged);
        assert_eq!(normalize("Satana. <n>[Gr. blasfemia").1, Tags::Damaged);
    }

    #[test]
    fn stray_digits() {
        let fixed = |raw| strip_stray_digits(raw).unwrap();
        assert_eq!(fixed("hiditra.Jos 14:"), "hiditra.");
        assert_eq!(fixed("an'1 Enoka izy"), "an'i Enoka izy");
        assert_eq!(fixed("nofin'3 ny mpanjaka"), "nofin'ny mpanjaka");
        assert_eq!(fixed("Hidina2 tahaka,4 ary"), "Hidina tahaka, ary");
        let kept = "izy (Sal. 95. 11).<n>[Na: Mat. 9, 3]</n>";
        assert_eq!(strip_stray_digits(kept), None);
    }

    #[test]
    fn names_are_written_one_way() {
        let uniform = |text| uniform_names(text).unwrap();
        assert_eq!(
            uniform("ny Zanak'isiraely sy an'isaka"),
            "ny Zanak'Isiraely sy an'Isaka"
        );
        assert_eq!(uniform("tany Seïra"), "tany Seira");
        assert_eq!(uniform_names("ny Zanak'Isiraely isan'andro"), None);
    }
}
