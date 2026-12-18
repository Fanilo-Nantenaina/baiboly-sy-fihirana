//! Rapport d'import : compteurs par règle appliquée et liste de points à relire à la main.

use std::collections::BTreeMap;
use std::fmt::Write;

#[derive(Default)]
pub struct Report {
    fixes: BTreeMap<String, usize>,
    reviews: Vec<(String, String, String)>,
}

impl Report {
    /// Une correction automatique appliquée.
    pub fn fixed(&mut self, rule: &str) {
        *self.fixes.entry(rule.to_owned()).or_default() += 1;
    }

    /// Un point que l'outil ne tranche pas seul.
    pub fn review(
        &mut self,
        category: &str,
        location: impl Into<String>,
        detail: impl Into<String>,
    ) {
        self.reviews
            .push((category.to_owned(), location.into(), detail.into()));
    }

    pub fn review_count(&self) -> usize {
        self.reviews.len()
    }

    pub fn to_markdown(&self, title: &str) -> String {
        let mut md =
            format!("# {title}\n\n## Corrections automatiques\n\n| Règle | Nombre |\n|---|---:|\n");
        for (rule, n) in &self.fixes {
            let _ = writeln!(md, "| {rule} | {n} |");
        }
        let mut by_cat: BTreeMap<&str, Vec<(&str, &str)>> = BTreeMap::new();
        for (cat, loc, detail) in &self.reviews {
            by_cat.entry(cat).or_default().push((loc, detail));
        }
        let _ = write!(md, "\n## À relire ({})\n", self.reviews.len());
        for (cat, items) in by_cat {
            let _ = write!(md, "\n### {cat} ({})\n\n", items.len());
            for (loc, detail) in items {
                let _ = writeln!(md, "- **{loc}** — {}", detail.replace('\n', " / "));
            }
        }
        md
    }
}
