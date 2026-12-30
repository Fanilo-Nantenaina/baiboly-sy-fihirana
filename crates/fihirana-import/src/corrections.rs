pub struct Correction<K> {
    pub at: K,
    pub from: &'static str,
    pub to: &'static str,
}

#[derive(Debug, Default, PartialEq)]
pub struct Corrected {
    /// Absent si rien n’a changé.
    pub text: Option<String>,
    /// Corrections dont le texte n’est pas trouvé une fois et une seule.
    pub misplaced: Vec<String>,
}

pub fn apply<K: PartialEq>(table: &[Correction<K>], at: &K, raw: &str) -> Corrected {
    let mut done = Corrected::default();
    for Correction { from, to, .. } in table.iter().filter(|c| c.at == *at) {
        let text = done.text.as_deref().unwrap_or(raw);
        match text.matches(from).count() {
            1 => done.text = Some(text.replacen(from, to, 1)),
            found => done.misplaced.push(format!("« {from} » : {found} fois")),
        }
    }
    done
}

/// Corrections d’un endroit que la source n’a pas.
pub fn stray<K>(
    table: &'static [Correction<K>],
    exists: impl Fn(&K) -> bool,
) -> impl Iterator<Item = &'static Correction<K>> {
    table
        .iter()
        .filter(move |correction| !exists(&correction.at))
}

#[cfg(test)]
mod tests {
    use super::*;

    const TABLE: &[Correction<(&str, u32)>] = &[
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
        let read = |at, raw| apply(TABLE, &("ACT", at), raw);
        let done = read(10, "azy i]</n>ay anjeli.");
        assert_eq!(done.text.as_deref(), Some("azy ilay anjely."));
        assert!(done.misplaced.is_empty());
        assert_eq!(read(11, "i]</n>ay anjeli"), Corrected::default());
        assert_eq!(stray(TABLE, |at| at.1 == 11).count(), 2);
    }

    #[test]
    fn a_correction_that_misses_does_not_stop_the_others() {
        let done = apply(TABLE, &("ACT", 10), "anjeli");
        assert_eq!(done.text.as_deref(), Some("anjely"));
        assert_eq!(done.misplaced, ["« i]</n>ay » : 0 fois"]);
        let twice = apply(TABLE, &("ACT", 10), "i]</n>ay anjeli, anjeli");
        assert_eq!(twice.misplaced, ["« anjeli » : 2 fois"]);
    }
}
