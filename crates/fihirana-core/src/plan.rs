use crate::calendar::Date;
use crate::model::Book;
use crate::quote::join_labels;
use crate::reference::Range;
use crate::repository::{ContentRepository, RepositoryResult};
use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, PartialEq)]
pub struct ChapterSize {
    pub book: String,
    pub chapter: u32,
    pub verses: u32,
}

#[derive(Deserialize, Clone, Debug, PartialEq)]
#[serde(tag = "type", content = "value", rename_all = "snake_case")]
pub enum Scope {
    Bible,
    Testament(String),
    Book(String),
}

impl Scope {
    fn includes(&self, book: &Book) -> bool {
        match self {
            Self::Bible => true,
            Self::Testament(id) => book.testament == *id,
            Self::Book(id) => book.id == *id,
        }
    }

    fn title(&self, books: &[&Book]) -> String {
        match self {
            Self::Bible => "Baiboly manontolo".into(),
            Self::Testament(id) if id == "OT" => "Testamenta Taloha".into(),
            Self::Testament(_) => "Testamenta Vaovao".into(),
            Self::Book(_) => books.first().map(|b| b.name.clone()).unwrap_or_default(),
        }
    }
}

#[derive(Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(tag = "type", content = "value", rename_all = "snake_case")]
pub enum Pace {
    Days(u32),
    ChaptersPerDay(u32),
}

#[derive(Deserialize, Clone, Debug, PartialEq)]
pub struct PlanSpec {
    pub scope: Scope,
    pub pace: Pace,
}

/// `query` est une saisie valide de la barre unique.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct PlanStep {
    pub query: String,
    pub verses: u32,
}

