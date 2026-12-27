//! Blocs de vers d’une page du site : numéro, gras et retours à la ligne.

use crate::text::{clean_inline, is_left_open};
use regex::Regex;
use std::sync::LazyLock;

const BOLD_ON: char = '\u{1}';
const BOLD_OFF: char = '\u{2}';

static NUMBERED: LazyLock<Regex> =
    LazyLock::new(|| regex(r"^(\d{1,2})\s*(?:[-–.)/]+\s*|\s+)(.*)$"));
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

fn regex(pattern: &str) -> Regex {
    Regex::new(pattern).expect("regex valide")
}

#[derive(Default)]
pub struct Block {
    pub number: Option<u32>,
    pub emphasised: bool,
    pub lines: Vec<String>,
}

fn entity(name: &str) -> Option<char> {
    Some(match name {
        "nbsp" => ' ',
        "amp" => '&',
        "lt" => '<',
        "gt" => '>',
        "quot" => '"',
        "rsquo" | "lsquo" => '’',
        "laquo" => '«',
        "raquo" => '»',
        "ldquo" | "rdquo" => '"',
        "hellip" => '…',
        "ndash" | "mdash" => '–',
        "agrave" => 'à',
        "acirc" => 'â',
        "eacute" => 'é',
        "egrave" => 'è',
        "ecirc" => 'ê',
        "icirc" => 'î',
        "igrave" => 'ì',
        "ocirc" => 'ô',
        "Ocirc" => 'Ô',
        "ograve" => 'ò',
        "ocute" | "oacute" => 'ó',
        "ntilde" => 'ñ',
        "ugrave" => 'ù',
        "ucirc" => 'û',
        "ccedil" => 'ç',
        _ => char::from_u32(name.strip_prefix('#')?.parse().ok()?)?,
    })
}

fn plain(html: &str) -> String {
    let flat = html
        .replace(['\n', '\r', '\t'], " ")
        .replace("(|z ", "(Iz ");
    let broken = BREAK.replace_all(&flat, "\n");
    let paragraphs = BLOCK_END.find_iter(&broken).count();
    let one_verse_each = BREAK.find_iter(&flat).count() < paragraphs;
    let broken = BLOCK_END.replace_all(&broken, if one_verse_each { "\n" } else { "\n\n" });
    let marked = STRONG.replace_all(&broken, |tag: &regex::Captures| {
        if tag[1].is_empty() { BOLD_ON } else { BOLD_OFF }.to_string()
    });
    let bare = TAG.replace_all(&marked, "");
    ENTITY
        .replace_all(&bare, |found: &regex::Captures| {
            entity(&found[1]).map_or_else(|| found[0].to_owned(), String::from)
        })
        .into_owned()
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

pub fn blocks(html: &str) -> Vec<Block> {
    let mut out: Vec<Block> = Vec::new();
    let mut depth = 0_usize;
    let mut open = false;
    let mut called = false;
    for line in plain(html).split('\n') {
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
        let text = clean_inline(&text);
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
    out
}
