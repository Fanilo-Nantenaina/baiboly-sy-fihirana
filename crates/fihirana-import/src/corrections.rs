pub struct Correction<K> {
    pub at: K,
    pub from: &'static str,
    pub to: &'static str,
}

/// Une correction dont le texte source n’est plus trouvé est rendue en erreur.
pub fn apply<K: PartialEq>(
    table: &[Correction<K>],
    at: &K,
    raw: &str,
) -> Result<Option<String>, String> {
    let mut corrected: Option<String> = None;
    for c in table.iter().filter(|c| c.at == *at) {
        let text = corrected.as_deref().unwrap_or(raw);
        if !text.contains(c.from) {
            return Err(c.from.to_owned());
        }
        corrected = Some(text.replacen(c.from, c.to, 1));
    }
    Ok(corrected)
}

#[cfg(test)]
mod tests {
    use super::*;

    const TABLE: [Correction<(&str, u32)>; 2] = [
        Correction {
            at: ("ACT", 10),
            from: "i]</n>ay",
            to: "ilay",
        },
        Correction {
            at: ("ACT", 10),
            from: "anjeli",
            to: "anjely",
        },
    ];

    #[test]
    fn corrects_only_the_listed_place() {
        assert_eq!(
            apply(&TABLE, &("ACT", 10), "azy i]</n>ay anjeli."),
            Ok(Some("azy ilay anjely.".into()))
        );
        assert_eq!(apply(&TABLE, &("ACT", 11), "i]</n>ay anjeli"), Ok(None));
        assert!(apply(&TABLE, &("ACT", 10), "autre source").is_err());
    }
}
