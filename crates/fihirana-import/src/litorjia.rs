use crate::report::Report;
pub use fihirana_core::liturgy::{Occasion, Section, Service, Slot, Step, Voice};
use fihirana_core::text::fold;

fn voice(code: &str) -> Option<Voice> {
    match code {
        "P" => Some(Voice::Pastor),
        "F" => Some(Voice::Assembly),
        "PF" => Some(Voice::All),
        "K" => Some(Voice::Leader),
        "" => Some(Voice::Hymn),
        _ => None,
    }
}

fn lines(text: &str) -> Vec<String> {
    text.split(" / ")
        .map(|l| l.trim().to_owned())
        .filter(|l| !l.is_empty())
        .collect()
}

/// « @ hira », « @ vakiteny : Testamenta Taloha, Epistily »
fn slot(line: &str, at: usize) -> Option<Slot> {
    let (place, kinds) = line.split_once(':').unwrap_or((line, ""));
    let readings: Vec<String> = kinds
        .split(',')
        .map(|kind| kind.trim().to_owned())
        .filter(|kind| !kind.is_empty())
        .collect();
    match (place.trim(), readings.is_empty()) {
        ("hira", true) | ("vakiteny", false) => Some(Slot { at, readings }),
        _ => None,
    }
}

fn is_picture_description(line: &str) -> bool {
    let body = line.trim_start_matches(['!', ' ']);
    body.starts_with('[') && body.ends_with(']')
}

/// Le livre ouvre la Sainte-Cène par son titre, puis annonce la fin du culte où elle n’a pas lieu.
fn mark_occasions(service: &mut Service) {
    let mut occasion = None;
    for section in &mut service.sections {
        let opening = section.steps.first().map(|s| s.lines.join(" "));
        if fold(&section.title).contains("fanasan ny tompo") {
            occasion = Some(Occasion::Communion);
        } else if opening.is_some_and(|o| fold(&o).starts_with("raha tsy misy fandraisana")) {
            occasion = Some(Occasion::NoCommunion);
        }
        section.occasion = occasion;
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
                title: title.trim().to_owned(),
                ..Default::default()
            });
            continue;
        }
        let Some(service) = services.last_mut() else {
            continue;
        };
        if let Some(title) = line.strip_prefix("==") {
            service.sections.push(Section {
                title: title.trim().to_owned(),
                ..Default::default()
            });
            continue;
        }
        if service.sections.is_empty() {
            service.sections.push(Section::default());
        }
        let section = service.sections.last_mut().expect("section présente");
        let loc = format!("{} › {}", service.title, section.title);
        if line.contains('?') {
            report.review("Litorjia : à vérifier dans le livre", &loc, line);
        }
        if is_picture_description(line) {
            report.review("Litorjia : description d’image, retirée", &loc, line);
        } else if let Some(place) = line.strip_prefix('@') {
            match slot(place, section.steps.len()) {
                Some(slot) => section.slots.push(slot),
                None => report.review("Litorjia : place illisible", &loc, line),
            }
        } else if let Some(k) = line.strip_prefix('♪')
            && !k.starts_with(':')
        {
            key = Some(k.trim().to_owned());
        } else if let Some(r) = line.strip_prefix('!') {
            section.steps.push(Step {
                voice: Voice::Rubric,
                sung: false,
                key: None,
                lines: lines(r),
            });
        } else if let Some((code, body)) = line.split_once(':')
            && let sung = code.ends_with('♪')
            && let Some(v) = voice(code.trim_end_matches('♪'))
        {
            section.steps.push(Step {
                voice: v,
                sung,
                key: if sung { key.take() } else { None },
                lines: lines(body),
            });
        } else {
            report.review("Litorjia : ligne illisible", &loc, line);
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
            "=== FANAO\n== 14. RAKITRA\nF: Amena.\n== 15. FANASAN’NY TOMPO\nF: Amena.\n== 16. HIRA\n== 21. TSODRANO\n! Raha tsỳ misy fandraisana ny fanasan’ny Tompo\n== 22. HIRA\n",
            &mut r,
        );
        let occasions: Vec<_> = s[0].sections.iter().map(|x| x.occasion).collect();
        let (with, without) = (Some(Occasion::Communion), Some(Occasion::NoCommunion));
        assert_eq!(occasions, [None, with, with, without, without]);
    }

    #[test]
    fn tells_where_the_hymns_and_readings_of_the_day_go() {
        let mut r = Report::default();
        let s = parse(
            "=== FANAO\n== 2. HIRA\n@ hira\n== 6. LEKSIONA\nP: Toy izao\n@ vakiteny: Testamenta Taloha, Epistily\n! Rehefa vakina\n@ inona\n",
            &mut r,
        );
        let slots = |section: usize| &s[0].sections[section].slots;
        assert_eq!(slots(0), &[Slot::default()]);
        assert_eq!(slots(1)[0].at, 1);
        assert_eq!(slots(1)[0].readings, ["Testamenta Taloha", "Epistily"]);
        assert_eq!(r.review_count(), 1);
    }

    #[test]
    fn parses_sections_and_sung_responses() {
        let mut r = Report::default();
        let s = parse(
            "=== FANAO\n== 4. FANKALAZANA\n! Ny pastora mitodika\n♪ Dô dia Ab. 4/4\nP♪: Voninahitra / any amin’ny avo\nF: Amena.\n",
            &mut r,
        );
        let steps = &s[0].sections[0].steps;
        assert_eq!(s[0].sections[0].title, "4. FANKALAZANA");
        assert_eq!(steps[0].voice, Voice::Rubric);
        assert!(steps[1].sung);
        assert_eq!(steps[1].key.as_deref(), Some("Dô dia Ab. 4/4"));
        assert_eq!(steps[1].lines, vec!["Voninahitra", "any amin’ny avo"]);
        assert_eq!(steps[2].voice, Voice::Assembly);
        assert_eq!(r.review_count(), 0);
    }
}
