use crate::reference::Range;
use crate::repository::RepositoryResult;
use std::collections::BTreeMap;

const SAME_RUN: u32 = 5;
const SHOWN: usize = 8;

/// Verset qui fait écho à un autre texte ; un renvoi imprimé vaut 1.
#[derive(Clone, Debug, PartialEq)]
pub struct Echo {
    pub book: String,
    pub chapter: u32,
    pub n: u32,
    pub score: f32,
}

pub type HymnId = (String, u32);

/// Rapprochements entre textes, établis à l’import.
pub trait EchoRepository {
    fn echoes_of(&self, range: &Range) -> RepositoryResult<Vec<Echo>>;
    fn verses_sung(&self, hymnal: &str, number: u32) -> RepositoryResult<Vec<Echo>>;
    fn hymns_singing(&self, range: &Range) -> RepositoryResult<Vec<HymnId>>;
    fn kindred_hymns(&self, hymnal: &str, number: u32) -> RepositoryResult<Vec<HymnId>>;
}

struct Run {
    range: Range,
    score: f32,
}

/// Réunit les versets voisins en passages, les plus proches du texte lu d’abord.
pub fn passages(echoes: &[Echo], read: &[Range]) -> Vec<Range> {
    let mut verses: BTreeMap<(&str, u32, u32), f32> = BTreeMap::new();
    for echo in echoes {
        let best = verses
            .entry((&echo.book, echo.chapter, echo.n))
            .or_default();
        *best = best.max(echo.score);
    }
    let mut runs: Vec<Run> = Vec::new();
    for ((book, chapter, n), score) in verses {
        let here = (chapter, Some(n));
        match runs.last_mut() {
            Some(Run { range, score: sum })
                if range.book == book
                    && range.to.0 == chapter
                    && range.to.1.is_some_and(|last| n - last <= SAME_RUN) =>
            {
                range.to = here;
                *sum += score;
            }
            _ => runs.push(Run {
                range: Range {
                    book: book.to_owned(),
                    from: here,
                    to: here,
                },
                score,
            }),
        }
    }
    runs.retain(|run| !read.iter().any(|range| range.overlaps(&run.range)));
    runs.sort_by(|a, b| b.score.total_cmp(&a.score));
    runs.into_iter().map(|run| run.range).take(SHOWN).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn echo(book: &str, chapter: u32, n: u32, score: f32) -> Echo {
        Echo {
            book: book.into(),
            chapter,
            n,
            score,
        }
    }

    #[test]
    fn neighbouring_verses_become_one_passage() {
        let read = [Range::chapter("MAT", 21)];
        let found = passages(
            &[
                echo("ZEC", 9, 9, 1.0),
                echo("MRK", 11, 2, 0.6),
                echo("MRK", 11, 1, 0.5),
                echo("MRK", 11, 5, 0.4),
                echo("MRK", 11, 17, 0.6),
                echo("MAT", 21, 9, 0.9),
            ],
            &read,
        );
        let labels: Vec<String> = found.iter().map(|r| r.label(&r.book)).collect();
        assert_eq!(labels, ["MRK 11:1-5", "ZEC 9:9", "MRK 11:17"]);
    }
}
