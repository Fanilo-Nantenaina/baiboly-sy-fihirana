//! Le lecteur garde ses favoris par recueil et numéro, et ses plans par nom de livre : un numéro
//! connu ne change jamais de chant, ni un nom de livre.

use crate::report::Report;
use fihirana_core::repository::{ContentRepository, RepositoryResult};
use fihirana_core::text::fold;
use std::collections::{BTreeMap, BTreeSet};

const BIBLE: &str = "baiboly";
const MOVED: &str = "Repère : le numéro ne désigne plus le même texte";

/// Une ligne par chant, « ffpm 12 | premier vers », et par livre, « baiboly JHN | Jaona ».
pub fn written(contents: &dyn ContentRepository) -> RepositoryResult<String> {
    let books = contents.books().iter();
    let mut out: String = books
        .map(|book| format!("{BIBLE} {} | {}\n", book.id, book.name))
        .collect();
    for hymnal in contents.hymnals()? {
        for hymn in contents.hymn_index(&hymnal.id)? {
            out += &format!("{} {} | {}\n", hymnal.id, hymn.number, hymn.first_line);
        }
    }
    Ok(out)
}

fn entries(text: &str) -> BTreeMap<&str, &str> {
    text.lines()
        .filter_map(|line| line.split_once(" | "))
        .collect()
}

/// Un vers corrigé garde la plupart de ses mots.
fn alike(before: &str, now: &str) -> bool {
    let (before, now) = (fold(before), fold(now));
    let words = |text| str::split_whitespace(text).collect::<BTreeSet<&str>>();
    let (known, found) = (words(&before), words(&now));
    let shared = known.intersection(&found).count();
    before == now || shared * 2 >= known.len().max(found.len())
}

pub fn check(known: &str, now: &str, report: &mut Report) {
    let (known, now) = (entries(known), entries(now));
    for (place, before) in &known {
        let found = now.get(place);
        if !found.is_some_and(|found| alike(before, found)) {
            let detail = format!("« {before} » → « {} »", found.unwrap_or(&"rien"));
            report.fault(MOVED, *place, detail);
        }
    }
    for (place, text) in now.iter().filter(|(place, _)| !known.contains_key(*place)) {
        report.review("Repère : texte nouveau", *place, *text);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_number_never_changes_its_hymn() {
        let known = "baiboly JHN | Jaona\nvh 1200 | Ry Maria mamy ô\nvh 1201 | Avia ry Tompo\n";
        let faults = |now: &str| {
            let mut report = Report::default();
            check(known, now, &mut report);
            (report.fault_count(), report.review_count())
        };
        assert_eq!(faults(known), (0, 0));
        assert_eq!(faults(&known.replace("Maria mamy", "Maria mami")), (0, 0));
        assert_eq!(faults(&known.replace("vh 1201", "vh 1202")), (1, 1));
        assert_eq!(faults(&known.replace("Jaona", "Joany")), (1, 0));
        let shifted = known.replace("Ry Maria mamy ô", "Miderà ny Zanahary");
        assert_eq!(faults(&shifted), (1, 0));
    }
}
