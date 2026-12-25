//! Le peu de HTML qu’il faut pour lire une page connue.

pub fn between<'a>(text: &'a str, start: &str, end: &str) -> Option<&'a str> {
    let rest = &text[text.find(start)? + start.len()..];
    Some(&rest[..rest.find(end)?])
}

fn entity(name: &str) -> Option<char> {
    match name {
        "amp" => Some('&'),
        "quot" => Some('"'),
        "nbsp" => Some(' '),
        "lsquo" | "rsquo" => Some('’'),
        "ndash" => Some('–'),
        _ => name
            .strip_prefix('#')?
            .parse()
            .ok()
            .and_then(char::from_u32),
    }
}

fn unescape(text: &str) -> String {
    let mut out = String::new();
    let mut rest = text;
    while let Some(at) = rest.find('&') {
        out.push_str(&rest[..at]);
        rest = &rest[at + 1..];
        let known = rest
            .find(';')
            .and_then(|end| Some((entity(&rest[..end])?, end + 1)));
        match known {
            Some((c, after)) => {
                out.push(c);
                rest = &rest[after..];
            }
            None => out.push('&'),
        }
    }
    out + rest
}

/// Texte sans balises, espaces réunis, apostrophes typographiques.
pub fn text(html: &str) -> String {
    let mut plain = String::new();
    let mut rest = html;
    while let Some(open) = rest.find('<') {
        plain.push_str(&rest[..open]);
        plain.push(' ');
        rest = rest[open..]
            .find('>')
            .map_or("", |end| &rest[open + end + 1..]);
    }
    plain.push_str(rest);
    unescape(&plain)
        .replace(['\'', '‘', '`'], "’")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plain_text() {
        assert_eq!(text("<b>AMIN&#039;NY</b>\n R&amp;D &x"), "AMIN’NY R&D &x");
        assert_eq!(between("a<p>b</p>", "<p>", "</p>"), Some("b"));
    }
}
