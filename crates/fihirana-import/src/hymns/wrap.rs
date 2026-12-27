//! La colonne étroite du livre coupe les vers longs ; la suite commence alors par une minuscule.

use super::checks::{usual_length, verse_count};
use super::model::Stanza;
use crate::text::is_left_open;

const LONGEST_VERSE: usize = 52;
const NARROWEST_COLUMN: usize = 17;
const FILLED_LINE: usize = 30;
const ANTHEM_LINE: usize = 25;
const ORPHANS: [&str; 17] = [
    "Aho",
    "Anao",
    "Betlehema",
    "Hianao",
    "Jehovah",
    "Jesoa",
    "Jesosy",
    "Kapiteny",
    "Kristy",
    "Masina",
    "Mpamonjy",
    "Mpanjaka",
    "Paradisa",
    "Ray",
    "Tokana",
    "Tompo",
    "Tsitoha",
];
const OPEN_ENDINGS: [&str; 6] = [" ny", "’ny", " ry", " ilay", " i", "’i"];

fn starts_lowercase(line: &str) -> bool {
    line.starts_with(char::is_lowercase)
}

fn is_verse(line: &str) -> bool {
    line.starts_with(|c: char| c.is_alphabetic() || matches!(c, '’' | '“' | '«' | ':'))
}

fn is_open(line: &str) -> bool {
    line.ends_with('’') || OPEN_ENDINGS.iter().any(|e| line.ends_with(e))
}

fn only_word(line: &str) -> Option<&str> {
    let mut words = line
        .split([' ', '\u{A0}', '\u{202F}'])
        .map(|w| w.trim_matches(|c: char| !c.is_alphabetic()))
        .filter(|w| !w.is_empty() && *w != "ô");
    words.next().filter(|_| words.next().is_none())
}

/// Un nom seul sur sa ligne (« Anao », « Tompo ô ! ») achève un vers trop long pour la colonne.
fn is_orphan(previous: &str, line: &str) -> bool {
    previous.chars().count() >= NARROWEST_COLUMN
        && previous.ends_with(char::is_alphabetic)
        && only_word(line).is_some_and(|w| ORPHANS.contains(&w))
}

fn is_syllable_break(line: &str) -> bool {
    line.ends_with('-') && !line.ends_with("--")
}

fn continues(previous: &str, line: &str) -> bool {
    let joinable = is_verse(previous) && !previous.ends_with(":,:");
    let length = previous.chars().count() + line.chars().count();
    joinable
        && length < LONGEST_VERSE
        && (starts_lowercase(line)
            || line.starts_with("(in-")
            || (line.starts_with(char::is_alphabetic)
                && (is_open(previous) || is_orphan(previous, line))))
}

fn is_filled(line: &str) -> bool {
    line.chars().count() >= FILLED_LINE
}

/// Dans un texte en prose, les minuscules en tête de ligne ne disent rien des coupes.
fn is_prose(lines: &[String]) -> bool {
    let written = lines.iter().filter(|l| !l.is_empty()).count();
    let lowercase = lines.iter().filter(|l| starts_lowercase(l)).count();
    lowercase * 3 > written * 2
}

/// Une phrase par ligne ; une exclamation courte reste avec la phrase qu’elle ouvre.
fn sentences(line: &str) -> Vec<String> {
    let mut sentences = vec![String::new()];
    for word in line.split_inclusive(' ') {
        let current = sentences.last().expect("une phrase au moins");
        let ended = current.trim_end().ends_with(['.', '!', '?']) && is_filled(current);
        if ended && word.starts_with(char::is_uppercase) {
            sentences.push(String::new());
        }
        *sentences.last_mut().expect("une phrase au moins") += word;
    }
    sentences.iter().map(|s| s.trim_end().to_owned()).collect()
}

/// En prose, une ligne pleine ou restée ouverte se lit avec la suivante.
fn runs_on(previous: &str, line: &str) -> bool {
    is_left_open(previous)
        || previous.ends_with('’')
        || (is_filled(previous)
            && previous.ends_with(char::is_alphabetic)
            && starts_lowercase(line))
}

