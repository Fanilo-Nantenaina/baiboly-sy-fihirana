//! « Jesosy » dans les textes communs ; la FJKM et l’Eglizy Katolika disent « Jesoa », sauf en chantant le FFPM.

use crate::liturgy::{Quoted, Step};
use crate::model::{
    Hit, HitGroup, Hymn, HymnSummary, Link, Passage, PassageVerse, SearchResults, Section, Stanza,
    Verse,
};
use crate::prayers::{Prayer, PrayerGroup};

const SAID: [(&str, &str); 3] = [
    ("Jesosy", "Jesoa"),
    ("JESOSY", "JESOA"),
    ("jesosy", "jesoa"),
];

/// Ce recueil se chante partout tel qu’il est imprimé.
const AS_PRINTED: &str = "ffpm";

pub fn is_as_printed(hymnal: &str) -> bool {
    hymnal == AS_PRINTED
}

fn said(text: &str) -> String {
    let start = text.to_owned();
    SAID.iter()
        .fold(start, |text, (from, to)| text.replace(from, to))
}

/// Là où tombe le caractère `at` de `text` une fois le nom changé avant lui.
fn moved(text: &str, at: usize) -> usize {
    let before: String = text.chars().take(at).collect();
    said(&before).chars().count()
}

fn stretch(text: &str, at: usize, len: usize) -> (usize, usize) {
    let start = moved(text, at);
    (start, moved(text, at + len) - start)
}

/// Texte où le nom se dit « Jesoa ».
pub trait SayJesoa {
    fn say_jesoa(&mut self);
}

impl SayJesoa for String {
    fn say_jesoa(&mut self) {
        if SAID.iter().any(|(from, _)| self.contains(from)) {
            *self = said(self);
        }
    }
}

impl<T: SayJesoa> SayJesoa for Option<T> {
    fn say_jesoa(&mut self) {
        self.iter_mut().for_each(SayJesoa::say_jesoa);
    }
}

impl<T: SayJesoa> SayJesoa for Vec<T> {
    fn say_jesoa(&mut self) {
        self.iter_mut().for_each(SayJesoa::say_jesoa);
    }
}

impl<A: SayJesoa, B: SayJesoa> SayJesoa for (A, B) {
    fn say_jesoa(&mut self) {
        self.0.say_jesoa();
        self.1.say_jesoa();
    }
}

impl SayJesoa for Verse {
    fn say_jesoa(&mut self) {
        for line in &mut self.breaks {
            line.at = moved(&self.text, line.at as usize) as u32;
        }
        self.text.say_jesoa();
        self.heading.say_jesoa();
        self.notes.say_jesoa();
    }
}

impl SayJesoa for PassageVerse {
    fn say_jesoa(&mut self) {
        let Self { verse, links, .. } = self;
        for Link { note, at, len, .. } in links {
            let text = match note {
                Some(rank) => verse.notes.get(*rank as usize),
                None => Some(&verse.text),
            };
            if let Some(text) = text {
                let (start, length) = stretch(text, *at as usize, *len as usize);
                (*at, *len) = (start as u32, length as u32);
            }
        }
        verse.say_jesoa();
    }
}

impl SayJesoa for Passage {
    fn say_jesoa(&mut self) {
        self.verses.say_jesoa();
    }
}

impl SayJesoa for Section {
    fn say_jesoa(&mut self) {
        self.part.say_jesoa();
        self.title.say_jesoa();
    }
}

impl SayJesoa for Stanza {
    fn say_jesoa(&mut self) {
        self.heading.say_jesoa();
        self.lines.say_jesoa();
    }
}

impl SayJesoa for Hymn {
    fn say_jesoa(&mut self) {
        if is_as_printed(&self.hymnal) {
            return;
        }
        self.section.say_jesoa();
        self.title.say_jesoa();
        self.subtitle.say_jesoa();
        self.note.say_jesoa();
        self.first_line.say_jesoa();
        self.stanzas.say_jesoa();
        self.refrain.say_jesoa();
    }
}

impl SayJesoa for HymnSummary {
    fn say_jesoa(&mut self) {
        self.first_line.say_jesoa();
        self.section.say_jesoa();
    }
}

impl SayJesoa for Hit {
    fn say_jesoa(&mut self) {
        if self.target.split(' ').next().is_some_and(is_as_printed) {
            return;
        }
        self.label.say_jesoa();
        self.snippet.say_jesoa();
    }
}

