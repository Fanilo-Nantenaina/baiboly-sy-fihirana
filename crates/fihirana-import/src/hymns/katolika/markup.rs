//! Blocs de vers d’une page du site : numéro, gras et retours à la ligne.

use super::marks;
use super::misreadings::{Tally, corrected};
use crate::text::{clean_inline, is_left_open};
use fihirana_sources::html::entity;
use regex::Regex;
use std::sync::LazyLock;

const BOLD_ON: char = '\u{1}';
const BOLD_OFF: char = '\u{2}';

static NUMBERED: LazyLock<Regex> =
    LazyLock::new(|| regex(r"^(\d{1,2})\s*(?:[-–.…)/]+\s*|\s+)(.*)$"));
static REFERENCE: LazyLock<Regex> =
    LazyLock::new(|| regex(r"^\(?(?:I{1,3}|[1-3])?\s?\p{L}+\.? ?\d+[^\p{L}]*\)?\.?$"));
static REFRAIN: LazyLock<Regex> = LazyLock::new(|| {
    regex(r"(?i)^(?:fiv(?:erenana)?|r[eé]f(?:rain)?|isan[’']andininy)\b\s*[.:–-]*\s*[:–-]?\s*(.*)$")
});
static SINGERS: LazyLock<Regex> = LazyLock::new(|| {
    regex(r"(?i)^(?:(?:mpihira|vahoaka|rehetra|pretra|solo|tutti|v|p|r)\s*[:.]\s*)+$")
});
static BREAK: LazyLock<Regex> = LazyLock::new(|| regex(r"(?i)<br[^>]*>"));
static BLOCK_END: LazyLock<Regex> = LazyLock::new(|| regex(r"(?i)</(?:p|div|li|h\d|blockquote)>"));
static STRONG: LazyLock<Regex> =
    LazyLock::new(|| regex(r"(?i)<(/?)(?:strong|b|em|i)(?:\s[^>]*)?>"));
static TAG: LazyLock<Regex> = LazyLock::new(|| regex(r"<[^>]*>"));
static ENTITY: LazyLock<Regex> = LazyLock::new(|| regex(r"&(#?\w+);"));
/// « miskatolika.orgondrotra » : le site met son nom jusque dans les mots.
static OWN_NAME: LazyLock<Regex> =
    LazyLock::new(|| regex(r"(\p{L})[\x01\x02]*katolika\.org[\x01\x02]*(\p{L})"));
/// Un bloc ouvert à la suite d’un vers le termine.
static OPENING: LazyLock<Regex> = LazyLock::new(|| regex(r"(?i)([^>\s])\s*<div[^>]*>"));
/// « hadisoakoIfonako » : le site a perdu le retour à la ligne.
static GLUED: LazyLock<Regex> =
    LazyLock::new(|| regex(r"(\p{Ll}{3}[.,!?]?|\bRy)(\p{Lu}[\p{Ll}’'])"));
/// « …manamasina antsika. 4. Andeha isika »
static NUMBER_INSIDE: LazyLock<Regex> =
    LazyLock::new(|| regex(r"(\p{Ll}{4}[.;!?]|\(indroa\))\s+(\d{1,2}\.?\s+\p{Lu})"));

fn regex(pattern: &str) -> Regex {
    Regex::new(pattern).expect("regex valide")
}

#[derive(Default)]
pub struct Block {
    pub number: Option<u32>,
    pub emphasised: bool,
    pub lines: Vec<String>,
}

fn plain(html: &str, tally: &mut Tally) -> String {
    let flat = html
        .replace(['\n', '\r', '\t'], " ")
        .replace("(|z ", "(Iz ");
    let flat = OPENING.replace_all(&flat, "$1<br>");
    let broken = BREAK.replace_all(&flat, "\n");
    let paragraphs = BLOCK_END.find_iter(&broken).count();
    let one_verse_each = BREAK.find_iter(&flat).count() < paragraphs;
    let broken = BLOCK_END.replace_all(&broken, if one_verse_each { "\n" } else { "\n\n" });
    let marked = STRONG.replace_all(&broken, |tag: &regex::Captures| {
        if tag[1].is_empty() { BOLD_ON } else { BOLD_OFF }.to_string()
    });
    let bare = TAG.replace_all(&marked, "");
    let read = ENTITY.replace_all(&bare, |found: &regex::Captures| {
        entity(&found[1]).map_or_else(|| found[0].to_owned(), String::from)
    });
    let own = corrected(&OWN_NAME.replace_all(&read, "$1$2"), tally);
    let several = GLUED.find_iter(&own).count() > 1;
    let cut = GLUED.replace_all(&own, if several { "$1\n$2" } else { "$1 $2" });
    NUMBER_INSIDE.replace_all(&cut, "$1\n\n$2").into_owned()
}

