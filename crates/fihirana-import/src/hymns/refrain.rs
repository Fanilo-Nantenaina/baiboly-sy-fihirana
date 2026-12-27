//! Le livre imprime le refrain une fois, puis l’abrège en « début ..sns. ».

use super::model::Stanza;
use crate::text::fold;
use regex::Regex;
use std::sync::LazyLock;

static SNS: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)^\s*(?::,:)?\s*(.*?)[\s.,;:!…]*\bsns\b[\s.…]*(?::,:)?\s*»?\s*$")
        .expect("regex valide")
});
static VOICE_LABEL: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?i)^\(\s*feo\b").expect("regex valide"));

#[derive(Debug, PartialEq)]
pub enum Outcome {
    None,
    Extracted(Vec<String>),
    /// Le refrain était compté comme une strophe.
    Numbered(Vec<String>),
    /// La première strophe sert aussi de refrain.
    Opening(Vec<String>),
    Recalled,
    Expanded,
    Unresolved(String),
}

pub fn sns_prefix(line: &str) -> Option<String> {
    let caps = SNS.captures(line)?;
    let prefix = fold(caps.get(1)?.as_str());
    (!prefix.is_empty()).then_some(prefix)
}

fn starts_with_words(lines: &[String], prefix: &str) -> bool {
    let text = fold(&lines[..lines.len().min(3)].join(" "));
    text.strip_prefix(prefix)
        .is_some_and(|rest| rest.is_empty() || rest.starts_with(' '))
}

/// Un rappel peut sauter un mot de l’incipit : « Io Mpanjaka » pour « Io no Mpanjaka voatendry ».
fn abridges(opening: &str, prefix: &str) -> bool {
    let opening = fold(opening);
    let mut words = opening.split(' ');
    let mut recalled = prefix.split(' ');
    recalled.next() == words.next()
        && prefix.contains(' ')
        && recalled.all(|r| words.any(|w| w == r))
}

fn first_recall(stanza: &Stanza) -> Option<String> {
    stanza
        .lines
        .iter()
        .rev()
        .map_while(|l| sns_prefix(l))
        .last()
}

/// Le nombre de vers d’une strophe qui se termine par un rappel, sans ce rappel.
fn sister_length(stanzas: &[Stanza]) -> Option<usize> {
    let sister = stanzas.iter().find(|s| first_recall(s).is_some())?;
    let is_own = |l: &&String| sns_prefix(l).is_none();
    Some(sister.lines.iter().filter(is_own).count())
}

/// Le début rappelé peut aussi ouvrir la strophe ou la finir : la longueur des autres strophes tranche.
fn locate(stanzas: &[Stanza], prefix: &str) -> Option<(usize, usize)> {
    let sister = sister_length(stanzas);
    stanzas.iter().enumerate().find_map(|(si, s)| {
        if first_recall(s).is_some() {
            return None;
        }
        let starts: Vec<usize> = (0..s.lines.len())
            .filter(|&li| starts_with_words(&s.lines[li..], prefix))
            .collect();
        let li = match (starts.as_slice(), sister) {
            ([], _) => return None,
            (all, Some(length)) if length > 0 && all.contains(&length) => length,
            ([0, second, ..], _) => *second,
            ([first, ..], _) => *first,
        };
        let labelled = li > 1 && VOICE_LABEL.is_match(&s.lines[li - 1]);
        Some((si, li - usize::from(labelled)))
    })
}

fn recalls(refrain: &[String], prefix: &str) -> bool {
    (0..refrain.len()).any(|i| starts_with_words(&refrain[i..], prefix))
        || refrain.first().is_some_and(|l| abridges(l, prefix))
}

fn replace_recalls(stanzas: &mut [Stanza], refrain: &[String]) {
    for s in stanzas {
        while let Some(prefix) = s.lines.last().and_then(|l| sns_prefix(l))
            && recalls(refrain, &prefix)
        {
            s.lines.pop();
            s.refrain_after = true;
        }
    }
}

fn repeated_opening(stanza: &Stanza) -> Option<usize> {
    let folded: Vec<String> = stanza.lines.iter().map(|l| fold(l)).collect();
    (2..=folded.len() / 2)
        .rev()
        .find(|&k| folded[..k] == folded[folded.len() - k..])
}

/// Chaque strophe finit par ses propres premières lignes ; une strophe imprimée en entier dit combien.
fn expand_openings(stanzas: &mut [Stanza]) -> bool {
    let Some(count) = stanzas.iter().find_map(repeated_opening) else {
        return false;
    };
    let mut expanded = false;
    for s in stanzas {
        if let Some(prefix) = s.lines.last().and_then(|l| sns_prefix(l))
            && s.lines.len() > count
            && starts_with_words(&s.lines, &prefix)
        {
            s.lines.pop();
            s.lines.extend_from_within(..count);
            expanded = true;
        }
    }
    expanded
}

/// Le refrain imprimé entre deux strophes ne compte pas : les suivantes reprennent son numéro.
fn take_numbered(stanzas: &mut Vec<Stanza>, at: usize) -> Vec<String> {
    let refrain = stanzas.remove(at);
    stanzas[..at]
        .iter_mut()
        .for_each(|s| s.refrain_after = true);
    stanzas[at..].iter_mut().for_each(|s| s.n -= 1);
    refrain.lines
}

pub fn resolve(stanzas: &mut Vec<Stanza>, known: Option<&[String]>) -> Outcome {
    let Some(prefix) = stanzas.iter().find_map(first_recall) else {
        return Outcome::None;
    };
    if let Some(refrain) = known {
        replace_recalls(stanzas, refrain);
        return Outcome::Recalled;
    }
    let Some((si, li)) = locate(stanzas, &prefix) else {
        if expand_openings(stanzas) {
            return Outcome::Expanded;
        }
        return Outcome::Unresolved(format!("début de refrain « {prefix} » introuvable"));
    };
    let (outcome, refrain): (fn(Vec<String>) -> Outcome, _) = match (si, li) {
        (0, 0) => (Outcome::Opening, stanzas[0].lines.clone()),
        (_, 0) => (Outcome::Numbered, take_numbered(stanzas, si)),
        _ => {
            stanzas[si].refrain_after = true;
            (Outcome::Extracted, stanzas[si].lines.split_off(li))
        }
    };
    replace_recalls(stanzas, &refrain);
    outcome(refrain)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn st(n: u32, lines: &[&str]) -> Stanza {
        Stanza {
            n,
            heading: None,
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
        assert_eq!(sns_prefix("Teninao sns…").as_deref(), Some("teninao"));
        assert_eq!(sns_prefix("« Tsia, ..sns. »").as_deref(), Some("tsia"));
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
        let out = resolve(&mut s, None);
        assert_eq!(
            out,
            Outcome::Extracted(vec![
                "Paradisa soan’ny foko".into(),
                "Eto an-tany Hianao".into()
            ])
        );
        assert_eq!(
            s[0].lines,
            vec!["Paradisako ry Jeso", "Lanitry ny foko eto"]
        );
        assert_eq!(s[1].lines, vec!["Volafotsy, volamena,"]);
        assert!(s[0].refrain_after && s[1].refrain_after);
    }

    #[test]
    fn a_refrain_counted_as_a_stanza_gives_its_number_back() {
        let mut s = vec![
            st(1, &["Teraka Jesosy Tomponay"]),
            st(2, &["Taona fahasambaranay,", "Volana fifalianay"]),
            st(3, &["Faly ny Magy", "Taona fahasambaranay, sns."]),
        ];
        let refrain = s[1].lines.clone();
        assert_eq!(resolve(&mut s, None), Outcome::Numbered(refrain.clone()));
        assert_eq!(s[1].lines, vec!["Faly ny Magy"]);
        assert_eq!(
            s.iter().map(|s| (s.n, s.refrain_after)).collect::<Vec<_>>(),
            vec![(1, true), (2, true)]
        );
    }

    #[test]
    fn the_first_stanza_can_be_the_refrain() {
        let mut s = vec![
            st(1, &["Mifalia", "Ry tany"]),
            st(2, &["Tonga Jesosy", "Mifalia, sns."]),
        ];
        let opening = s[0].lines.clone();
        assert_eq!(resolve(&mut s, None), Outcome::Opening(opening));
        assert_eq!(s.iter().map(|s| s.n).collect::<Vec<_>>(), [1, 2]);
        assert!(!s[0].refrain_after && s[1].refrain_after);
    }

    #[test]
    fn refrain_opening_like_its_stanza() {
        let mut s = vec![
            st(
                1,
                &["Hoderaiko lalandava", "Jeso", "Hoderaiko, hoderaiko,", "Fa"],
            ),
            st(2, &["Holazaiko", "Hoderaiko, ..sns."]),
        ];
        assert_eq!(
            resolve(&mut s, None),
            Outcome::Extracted(vec!["Hoderaiko, hoderaiko,".into(), "Fa".into()])
        );
        assert_eq!(s[0].lines, vec!["Hoderaiko lalandava", "Jeso"]);
    }

    #[test]
    fn last_verse_like_the_refrain_stays_in_the_stanza() {
        let mut s = vec![
            st(
                1,
                &[
                    "Hasambarana mandrakizay,",
                    "Kristy soa no iriko tokoa,",
                    ":,: Kristy soa, Kristy soa",
                    "No iriko ho ahy tokoa :,:",
                ],
            ),
            st(
                2,
                &[
                    "Misy tsara ihany atý,",
                    "Ka iriko tokoa mba ho ao,",
                    ":,: Kristy soa, ..sns.",
                ],
            ),
        ];
        resolve(&mut s, None);
        assert_eq!(s[0].lines.len(), 2);
        assert_eq!(s[1].lines.len(), 2);
    }

    #[test]
    fn two_voices_are_recalled_together() {
        let mut s = vec![
            st(
                1,
                &[
                    "Ny hira", "Tsara", "(Feo 1)", "Haleloia", "(Feo 2)", "Ny dera", "Amen",
                ],
            ),
            st(2, &["Toy ny feo", "Haleloia ..sns.", "Ny dera, ..sns."]),
        ];
        let Outcome::Extracted(refrain) = resolve(&mut s, None) else {
            panic!("refrain attendu")
        };
        assert_eq!(refrain.len(), 5);
        assert_eq!(s[1].lines, vec!["Toy ny feo"]);
    }

    #[test]
    fn abridged_recall() {
        let refrain = ["Io no Mpanjaka voatendry,".to_owned()];
        assert!(recalls(&refrain, "io mpanjaka"));
        assert!(!recalls(&refrain, "io tompo"));
        assert!(!recalls(&refrain, "mpanjaka"));
    }

    #[test]
    fn unknown_recall_is_left_as_printed() {
        let refrain = vec!["Soa tsy manam-paharoa".to_owned()];
        let mut s = vec![st(
            4,
            &["Ray", "Iravonay ..sns.", "Soa tsy manam-paharoa ..sns."],
        )];
        assert_eq!(resolve(&mut s, Some(&refrain)), Outcome::Recalled);
        assert_eq!(s[0].lines, vec!["Ray", "Iravonay ..sns."]);
    }

    #[test]
    fn stanza_opening_is_repeated_like_the_full_one() {
        let mut s = vec![
            st(
                1,
                &[
                    "Tia zaza",
                    "Ny Jesosinay !",
                    "Lanitra",
                    "Tia zaza",
                    "Ny Jesosinay !",
                ],
            ),
            st(
                2,
                &[
                    "Trano tsara",
                    "Namboariny",
                    "Trano be",
                    "Trano tsara, ..sns.",
                ],
            ),
        ];
        assert_eq!(resolve(&mut s, None), Outcome::Expanded);
        assert_eq!(
            s[1].lines,
            vec![
                "Trano tsara",
                "Namboariny",
                "Trano be",
                "Trano tsara",
                "Namboariny"
            ]
        );
        let mut unknown = vec![st(1, &["Any naraina", "Mihoby", "Any naraina, …sns."])];
        assert!(matches!(
            resolve(&mut unknown, None),
            Outcome::Unresolved(_)
        ));
        assert_eq!(unknown[0].lines.len(), 3);
    }
}
