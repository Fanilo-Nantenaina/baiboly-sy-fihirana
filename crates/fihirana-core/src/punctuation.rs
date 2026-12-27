//! Ponctuation française : une seule règle pour tous les textes que l’app montre.

mod reading;

use Kind::*;

const NBSP: &str = "\u{A0}";
const NARROW_NBSP: &str = "\u{202F}";
const LONGEST_ELISION: usize = 4;
const MENTIONS: [&str; 2] = ["bis", "ter"];

#[derive(Clone, Copy, PartialEq, Debug)]
enum Kind {
    Word,
    /// « :,: »
    Repeat,
    Comma,
    Semicolon,
    Colon,
    Stop,
    Ellipsis,
    /// « ! », « ? », « ?! »
    Exclamation,
    OpenQuote,
    CloseQuote,
    OpenBracket,
    CloseBracket,
    Dash,
}

struct Token {
    kind: Kind,
    text: String,
    spaced: bool,
}

/// Deux signes qui se suivent n’en font qu’un : le plus fort reste.
fn absorbs(before: &Token, after: &Token) -> bool {
    match (before.kind, after.kind) {
        (Comma | Semicolon, Comma | Semicolon | Colon | Stop | Ellipsis | Exclamation)
        | (Stop, Stop | Ellipsis)
        | (Dash, Stop | Ellipsis) => true,
        (Stop, Exclamation) => before.spaced,
        _ => false,
    }
}

fn is_absorbed(before: &Token, after: &Token) -> bool {
    matches!(
        (before.kind, after.kind),
        (Exclamation, Comma | Semicolon | Stop) | (Ellipsis, Stop | Ellipsis) | (Dash, Dash)
    )
}

fn settled(tokens: Vec<Token>) -> Vec<Token> {
    let mut kept: Vec<Token> = Vec::with_capacity(tokens.len());
    for mut token in tokens {
        while kept.last().is_some_and(|last| absorbs(last, &token)) {
            token.spaced = kept.pop().is_some_and(|last| last.spaced);
        }
        match kept.last_mut() {
            Some(last) if is_absorbed(last, &token) => {}
            Some(last) if last.kind == Exclamation && token.kind == Exclamation => {
                last.text.push_str(&token.text);
            }
            _ => kept.push(token),
        }
    }
    kept
}

fn starts_word(token: &Token) -> bool {
    token
        .text
        .trim_start_matches('’')
        .starts_with(char::is_alphabetic)
}

/// « hevitr(a) », « (ha)kanosana » : des lettres qu’on ne chante pas, collées à leur mot.
fn is_elision(tokens: &[Token], open: usize) -> bool {
    let [_, inside, close, ..] = &tokens[open..] else {
        return false;
    };
    close.kind == CloseBracket
        && inside.text.chars().count() <= LONGEST_ELISION
        && inside.text.chars().all(|c| c.is_alphabetic() || c == '’')
        && !MENTIONS.contains(&inside.text.as_str())
}

fn gap(tokens: &[Token], at: usize) -> &'static str {
    let (before, after) = (&tokens[at - 1], &tokens[at]);
    let kept = if after.spaced { " " } else { "" };
    let clings = |c: char| before.text.ends_with(c) && !after.spaced;
    match (before.kind, after.kind) {
        (OpenQuote, _) if before.text == "«" => NBSP,
        (_, CloseQuote) if after.text == "»" => NBSP,
        (OpenQuote | OpenBracket, _) | (_, CloseQuote | CloseBracket | Comma | Stop) => "",
        (_, Colon) => NBSP,
        (_, Semicolon | Exclamation) => NARROW_NBSP,
        (Colon | Repeat | Dash, Ellipsis) => " ",
        (_, Ellipsis) => "",
        (Dash, _) if at == 1 => NBSP,
        (Repeat | Dash, _) | (_, Repeat | Dash) => " ",
        (Word, Word) => kept,
        (Word, OpenBracket) if is_elision(tokens, at) => kept,
        (Word, OpenBracket) if !before.text.ends_with(char::is_alphabetic) => kept,
        (Word, OpenQuote) if clings('’') || clings('-') => "",
        (CloseBracket, Word) if at >= 3 && is_elision(tokens, at - 3) => kept,
        (Ellipsis, Word) if at == 1 || tokens[at - 2].kind == OpenBracket => kept,
        (_, OpenQuote | OpenBracket) => " ",
        (_, Word) if starts_word(after) => " ",
        (Semicolon | Colon | Exclamation, _) => " ",
        _ => kept,
    }
}

fn written(token: &Token, at: usize) -> &str {
    match (token.kind, token.text.as_str()) {
        (Ellipsis, _) => "…",
        (Stop, _) => ".",
        (Dash, _) if at == 0 => "—",
        (Dash, "—") => "—",
        (Dash, _) => "–",
        (_, text) => text,
    }
}

fn line(text: &str) -> String {
    let tokens = settled(reading::tokens(text));
    let mut out = String::with_capacity(text.len() + 16);
    for (at, token) in tokens.iter().enumerate() {
        if at > 0 {
            out.push_str(gap(&tokens, at));
        }
        out.push_str(written(token, at));
    }
    out
}

pub fn french(text: &str) -> String {
    text.split('\n').map(line).collect::<Vec<_>>().join("\n")
}

#[cfg(test)]
mod tests;
