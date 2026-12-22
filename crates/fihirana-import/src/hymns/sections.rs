use super::model::Hymnal;
use crate::report::Report;
use crate::text::clean_inline;
use fihirana_core::model::Section;
use regex::Regex;
use std::ops::RangeInclusive;

pub struct Sections(Vec<(RangeInclusive<u32>, Section)>);

impl Sections {
    pub fn parse(source: &str, report: &mut Report) -> Self {
        let numeral = Regex::new(r"^[IVXL]+\. ").expect("expression valide");
        let range = Regex::new(r"^(.+?)\s*\((\d+)(?:-(\d+))?\)$").expect("expression valide");
        let mut part = String::new();
        let mut sections = Vec::new();
        for line in source.lines().map(str::trim) {
            if line.is_empty() || line.starts_with('#') {
                continue;
            }
            let found = range.captures(line);
            let title = clean_inline(found.as_ref().map_or(line, |c| c.get(1).unwrap().as_str()));
            let is_part = numeral.is_match(line);
            if is_part {
                part.clone_from(&title);
            }
            let bound = |i| {
                found
                    .as_ref()
                    .and_then(|c| c.get(i)?.as_str().parse::<u32>().ok())
            };
            match bound(2) {
                Some(first) => sections.push((
                    first..=bound(3).unwrap_or(first),
                    Section {
                        part: part.clone(),
                        title: (!is_part).then_some(title),
                    },
                )),
                None if is_part => {}
                None => report.review("Fihirana : titre de partie sans numéros", line, "ignoré"),
            }
        }
        Self(sections)
    }

    fn of(&self, number: u32) -> Option<&Section> {
        self.0
            .iter()
            .filter(|(range, _)| range.contains(&number))
            .min_by_key(|(range, _)| range.end() - range.start())
            .map(|(_, section)| section)
    }

    pub fn apply(&self, hymnal: &mut Hymnal, report: &mut Report) {
        for hymn in &mut hymnal.hymns {
            hymn.section = self.of(hymn.number).cloned();
            if hymn.section.is_none() {
                report.review(
                    "Fihirana : chant hors des parties",
                    format!("{} {}", hymnal.id, hymn.number),
                    hymn.first_line.clone(),
                );
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const SOURCE: &str = "# Fizarana\nII. JESOSY KRISTY\n5. NY FITSANGANANY (123-146)\nNY TELO IZAY IRAY (138-139)\n8. NY FANATREHANY (163)\nIII. NY FANAHY MASINA (174-189)\n";

    fn found(number: u32) -> Option<(String, Option<String>)> {
        Sections::parse(SOURCE, &mut Report::default())
            .of(number)
            .map(|s| (s.part.clone(), s.title.clone()))
    }

    #[test]
    fn a_hymn_belongs_to_the_narrowest_section() {
        let christ = |title: &str| Some(("II. JESOSY KRISTY".into(), Some(title.into())));
        assert_eq!(found(137), christ("5. NY FITSANGANANY"));
        assert_eq!(found(138), christ("NY TELO IZAY IRAY"));
        assert_eq!(found(140), christ("5. NY FITSANGANANY"));
        assert_eq!(found(163), christ("8. NY FANATREHANY"));
    }

    #[test]
    fn a_part_may_hold_hymns_itself() {
        assert_eq!(found(180), Some(("III. NY FANAHY MASINA".into(), None)));
        assert_eq!(found(170), None);
    }
}
