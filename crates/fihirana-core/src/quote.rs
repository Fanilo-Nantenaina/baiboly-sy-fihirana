use crate::model::{Hymn, Verse};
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
    pub text: String,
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
    let mut first_text = None;
    for (order, chapter, numbers) in &groups {
        let book = &store.books()[*order];
        let label = format!("{} {chapter}:{}", book.name, verse_list(numbers));
        let passage = store.passage(&Range::chapter(&book.id, *chapter))?;
        let lines: Vec<String> = passage
            .iter()
            .flat_map(|p| &p.verses)
            .map(|v| &v.verse)
            .filter(|v| numbers.contains(&v.n))
            .map(|v: &Verse| {
                first_text.get_or_insert_with(|| v.text.clone());
                if numbered {
                    format!("{} {}", v.n, v.text)
                } else {
                    v.text.clone()
                }
            })
            .collect();
        blocks.push(format!("{}\n\n{label} ({EDITION})", lines.join("\n")));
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
