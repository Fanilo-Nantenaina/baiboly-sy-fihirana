use regex::Regex;
use std::sync::LazyLock;

static CREDIT: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"^\((?:[^()]*[\s.])?\p{Lu}{4,}[^()]*\)$").expect("regex valide"));

/// L’auteur, entre parenthèses sur une ou plusieurs lignes, suit le dernier vers du chant.
pub fn take(lines: &mut Vec<String>) -> Option<String> {
    let start = lines.iter().rposition(|l| l.starts_with('('))?;
    let credit = lines[start..].join(" ");
    if start == 0 || !CREDIT.is_match(&credit) {
        return None;
    }
    lines.truncate(start);
    while lines.last().is_some_and(String::is_empty) {
        lines.pop();
    }
    Some(credit)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn taken(l: &[&str]) -> (Option<String>, usize) {
        let mut lines = l.iter().map(|s| s.to_string()).collect();
        let credit = take(&mut lines);
        (credit, lines.len())
    }

    #[test]
    fn author_is_not_a_verse() {
        assert_eq!(
            taken(&["Hamasino.", "(RABEMANAHAKA", "Henri RATSIMBAZAFY)"]),
            (Some("(RABEMANAHAKA Henri RATSIMBAZAFY)".into()), 1)
        );
        assert_eq!(
            taken(&["Aminao.", "(H. RATSIMBAZAFY)"]),
            (Some("(H. RATSIMBAZAFY)".into()), 1)
        );
    }

    #[test]
    fn echoes_are_kept() {
        assert_eq!(taken(&["Ho foiko", "(Afaka ahiahy)."]), (None, 2));
        assert_eq!(taken(&["Ho foiko", "(FEO II)"]), (None, 2));
    }
}
