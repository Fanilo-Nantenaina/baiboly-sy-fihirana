//! Versets détachés de leur chapitre, mis en lignes pour être lus seuls.

use crate::model::{BreakKind, Verse};

const UNFINISHED: [char; 7] = [',', ';', ':', '–', ' ', '\u{a0}', '\u{202f}'];

/// « … tia Azy (Isa. 64. 3) » : le renvoi ne se lit pas à voix haute.
fn without_citations(text: &str) -> String {
    let mut kept = String::new();
    let mut rest = text;
    while let Some(start) = rest.find('(') {
        let Some(length) = rest[start..].find(')') else {
            break;
        };
        let end = start + length + 1;
        let cited = rest[start..end].chars().any(|c| c.is_ascii_digit());
        kept.push_str(if cited {
            rest[..start].trim_end()
        } else {
            &rest[..end]
        });
        rest = &rest[end..];
    }
    kept + rest
}

/// Les vers gardent leurs lignes ; la prose se suit.
fn laid_out(verses: &[&Verse]) -> Vec<String> {
    let mut lines: Vec<String> = Vec::new();
    for verse in verses {
        let opens = |at: usize| {
            verse
                .breaks
                .iter()
                .any(|b| b.at as usize == at && b.kind != BreakKind::Paragraph)
        };
        if let Some(line) = lines.last_mut()
            && !opens(0)
        {
            line.push(' ');
        } else {
            lines.push(String::new());
        }
        for (at, letter) in verse.text.chars().enumerate() {
            if at > 0 && opens(at) {
                lines.push(String::new());
            }
            lines.last_mut().expect("une ligne ouverte").push(letter);
        }
    }
    lines
}

pub fn lines(verses: &[&Verse]) -> Vec<String> {
    let mut lines: Vec<String> = laid_out(verses)
        .iter()
        .map(|line| without_citations(line).trim().to_owned())
        .filter(|line| !line.is_empty())
        .collect();
    if let Some(first) = lines.first_mut()
        && first.starts_with(char::is_lowercase)
    {
        first.insert_str(0, "… ");
    }
    if let Some(last) = lines.last_mut() {
        last.truncate(last.trim_end_matches(UNFINISHED).len());
    }
    lines
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::LineBreak;

    fn verse(text: &str, breaks: &[(u32, BreakKind)]) -> Verse {
        Verse {
            n: 1,
            text: text.into(),
            heading: None,
            notes: Vec::new(),
            breaks: breaks
                .iter()
                .map(|(at, kind)| LineBreak {
                    at: *at,
                    kind: *kind,
                })
                .collect(),
        }
    }

    #[test]
    fn poetry_keeps_its_lines_and_prose_runs_on() {
        let line = BreakKind::Line;
        let poem = verse(
            "Tsara Jehovah\u{202f}; Mandrakizay,",
            &[(0, line), (16, line)],
        );
        assert_eq!(lines(&[&poem]), ["Tsara Jehovah\u{202f};", "Mandrakizay"]);
        let prose = [
            verse("Mifalia mandrakariva.", &[(0, BreakKind::Paragraph)]),
            verse("Mivavaha.", &[]),
        ];
        let both: Vec<&Verse> = prose.iter().collect();
        assert_eq!(lines(&both), ["Mifalia mandrakariva. Mivavaha."]);
    }

    #[test]
    fn an_excerpt_leaves_out_citations_and_shows_where_it_is_cut() {
        let cited = verse("ary Izy no miahy anareo (Sal. 55.22).", &[]);
        assert_eq!(lines(&[&cited]), ["… ary Izy no miahy anareo."]);
        let aside = verse("Hazony (fa mahatoky Izy)\u{202f};", &[]);
        assert_eq!(lines(&[&aside]), ["Hazony (fa mahatoky Izy)"]);
    }
}