impl SayJesoa for HitGroup {
    fn say_jesoa(&mut self) {
        self.hits.say_jesoa();
    }
}

impl SayJesoa for SearchResults {
    fn say_jesoa(&mut self) {
        self.hymns.say_jesoa();
        self.prayers.say_jesoa();
        self.verses.say_jesoa();
    }
}

impl SayJesoa for Step {
    fn say_jesoa(&mut self) {
        for Quoted { line, at, len, .. } in &mut self.links {
            if let Some(text) = self.lines.get(*line) {
                (*at, *len) = stretch(text, *at, *len);
            }
        }
        self.lines.say_jesoa();
    }
}

impl SayJesoa for Prayer {
    fn say_jesoa(&mut self) {
        self.title.say_jesoa();
        self.subtitle.say_jesoa();
        self.steps.say_jesoa();
    }
}

impl SayJesoa for PrayerGroup {
    fn say_jesoa(&mut self) {
        self.title.say_jesoa();
        self.prayers.say_jesoa();
    }
}

/// Débuts de mots qui répondent à un mot cherché : « jesoa » trouve aussi « Jesosy », « jesoanay » « Jesosinay ».
pub fn spellings(term: &str) -> Vec<String> {
    let common = term.strip_prefix("jesoa").map(|rest| match rest {
        "" => "jesos".to_owned(),
        owner => format!("jesosi{owner}"),
    });
    [term.to_owned()].into_iter().chain(common).collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::{BreakKind, LineBreak};

    fn renamed<T: SayJesoa>(mut text: T) -> T {
        text.say_jesoa();
        text
    }

    #[test]
    fn every_form_of_the_name() {
        let said = |text: &str| renamed(text.to_owned());
        assert_eq!(said("Ry Jesosy Tompo ô"), "Ry Jesoa Tompo ô");
        assert_eq!(said("JESOSY KRISTY"), "JESOA KRISTY");
        assert_eq!(said("Barjesosy"), "Barjesoa");
        for kept in ["Jeso Sakaizanay", "ry Jesoa", "Jesorona", "fitiavana"] {
            assert_eq!(said(kept), kept);
        }
    }

    #[test]
    fn breaks_and_links_stay_on_their_words() {
        let text = "Hoy Jesosy : avia (Jao. 1:1) ry Jesosy, mba";
        let place = |text: &str, word: &str| text[..text.find(word).unwrap()].chars().count();
        let verse = renamed(PassageVerse {
            chapter: 1,
            verse: Verse {
                n: 1,
                text: text.into(),
                heading: Some("Ny nataon’i Jesosy".into()),
                notes: vec!["Na : an’i Jesosy. Jao. 2:1".into()],
                breaks: ["Hoy", "avia", "mba"]
                    .map(|word| LineBreak {
                        at: place(text, word) as u32,
                        kind: BreakKind::Line,
                    })
                    .into(),
            },
            links: vec![
                Link {
                    note: None,
                    at: place(text, "Jao") as u32,
                    len: 8,
                    query: "JHN 1:1".into(),
                },
                Link {
                    note: Some(0),
                    at: 18,
                    len: 8,
                    query: "JHN 2:1".into(),
                },
            ],
        });
        let Verse {
            text,
            heading,
            notes,
            breaks,
            ..
        } = verse.verse;
        assert_eq!(text, "Hoy Jesoa : avia (Jao. 1:1) ry Jesoa, mba");
        assert_eq!(heading.as_deref(), Some("Ny nataon’i Jesoa"));
        let from = |text: &str, at: u32| text.chars().skip(at as usize).collect::<String>();
        let opened: Vec<String> = breaks.iter().map(|b| from(&text, b.at)).collect();
        assert!(opened[1].starts_with("avia") && opened[2] == "mba");
        assert!(from(&text, verse.links[0].at).starts_with("Jao. 1:1)"));
        assert_eq!(from(&notes[0], verse.links[1].at), "Jao. 2:1");
        assert_eq!(verse.links[1].len, 8);
    }

    #[test]
    fn jesoa_finds_both_names() {
        assert_eq!(spellings("jesoa"), ["jesoa", "jesos"]);
        assert_eq!(spellings("jesoanay"), ["jesoanay", "jesosinay"]);
        assert_eq!(spellings("jesosy"), ["jesosy"]);
    }
}