#[derive(Clone, Debug, PartialEq)]
pub struct PlanDraft {
    pub title: String,
    pub steps: Vec<PlanStep>,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Plan {
    pub title: String,
    pub steps: Vec<PlanStep>,
    /// Jour de lecture de chaque étape.
    pub done: Vec<Option<Date>>,
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct PlanPreview {
    pub title: String,
    pub steps: usize,
    pub verses_per_step: u32,
    pub finishes: Option<Date>,
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct StepState {
    pub query: String,
    pub verses: u32,
    pub done: bool,
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct PlanProgress {
    pub title: String,
    pub steps: Vec<StepState>,
    pub done: usize,
    /// Première étape non lue, quel que soit le temps passé.
    pub current: Option<usize>,
    pub read_today: bool,
    pub finishes: Option<Date>,
}

pub trait PlanRepository {
    fn plan(&self) -> RepositoryResult<Option<Plan>>;
    /// Remplace le plan en cours.
    fn start(&self, draft: &PlanDraft, day: Date) -> RepositoryResult<()>;
    fn mark(&self, step: usize, done: Option<Date>) -> RepositoryResult<()>;
    fn stop(&self) -> RepositoryResult<()>;
}

/// Bornes de fin de chaque étape, au plus près de parts égales en versets.
fn balanced_ends(chapters: &[&ChapterSize], steps: usize) -> Vec<usize> {
    let mut reached = Vec::with_capacity(chapters.len() + 1);
    reached.push(0_u64);
    for chapter in chapters {
        reached.push(reached[reached.len() - 1] + u64::from(chapter.verses));
    }
    let total = reached[chapters.len()];
    let mut end = 0;
    (1..=steps)
        .map(|step| {
            let goal = total * step as u64 / steps as u64;
            let last = chapters.len() - (steps - step);
            end += 1;
            while end < last && reached[end + 1].abs_diff(goal) <= reached[end].abs_diff(goal) {
                end += 1;
            }
            if step == steps {
                end = chapters.len();
            }
            end
        })
        .collect()
}

fn step_of(chapters: &[&ChapterSize], books: &[&Book]) -> PlanStep {
    let mut ranges: Vec<Range> = Vec::new();
    for chapter in chapters {
        match ranges.last_mut() {
            Some(range) if range.book == chapter.book => range.to.0 = chapter.chapter,
            _ => ranges.push(Range::chapter(&chapter.book, chapter.chapter)),
        }
    }
    let labels: Vec<String> = ranges
        .iter()
        .filter_map(|range| {
            let book = books.iter().find(|b| b.id == range.book)?;
            Some(range.label(&book.name))
        })
        .collect();
    PlanStep {
        query: join_labels(&labels),
        verses: chapters.iter().map(|c| c.verses).sum(),
    }
}

pub fn draft(store: &dyn ContentRepository, spec: &PlanSpec) -> RepositoryResult<PlanDraft> {
    Ok(divide(store.books(), &store.chapter_sizes()?, spec))
}

fn divide(books: &[Book], sizes: &[ChapterSize], spec: &PlanSpec) -> PlanDraft {
    let books: Vec<&Book> = books.iter().filter(|b| spec.scope.includes(b)).collect();
    let chapters: Vec<&ChapterSize> = sizes
        .iter()
        .filter(|c| books.iter().any(|b| b.id == c.book))
        .collect();
    let steps: Vec<PlanStep> = match spec.pace {
        Pace::ChaptersPerDay(count) => chapters
            .chunks(count.max(1) as usize)
            .map(|part| step_of(part, &books))
            .collect(),
        Pace::Days(days) => {
            let ends = balanced_ends(&chapters, (days.max(1) as usize).min(chapters.len()));
            let starts = std::iter::once(0).chain(ends.iter().copied());
            starts
                .zip(&ends)
                .map(|(from, &to)| step_of(&chapters[from..to], &books))
                .collect()
        }
    };
    PlanDraft {
        title: spec.scope.title(&books),
        steps,
    }
}

/// Une étape par jour, à partir d’aujourd’hui ou de demain si une étape est déjà lue.
fn finish(remaining: usize, read_today: bool, today: Date) -> Option<Date> {
    let days = (remaining as i64).checked_sub(1).filter(|d| *d >= 0)?;
    Some(today.plus(days + i64::from(read_today)))
}

impl PlanDraft {
    pub fn preview(&self, today: Date) -> PlanPreview {
        let verses: u32 = self.steps.iter().map(|s| s.verses).sum();
        PlanPreview {
            title: self.title.clone(),
            steps: self.steps.len(),
            verses_per_step: verses.checked_div(self.steps.len() as u32).unwrap_or(0),
            finishes: finish(self.steps.len(), false, today),
        }
    }
}

impl Plan {
    pub fn progress(&self, today: Date) -> PlanProgress {
        let read = |step: usize| self.done.get(step).copied().flatten();
        let steps: Vec<StepState> = self
            .steps
            .iter()
            .enumerate()
            .map(|(i, step)| StepState {
                query: step.query.clone(),
                verses: step.verses,
                done: read(i).is_some(),
            })
            .collect();
        let done = steps.iter().filter(|s| s.done).count();
        let read_today = self.done.contains(&Some(today));
        PlanProgress {
            title: self.title.clone(),
            current: steps.iter().position(|s| !s.done),
            done,
            read_today,
            finishes: finish(steps.len() - done, read_today, today),
            steps,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn book(id: &str, testament: &str, chapters: u32) -> Book {
        Book {
            id: id.into(),
            order: 0,
            testament: testament.into(),
            name: id.to_lowercase(),
            title: String::new(),
            abbrev: String::new(),
            aliases: vec![],
            chapters,
        }
    }

    fn library(sizes: &[(&str, &str, &[u32])]) -> (Vec<Book>, Vec<ChapterSize>) {
        let books = sizes
            .iter()
            .map(|(id, testament, chapters)| book(id, testament, chapters.len() as u32))
            .collect();
        let chapters = sizes
            .iter()
            .flat_map(|(id, _, chapters)| {
                chapters
                    .iter()
                    .zip(1..)
                    .map(|(&verses, chapter)| ChapterSize {
                        book: id.to_string(),
                        chapter,
                        verses,
                    })
            })
            .collect();
        (books, chapters)
    }

    fn sample() -> (Vec<Book>, Vec<ChapterSize>) {
        library(&[
            ("GEN", "OT", &[30, 30, 60, 10]),
            ("MAT", "NT", &[50, 60]),
            ("MRK", "NT", &[5, 5, 5]),
        ])
    }

    fn queries(scope: Scope, pace: Pace) -> Vec<String> {
        let (books, sizes) = sample();
        divide(&books, &sizes, &PlanSpec { scope, pace })
            .steps
            .into_iter()
            .map(|s| s.query)
            .collect()
    }

    #[test]
    fn days_are_balanced_by_verses() {
        assert_eq!(
            queries(Scope::Bible, Pace::Days(4)),
            ["gen 1-2", "gen 3-4", "mat 1", "mat 2\u{202f}; mrk 1-3"]
        );
    }

    #[test]
    fn a_step_never_splits_a_chapter() {
        assert_eq!(
            queries(Scope::Book("MRK".into()), Pace::Days(365)),
            ["mrk 1", "mrk 2", "mrk 3"]
        );
    }

    #[test]
    fn a_long_chapter_leaves_a_reading_for_every_day() {
        let (books, sizes) = library(&[("PSA", "OT", &[5, 176, 5, 5, 5])]);
        let spec = PlanSpec {
            scope: Scope::Bible,
            pace: Pace::Days(4),
        };
        let draft = divide(&books, &sizes, &spec);
        assert_eq!(draft.steps.len(), 4);
        assert_eq!(draft.steps.iter().map(|s| s.verses).sum::<u32>(), 196);
        assert!(draft.steps.iter().all(|s| s.verses > 0));
    }

    #[test]
    fn chapters_per_day_and_testaments() {
        assert_eq!(
            queries(Scope::Testament("NT".into()), Pace::ChaptersPerDay(2)),
            ["mat 1-2", "mrk 1-2", "mrk 3"]
        );
        assert_eq!(
            queries(Scope::Testament("NT".into()), Pace::ChaptersPerDay(3))[0],
            "mat 1-2\u{202f}; mrk 1"
        );
        assert!(queries(Scope::Book("XXX".into()), Pace::Days(10)).is_empty());
    }

    #[test]
    fn missed_days_create_no_debt() {
        let (books, sizes) = sample();
        let spec = PlanSpec {
            scope: Scope::Testament("NT".into()),
            pace: Pace::ChaptersPerDay(1),
        };
        let draft = divide(&books, &sizes, &spec);
        let start = Date::new(2026, 12, 22);
        assert_eq!(draft.preview(start).finishes, Some(Date::new(2026, 12, 26)));
        let mut plan = Plan {
            title: draft.title,
            done: vec![None; draft.steps.len()],
            steps: draft.steps,
        };
        plan.done[0] = Some(start);
        plan.done[2] = Some(start);
        let same_day = plan.progress(start);
        assert_eq!((same_day.current, same_day.done), (Some(1), 2));
        assert!(same_day.read_today);
        assert_eq!(same_day.finishes, Some(Date::new(2026, 12, 25)));
        let later = plan.progress(Date::new(2027, 1, 10));
        assert_eq!((later.current, later.read_today), (Some(1), false));
        assert_eq!(later.finishes, Some(Date::new(2027, 1, 12)));
        plan.done = vec![Some(start); 5];
        let finished = plan.progress(start);
        assert_eq!((finished.current, finished.finishes), (None, None));
    }
}
