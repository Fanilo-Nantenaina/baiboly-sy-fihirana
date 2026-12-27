//! Ponctuation mal espacée ou doublée.

use regex::Regex;
use std::sync::LazyLock;

fn rule(pattern: &str) -> Regex {
    Regex::new(pattern).expect("regex valide")
}

static RULES: LazyLock<[(Regex, &str); 8]> = LazyLock::new(|| {
    [
        (rule(r"\s+([.,])"), "$1"),
        (rule(r",(\p{L})"), ", $1"),
        (rule(r"([,;])-\s*"), "$1 - "),
        (rule(r"(\p{L})\("), "$1 ("),
        (rule(r"\.{3,}"), "…"),
        (rule(r"\.\."), "."),
        (rule(r"([?!])\.$"), "$1"),
        (rule(r"\s*;\.$"), "."),
    ]
});

pub fn tidy(text: &str) -> String {
    RULES.iter().fold(text.to_owned(), |text, (pattern, with)| {
        pattern.replace_all(&text, *with).into_owned()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stops_are_closed_up() {
        assert_eq!(
            tidy("telo mirahalahy , dia Sema"),
            "telo mirahalahy, dia Sema"
        );
        assert_eq!(
            tidy("ambanintsika ,ary firenena"),
            "ambanintsika, ary firenena"
        );
        assert_eq!(tidy("nanaratsy ahy,- fa"), "nanaratsy ahy, - fa");
        assert_eq!(tidy("ny zanakao.."), "ny zanakao.");
        assert_eq!(tidy("ny tsi-finoako. ."), "ny tsi-finoako.");
        assert_eq!(tidy("hovonjena\u{202F}? ."), "hovonjena\u{202F}?");
        assert_eq!(tidy("ho azy ihany\u{202F}; ."), "ho azy ihany.");
        assert_eq!(tidy("Fiadanana ....."), "Fiadanana…");
        assert_eq!(tidy("androany(Isa 29. 10)"), "androany (Isa 29. 10)");
    }

    #[test]
    fn sound_text_is_untouched() {
        let text = "Ary hoy Izy\u{A0}: Iza moa\u{202F}? (Isa. 42:1-4).";
        assert_eq!(tidy(text), text);
    }
}
