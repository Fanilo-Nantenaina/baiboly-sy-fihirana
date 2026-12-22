//! Signes d’une strophe perdue, répétée ou mal coupée par la source.

use super::model::Stanza;
use crate::text::fold;

fn verses(stanza: &Stanza) -> impl Iterator<Item = &String> {
    stanza.lines.iter().filter(|l| !l.is_empty())
}

fn folded(stanza: &Stanza) -> String {
    verses(stanza)
        .map(|l| fold(l))
        .collect::<Vec<_>>()
        .join(" ")
}

pub fn verse_count(lines: &[String]) -> usize {
    lines.iter().filter(|l| !l.is_empty()).count()
}

/// Le nombre de vers partagé par au moins la moitié des strophes.
pub fn usual_length(counts: impl Iterator<Item = usize>) -> Option<usize> {
    let mut lengths: Vec<usize> = counts.collect();
    lengths.sort_unstable();
    let middle = *lengths.get(lengths.len() / 2)?;
    let agreeing = lengths.iter().filter(|l| **l == middle).count();
    (lengths.len() > 1 && agreeing * 2 >= lengths.len()).then_some(middle)
}

pub fn doubts(stanzas: &[Stanza]) -> Vec<String> {
    let mut found = Vec::new();
    for (i, stanza) in stanzas.iter().enumerate() {
        let text = folded(stanza);
        if let Some(twin) = stanzas[..i].iter().find(|s| folded(s) == text) {
            found.push(format!("strophe {} identique à la {}", stanza.n, twin.n));
        }
    }
    if let Some(usual) = usual_length(stanzas.iter().map(|s| verse_count(&s.lines))) {
        for stanza in stanzas {
            let count = verse_count(&stanza.lines);
            if count != usual {
                found.push(format!(
                    "strophe {} : {count} vers au lieu de {usual}",
                    stanza.n
                ));
            }
        }
    }
    found
}

#[cfg(test)]
mod tests {
    use super::*;

    fn stanza(n: u32, lines: &[&str]) -> Stanza {
        Stanza {
            n,
            heading: None,
            lines: lines.iter().map(|s| s.to_string()).collect(),
            refrain_after: false,
        }
    }

    #[test]
    fn merged_and_repeated_stanzas_are_reported() {
        let song = [
            stanza(1, &["A", "B", "D", "E"]),
            stanza(2, &["Fitiavana", "Lehibe"]),
            stanza(3, &["Fitiavana !", "", "Lehibe"]),
        ];
        assert_eq!(
            doubts(&song),
            [
                "strophe 3 identique à la 2",
                "strophe 1 : 4 vers au lieu de 2"
            ]
        );
    }

    #[test]
    fn regular_songs_raise_nothing() {
        let song = [stanza(1, &["A", "B"]), stanza(2, &["D", "E"])];
        assert!(doubts(&song).is_empty());
        assert!(doubts(&song[..1]).is_empty());
    }
}
