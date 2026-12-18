use crate::report::Report;
use serde::Serialize;

#[derive(Serialize, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Voice {
    Rubric,
    Pastor,
    Assembly,
    All,
    Leader,
    Hymn,
}

#[derive(Serialize, Debug, PartialEq)]
pub struct Step {
    pub voice: Voice,
    pub sung: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub key: Option<String>,
    pub lines: Vec<String>,
}

#[derive(Serialize, Default, Debug, PartialEq)]
pub struct Section {
    pub title: String,
    pub steps: Vec<Step>,
}

#[derive(Serialize, Default, Debug, PartialEq)]
pub struct Service {
    pub title: String,
    pub sections: Vec<Section>,
}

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
        if let Some(k) = line.strip_prefix('♪')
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
    services
}

#[cfg(test)]
mod tests {
    use super::*;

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
