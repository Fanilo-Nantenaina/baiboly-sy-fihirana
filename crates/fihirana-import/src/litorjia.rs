use crate::report::Report;
use crate::text::{clean_inline, is_left_open};
pub use fihirana_core::liturgy::{Occasion, ProposedHymn, Section, Service, Slot, Step, Voice};
use regex::Regex;
use std::ops::RangeInclusive;
use std::sync::LazyLock;

static SKIPPED_PARTS: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"hodinganina ny laharana faha-(\d+)-(\d+)").expect("regex valide")
});

fn voice(code: &str) -> Option<Voice> {
    match code {
        "P" => Some(Voice::Pastor),
        "F" => Some(Voice::Assembly),
        "PF" => Some(Voice::All),
        "K" => Some(Voice::Leader),
        "V" => Some(Voice::Prayer),
        "" => Some(Voice::Hymn),
        _ => None,
    }
}

/// « F(Konfirmanda) » : l’assemblée se tait, celui que le livre nomme répond.
fn named(code: &str) -> (&str, Option<String>) {
    let named = code.strip_suffix(')').and_then(|code| code.split_once('('));
    named.map_or((code, None), |(code, name)| {
        (code, Some(clean_inline(name)))
    })
}

/// Une ligne entre crochets est un geste, montré à sa place dans la parole.
fn step(
    voice: Voice,
    speaker: Option<String>,
    sung: bool,
    key: Option<String>,
    body: &str,
) -> Step {
    let mut lines = Vec::new();
    let mut gestures = Vec::new();
    for line in body.split(" / ").map(str::trim).filter(|l| !l.is_empty()) {
        let gesture = line.strip_prefix('[').and_then(|l| l.strip_suffix(']'));
        if gesture.is_some() {
            gestures.push(lines.len());
        }
        lines.push(clean_inline(gesture.unwrap_or(line)));
    }
    Step {
        voice,
        speaker,
        sung,
        key,
        lines,
        gestures,
        links: Vec::new(),
        tune: None,
    }
}

/// « 501:4, 5 »
fn proposed(text: &str) -> Option<ProposedHymn> {
    let (number, stanzas) = text.split_once(':').unwrap_or((text, ""));
    let stanzas = stanzas.split(',').map(str::trim).filter(|s| !s.is_empty());
    Some(ProposedHymn {
        number: number.trim().parse().ok()?,
        stanzas: stanzas.map(|s| s.parse().ok()).collect::<Option<_>>()?,
    })
}

/// « @ hira », « @ hira: 242:4 ; 530:3 », « @ vakiteny: Testamenta Taloha, Epistily », « @ vavaka »
fn slot(line: &str, at: usize) -> Option<Slot> {
    let (place, content) = line.split_once(':').unwrap_or((line, ""));
    let parts = |separator: char| {
        let parts = content.split(separator).map(str::trim);
        parts.filter(|part| !part.is_empty())
    };
    let mut slot = Slot {
        at,
        ..Default::default()
    };
    match place.trim() {
        "hira" => slot.hymns = parts(';').map(proposed).collect::<Option<_>>()?,
        "vakiteny" => {
            slot.readings = parts(',').map(str::to_owned).collect();
            if slot.readings.is_empty() {
                return None;
            }
        }
        "vavaka" => slot.prayer = true,
        _ => return None,
    }
    Some(slot)
}

fn is_picture_description(line: &str) -> bool {
    let body = line.trim_start_matches(['!', ' ']);
    body.starts_with('[') && body.ends_with(']')
}

/// « Raha tsy misy Fandraisana dia hodinganina ny laharana faha-15-20 »
fn communion_parts(service: &Service) -> Option<RangeInclusive<u32>> {
    let steps = service.sections.iter().flat_map(|section| &section.steps);
    steps.flat_map(|step| &step.lines).find_map(|line| {
        let parts = SKIPPED_PARTS.captures(line)?;
        Some(parts[1].parse().ok()?..=parts[2].parse().ok()?)
    })
}

