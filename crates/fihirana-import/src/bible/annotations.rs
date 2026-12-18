//! Séparation des balises `<n>[…]</n>` du module 1865 : intertitres d'un côté, notes de traduction
//! de l'autre. Tolère les balises imbriquées, non fermées ou orphelines, et les signale.

use crate::text::clean_inline;

use regex::Regex;
use std::sync::LazyLock;

/// Notes : renvoi à l'original (« Na: », « Gr. », « Heb. »…), glose en minuscule, sens d'un nom
/// propre (« Naomy = Mahafinaritra »), explication (« Ny dikan'ny teny… »).
static NOTE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"^(?:(?i:na|gr|heb|ar|aram|lat|ampio|izahao)\b|\p{Ll}|Ny dikan|.* = )")
        .expect("regex valide")
});

#[derive(Debug, Default, PartialEq)]
pub struct Parsed {
    pub text: String,
    /// Intertitre en tête de verset.
    pub lead_heading: Option<String>,
    /// Intertitre en fin de verset : il annonce le verset suivant.
    pub trail_heading: Option<String>,
    /// Intertitre au milieu du texte.
    pub mid_heading: Option<String>,
    pub notes: Vec<String>,
    pub malformed: bool,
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

/// Un intertitre est en tête de verset ; ailleurs, seul un « Ny … » annonce une section.
fn is_heading(content: &str, pos: &Position) -> bool {
    !NOTE.is_match(content) && (*pos == Position::Lead || content.starts_with("Ny "))
}

fn split_pieces(raw: &str) -> (Vec<Piece>, bool) {
    let mut pieces = Vec::new();
    let mut malformed = false;
    let mut rest = raw;
    while let Some(i) = rest.find("<n>") {
        pieces.push(Piece::Text(rest[..i].to_owned()));
        let after = &rest[i + 3..];
        let (content, next) = match after.find("</n>") {
            Some(j) => (&after[..j], &after[j + 4..]),
            None => {
                malformed = true;
                (after, "")
            }
        };
        if content.contains("<n>") {
            malformed = true;
        }
        let cleaned = clean_inline(&content.replace("<n>", " ").replace(['[', ']'], " "));
        if !cleaned.is_empty() {
            pieces.push(Piece::Ann(cleaned));
        }
        rest = next;
    }
    pieces.push(Piece::Text(rest.to_owned()));
    for p in &mut pieces {
        if let Piece::Text(t) = p
            && t.contains("</n>")
        {
            malformed = true;
            *t = t.replace("]</n>", "").replace("</n>", "");
        }
    }
    (pieces, malformed)
}

pub fn parse(raw: &str) -> Parsed {
    let (pieces, malformed) = split_pieces(raw);
    let has_text = |range: &[Piece]| {
        range
            .iter()
            .any(|p| matches!(p, Piece::Text(t) if !t.trim().is_empty()))
    };
    let mut out = Parsed {
        malformed,
        ..Default::default()
    };
    if !has_text(&pieces) {
        // Verset entièrement entre crochets (passage absent de certains manuscrits) : c'est du texte.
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
        let p = parse(
            "<n>[Ny Mpiandry Tsara]</n> Jehovah no Mpiandry ahy. <n>[Na: tsy hanan-java-mahory]</n>",
        );
        assert_eq!(p.lead_heading.as_deref(), Some("Ny Mpiandry Tsara"));
        assert_eq!(p.notes, vec!["Na: tsy hanan-java-mahory"]);
        assert_eq!(p.text, "Jehovah no Mpiandry ahy.");
        assert!(!p.malformed);
    }

    #[test]
    fn trailing_heading_announces_next_verse() {
        let p = parse("taranak'i Heta.<n>[Ny nahafatesan'i Jakoba]</n>");
        assert_eq!(p.trail_heading.as_deref(), Some("Ny nahafatesan’i Jakoba"));
        assert_eq!(p.text, "taranak’i Heta.");
    }

    #[test]
    fn nested_and_unclosed_tags_are_flagged() {
        let p = parse("ny mati-ila. <n>[Gr. efa maina. Ampio hoe: <n>[miandry ny rano]</n>");
        assert!(p.malformed);
        assert_eq!(p.notes.len(), 1);
        assert_eq!(p.text, "ny mati-ila.");
    }

    #[test]
    fn glosses_are_notes() {
        let p =
            parse("hazo <n>[palma]</n> maro. <n>[Naomy = Mahafinaritra]</n> <n>[Heb; tamara]</n>");
        assert_eq!(p.notes.len(), 3);
        assert!(p.trail_heading.is_none() && p.mid_heading.is_none());
    }

    #[test]
    fn bracketed_verse_stays_text() {
        let p = parse("<n>[fa Jesosy kosa nankany an-tendrombohitra Oliva.]</n>");
        assert_eq!(p.text, "[fa Jesosy kosa nankany an-tendrombohitra Oliva.]");
        assert!(p.lead_heading.is_none());
    }

    #[test]
    fn orphan_closing_tag_is_removed() {
        let p = parse("(Sal. 95. 11]</n>.");
        assert!(p.malformed);
        assert_eq!(p.text, "(Sal. 95. 11.");
    }
}
