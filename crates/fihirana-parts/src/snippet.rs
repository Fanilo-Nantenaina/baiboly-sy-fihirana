//! L’extrait montré avec un résultat, choisi et marqué comme le fait FTS5 dans l’app Android.

use fihirana_core::text::fold;
use std::ops::Range;

const LENGTH: usize = 14;
const OPEN: char = '\u{2}';
const CLOSE: char = '\u{3}';
const MORE: char = '…';
const NEW_TERM: u32 = 1000;
const AT_START: u32 = 120;
const AT_SENTENCE: u32 = 100;

struct Token {
    place: Range<usize>,
    /// Rang du mot cherché qui commence ce mot.
    term: Option<usize>,
}

fn tokens(text: &str, terms: &[String]) -> Vec<Token> {
    let mut places: Vec<Range<usize>> = Vec::new();
    for (at, c) in text.char_indices().filter(|(_, c)| c.is_alphanumeric()) {
        let end = at + c.len_utf8();
        match places.last_mut() {
            Some(place) if place.end == at => place.end = end,
            _ => places.push(at..end),
        }
    }
    let term = |place: &Range<usize>| {
        let word = fold(&text[place.clone()]);
        terms.iter().position(|term| word.starts_with(term))
    };
    places
        .into_iter()
        .map(|place| Token {
            term: term(&place),
            place,
        })
        .collect()
}

/// Le mot suit un point ou deux-points et une espace.
fn opens_sentence(text: &str, token: &Token) -> bool {
    let before = &text[..token.place.start];
    let trimmed = before.trim_end_matches([' ', '\t', '\n', '\r']);
    trimmed.len() < before.len() && trimmed.ends_with(['.', ':'])
}

/// Valeur d’un extrait commençant à `start`, et le départ qui le centrerait.
fn score(tokens: &[Token], terms: usize, start: usize) -> (u32, usize) {
    let mut seen = vec![false; terms];
    let (mut score, mut first, mut last) = (0, None, start);
    for (at, token) in tokens.iter().enumerate().skip(start).take(LENGTH) {
        if let Some(term) = token.term {
            score += if seen[term] { 1 } else { NEW_TERM };
            seen[term] = true;
            first.get_or_insert(at);
            last = at + 1;
        }
    }
    let first = first.unwrap_or(start);
    let centered = first.saturating_sub(LENGTH.saturating_sub(last - first) / 2);
    (score, centered.min(tokens.len().saturating_sub(LENGTH)))
}

fn best_start(text: &str, tokens: &[Token], terms: usize) -> usize {
    let sentences: Vec<usize> = (0..tokens.len())
        .filter(|at| *at == 0 || opens_sentence(text, &tokens[*at]))
        .collect();
    let (mut best, mut start) = (0, 0);
    for at in (0..tokens.len()).filter(|at| tokens[*at].term.is_some()) {
        let (value, centered) = score(tokens, terms, at);
        if value > best {
            (best, start) = (value, centered);
        }
        let before = sentences.iter().rev().find(|sentence| **sentence <= at);
        let Some(&sentence) = before.filter(|_| tokens.len() > LENGTH) else {
            continue;
        };
        if sentence < at {
            let bonus = if sentence == 0 { AT_START } else { AT_SENTENCE };
            let value = score(tokens, terms, sentence).0 + bonus;
            if value > best {
                (best, start) = (value, sentence);
            }
        }
    }
    start
}

pub fn snippet(text: &str, terms: &[String]) -> String {
    let tokens = tokens(text, terms);
    let start = best_start(text, &tokens, terms.len());
    let shown = &tokens[start..(start + LENGTH).min(tokens.len())];
    let (Some(first), Some(last)) = (shown.first(), shown.last()) else {
        return text.to_owned();
    };
    let whole_end = start + shown.len() == tokens.len();
    let mut at = if start == 0 { 0 } else { first.place.start };
    let mut out = String::new();
    if start > 0 {
        out.push(MORE);
    }
    for token in shown.iter().filter(|token| token.term.is_some()) {
        out.push_str(&text[at..token.place.start]);
        out.push(OPEN);
        out.push_str(&text[token.place.clone()]);
        out.push(CLOSE);
        at = token.place.end;
    }
    if whole_end {
        out.push_str(&text[at..]);
    } else {
        out.push_str(&text[at..last.place.end]);
        out.push(MORE);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shows_the_words_around_the_match() {
        let terms = ["fitiavana".to_owned()];
        assert_eq!(
            snippet("Andriamanitra dia Fitiavana.", &terms),
            "Andriamanitra dia \u{2}Fitiavana\u{3}."
        );
        let long = format!("{}ny fitiavana{}", "teny ".repeat(20), " hafa".repeat(20));
        let shown = snippet(&long, &terms);
        assert!(shown.starts_with("…teny") && shown.ends_with("hafa…"));
        assert_eq!(shown.split_whitespace().count(), LENGTH);
    }
}
