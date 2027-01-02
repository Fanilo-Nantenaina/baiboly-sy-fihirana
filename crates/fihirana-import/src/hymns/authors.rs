use super::model::Hymnal;
use crate::report::Report;
use crate::text::clean_inline;
use std::collections::BTreeMap;

const MISPLACED: &str = "Fihirana : auteur sans chant";

/// « 68. W.E. Cousins » : le nom que le livre imprime en face du chant.
pub struct Authors(BTreeMap<u32, String>);

impl Authors {
    pub fn parse(source: &str, report: &mut Report) -> Self {
        let mut authors = BTreeMap::new();
        for line in source.lines().map(str::trim) {
            if line.is_empty() || line.starts_with('#') {
                continue;
            }
            let read = line.split_once(". ");
            let read = read.and_then(|(number, name)| Some((number.parse::<u32>().ok()?, name)));
            let Some((number, name)) = read else {
                report.fault("Fihirana : auteur illisible", line, "ignoré");
                continue;
            };
            if authors.insert(number, clean_inline(name)).is_some() {
                report.fault(
                    "Fihirana : auteur donné deux fois",
                    line,
                    "le dernier l’emporte",
                );
            }
        }
        Self(authors)
    }

    pub fn apply(mut self, hymnal: &mut Hymnal, report: &mut Report) {
        for hymn in &mut hymnal.hymns {
            hymn.author = self.0.remove(&hymn.number);
        }
        for (number, name) in self.0 {
            report.fault(MISPLACED, format!("{} {number}", hymnal.id), name);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_line_names_the_author_of_one_hymn() {
        let mut report = Report::default();
        let source = "# Mpanoratra\n\n68. W.E. Cousins\n602. Hira anglikana\n";
        let Authors(authors) = Authors::parse(source, &mut report);
        assert_eq!(authors[&68], "W.E. Cousins");
        assert_eq!(authors[&602], "Hira anglikana");
        assert_eq!(report.fault_count(), 0);
    }

    #[test]
    fn a_line_without_number_or_given_twice_is_a_fault() {
        let mut report = Report::default();
        Authors::parse(
            "W.E. Cousins\n68. J. Bowing\n68. W.E. Cousins\n",
            &mut report,
        );
        assert_eq!(report.fault_count(), 2);
    }
}
