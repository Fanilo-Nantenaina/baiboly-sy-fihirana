//! Les livres écrivent « Jesosy » ou « Jesoa » ; chaque Église les lit avec le nom qu’elle dit.

use crate::liturgy::{self, Quoted, Service, Step};
use crate::model::{
    Hit, HitGroup, Hymn, HymnSummary, Link, Passage, PassageVerse, SearchResults, Section, Stanza,
    Verse,
};
use crate::prayers::{Prayer, PrayerGroup};

/// Recueil commun aux Églises : celles qui disent « Jesoa » le chantent tel qu’il est imprimé.
pub const COMMON: &str = "ffpm";

/// « Jesoa » et « Jesosy » se séparent à la cinquième lettre.
const DISTINCT: usize = 5;

/// Le nom que dit l’Église choisie.
#[derive(Clone, Copy, Default, Debug, PartialEq)]
pub enum Name {
    Jesoa,
    #[default]
    Jesosy,
}

impl Name {
    fn instead_of(self) -> [(&'static str, &'static str); 3] {
        match self {
            Self::Jesoa => [
                ("Jesosy", "Jesoa"),
                ("JESOSY", "JESOA"),
                ("jesosy", "jesoa"),
            ],
            Self::Jesosy => [
                ("Jesoa", "Jesosy"),
                ("JESOA", "JESOSY"),
                ("jesoa", "jesosy"),
            ],
        }
    }

    pub fn is_sung_in(self, hymnal: &str) -> bool {
        self == Self::Jesosy || hymnal != COMMON
    }

    /// La Bible a d’autres Jesoa, comme le fils de Jozadaka : eux ne changent pas de nom.
    pub fn is_read_in_the_bible(self) -> bool {
        self == Self::Jesoa
    }

    /// Formes, dans les livres, des mots qui se lisent ainsi à l’écran ; un mot peut n’être que commencé.
    pub(crate) fn written(self, word: &str) -> Vec<String> {
        let [.., (printed, said)] = self.instead_of();
        let (gone, begun) = (&printed[..DISTINCT], &said[..DISTINCT]);
        if word.contains(printed) || word.ends_with(gone) {
            return Vec::new();
        }
        let other = match word.strip_suffix(begun) {
            Some(start) => format!("{start}{printed}"),
            None => word.replace(said, printed),
        };
        let mut forms = vec![word.to_owned(), other];
        forms.dedup();
        forms
    }

    fn within(self, text: &str) -> String {
        let start = text.to_owned();
        self.instead_of()
            .iter()
            .fold(start, |text, (from, to)| text.replace(from, to))
    }

    /// Là où tombe le caractère `at` de `text` une fois le nom changé avant lui.
    fn moved(self, text: &str, at: usize) -> usize {
        let before: String = text.chars().take(at).collect();
        self.within(&before).chars().count()
    }

    fn stretch(self, text: &str, at: usize, len: usize) -> (usize, usize) {
        let start = self.moved(text, at);
        (start, self.moved(text, at + len) - start)
    }
}

/// Texte lu avec le nom que dit l’Église choisie.
pub trait SayName {
    fn say(&mut self, name: Name);
}

impl SayName for String {
    fn say(&mut self, name: Name) {
        if name
            .instead_of()
            .iter()
            .any(|(from, _)| self.contains(from))
        {
            *self = name.within(self);
        }
    }
}

impl<T: SayName> SayName for Option<T> {
    fn say(&mut self, name: Name) {
        self.iter_mut().for_each(|part| part.say(name));
    }
}

impl<T: SayName> SayName for Vec<T> {
    fn say(&mut self, name: Name) {
        self.iter_mut().for_each(|part| part.say(name));
    }
}

impl<A: SayName, B: SayName> SayName for (A, B) {
    fn say(&mut self, name: Name) {
        self.0.say(name);
        self.1.say(name);
    }
}

impl SayName for Verse {
    fn say(&mut self, name: Name) {
        for line in &mut self.breaks {
            line.at = name.moved(&self.text, line.at as usize) as u32;
        }
        self.text.say(name);
        self.heading.say(name);
        self.notes.say(name);
    }
}

impl SayName for PassageVerse {
    fn say(&mut self, name: Name) {
        let Self { verse, links, .. } = self;
        for Link { note, at, len, .. } in links {
            let text = match note {
                Some(rank) => verse.notes.get(*rank as usize),
                None => Some(&verse.text),
            };
            if let Some(text) = text {
                let (start, length) = name.stretch(text, *at as usize, *len as usize);
                (*at, *len) = (start as u32, length as u32);
            }
        }
        verse.say(name);
    }
}

impl SayName for Passage {
    fn say(&mut self, name: Name) {
        if name.is_read_in_the_bible() {
            self.verses.say(name);
        }
    }
}

impl SayName for Section {
    fn say(&mut self, name: Name) {
        self.part.say(name);
        self.title.say(name);
    }
}

impl SayName for Stanza {
    fn say(&mut self, name: Name) {
        self.heading.say(name);
        self.lines.say(name);
    }
}

impl SayName for Hymn {
    fn say(&mut self, name: Name) {
        if !name.is_sung_in(&self.hymnal) {
            return;
        }
        self.section.say(name);
        self.title.say(name);
        self.subtitle.say(name);
        self.note.say(name);
        self.first_line.say(name);
        self.stanzas.say(name);
        self.refrain.say(name);
    }
}

impl SayName for HymnSummary {
    fn say(&mut self, name: Name) {
        self.first_line.say(name);
        self.section.say(name);
    }
}

impl SayName for Hit {
    fn say(&mut self, name: Name) {
        let source = self.target.split(' ').next();
        if source.is_some_and(|hymnal| !name.is_sung_in(hymnal)) {
            return;
        }
        self.label.say(name);
        self.snippet.say(name);
    }
}

impl SayName for HitGroup {
    fn say(&mut self, name: Name) {
        self.hits.say(name);
    }
}

impl SayName for SearchResults {
    fn say(&mut self, name: Name) {
        self.hymns.say(name);
        self.prayers.say(name);
        if name.is_read_in_the_bible() {
            self.verses.say(name);
        }
    }
}

impl SayName for Step {
    fn say(&mut self, name: Name) {
        for Quoted { line, at, len, .. } in &mut self.links {
            if let Some(text) = self.lines.get(*line) {
                (*at, *len) = name.stretch(text, *at, *len);
            }
        }
        self.lines.say(name);
    }
}

impl SayName for liturgy::Section {
    fn say(&mut self, name: Name) {
        self.title.say(name);
        self.steps.say(name);
    }
}

impl SayName for Service {
    fn say(&mut self, name: Name) {
        self.title.say(name);
        self.sections.say(name);
    }
}

impl SayName for Prayer {
    fn say(&mut self, name: Name) {
        self.title.say(name);
        self.subtitle.say(name);
        self.steps.say(name);
    }
}

impl SayName for PrayerGroup {
    fn say(&mut self, name: Name) {
        self.title.say(name);
        self.prayers.say(name);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::{BreakKind, LineBreak};

    fn renamed<T: SayName>(mut text: T) -> T {
        text.say(Name::Jesoa);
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
    fn the_other_way_round() {
        for (printed, said) in [
            ("Ry Jesoa Tompo ô", "Ry Jesosy Tompo ô"),
            ("JESOA KRISTY", "JESOSY KRISTY"),
            ("Jeso ao an-danitra", "Jeso ao an-danitra"),
        ] {
            let mut text = printed.to_owned();
            text.say(Name::Jesosy);
            assert_eq!(text, said);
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
}