fn reflowed(lines: &[String], runs_on: impl Fn(&str, &str) -> bool) -> Vec<String> {
    let mut reflowed: Vec<String> = Vec::with_capacity(lines.len());
    let mut last = "";
    for line in lines {
        match reflowed.last_mut() {
            Some(previous) if runs_on(last, line) => {
                if !is_syllable_break(previous) && !previous.ends_with('’') {
                    previous.push(' ');
                }
                previous.push_str(line);
            }
            _ => reflowed.push(line.clone()),
        }
        last = line;
    }
    reflowed.iter().flat_map(|line| sentences(line)).collect()
}

/// Un antema aux longues lignes est un texte suivi : seule la ponctuation y finit une ligne.
pub fn join_anthem(stanzas: &mut [Stanza]) -> bool {
    let mut changed = false;
    for Stanza { lines, .. } in stanzas {
        let letters: usize = lines.iter().map(|l| l.chars().count()).sum();
        if letters < lines.len() * ANTHEM_LINE {
            continue;
        }
        let whole = reflowed(lines, |previous, line| {
            runs_on(previous, line)
                || is_syllable_break(previous)
                || (previous.ends_with(char::is_alphabetic)
                    && (starts_lowercase(line)
                        || (is_filled(previous) && line.starts_with(char::is_alphabetic))))
        });
        changed |= whole != *lines;
        *lines = whole;
    }
    changed
}

fn joined(lines: &[String]) -> Vec<String> {
    if is_prose(lines) {
        return reflowed(lines, runs_on);
    }
    let mut joined: Vec<String> = Vec::with_capacity(lines.len());
    for line in lines {
        match joined.last_mut() {
            Some(previous) if continues(previous, line) => {
                if !is_syllable_break(previous) && !previous.ends_with('’') {
                    previous.push(' ');
                }
                match line.strip_prefix("Ny ") {
                    Some(rest) if previous.ends_with('’') => {
                        previous.push_str("ny ");
                        previous.push_str(rest);
                    }
                    _ => previous.push_str(line),
                }
            }
            _ => joined.push(line.clone()),
        }
    }
    joined
}

pub fn join_refrain(lines: &mut Vec<String>) {
    *lines = joined(lines);
}

/// Une strophe qui a déjà autant de vers que les autres n’est pas recollée.
pub fn join(stanzas: &mut [Stanza]) -> bool {
    let whole: Vec<Vec<String>> = stanzas.iter().map(|s| joined(&s.lines)).collect();
    let usual = usual_length(whole.iter().map(|l| verse_count(l)));
    let mut changed = false;
    for (stanza, lines) in stanzas.iter_mut().zip(whole) {
        let already_regular =
            usual.is_some_and(|u| verse_count(&stanza.lines) == u && verse_count(&lines) != u);
        if !already_regular && lines.len() < stanza.lines.len() {
            stanza.lines = lines;
            changed = true;
        }
    }
    changed
}

#[cfg(test)]
mod tests {
    use super::*;

    fn owned(l: &[&str]) -> Vec<String> {
        l.iter().map(|s| s.to_string()).collect()
    }

    fn joined(l: &[&str]) -> Vec<String> {
        super::joined(&owned(l))
    }

    #[test]
    fn a_stanza_as_long_as_its_sisters_keeps_its_verses() {
        let mut song: Vec<Stanza> = [
            ["Fahamarinana tokoa", "No tokin’ny foko"],
            ["Tompo ô, tsarovy", "Ny vahoakanao"],
            ["Ray niandohana", "fony fahizay"],
        ]
        .iter()
        .zip(1..)
        .map(|(l, n)| Stanza {
            n,
            heading: None,
            lines: owned(l),
            refrain_after: false,
        })
        .collect();
        assert!(!join(&mut song));
        assert_eq!(song[2].lines, ["Ray niandohana", "fony fahizay"]);
    }

