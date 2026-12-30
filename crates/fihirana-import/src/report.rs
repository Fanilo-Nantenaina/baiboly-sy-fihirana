use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Write;

struct Point {
    category: String,
    location: String,
    detail: String,
}

impl Point {
    fn new(category: &str, location: impl Into<String>, detail: impl Into<String>) -> Self {
        let detail: String = detail.into();
        Self {
            category: category.into(),
            location: location.into(),
            detail: detail.replace('\n', " / "),
        }
    }

    fn line(&self) -> String {
        format!("{} | {} | {}", self.category, self.location, self.detail)
    }
}

/// Ce que l’import a rencontré, et où.
#[derive(Default)]
pub struct Report {
    fixes: BTreeMap<String, usize>,
    faults: Vec<Point>,
    doubts: Vec<Point>,
    known: BTreeSet<String>,
}

fn section(title: &str, points: &[&Point]) -> String {
    let mut md = format!("\n## {title} ({})\n", points.len());
    let mut by_category: BTreeMap<&str, Vec<&Point>> = BTreeMap::new();
    for point in points {
        by_category.entry(&point.category).or_default().push(point);
    }
    for (category, points) in by_category {
        let _ = write!(md, "\n### {category} ({})\n\n", points.len());
        for point in points {
            let _ = writeln!(md, "- **{}** — {}", point.location, point.detail);
        }
    }
    md
}

impl Report {
    /// Une ligne par doute déjà relevé, telle que `doubts` les écrit.
    pub fn knowing(doubts: &str) -> Self {
        Self {
            known: doubts.lines().map(str::to_owned).collect(),
            ..Default::default()
        }
    }

    pub fn fixed(&mut self, rule: &str) {
        *self.fixes.entry(rule.to_owned()).or_default() += 1;
    }

    /// Une erreur certaine : ce contenu ne se publie pas.
    pub fn fault(
        &mut self,
        category: &str,
        location: impl Into<String>,
        detail: impl Into<String>,
    ) {
        self.faults.push(Point::new(category, location, detail));
    }

    /// Un doute, que seul le livre peut lever.
    pub fn review(
        &mut self,
        category: &str,
        location: impl Into<String>,
        detail: impl Into<String>,
    ) {
        self.doubts.push(Point::new(category, location, detail));
    }

    pub fn fault_count(&self) -> usize {
        self.faults.len()
    }

    pub fn review_count(&self) -> usize {
        self.doubts.len()
    }

    pub fn doubts(&self) -> String {
        self.doubts
            .iter()
            .map(|point| point.line() + "\n")
            .collect()
    }

    fn sorted_doubts(&self) -> (Vec<&Point>, Vec<&Point>) {
        let is_new = |point: &&Point| !self.known.contains(&point.line());
        self.doubts.iter().partition(is_new)
    }

    pub fn new_doubts(&self) -> usize {
        self.sorted_doubts().0.len()
    }

    pub fn to_markdown(&self, title: &str) -> String {
        let mut md =
            format!("# {title}\n\n## Corrections automatiques\n\n| Règle | Nombre |\n|---|---:|\n");
        for (rule, n) in &self.fixes {
            let _ = writeln!(md, "| {rule} | {n} |");
        }
        let (new, known) = self.sorted_doubts();
        md += &section("Fautes", &self.faults.iter().collect::<Vec<_>>());
        md += &section("Doutes nouveaux", &new);
        md += &section("Doutes connus", &known);
        let raised: BTreeSet<String> = self.doubts.iter().map(Point::line).collect();
        let settled: Vec<&String> = self.known.difference(&raised).collect();
        let _ = write!(md, "\n## Doutes levés ({})\n\n", settled.len());
        for line in settled {
            let _ = writeln!(md, "- {line}");
        }
        md
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_what_was_not_known_stands_out() {
        let mut before = Report::default();
        before.review("Fihirana", "ffpm 36", "strophe 2");
        before.review("Fihirana", "ffpm 47", "strophe 3");
        let mut now = Report::knowing(&before.doubts());
        now.review("Fihirana", "ffpm 36", "strophe 2");
        now.review("Fihirana", "ffpm 51", "strophe\n5");
        now.fault("Perikopa", "Alahady", "I Tes. 4:13-38");
        assert_eq!((now.fault_count(), now.new_doubts()), (1, 1));
        let written = now.to_markdown("Rapport");
        for title in ["Fautes (1)", "Doutes nouveaux (1)", "Doutes connus (1)"] {
            assert!(written.contains(title), "{title}");
        }
        assert!(written.contains("- **ffpm 51** — strophe / 5"));
        assert!(written.contains("## Doutes levés (1)\n\n- Fihirana | ffpm 47 | strophe 3"));
    }
}
