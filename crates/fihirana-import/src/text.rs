//! Normalisation typographique commune à la Baiboly et au Fihirana.

const SOFT_HYPHEN: char = '\u{00AD}';
const NBSP: char = '\u{00A0}';
const NARROW_NBSP: char = '\u{202F}';

/// Nettoie une ligne : tirets conditionnels supprimés, apostrophes unifiées, espaces fusionnées,
/// espace insécable devant `; : ! ?` pour qu'ils ne partent jamais seuls à la ligne.
pub fn clean_inline(s: &str) -> String {
    let unified: String = s
        .chars()
        .filter(|&c| c != SOFT_HYPHEN)
        .map(|c| match c {
            NBSP | NARROW_NBSP | '\t' => ' ',
            '\'' | '‘' | '`' => '’',
            other => other,
        })
        .collect();
    let mut out = unified
        .split(' ')
        .filter(|w| !w.is_empty())
        .collect::<Vec<_>>()
        .join(" ");
    for p in [';', ':', '!', '?'] {
        out = out.replace(&format!(" {p}"), &format!("{NBSP}{p}"));
    }
    out
}

/// Découpe un bloc en lignes nettoyées, sans lignes vides en tête ni en fin.
pub fn clean_lines(block: &str) -> Vec<String> {
    let lines: Vec<String> = block.lines().map(clean_inline).collect();
    let start = lines
        .iter()
        .position(|l| !l.is_empty())
        .unwrap_or(lines.len());
    let end = lines
        .iter()
        .rposition(|l| !l.is_empty())
        .map_or(start, |i| i + 1);
    lines[start..end].to_vec()
}

/// Forme de comparaison : minuscules, sans accents ni ponctuation, espaces simples.
pub fn fold(s: &str) -> String {
    let mapped: String = s
        .to_lowercase()
        .chars()
        .map(|c| match c {
            'à' | 'á' | 'â' | 'ä' => 'a',
            'è' | 'é' | 'ê' | 'ë' => 'e',
            'ì' | 'í' | 'î' | 'ï' => 'i',
            'ò' | 'ó' | 'ô' | 'ö' => 'o',
            'ù' | 'ú' | 'û' | 'ü' => 'u',
            'ỳ' | 'ý' => 'y',
            c if c.is_alphanumeric() => c,
            _ => ' ',
        })
        .collect();
    mapped.split_whitespace().collect::<Vec<_>>().join(" ")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn inline_cleanup() {
        assert_eq!(clean_inline("  Azy  ihany\u{AD} ! "), "Azy ihany\u{A0}!");
        assert_eq!(clean_inline("an'Andriamanitra"), "an’Andriamanitra");
    }

    #[test]
    fn lines_are_trimmed() {
        assert_eq!(clean_lines("\nA \n\nB\n \n"), vec!["A", "", "B"]);
    }

    #[test]
    fn folding() {
        assert_eq!(fold("Ahy Jeso hatretý, ..sns."), "ahy jeso hatrety sns");
    }
}