    #[test]
    fn verses_cut_by_the_column_are_whole_again() {
        assert_eq!(
            joined(&[
                "Tsy mba hisy tonga arý",
                "an-danitra",
                "Raha tsy mandrombaka"
            ]),
            ["Tsy mba hisy tonga arý an-danitra", "Raha tsy mandrombaka"]
        );
        assert_eq!(
            joined(&["Noho ny ota ratsin-", "drazantsika", "He, midanadana"]),
            ["Noho ny ota ratsin-drazantsika", "He, midanadana"]
        );
        assert_eq!(
            joined(&["Ka hifaly amin’", "Andriamanitrao."]),
            ["Ka hifaly amin’Andriamanitrao."]
        );
        assert_eq!(
            joined(&["Ry fanahiko ! ao ny", "Mpamonjy anao."]),
            ["Ry fanahiko ! ao ny Mpamonjy anao."]
        );
    }

    #[test]
    fn an_article_after_an_elision_loses_its_capital() {
        assert_eq!(
            joined(&["Izahay, ry reharehan’", "Ny Fanahy ô !"]),
            ["Izahay, ry reharehan’ny Fanahy ô !"]
        );
    }

    #[test]
    fn a_lone_name_ends_the_verse_above() {
        assert_eq!(
            joined(&["Avy izahay mba hisaotra", "Anao", "Noho ny fitiavanao."]),
            ["Avy izahay mba hisaotra Anao", "Noho ny fitiavanao."]
        );
        assert_eq!(
            joined(&["Mba tariho aho, Jeso", "Tompo\u{A0}ô\u{202F}!"]),
            ["Mba tariho aho, Jeso Tompo\u{A0}ô\u{202F}!"]
        );
        assert_eq!(
            joined(&["Dia omeo ny fonao\u{202F}!", "(in-3)"]),
            ["Dia omeo ny fonao\u{202F}! (in-3)"]
        );
        for kept in [
            ["Hahatody ao", "Anao"],
            ["Zaza izahay mitaraina", "Aminao ;"],
            ["Ho feno fifaliana aho,", "Jeso\u{202F}!"],
        ] {
            assert_eq!(joined(&kept), kept);
        }
    }

    #[test]
    fn repeats_echoes_and_blank_lines_stay_apart() {
        for kept in [
            ["Hira hiraina", ":,: ny Tompon’aina :,:"],
            ["Mbola ho avy ny maraina", "(’lay maraina)"],
            ["Tsara izao", "’lay hery kely"],
            ["", "ho voninahitrao"],
            [":,: Raiso izao :,:", "ry Tompo"],
        ] {
            assert_eq!(joined(&kept), kept);
        }
    }

    #[test]
    fn full_or_open_lines_of_prose_are_joined() {
        assert_eq!(
            joined(&[
                "Ary nony maraina ny",
                "herinandro dia nankany amin’ny fasana",
                "izy ireo,",
                "nitondra zava-manitra",
                "izay efa namboariny.:,:",
                "ary izay hendry",
            ]),
            [
                "Ary nony maraina ny herinandro dia nankany amin’ny fasana izy ireo,",
                "nitondra zava-manitra",
                "izay efa namboariny.:,:",
                "ary izay hendry",
            ]
        );
    }

    #[test]
    fn an_anthem_in_prose_only_stops_at_punctuation() {
        let anthem = |lines: &[&str]| {
            let mut stanzas = [Stanza {
                n: 1,
                lines: owned(lines),
                refrain_after: false,
                heading: None,
            }];
            join_anthem(&mut stanzas);
            stanzas[0].lines.clone()
        };
        assert_eq!(
            anthem(&[
                "Haleloia ! Voninahitra amin’ny avo indrindra ho",
                "Anao, ry Tompon’ny tompo ! Tompo be",
                "fahasoavana, hatramin’izao any an-",
                "danitra ao.",
            ]),
            [
                "Haleloia ! Voninahitra amin’ny avo indrindra ho Anao, ry Tompon’ny tompo !",
                "Tompo be fahasoavana, hatramin’izao any an-danitra ao."
            ]
        );
        let verse = ["He ny aiko", "tsy lalaiko"];
        assert_eq!(anthem(&verse), verse);
    }

    #[test]
    fn long_lines_are_left_alone() {
        let long = [
            "Ho eo am-bavako mandrakariva ny fiderana",
            "azy sy ny voninahitra",
        ];
        assert_eq!(joined(&long), long);
    }
}