/// Une partie sans numéro suit celle qui la précède ; après la Sainte-Cène vient la fin du culte où elle n’a pas lieu.
fn mark_occasions(service: &mut Service) {
    let Some(communion) = communion_parts(service) else {
        return;
    };
    let mut number = 0;
    for section in &mut service.sections {
        let printed = section
            .title
            .split_once('.')
            .and_then(|(n, _)| n.parse().ok());
        number = printed.unwrap_or(number);
        section.occasion = if communion.contains(&number) {
            Some(Occasion::Communion)
        } else if number > *communion.end() {
            Some(Occasion::NoCommunion)
        } else {
            None
        };
    }
}

pub fn parse(text: &str, report: &mut Report) -> Vec<Service> {
    let mut services: Vec<Service> = Vec::new();
    let mut key: Option<String> = None;
    for line in text
        .lines()
        .map(str::trim)
        .filter(|l| !l.is_empty() && !l.starts_with('#'))
    {
        if let Some(title) = line.strip_prefix("===") {
            services.push(Service {
                title: clean_inline(title),
                ..Default::default()
            });
            continue;
        }
        let Some(service) = services.last_mut() else {
            report.fault("Litorjia : ligne illisible", "avant le premier culte", line);
            continue;
        };
        if let Some(title) = line.strip_prefix("==") {
            service.sections.push(Section {
                title: clean_inline(title),
                ..Default::default()
            });
            continue;
        }
        if service.sections.is_empty() {
            service.sections.push(Section::default());
        }
        let section = service.sections.last_mut().expect("section présente");
        let loc = format!("{} › {}", service.title, section.title);
        if line.contains("(?)") {
            report.review("Litorjia : à vérifier dans le livre", &loc, line);
        }
        if is_picture_description(line) {
            report.review("Litorjia : description d’image, retirée", &loc, line);
        } else if let Some(place) = line.strip_prefix('@') {
            match slot(place, section.steps.len()) {
                Some(slot) => section.slots.push(slot),
                None => report.fault("Litorjia : place illisible", &loc, line),
            }
        } else if let Some(k) = line.strip_prefix('♪')
            && !k.starts_with(':')
        {
            key = Some(k.trim().to_owned());
        } else if let Some(r) = line.strip_prefix('!') {
            section
                .steps
                .push(step(Voice::Rubric, None, false, None, r));
        } else if let Some((code, body)) = line.split_once(':')
            && let (code, speaker) = named(code)
            && let sung = code.ends_with('♪')
            && let Some(v) = voice(code.trim_end_matches('♪'))
        {
            let key = if sung { key.take() } else { None };
            section.steps.push(step(v, speaker, sung, key, body));
        } else {
            report.fault("Litorjia : ligne illisible", &loc, line);
        }
        let last = section.steps.last();
        if last.is_some_and(|s| s.lines.iter().any(|l| is_left_open(l))) {
            report.review("Litorjia : phrase coupée", &loc, line);
        }
    }
    services.iter_mut().for_each(mark_occasions);
    services
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn picture_descriptions_never_reach_the_app() {
        let mut r = Report::default();
        let s = parse("=== FANAO\n== 1. HIRA\n! [ornement]\n", &mut r);
        assert!(s[0].sections[0].steps.is_empty());
        assert_eq!(r.review_count(), 1);
    }

    #[test]
    fn the_book_tells_which_parts_go_with_communion() {
        let mut r = Report::default();
        let s = parse(
            "=== FANAO\n== 14. RAKITRA\n! Raha tsy misy Fandraisana dia hodinganina ny laharana faha-15-20.\n== 15. FANASAN’NY TOMPO\n== FIDERANA\n== 20. VAVAKA\n== 21. TSODRANO\n",
            &mut r,
        );
        let occasions: Vec<_> = s[0].sections.iter().map(|x| x.occasion).collect();
        let (with, without) = (Some(Occasion::Communion), Some(Occasion::NoCommunion));
        assert_eq!(occasions, [None, with, with, with, without]);
    }

    #[test]
    fn tells_where_the_hymns_and_readings_of_the_day_go() {
        let mut r = Report::default();
        let s = parse(
            "=== FANAO\n== 2. HIRA\n@ hira\n== 6. LEKSIONA\nP: Toy izao\n@ vakiteny: Testamenta Taloha, Epistily\n! Rehefa vakina\n@ vavaka\n@ inona\n",
            &mut r,
        );
        let slots = |section: usize| &s[0].sections[section].slots;
        assert_eq!(slots(0), &[Slot::default()]);
        assert_eq!(slots(1)[0].at, 1);
        assert_eq!(slots(1)[0].readings, ["Testamenta Taloha", "Epistily"]);
        assert_eq!((slots(1)[1].at, slots(1)[1].prayer), (2, true));
        assert!(slots(0)[0].is_sung() && !slots(1).iter().any(Slot::is_sung));
        assert_eq!(r.fault_count(), 1);
    }

    #[test]
    fn the_book_proposes_hymns_and_their_stanzas() {
        let mut r = Report::default();
        let s = parse(
            "=== FANAO\n== HIRA\n@ hira: 242:4 ; 501:4, 5 ; 473\n@ hira: Tsanta\n",
            &mut r,
        );
        let hymn = |number, stanzas: &[u32]| ProposedHymn {
            number,
            stanzas: stanzas.to_vec(),
        };
        assert_eq!(
            s[0].sections[0].slots[0].hymns,
            [hymn(242, &[4]), hymn(501, &[4, 5]), hymn(473, &[])]
        );
        assert_eq!(r.fault_count(), 1);
    }

    #[test]
    fn a_gesture_keeps_its_place_in_the_speech() {
        let mut r = Report::default();
        let s = parse(
            "=== FANAO\n== TENY\nP♪: dia nandray mofo, / [Dia raisin'ny pastora ny lovia.] / ary hoy Izy: \"Raiso ka hano!\"\n",
            &mut r,
        );
        let step = &s[0].sections[0].steps[0];
        assert_eq!(step.gestures, [1]);
        assert_eq!(
            step.lines,
            [
                "dia nandray mofo,",
                "Dia raisin’ny pastora ny lovia.",
                "ary hoy Izy\u{A0}: «\u{A0}Raiso ka hano\u{202F}!\u{A0}»"
            ]
        );
        assert_eq!(r.review_count(), 0);
    }

    #[test]
    fn the_book_names_who_answers() {
        let mut r = Report::default();
        let s = parse(
            "=== FANAO\n== TENY\nP: Mino va ianao?\nF(Konfirmanda): Eny.\nX(Iza): Eny.\n",
            &mut r,
        );
        let steps = &s[0].sections[0].steps;
        assert_eq!(steps[0].speaker, None);
        assert_eq!(steps[1].voice, Voice::Assembly);
        assert_eq!(steps[1].speaker.as_deref(), Some("Konfirmanda"));
        assert_eq!(r.fault_count(), 1);
    }

    #[test]
    fn a_sentence_cut_by_the_page_is_reported() {
        let mut r = Report::default();
        parse("=== FANAO\n== TENY\nP: amin’ny / tany\n", &mut r);
        assert_eq!(r.review_count(), 1);
    }

    #[test]
    fn parses_sections_and_sung_responses() {
        let mut r = Report::default();
        let s = parse(
            "=== FANAO\n== 4. FANKALAZANA\n! Ny pastora mitodika\n♪ Dô dia Ab 4/4\nP♪: Voninahitra / any amin’ny avo\nF: Amena.\n",
            &mut r,
        );
        let steps = &s[0].sections[0].steps;
        assert_eq!(s[0].sections[0].title, "4. FANKALAZANA");
        assert_eq!(steps[0].voice, Voice::Rubric);
        assert!(steps[1].sung);
        assert_eq!(steps[1].key.as_deref(), Some("Dô dia Ab 4/4"));
        assert_eq!(steps[1].lines, vec!["Voninahitra", "any amin’ny avo"]);
        assert_eq!(steps[2].voice, Voice::Assembly);
        assert_eq!(r.review_count(), 0);
    }
}
