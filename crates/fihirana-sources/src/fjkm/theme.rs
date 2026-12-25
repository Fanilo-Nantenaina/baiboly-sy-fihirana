//! Thèmes que la FJKM écrit le plus souvent tout en capitales.

use super::title::{ACRONYMS, capitalized};

const NAMES: [&str; 8] = [
    "andriamanitra",
    "baiboly",
    "jesoa",
    "jesosy",
    "kristiana",
    "kristy",
    "mesia",
    "mpamonjy",
];
/// « Tompo », « Tompontsika », « Andriamanitrao »
const HONOURED: [&str; 2] = ["tompo", "andriamani"];
/// « Fanahy Masina », « Soratra Masina »
const HOLY: [&str; 2] = ["Fanahy ", "Soratra "];
const JOINTS: [char; 2] = ['’', '-'];

fn word(written: &str) -> String {
    let shouted = written.chars().any(char::is_alphabetic) && written == written.to_uppercase();
    if !shouted || ACRONYMS.contains(&written) {
        return written.to_owned();
    }
    let lower = written.to_lowercase();
    let bare = lower.trim_matches(|c: char| !c.is_alphanumeric());
    if NAMES.contains(&bare) || HONOURED.iter().any(|name| bare.starts_with(name)) {
        capitalized(&lower)
    } else {
        lower
    }
}

pub fn read(theme: &str) -> String {
    let joined = theme.replace(" -", "-");
    let quiet: String = joined
        .split_inclusive(|c: char| c == ' ' || JOINTS.contains(&c))
        .map(|part| {
            let end = part.trim_end_matches(|c: char| c == ' ' || JOINTS.contains(&c));
            word(end) + &part[end.len()..]
        })
        .collect();
    let holy = HOLY.iter().fold(quiet, |text, name| {
        let lower = name.to_lowercase();
        text.replace(&format!("{lower}masina"), &format!("{name}Masina"))
            .replace(&format!("{name}masina"), &format!("{name}Masina"))
    });
    capitalized(&holy)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn themes_are_written_like_sentences() {
        for (theme, expected) in [
            ("IAINO NY FIADANAN’NY TOMPO", "Iaino ny fiadanan’ny Tompo"),
            (
                "MIASA AO AMIN’NY MINO NY FANAHY MASINA",
                "Miasa ao amin’ny mino ny Fanahy Masina",
            ),
            (
                "LEHIBE NY VONINAHITR’ANDRIAMANITRA",
                "Lehibe ny voninahitr’Andriamanitra",
            ),
            (
                "MANEHO NY MAHA -ANDRIAMANITRA AZY NY TOMPO",
                "Maneho ny maha-Andriamanitra azy ny Tompo",
            ),
            (
                "MIARAHA MANDEHA AMIN’NY TOMPO ANDRIAMANITRAO",
                "Miaraha mandeha amin’ny Tompo Andriamanitrao",
            ),
            (
                "MANAIKY AN’I JESOA MESIA NY MINO",
                "Manaiky an’i Jesoa Mesia ny mino",
            ),
            ("An’NY TOMPO ny fanjakana", "An’ny Tompo ny fanjakana"),
            ("MAHANDRASA, HO AVY NY TOMPO", "Mahandrasa, ho avy ny Tompo"),
            (
                "Ankatoavy ny fitarihan’ny Fanahy Masina",
                "Ankatoavy ny fitarihan’ny Fanahy Masina",
            ),
        ] {
            assert_eq!(read(theme), expected);
            assert_eq!(read(expected), expected);
        }
    }
}
