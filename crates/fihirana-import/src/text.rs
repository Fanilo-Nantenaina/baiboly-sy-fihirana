use crate::citation_style;
use fihirana_core::punctuation::french;
use regex::Regex;
use std::sync::LazyLock;

static ELISION: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)([b-df-hj-np-tv-z])’ ([aeiouàèìòô]|ny\b)").expect("regex valide")
});

pub fn clean_inline(s: &str) -> String {
    citation_style::uniform(&ELISION.replace_all(&french(s), "$1’$2"))
}

pub fn clean_lines(block: &str) -> Vec<String> {
    let lines: Vec<String> = block.lines().map(clean_inline).collect();
    let start = lines
        .iter()
        .position(|l| !l.is_empty())
        .unwrap_or(lines.len());
    let end = lines
        .iter()
        .rposition(|l| !l.is_empty())
        .map_or(start, |i| i + 1);
    lines[start..end].to_vec()
}

const LINKING_WORDS: [&str; 15] = [
    "amin", "ary", "dia", "fa", "ho", "i", "ilay", "izay", "ka", "moa", "noho", "ny", "ry", "sady",
    "sy",
];

/// Une ligne qui s’arrête sur « ny » ou « sy » a été coupée par la largeur de la page.
pub fn is_left_open(line: &str) -> bool {
    let line = line.trim_end();
    let word = line
        .rsplit(|c: char| !c.is_alphabetic() && c != '-')
        .next()
        .unwrap_or_default();
    let cut_word = word.len() > 1 && word.ends_with('-');
    cut_word || LINKING_WORDS.contains(&word.to_lowercase().as_str())
}

pub use fihirana_core::text::fold;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_line_is_punctuated_and_its_citations_made_uniform() {
        assert_eq!(
            clean_inline("hoe: \"Zanako Hianao\" (Sal. 2. 7)."),
            "hoe\u{A0}: «\u{A0}Zanako Hianao\u{A0}» (Sal. 2:7)."
        );
        assert_eq!(clean_inline("Jaona 3:16"), "Jaona 3:16");
    }

    #[test]
    fn an_elision_touches_the_next_word() {
        assert_eq!(clean_inline("ho an' ny rahalahy"), "ho an’ny rahalahy");
        assert_eq!(clean_inline("Zanak’ Andriamanitra"), "Zanak’Andriamanitra");
        assert_eq!(clean_inline("Rah’ tsy ho’ aho"), "Rah’ tsy ho’ aho");
    }

    #[test]
    fn lines_cut_by_the_page_are_recognised() {
        for cut in ["Ary nony maraina ny", "fandevona sy ", "mandra-", "an’i"] {
            assert!(is_left_open(cut), "{cut}");
        }
        for whole in [
            "Ary ny bibi-dia",
            "omeo azy -",
            "Amena.",
            "manao hoe\u{A0}:",
            "mino ny,",
        ] {
            assert!(!is_left_open(whole), "{whole}");
        }
    }

    #[test]
    fn lines_are_trimmed() {
        assert_eq!(clean_lines("\nA \n\nB\n \n"), vec!["A", "", "B"]);
    }

    #[test]
    fn folding() {
        assert_eq!(fold("Ahy Jeso hatretý, ..sns."), "ahy jeso hatrety sns");
    }
}
