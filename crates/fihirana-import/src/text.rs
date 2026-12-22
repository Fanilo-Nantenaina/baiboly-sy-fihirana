use regex::Regex;
use std::sync::LazyLock;

static OPENING_QUOTE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r#"(^|[\s(\[])(?:"|«)\s*"#).expect("regex valide"));
static CLOSING_QUOTE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r#"\s*(?:"|»)"#).expect("regex valide"));

const SOFT_HYPHEN: char = '\u{00AD}';
const NBSP: char = '\u{00A0}';
const NARROW_NBSP: char = '\u{202F}';

pub fn clean_inline(s: &str) -> String {
    let unified: String = s
        .chars()
        .filter(|&c| c != SOFT_HYPHEN)
        .map(|c| match c {
            NBSP | NARROW_NBSP | '\t' => ' ',
            '\'' | '‘' | '`' => '’',
            other => other,
        })
        .collect();
    let collapsed = unified
        .split(' ')
        .filter(|w| !w.is_empty())
        .collect::<Vec<_>>()
        .join(" ");
    french_punctuation(&french_quotes(&collapsed))
}

fn french_quotes(text: &str) -> String {
    let opened = OPENING_QUOTE.replace_all(text, "$1« ");
    CLOSING_QUOTE.replace_all(&opened, " »").into_owned()
}

const HIGH_PUNCT: [char; 4] = [';', ':', '!', '?'];

fn is_repeat_mark(c: &[char], i: usize) -> bool {
    c[i] == ':'
        && ((c.get(i + 1) == Some(&',') && c.get(i + 2) == Some(&':'))
            || (i >= 2 && c[i - 1] == ',' && c[i - 2] == ':'))
}

fn is_reference(c: &[char], i: usize) -> bool {
    c[i] == ':'
        && i > 0
        && c[i - 1].is_ascii_digit()
        && c.get(i + 1).is_some_and(|n| n.is_ascii_digit())
}

fn french_punctuation(s: &str) -> String {
    let c: Vec<char> = s.chars().collect();
    let mut out = String::with_capacity(s.len() + 8);
    for (i, &ch) in c.iter().enumerate() {
        if !HIGH_PUNCT.contains(&ch) || is_repeat_mark(&c, i) || is_reference(&c, i) {
            out.push(ch);
            continue;
        }
        let follows_punct = i > 0 && HIGH_PUNCT.contains(&c[i - 1]);
        if !follows_punct {
            let trimmed = out.trim_end_matches(' ').len();
            out.truncate(trimmed);
            if !out.is_empty() {
                out.push(if ch == ':' { NBSP } else { NARROW_NBSP });
            }
        }
        out.push(ch);
        if c.get(i + 1)
            .is_some_and(|&n| n.is_alphanumeric() || n == '«' || n == '(')
        {
            out.push(' ');
        }
    }
    out
}

pub fn clean_lines(block: &str) -> Vec<String> {
    let lines: Vec<String> = block.lines().map(clean_inline).collect();
    let start = lines
        .iter()
        .position(|l| !l.is_empty())
        .unwrap_or(lines.len());
    let end = lines
        .iter()
        .rposition(|l| !l.is_empty())
        .map_or(start, |i| i + 1);
    lines[start..end].to_vec()
}

pub use fihirana_core::text::fold;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn straight_quotes_become_french() {
        assert_eq!(
            clean_inline("hoe: \"Zanako Hianao\" (Sal. 2. 7)."),
            "hoe\u{A0}: « Zanako Hianao » (Sal. 2. 7)."
        );
        assert_eq!(clean_inline("\" Momba ahy"), "« Momba ahy");
        assert_eq!(clean_inline("«Aza ela,» hoy izy"), "« Aza ela, » hoy izy");
    }

    #[test]
    fn inline_cleanup() {
        assert_eq!(clean_inline("  Azy  ihany\u{AD} ! "), "Azy ihany\u{202F}!");
        assert_eq!(clean_inline("an'Andriamanitra"), "an’Andriamanitra");
    }

    #[test]
    fn french_spacing() {
        assert_eq!(clean_inline("Hoy Izy:Lazaiko"), "Hoy Izy\u{A0}: Lazaiko");
        assert_eq!(
            clean_inline("Iza moa?Izaho!"),
            "Iza moa\u{202F}? Izaho\u{202F}!"
        );
        assert_eq!(clean_inline("Ahoana ?!"), "Ahoana\u{202F}?!");
        assert_eq!(clean_inline("Jao 3:16"), "Jao 3:16");
        assert_eq!(clean_inline(":,: Tsahiviko :,:"), ":,: Tsahiviko :,:");
    }

    #[test]
    fn lines_are_trimmed() {
        assert_eq!(clean_lines("\nA \n\nB\n \n"), vec!["A", "", "B"]);
    }

    #[test]
    fn folding() {
        assert_eq!(fold("Ahy Jeso hatretý, ..sns."), "ahy jeso hatrety sns");
    }
}
