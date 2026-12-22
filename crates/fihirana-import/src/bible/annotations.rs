use super::repairs::{self, Tags};
use crate::text::clean_inline;
use regex::Regex;
use std::sync::LazyLock;

static NOTE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"^(?:(?i:na|gr|heb|ar|aram|lat|ampio|izahao)\b|\p{Ll}|Ny (?:dikan|teny Grika|darika|amygdala|olonay)|.* = )")
        .expect("regex valide")
});

#[derive(Debug, Default, PartialEq)]
pub struct Parsed {
    pub text: String,
    pub lead_heading: Option<String>,
    pub trail_heading: Option<String>,
    pub mid_heading: Option<String>,
    pub notes: Vec<String>,
}

enum Piece {
    Text(String),
    Ann(String),
}

#[derive(PartialEq)]
enum Position {
    Lead,
    Mid,
    Trail,
}

fn is_heading(content: &str, pos: &Position) -> bool {
    !NOTE.is_match(content) && (*pos == Position::Lead || content.starts_with("Ny "))
}

fn split_pieces(tagged: &str) -> Vec<Piece> {
    let mut pieces = Vec::new();
    let mut rest = tagged;
    while let Some((text, after)) = rest.split_once("<n>") {
        pieces.push(Piece::Text(text.to_owned()));
        let (content, next) = after.split_once("</n>").unwrap_or((after, ""));
        let cleaned = clean_inline(&content.replace(['[', ']'], " "));
        if !cleaned.is_empty() {
            pieces.push(Piece::Ann(cleaned));
        }
        rest = next;
    }
    pieces.push(Piece::Text(rest.to_owned()));
    pieces
}

pub fn parse(raw: &str) -> (Parsed, Tags) {
    let (tagged, tags) = repairs::normalize(raw);
    (parse_tagged(&tagged), tags)
}

fn parse_tagged(tagged: &str) -> Parsed {
    let pieces = split_pieces(tagged);
    let has_text = |range: &[Piece]| {
        range
            .iter()
            .any(|p| matches!(p, Piece::Text(t) if !t.trim().is_empty()))
    };
    let mut out = Parsed::default();
    if !has_text(&pieces) {
        // Passage entre crochets (absent de certains manuscrits) : c’est du texte.
        let anns: Vec<&str> = pieces
            .iter()
            .filter_map(|p| {
                if let Piece::Ann(a) = p {
                    Some(a.as_str())
                } else {
                    None
                }
            })
            .collect();
        out.text = format!("[{}]", anns.join(" "));
        return out;
    }
    let mut text = String::new();
    for (i, piece) in pieces.iter().enumerate() {
        match piece {
            Piece::Text(t) => {
                text.push(' ');
                text.push_str(t);
            }
            Piece::Ann(a) => {
                let pos = if !has_text(&pieces[..i]) {
                    Position::Lead
                } else if !has_text(&pieces[i + 1..]) {
                    Position::Trail
                } else {
                    Position::Mid
                };
                if !is_heading(a, &pos) {
                    out.notes.push(a.clone());
                    continue;
                }
                let slot = match pos {
                    Position::Lead => &mut out.lead_heading,
                    Position::Trail => &mut out.trail_heading,
                    Position::Mid => &mut out.mid_heading,
                };
                *slot = Some(match slot.take() {
                    Some(prev) => format!("{prev} — {a}"),
                    None => a.clone(),
                });
            }
        }
    }
    out.text = clean_inline(&text);
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn heading_and_note() {
        let (p, _) = parse(
            "<n>[Ny Mpiandry Tsara]</n> Jehovah no Mpiandry ahy. <n>[Na: tsy hanan-java-mahory]</n>",
        );
        assert_eq!(p.lead_heading.as_deref(), Some("Ny Mpiandry Tsara"));
        assert_eq!(p.notes, vec!["Na\u{A0}: tsy hanan-java-mahory"]);
        assert_eq!(p.text, "Jehovah no Mpiandry ahy.");
    }

    #[test]
    fn trailing_heading_announces_next_verse() {
        let (p, _) = parse("taranak'i Heta.<n>[Ny nahafatesan'i Jakoba]</n>");
        assert_eq!(p.trail_heading.as_deref(), Some("Ny nahafatesan’i Jakoba"));
        assert_eq!(p.text, "taranak’i Heta.");
    }

    #[test]
    fn nested_tags_make_one_note() {
        let (p, tags) =
            parse("ny mati-ila. <n>[Gr. efa maina. Ampio hoe: <n>[miandry ny rano]</n>");
        assert_eq!(tags, Tags::Repaired);
        assert_eq!(p.notes.len(), 1);
        assert_eq!(p.text, "ny mati-ila.");
    }

    #[test]
    fn glosses_are_notes() {
        let (p, _) =
            parse("hazo <n>[palma]</n> maro. <n>[Naomy = Mahafinaritra]</n> <n>[Heb; tamara]</n>");
        assert_eq!(p.notes.len(), 3);
        assert!(p.trail_heading.is_none() && p.mid_heading.is_none());
    }

    #[test]
    fn a_comment_on_a_word_is_a_note() {
        let (p, _) = parse("any amin'ny helo.<n>[Ny teny Grika adika hoe manafintohina]</n>");
        assert_eq!(p.notes.len(), 1);
        assert!(p.trail_heading.is_none());
    }

    #[test]
    fn bracketed_verse_stays_text() {
        let (p, _) = parse("<n>[fa Jesosy kosa nankany an-tendrombohitra Oliva.]</n>");
        assert_eq!(p.text, "[fa Jesosy kosa nankany an-tendrombohitra Oliva.]");
        assert!(p.lead_heading.is_none());
    }

    #[test]
    fn unclosed_heading_is_recovered() {
        let (p, _) = parse("<n>[Saotra nataon'i Paoly. Ary faly aho.");
        assert_eq!(p.lead_heading.as_deref(), Some("Saotra nataon’i Paoly"));
        assert_eq!(p.text, "Ary faly aho.");
    }
}
