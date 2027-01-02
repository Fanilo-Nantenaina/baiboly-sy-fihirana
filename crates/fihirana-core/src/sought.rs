//! Une recherche ne trouve que ce que l’écran montre, avec le nom que dit l’Église choisie.

use crate::naming::Name;
use crate::text::{LINES, fold};

/// Chaque mot cherché, sous les formes que les livres lui donnent ; sans forme, il ne se lit nulle part.
pub type Words = Vec<Vec<String>>;

pub struct Sought {
    /// Dans les textes montrés tels qu’ils sont imprimés.
    pub printed: Words,
    /// Dans les textes où l’Église dit le nom à sa façon.
    pub said: Words,
}

impl Sought {
    pub fn new(query: &str, name: Name) -> Self {
        let query = fold(query);
        let words = || query.split_whitespace();
        Self {
            printed: words().map(|word| vec![word.to_owned()]).collect(),
            said: words().map(|word| name.written(word)).collect(),
        }
    }

    pub fn is_empty(&self) -> bool {
        self.printed.is_empty()
    }
}

/// Les mots sont tous dans ce texte, chacun sous une de ses formes.
fn are_in(words: &Words, text: &str) -> bool {
    let text = fold(text);
    let read = |form: &String| text.split(' ').any(|word| word.starts_with(form.as_str()));
    words.iter().all(|forms| forms.iter().any(read))
}

/// Un chant s’ouvre sur ces mots : ils sont dans son premier vers, ou dans le titre qui précède ses paroles.
pub fn open_hymn(words: &Words, first_line: &str, body: &str) -> bool {
    let title = body.split(LINES).next().unwrap_or_default();
    are_in(words, &format!("{title} {first_line}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn said(query: &str, name: Name) -> Words {
        Sought::new(query, name).said
    }

    #[test]
    fn a_word_is_sought_as_it_is_read() {
        assert_eq!(said("Jesoa", Name::Jesoa), [["jesoa", "jesosy"]]);
        assert_eq!(said("Jesosy", Name::Jesosy), [["jesosy", "jesoa"]]);
        assert_eq!(said("jesos", Name::Jesosy), [["jesos", "jesoa"]]);
        for other in ["jeso", "jesosinay", "jesorona", "tompo"] {
            assert_eq!(said(other, Name::Jesoa), [[other]]);
            assert_eq!(said(other, Name::Jesosy), [[other]]);
        }
    }

    #[test]
    fn a_name_the_church_does_not_say_is_nowhere() {
        for name in ["jesos", "jesosy"] {
            assert!(said(name, Name::Jesoa)[0].is_empty());
        }
        assert!(said("jesoa", Name::Jesosy)[0].is_empty());
    }

    #[test]
    fn texts_kept_as_printed_are_sought_as_printed() {
        for name in [Name::Jesoa, Name::Jesosy] {
            let sought = Sought::new("Ry Jesosy", name);
            assert_eq!(sought.printed, [["ry"], ["jesosy"]]);
        }
        assert!(Sought::new(" ", Name::Jesoa).is_empty());
    }

    #[test]
    fn a_hymn_opens_with_its_title_or_its_first_line() {
        let opens = |query: &str| {
            let words = Sought::new(query, Name::Jesosy).said;
            open_hymn(
                &words,
                "Avia, ry Jesoa",
                "Hira fiderana / Avia, ry Jesoa / Mba tahio",
            )
        };
        for query in ["fiderana", "avia jesosy", "hira avia", "fider"] {
            assert!(opens(query), "{query}");
        }
        assert!(!opens("tahio") && !opens("avia tahio"));
    }
}
