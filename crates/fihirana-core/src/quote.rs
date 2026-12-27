use crate::excerpt;
use crate::liturgy::Voice;
use crate::model::{Hymn, Passage, Verse};
use crate::prayers::Prayer;
use crate::profile::LiturgySource;
use crate::reference::Range;
use crate::repository::{ContentRepository, RepositoryResult};
use crate::shelf::Entry;
use serde::{Deserialize, Serialize};

const EDITION: &str = "Baiboly Malagasy 1865";
const SEPARATOR: &str = "\u{202f}; ";

#[derive(Deserialize, Clone, Debug, PartialEq)]
pub struct VerseId {
    pub book: String,
    pub chapter: u32,
    pub n: u32,
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct Quote {
    pub entry: Entry,
    /// Texte à copier ou à envoyer, avec sa référence.
    pub text: String,
    /// Les versets seuls, ligne par ligne, pour les montrer.
    pub lines: Vec<String>,
}

pub fn join_labels(labels: &[String]) -> String {
    labels.join(SEPARATOR)
}

fn verse_list(numbers: &[u32]) -> String {
    let mut runs: Vec<(u32, u32)> = Vec::new();
    for &n in numbers {
        match runs.last_mut() {
            Some((_, end)) if *end + 1 == n => *end = n,
            _ => runs.push((n, n)),
        }
    }
    runs.iter()
        .map(|(a, b)| {
            if a == b {
                a.to_string()
            } else {
                format!("{a}-{b}")
            }
        })
        .collect::<Vec<_>>()
        .join(", ")
}

fn block(verses: &[&Verse], label: &str, numbered: bool) -> String {
    let lines: Vec<String> = verses
        .iter()
        .map(|v| {
            if numbered {
                format!("{} {}", v.n, v.text)
            } else {
                v.text.clone()
            }
        })
        .collect();
    format!("{}\n\n{label} ({EDITION})", lines.join("\n"))
}

pub fn passage(passage: &Passage) -> Quote {
    let verses: Vec<&Verse> = passage.verses.iter().map(|v| &v.verse).collect();
    Quote {
        entry: passage.entry(),
        text: block(&verses, &passage.label, verses.len() > 1),
        lines: excerpt::lines(&verses),
    }
}

pub fn verses(store: &dyn ContentRepository, selection: &[VerseId]) -> RepositoryResult<Quote> {
    let mut groups: Vec<(usize, u32, Vec<u32>)> = Vec::new();
    let mut sorted: Vec<(usize, u32, u32)> = selection
        .iter()
        .filter_map(|v| {
            let order = store.books().iter().position(|b| b.id == v.book)?;
            Some((order, v.chapter, v.n))
        })
        .collect();
    sorted.sort_unstable();
    sorted.dedup();
    for (book, chapter, n) in sorted {
        match groups.last_mut() {
            Some((b, c, numbers)) if (*b, *c) == (book, chapter) => numbers.push(n),
            _ => groups.push((book, chapter, vec![n])),
        }
    }
    let numbered = selection.len() > 1;
    let mut labels = Vec::new();
    let mut blocks = Vec::new();
    let mut lines = Vec::new();
    let mut first_text = None;
    for (order, chapter, numbers) in &groups {
        let book = &store.books()[*order];
        let label = format!("{} {chapter}:{}", book.name, verse_list(numbers));
        let passage = store.passage(&Range::chapter(&book.id, *chapter))?;
        let chosen: Vec<&Verse> = passage
            .iter()
            .flat_map(|p| &p.verses)
            .map(|v| &v.verse)
            .filter(|v| numbers.contains(&v.n))
            .collect();
        if first_text.is_none() {
            first_text = chosen.first().map(|v| v.text.clone());
        }
        blocks.push(block(&chosen, &label, numbered));
        lines.extend(excerpt::lines(&chosen));
        labels.push(label);
    }
    let label = join_labels(&labels);
    Ok(Quote {
        entry: Entry {
            query: label.clone(),
            label,
            detail: first_text,
        },
        text: blocks.join("\n\n"),
        lines,
    })
}

pub fn hymn(hymn: &Hymn) -> String {
    let mut blocks = vec![hymn.label()];
    let refrain = hymn
        .refrain
        .as_ref()
        .map(|r| format!("Fiv. {}", r.join("\n")));
    blocks.extend(refrain.clone().filter(|_| hymn.refrain_first));
    for stanza in &hymn.stanzas {
        let text = stanza.lines.join("\n");
        blocks.push(match stanza.n {
            0 => text,
            n => format!("{n}. {text}"),
        });
        blocks.extend(refrain.clone().filter(|_| stanza.refrain_after));
    }
    blocks.join("\n\n")
}

/// Les paroles de chacun, précédées de son nom quand la prière est dite à plusieurs voix.
pub fn prayer(prayer: &Prayer, voices: Option<&LiturgySource>) -> String {
    let mut blocks = vec![prayer.title.clone()];
    for step in &prayer.steps {
        let text = step.lines.join("\n");
        blocks.push(match voices.and_then(|v| v.name(step.voice)) {
            Some(name) => format!("{name}\u{a0}: {text}"),
            None if step.voice == Voice::Rubric => format!("({text})"),
            None => text,
        });
    }
    blocks.join("\n\n")
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::Stanza;

    #[test]
    fn verse_lists_merge_consecutive_numbers() {
        assert_eq!(verse_list(&[16, 17, 18, 20]), "16-18, 20");
        assert_eq!(verse_list(&[3]), "3");
    }

    #[test]
    fn hymn_text_repeats_the_refrain() {
        let stanza = |n| Stanza {
            n,
            heading: None,
            lines: vec![format!("andininy {n}")],
            refrain_after: true,
        };
        let text = hymn(&Hymn {
            hymnal: "ffpm".into(),
            hymnal_name: "Fihirana FFPM".into(),
            number: 7,
            mark: "7".into(),
            title: None,
            section: None,
            subtitle: None,
            note: None,
            first_line: "andininy 1".into(),
            stanzas: vec![stanza(1), stanza(2)],
            refrain: Some(vec!["haleloia".into()]),
            refrain_first: false,
        });
        assert_eq!(
            text,
            "Fihirana FFPM 7\n\n1. andininy 1\n\nFiv. haleloia\n\n2. andininy 2\n\nFiv. haleloia"
        );
    }
}
