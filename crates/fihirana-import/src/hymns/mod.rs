pub mod authors;
mod checks;
mod corrections_table;
mod credit;
mod cuts_table;
pub mod katolika;
pub mod layout;
pub mod model;
pub mod refrain;
mod repeat_marks;
pub mod sections;
mod stanza_order;
mod supplement_corrections_table;
mod verse_corrections_table;
mod wrap;

use crate::corrections::{self, Correction};
use crate::report::Report;
use crate::text::clean_inline;
use corrections_table::{CORRECTIONS, Place};
use cuts_table::CUTS;
use model::{Hymn, Hymnal, RawHymn, RawStanza, Stanza};
use refrain::Outcome;
use std::collections::{BTreeMap, HashSet};
use supplement_corrections_table::SUPPLEMENT_CORRECTIONS;
use verse_corrections_table::VERSE_CORRECTIONS;

const MISPLACED: &str = "Fihirana : correction sans objet";
const RECALLS: &str = "Fihirana : rappels « sns » remplacés par le refrain";

fn repair(raw: &RawStanza, tag: &'static str, number: u32, report: &mut Report) -> RawStanza {
    let mut stanza = raw.clone();
    let letters = if tag == "ffpm" {
        CORRECTIONS
    } else {
        SUPPLEMENT_CORRECTIONS
    };
    for (table, what) in [
        (
            letters,
            "Fihirana : strophe corrigée (reconnaissance de caractères)",
        ),
        (
            VERSE_CORRECTIONS,
            "Fihirana : vers faux rétabli d’après les autres copies",
        ),
    ] {
        let done = corrections::apply(table, &(tag, number, raw.number), &stanza.text);
        if let Some(corrected) = done.text {
            report.fixed(what);
            stanza.text = corrected;
        }
        for misplaced in done.misplaced {
            report.fault(MISPLACED, format!("{tag} {number}"), misplaced);
        }
    }
    for (.., cut) in CUTS
        .iter()
        .filter(|(n, s, _)| tag == "ffpm" && (*n, *s) == (number, raw.number))
    {
        if !stanza.text.contains(cut) {
            report.fault(MISPLACED, format!("{tag} {number}"), *cut);
        }
        stanza.text = stanza.text.replacen(cut, &cut.replace('\n', " "), 1);
    }
    let mut lines = Vec::new();
    for line in stanza.text.lines() {
        let mut line = line.to_owned();
        if let Some(repaired) = repeat_marks::repaired(&line) {
            report.fixed("Fihirana : marque de reprise rétablie");
            line = repaired;
        }
        lines.push(line);
    }
    stanza.text = lines.join("\n");
    stanza
}

/// Une correction visant un chant ou une strophe que la source n’a pas serait perdue sans bruit.
fn check_strays(tag: &'static str, hymns: &BTreeMap<u32, RawHymn>, report: &mut Report) {
    let known = |number: u32, stanza: u32| {
        let hymn = hymns.get(&number);
        hymn.is_some_and(|hymn| hymn.stanzas.iter().any(|s| s.number == stanza))
    };
    let exists = |&(id, number, stanza): &Place| id != tag || known(number, stanza);
    let tables: [&[Correction<Place>]; 3] =
        [CORRECTIONS, SUPPLEMENT_CORRECTIONS, VERSE_CORRECTIONS];
    for table in tables {
        for lost in corrections::stray(table, exists) {
            report.fault(MISPLACED, format!("{tag} {}", lost.at.1), lost.from);
        }
    }
    let cuts = CUTS.iter().filter(|_| tag == "ffpm");
    for (number, _, cut) in cuts.filter(|(number, stanza, _)| !known(*number, *stanza)) {
        report.fault(MISPLACED, format!("{tag} {number}"), *cut);
    }
    for number in stanza_order::reordered(tag).filter(|number| !hymns.contains_key(number)) {
        report.fault(MISPLACED, format!("{tag} {number}"), "ordre des strophes");
    }
}