pub fn is_reference(line: &str) -> bool {
    REFERENCE.is_match(line)
}

/// « 'zany dia » finit un vers : dia y est un nom, le voyage.
fn is_cut_short(line: &str, next: &str) -> bool {
    is_left_open(line) && !line.ends_with(" dia") && next.starts_with(char::is_lowercase)
}

fn add_line(lines: &mut Vec<String>, text: String) {
    match lines.last_mut() {
        Some(line) if is_cut_short(line, &text) => {
            line.push(' ');
            line.push_str(&text);
        }
        _ => lines.push(text),
    }
}

pub fn blocks(html: &str, tally: &mut Tally) -> Vec<Block> {
    let mut out: Vec<Block> = Vec::new();
    let mut depth = 0_usize;
    let mut open = false;
    let mut called = false;
    for line in plain(html, tally).split('\n') {
        let (mut inside, mut letters) = (0, 0);
        let mut text = String::new();
        for c in line.chars() {
            match c {
                BOLD_ON => depth += 1,
                BOLD_OFF => depth = depth.saturating_sub(1),
                _ => {
                    text.push(c);
                    letters += usize::from(c.is_alphabetic());
                    inside += usize::from(c.is_alphabetic() && depth > 0);
                }
            }
        }
        let text = clean_inline(&marks::spelled_out(&text));
        if text.contains("katolika.org/") {
            continue;
        }
        if !text.chars().any(char::is_alphanumeric) {
            open = false;
            continue;
        }
        if is_reference(&text) {
            open = false;
            out.push(Block {
                lines: vec![text],
                ..Default::default()
            });
            continue;
        }
        if SINGERS.is_match(&text) {
            open = false;
            continue;
        }
        if let Some(sung) = REFRAIN.captures(&text) {
            (open, called) = (true, true);
            out.push(Block {
                emphasised: true,
                lines: sung
                    .get(1)
                    .map(|line| line.as_str().to_owned())
                    .filter(|l| !l.is_empty())
                    .into_iter()
                    .collect(),
                ..Default::default()
            });
            continue;
        }
        let numbered = NUMBERED
            .captures(&text)
            .map(|found| (found[1].parse().ok(), found[2].to_owned()));
        let (number, text) = numbered.unwrap_or((None, text));
        let emphasised = letters > 0 && inside * 2 > letters;
        let continues = open
            && number.is_none()
            && out
                .last()
                .is_some_and(|block| called || block.emphasised == emphasised);
        if !continues {
            called = false;
            out.push(Block {
                number,
                emphasised,
                lines: Vec::new(),
            });
        }
        open = true;
        if !text.is_empty() {
            add_line(&mut out.last_mut().expect("bloc ouvert").lines, text);
        }
    }
    out.retain(|block| !block.lines.is_empty());
    for block in &mut out {
        block.lines = marks::bracketed(&block.lines);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    fn lines(html: &str) -> Vec<Vec<String>> {
        let blocks = blocks(html, &mut Tally::default());
        blocks.into_iter().map(|block| block.lines).collect()
    }

    #[test]
    fn lost_line_breaks_are_restored() {
        assert_eq!(
            lines("Maro ny hadisoakoIfonako aminaoTsy nanaraka"),
            [["Maro ny hadisoako", "Ifonako aminao", "Tsy nanaraka"]]
        );
        assert_eq!(
            lines("Masina ny TompoAndriamanitra"),
            [["Masina ny Tompo Andriamanitra"]]
        );
        assert_eq!(
            lines("Avia manamasina antsika. 4. Andeha isika"),
            [["Avia manamasina antsika."], ["Andeha isika"]]
        );
        assert_eq!(
            lines("Derainay )<div>Ry Tompo</div>"),
            [["Derainay", "Ry Tompo"]]
        );
    }

    #[test]
    fn the_site_name_leaves_the_word_it_cut() {
        assert_eq!(
            lines("mis<strong>katolika.org</strong>ondrotra !<br>Naoty: https://katolika.org/x"),
            [["misondrotra\u{202F}!"]]
        );
    }

    #[test]
    fn accents_written_in_code_are_letters() {
        assert_eq!(
            lines("et&yacute; an-tany et&yacute;,"),
            [["etý an-tany etý,"]]
        );
    }
}
