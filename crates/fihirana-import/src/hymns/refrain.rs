//! Reconstitution des refrains abrégés. Le recueil imprime le refrain en entier à la fin de la
//! première strophe, puis le rappelle par son début suivi de « ..sns. » dans les suivantes.

use super::model::Stanza;
use crate::text::fold;
use regex::Regex;
use std::sync::LazyLock;

static SNS: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)^\s*(?::,:)?\s*(.*?)[\s.,;:!…]*\bsns\.?\s*(?::,:)?\s*$").expect("regex valide")
});

#[derive(Debug, PartialEq)]
pub enum Outcome {
    /// Aucun rappel « sns » dans le chant.
    None,
    /// Rappels retirés ; refrain extrait de la strophe donnée si besoin.
    Resolved { refrain: Option<Vec<String>> },
    /// Le début rappelé ne correspond à aucune fin de strophe : à relire.
    Unresolved(String),
}

/// `line` commence par les mots entiers de `prefix` (« paradisa » ne prend pas « paradisako »).
fn starts_with_words(line: &str, prefix: &str) -> bool {
    line.strip_prefix(prefix)
        .is_some_and(|rest| rest.is_empty() || rest.starts_with(' '))
}

/// Début de refrain rappelé par une ligne « … ..sns. », sous forme comparable.
pub fn sns_prefix(line: &str) -> Option<String> {
    let caps = SNS.captures(line)?;
    let prefix = fold(caps.get(1)?.as_str());
    (!prefix.is_empty()).then_some(prefix)
}

/// Applique la reconstitution. `has_refrain` : le refrain existe déjà comme bloc à part.
pub fn resolve(stanzas: &mut [Stanza], has_refrain: bool) -> Outcome {
    let prefixes: Vec<(usize, String)> = stanzas
        .iter()
        .enumerate()
        .filter_map(|(i, s)| s.lines.last().and_then(|l| sns_prefix(l)).map(|p| (i, p)))
        .collect();
    let Some((_, prefix)) = prefixes.first().cloned() else {
        return Outcome::None;
    };
    let mut refrain = None;
    if !has_refrain {
        let found = stanzas.iter().enumerate().find_map(|(si, s)| {
            if prefixes.iter().any(|(i, _)| *i == si) {
                return None;
            }
            s.lines
                .iter()
                .position(|l| starts_with_words(&fold(l), &prefix))
                .map(|li| (si, li))
        });
        match found {
            Some((si, li)) if li > 0 => {
                let lines = stanzas[si].lines.split_off(li);
                stanzas[si].refrain_after = true;
                refrain = Some(lines);
            }
            Some((si, _)) => {
                return Outcome::Unresolved(format!(
                    "le refrain « {prefix} » semble être la strophe {} entière",
                    stanzas[si].n
                ));
            }
            None => {
                return Outcome::Unresolved(format!("début de refrain « {prefix} » introuvable"));
            }
        }
    }
    for (i, _) in &prefixes {
        stanzas[*i].lines.pop();
        stanzas[*i].refrain_after = true;
    }
    Outcome::Resolved { refrain }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn st(n: u32, lines: &[&str]) -> Stanza {
        Stanza {
            n,
            lines: lines.iter().map(|s| s.to_string()).collect(),
            refrain_after: false,
        }
    }

    #[test]
    fn prefix_variants() {
        assert_eq!(sns_prefix("Paradisa ..sns.").as_deref(), Some("paradisa"));
        assert_eq!(
            sns_prefix("Moa ho faly ….sns.").as_deref(),
            Some("moa ho faly")
        );
        assert_eq!(
            sns_prefix("Taona fahasambaranay, sns.").as_deref(),
            Some("taona fahasambaranay")
        );
        assert_eq!(
            sns_prefix(":,: Tsahiviko ..sns :,:").as_deref(),
            Some("tsahiviko")
        );
        assert_eq!(sns_prefix("Fa Hianao no fiainako"), None);
    }

    #[test]
    fn refrain_is_extracted_from_first_stanza() {
        let mut s = vec![
            st(
                1,
                &[
                    "Paradisako ry Jeso",
                    "Lanitry ny foko eto",
                    "Paradisa soan’ny foko",
                    "Eto an-tany Hianao",
                ],
            ),
            st(2, &["Volafotsy, volamena,", "Paradisa ..sns."]),
        ];
        let out = resolve(&mut s, false);
        assert_eq!(
            out,
            Outcome::Resolved {
                refrain: Some(vec![
                    "Paradisa soan’ny foko".into(),
                    "Eto an-tany Hianao".into()
                ])
            }
        );
        assert_eq!(
            s[0].lines,
            vec!["Paradisako ry Jeso", "Lanitry ny foko eto"]
        );
        assert_eq!(s[1].lines, vec!["Volafotsy, volamena,"]);
        assert!(s[0].refrain_after && s[1].refrain_after);
    }

    #[test]
    fn whole_stanza_refrain_needs_review() {
        let mut s = vec![
            st(1, &["Teraka Jesosy Tomponay"]),
            st(2, &["Taona fahasambaranay,", "Volana fifalianay"]),
            st(3, &["Faly ny Magy", "Taona fahasambaranay, sns."]),
        ];
        assert!(matches!(resolve(&mut s, false), Outcome::Unresolved(_)));
        assert_eq!(s[2].lines.len(), 2, "rien n'est modifié sans certitude");
    }
}
