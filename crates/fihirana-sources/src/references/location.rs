//! Chapitres et versets d’une référence, sans son livre.

pub type Place = (u32, u32);
pub type Span = (Place, Place);

/// Le Salamo 119.
const LONGEST_CHAPTER: u32 = 176;

#[derive(Clone, Copy, PartialEq, Debug)]
enum Token {
    Number(u32),
    Mark(char),
}

/// Les lettres d’un demi-verset (« 14a ») sont laissées de côté : l’app montre le verset entier. Le
/// premier signe peut manquer : « 29 10-15 ».
fn tokens(location: &str) -> Vec<Token> {
    let mut out: Vec<Token> = Vec::new();
    let mut number: Option<u32> = None;
    for c in location.chars().chain([' ']) {
        if let Some(digit) = c.to_digit(10) {
            let before = number.unwrap_or(0).saturating_mul(10);
            number = Some(before.saturating_add(digit));
            continue;
        }
        if let Some(number) = number.take() {
            if matches!(out.as_slice(), [Token::Number(_)]) {
                out.push(Token::Mark(':'));
            }
            out.push(Token::Number(number));
        }
        let mark = match c {
            '–' | '—' | '-' => '-',
            ',' | '.' | ':' | ';' => c,
            _ => continue,
        };
        match out.last_mut() {
            Some(Token::Mark(last)) => {
                if *last != '-' {
                    *last = mark;
                }
            }
            Some(Token::Number(_)) => out.push(Token::Mark(mark)),
            None => {}
        }
    }
    while matches!(out.last(), Some(Token::Mark(_))) {
        out.pop();
    }
    out
}

/// Un verset qui existe quelque part, et une plage qui va de l’avant.
fn plausible((from, to): &Span) -> bool {
    let verse = |(chapter, n): &Place| *chapter > 0 && (1..=LONGEST_CHAPTER).contains(n);
    from <= to && verse(from) && verse(to)
}

/// Le premier signe après le premier nombre sépare chapitre et verset ; un livre d’un seul chapitre
/// peut taire le sien.
pub fn verses(location: &str, single_chapter: bool) -> Option<Vec<Span>> {
    let tokens = tokens(location);
    let numbered = !single_chapter || tokens.first() == Some(&Token::Number(1));
    let chapter_mark = match tokens.get(1) {
        Some(Token::Mark(mark @ (',' | '.' | ':'))) if numbered => Some(*mark),
        _ if single_chapter => None,
        _ => return None,
    };
    let mut out: Vec<Span> = Vec::new();
    let mut chapter = 1;
    let mut ranged = false;
    let mut at = 0;
    while let Some(Token::Number(n)) = tokens.get(at) {
        let mark = match tokens.get(at + 1) {
            Some(Token::Mark(mark)) => Some(*mark),
            _ => None,
        };
        if mark.is_some() && mark == chapter_mark {
            chapter = *n;
        } else if ranged {
            out.last_mut()?.1 = (chapter, *n);
            ranged = false;
        } else {
            out.push(((chapter, *n), (chapter, *n)));
        }
        ranged |= mark == Some('-');
        at += 2;
    }
    (at > tokens.len() && !out.is_empty() && out.iter().all(plausible)).then_some(out)
}

pub fn merged(ranges: Vec<Span>) -> Vec<Span> {
    let mut out: Vec<Span> = Vec::new();
    for (from, to) in ranges {
        match out.last_mut() {
            Some((start, end)) if end.0 == from.0 && *start <= from && from.1 <= end.1 + 1 => {
                *end = to.max(*end);
            }
            _ => out.push((from, to)),
        }
    }
    out
}

pub fn written(ranges: &[Span]) -> String {
    let mut out = String::new();
    let mut chapter = 0;
    for &((c, v), (c2, v2)) in ranges {
        if chapter == 0 {
            out += &format!("{c}:{v}");
        } else if c == chapter {
            out += &format!(", {v}");
        } else {
            out += &format!("\u{202F}; {c}:{v}");
        }
        if c2 != c {
            out += &format!("-{c2}:{v2}");
        } else if v2 != v {
            out += &format!("-{v2}");
        }
        chapter = c2;
    }
    out
}
