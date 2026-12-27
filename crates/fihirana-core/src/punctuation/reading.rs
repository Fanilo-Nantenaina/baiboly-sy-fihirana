//! Découpe un texte en mots et en signes.

use super::Kind::{self, *};
use super::Token;

const SOFT_HYPHEN: char = '\u{AD}';
const SHORTEST_SENTENCE_END: usize = 3;

fn is_dash(c: char) -> bool {
    matches!(c, '-' | '–' | '—')
}

fn is_dot(c: char) -> bool {
    matches!(c, '.' | '…')
}

fn starts_with(c: &[char], at: usize, mark: &str) -> bool {
    mark.chars()
        .enumerate()
        .all(|(i, expected)| c.get(at + i) == Some(&expected))
}

fn next_written(c: &[char], at: usize) -> Option<char> {
    c.get(at..)?.iter().find(|c| !c.is_whitespace()).copied()
}

/// « 3:16 », « 1,5 », « S.AFF », « fjkm.mg », « maha-olona » : le signe est dans le mot.
fn is_inside_word(c: &[char], start: usize, at: usize) -> bool {
    let next = c.get(at + 1).copied();
    let previous = (at > start).then(|| c[at - 1]);
    let digits =
        previous.is_some_and(|c| c.is_ascii_digit()) && next.is_some_and(|c| c.is_ascii_digit());
    match c[at] {
        ':' => digits || starts_with(c, at + 1, "//"),
        ',' => digits,
        '.' => {
            let letters = c[start..at].iter().rev();
            let word: Vec<_> = letters.take_while(|c| c.is_alphabetic()).collect();
            let is_whole = word.len() >= SHORTEST_SENTENCE_END
                || (!word.is_empty() && word.iter().all(|c| c.is_lowercase()));
            let sentence_ends = is_whole && next.is_some_and(char::is_uppercase);
            previous.is_some() && next.is_some_and(char::is_alphanumeric) && !sentence_ends
        }
        mark if is_dash(mark) => {
            let before_bracket =
                next.is_some_and(char::is_whitespace) && next_written(c, at + 1) == Some('(');
            !next.is_some_and(is_dash) && !before_bracket
        }
        _ => false,
    }
}

fn is_mark(c: char) -> bool {
    is_dash(c) || is_dot(c) || ",;:!?«»“”„\"()[]".contains(c)
}

fn word_end(c: &[char], start: usize) -> usize {
    let mut at = start + 1;
    while at < c.len()
        && !c[at].is_whitespace()
        && (!is_mark(c[at]) || is_inside_word(c, start, at))
    {
        at += 1;
    }
    at
}

/// « . . . » s’écrit parfois avec des espaces.
fn dots_end(c: &[char], start: usize) -> usize {
    let mut end = start + 1;
    let mut at = end;
    while at < c.len() && (is_dot(c[at]) || c[at].is_whitespace()) {
        at += 1;
        if is_dot(c[at - 1]) {
            end = at;
        }
    }
    end
}

fn run_end(c: &[char], start: usize, belongs: impl Fn(char) -> bool) -> usize {
    start + c[start..].iter().take_while(|&&c| belongs(c)).count()
}

fn opens_dash(c: &[char], at: usize, end: usize, before: &[Token], spaced: bool) -> bool {
    let next = c.get(end).copied();
    let numbering = matches!(before, [Token { kind: Word, text, .. }]
        if text.chars().all(|c| c.is_ascii_digit()));
    let after_word = !spaced && before.last().is_some_and(|last| last.kind == Word);
    let detached = next.is_none_or(|c| c.is_whitespace() || is_mark(c));
    let in_bracket = before.last().is_some_and(|last| last.kind == OpenBracket);
    let opens_sentence =
        next.is_some_and(|c| c.is_uppercase() || c == '’' || (in_bracket && c.is_alphabetic()));
    if end - at > 1 {
        return true;
    }
    !numbering
        && if after_word {
            next_written(c, end) == Some('(')
        } else {
            detached || opens_sentence
        }
}

pub(super) fn tokens(text: &str) -> Vec<Token> {
    let c: Vec<char> = text
        .chars()
        .filter(|&c| c != SOFT_HYPHEN)
        .map(|c| match c {
            '\'' | '‘' | '`' => '’',
            other => other,
        })
        .collect();
    let mut tokens: Vec<Token> = Vec::new();
    let mut quotes: Vec<char> = Vec::new();
    let mut at = 0;
    while at < c.len() {
        let blanks = run_end(&c, at, char::is_whitespace);
        let spaced = blanks > at;
        at = blanks;
        let Some(&mark) = c.get(at) else { break };
        let (kind, end): (Kind, usize) = match mark {
            ':' if starts_with(&c, at, ":,:") => (Repeat, at + 3),
            ':' => (Colon, at + 1),
            ',' => (Comma, at + 1),
            ';' => (Semicolon, at + 1),
            '!' | '?' => (Exclamation, run_end(&c, at, |c| matches!(c, '!' | '?'))),
            '(' | '[' => (OpenBracket, at + 1),
            ')' | ']' => (CloseBracket, at + 1),
            '«' | '“' | '„' => (OpenQuote, at + 1),
            '»' | '”' => (CloseQuote, at + 1),
            '"' => {
                let detached = c
                    .get(at + 1)
                    .is_none_or(|&c| c.is_whitespace() || is_mark(c));
                let starts = spaced
                    || tokens
                        .last()
                        .is_none_or(|last| matches!(last.kind, OpenBracket | OpenQuote));
                let opens = starts && (quotes.is_empty() || !detached);
                (if opens { OpenQuote } else { CloseQuote }, at + 1)
            }
            dot if is_dot(dot) => {
                let end = dots_end(&c, at);
                let dots = c[at..end].iter().filter(|&&c| is_dot(c)).count();
                let goes_on = dots == 2 && c.get(end).is_some_and(|c| c.is_alphabetic());
                let cut = dots > 2 || goes_on || c[at..end].contains(&'…');
                (if cut { Ellipsis } else { Stop }, end)
            }
            dash if is_dash(dash) => {
                let end = run_end(&c, at, is_dash);
                if opens_dash(&c, at, end, &tokens, spaced) {
                    (Dash, end)
                } else {
                    (Word, word_end(&c, at))
                }
            }
            _ => (Word, word_end(&c, at)),
        };
        let text = match kind {
            OpenQuote => {
                let nested = mark != '«' && !quotes.is_empty();
                quotes.push(if nested { '“' } else { '«' });
                quotes[quotes.len() - 1].to_string()
            }
            CloseQuote if quotes.pop() == Some('“') => "”".to_owned(),
            CloseQuote => "»".to_owned(),
            _ => c[at..end].iter().collect(),
        };
        tokens.push(Token { kind, text, spaced });
        at = end;
    }
    tokens
}
