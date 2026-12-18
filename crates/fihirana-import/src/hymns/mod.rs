pub mod model;
pub mod refrain;

use crate::report::Report;
use crate::text::{clean_inline, clean_lines};
use model::{Hymn, Hymnal, RawHymn, Stanza};
use std::collections::{BTreeMap, HashSet};

fn strip_refrain_label(lines: &mut [String]) {
    let Some(first) = lines.first_mut() else {
        return;
    };
    let lower = first.to_lowercase();
    let label = ["fiverenany", "fiv"]
        .into_iter()
        .find(|l| lower.starts_with(l) && !lower[l.len()..].starts_with(char::is_alphabetic));
    if let Some(l) = label {
        *first = first[l.len()..]
            .trim_start_matches([' ', ':', '.', '\u{A0}', '\u{202F}'])
            .to_owned();
    }
}

fn build_hymn(number: u32, raw: &RawHymn, tag: &str, report: &mut Report) -> Option<Hymn> {
    let loc = format!("{tag} {number}");
    let mut stanzas = Vec::new();
    let mut refrain: Option<Vec<String>> = None;
    let mut seen = HashSet::new();
    for s in &raw.hira {
        let mut lines = clean_lines(&s.tononkira);
        if lines.is_empty() {
            report.fixed("Fihirana : strophe vide supprimée");
            continue;
        }
        if s.fiverenany {
            strip_refrain_label(&mut lines);
            if refrain.is_some() {
                report.review(
                    "Fihirana : plusieurs refrains",
                    &loc,
                    "seul le premier est gardé",
                );
            } else {
                refrain = Some(lines);
            }
            continue;
        }
        if !seen.insert(s.andininy) {
            report.review(
                "Fihirana : numéro de strophe en double",
                &loc,
                format!("strophe {}", s.andininy),
            );
        }
        stanzas.push(Stanza {
            n: s.andininy,
            lines,
            refrain_after: false,
        });
    }
    if stanzas.is_empty() {
        report.review("Fihirana : chant sans strophe", &loc, "ignoré");
        return None;
    }
    let explicit = refrain.is_some();
    match refrain::resolve(&mut stanzas, explicit) {
        refrain::Outcome::None if explicit => {
            stanzas.iter_mut().for_each(|s| s.refrain_after = true)
        }
        refrain::Outcome::None => {}
        refrain::Outcome::Resolved { refrain: extracted } => {
            report.fixed("Fihirana : rappels « sns » remplacés par le refrain");
            if extracted.is_some() {
                report.fixed("Fihirana : refrain extrait de la strophe");
                refrain = extracted;
            }
        }
        refrain::Outcome::Unresolved(why) => {
            report.review("Fihirana : refrain à reconstituer", &loc, why)
        }
    }
    if stanzas
        .iter()
        .flat_map(|s| &s.lines)
        .any(|l| l.to_lowercase().contains("sns"))
    {
        report.review("Fihirana : « sns » restant", &loc, "rappel non traité");
    }
    let first_line = stanzas[0].lines[0]
        .trim_end_matches([',', ';', ':', '.', '!', '?', ' ', '\u{A0}', '\u{202F}'])
        .to_owned();
    let title = Some(clean_inline(&raw.lohateny)).filter(|t| !t.is_empty());
    let note = raw.fanamarihana.as_deref().map(clean_inline);
    Some(Hymn {
        number,
        title,
        note,
        first_line,
        stanzas,
        refrain,
    })
}

pub fn build(
    id: &'static str,
    name: &'static str,
    raw: BTreeMap<String, RawHymn>,
    report: &mut Report,
) -> Hymnal {
    let mut by_number = BTreeMap::new();
    for (key, h) in raw {
        match h.laharana.trim().parse::<u32>() {
            Ok(n) if by_number.contains_key(&n) => {
                report.review("Fihirana : numéro en double", format!("{id} {n}"), key)
            }
            Ok(n) => {
                by_number.insert(n, h);
            }
            Err(_) => report.review("Fihirana : numéro illisible", key, h.laharana.clone()),
        }
    }
    if let Some(&max) = by_number.keys().last() {
        let missing: Vec<String> = (1..=max)
            .filter(|n| !by_number.contains_key(n))
            .map(|n| n.to_string())
            .collect();
        if !missing.is_empty() {
            report.review("Fihirana : chants manquants", id, missing.join(", "));
        }
    }
    let hymns = by_number
        .iter()
        .filter_map(|(&n, h)| build_hymn(n, h, id, report))
        .collect();
    Hymnal { id, name, hymns }
}
