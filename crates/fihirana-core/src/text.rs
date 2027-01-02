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
            'ñ' => 'n',
            'ç' => 'c',
            c if c.is_alphanumeric() => c,
            _ => ' ',
        })
        .collect();
    mapped.split_whitespace().collect::<Vec<_>>().join(" ")
}

/// Mots cherchés, sans accents, chacun avec les débuts de mots qui y répondent.
pub fn asked(query: &str, spellings: fn(&str) -> Vec<String>) -> Vec<Vec<String>> {
    fold(query).split_whitespace().map(spellings).collect()
}

/// Lignes d’un chant ou d’une prière, telles que la recherche les montre.
pub fn searchable<'a>(lines: impl IntoIterator<Item = &'a String>) -> String {
    let lines: Vec<&str> = lines
        .into_iter()
        .map(String::as_str)
        .filter(|line| !line.is_empty())
        .collect();
    lines.join(" / ")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn folding() {
        assert_eq!(fold("Ahy Jeso hatretý, ..sns."), "ahy jeso hatrety sns");
        assert_eq!(fold("Fañahy ô"), "fanahy o");
    }
}