fn build_hymn(number: u32, raw: &RawHymn, tag: &'static str, report: &mut Report) -> Option<Hymn> {
    let loc = format!("{tag} {number}");
    let mut stanzas = Vec::new();
    let mut refrain: Option<Vec<String>> = None;
    let mut seen = HashSet::new();
    let mut note = raw.note.as_deref().map(clean_inline);
    let mut subtitle = layout::leading_mention(&raw.stanzas);
    let shift = usize::from(subtitle.is_some());
    if subtitle.is_some() {
        report.fixed("Fihirana : mention sous le numéro séparée des strophes");
    }
    let mut heading = None;
    for mut block in raw.stanzas[shift..]
        .iter()
        .map(|s| repair(s, tag, number, report))
        .collect::<Vec<_>>()
        .iter()
        .flat_map(layout::split)
    {
        if block.lines.is_empty() {
            report.fixed("Fihirana : strophe vide supprimée");
            continue;
        }
        if block.is_refrain {
            match &refrain {
                None => refrain = Some(block.lines),
                Some(first) => match layout::refrain_recall(&block.lines, first) {
                    Some(credit) => note = note.or(credit),
                    None => report.fault(
                        "Fihirana : plusieurs refrains",
                        &loc,
                        "seul le premier est gardé",
                    ),
                },
            }
            continue;
        }
        block.number -= shift as u32;
        if !seen.insert(block.number) {
            report.fault(
                "Fihirana : numéro de strophe en double",
                &loc,
                format!("strophe {}", block.number),
            );
        }
        if layout::strip_page_debris(&mut block.lines) {
            report.fixed("Fihirana : titre de section ou filet du livre retiré");
        }
        note = note.or(layout::take_footnote(&mut block.lines));
        let next_heading = layout::take_next_heading(&mut block.lines);
        stanzas.push(Stanza {
            n: block.number,
            heading: std::mem::replace(&mut heading, next_heading),
            lines: block.lines,
            refrain_after: false,
        });
    }
    if let Some(last) = stanzas.last_mut()
        && let Some(credit) = credit::take(&mut last.lines)
    {
        report.fixed("Fihirana : auteur séparé de la dernière strophe");
        note = note.or(Some(credit));
    }
    if stanzas.is_empty() {
        report.fault("Fihirana : chant sans strophe", &loc, "ignoré");
        return None;
    }
    if stanzas.iter().any(|s| s.heading.is_some()) {
        stanzas[0].heading = subtitle.take();
    }
    let explicit = refrain.is_some();
    let outcome = refrain::resolve(&mut stanzas, refrain.as_deref());
    if explicit {
        stanzas.iter_mut().for_each(|s| s.refrain_after = true);
    }
    match outcome {
        Outcome::None => {}
        Outcome::Recalled => report.fixed(RECALLS),
        Outcome::Extracted(lines) => {
            report.fixed(RECALLS);
            report.fixed("Fihirana : refrain extrait de la strophe");
            refrain = Some(lines);
        }
        Outcome::Numbered(lines) => {
            report.fixed(RECALLS);
            report.fixed("Fihirana : refrain compté comme une strophe, renuméroté");
            refrain = Some(lines);
        }
        Outcome::Opening(lines) => {
            report.fixed(RECALLS);
            refrain = Some(lines);
        }
        Outcome::Expanded => {
            report.fixed("Fihirana : reprise du début de strophe écrite en entier")
        }
        Outcome::Unresolved(why) => report.fault("Fihirana : refrain à reconstituer", &loc, why),
    }
    if stanzas
        .iter()
        .flat_map(|s| &s.lines)
        .any(|l| l.to_lowercase().contains("sns"))
    {
        report.fault("Fihirana : « sns » restant", &loc, "rappel non traité");
    }
    let joined = if tag == "antema" {
        wrap::join_anthem(&mut stanzas)
    } else {
        wrap::join(&mut stanzas)
    };
    if joined {
        report.fixed("Fihirana : vers coupés par la largeur de la page rétablis");
    }
    if let Some(lines) = &mut refrain {
        wrap::join_refrain(lines);
    }
    match stanza_order::restore(tag, number, &mut stanzas) {
        None => {}
        Some(true) => report.fixed("Fihirana : strophes remises dans l’ordre du livre"),
        Some(false) => report.fault(MISPLACED, &loc, "ordre des strophes"),
    }
    for doubt in checks::doubts(&stanzas) {
        report.review("Fihirana : strophes à comparer avec le livre", &loc, doubt);
    }
    let first_line = stanzas[0].lines[0]
        .trim_start_matches(":,:")
        .trim_start()
        .trim_end_matches([',', ';', ':', '.', '!', '?', ' ', '\u{A0}', '\u{202F}'])
        .to_owned();
    let title = Some(clean_inline(&raw.title)).filter(|t| !t.is_empty());
    Some(Hymn {
        number,
        section: None,
        title,
        subtitle,
        note,
        author: None,
        first_line,
        stanzas,
        refrain,
        refrain_first: false,
        twin: false,
        also: Vec::new(),
    })
}

pub fn build(
    id: &'static str,
    name: &'static str,
    abbrev: &'static str,
    raw: BTreeMap<String, RawHymn>,
    report: &mut Report,
) -> Hymnal {
    let mut by_number = BTreeMap::new();
    for (key, h) in raw {
        match h.number.trim().parse::<u32>() {
            Ok(n) if by_number.contains_key(&n) => {
                report.fault("Fihirana : numéro en double", format!("{id} {n}"), key)
            }
            Ok(n) => {
                by_number.insert(n, h);
            }
            Err(_) => report.fault("Fihirana : numéro illisible", key, h.number.clone()),
        }
    }
    if let Some(&max) = by_number.keys().last() {
        let missing: Vec<String> = (1..=max)
            .filter(|n| !by_number.contains_key(n))
            .map(|n| n.to_string())
            .collect();
        if !missing.is_empty() {
            report.fault("Fihirana : chants manquants", id, missing.join(", "));
        }
    }
    check_strays(id, &by_number, report);
    let hymns = by_number
        .iter()
        .filter_map(|(&n, h)| build_hymn(n, h, id, report))
        .collect();
    Hymnal {
        id,
        name,
        abbrev,
        paged: false,
        hymns,
    }
}
