//! Ce que l’utilisateur garde : en mémoire ici, enregistré par la page.

use fihirana_core::annotations::{Annotation, AnnotationRepository, MarkColor};
use fihirana_core::calendar::Date;
use fihirana_core::plan::{Plan, PlanDraft, PlanRepository, PlanStep};
use fihirana_core::quote::VerseId;
use fihirana_core::repository::RepositoryResult;
use fihirana_core::shelf::{Collection, Entry, Shelf, ShelfRepository};
use serde::{Deserialize, Serialize};
use std::cell::{Cell, RefCell, RefMut};

const HISTORY_LIMIT: usize = 100;

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
struct SavedPlan {
    title: String,
    steps: Vec<PlanStep>,
    done: Vec<Option<Date>>,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
#[serde(default)]
struct Saved {
    favorites: Vec<Entry>,
    history: Vec<Entry>,
    collections: Vec<Collection>,
    annotations: Vec<Annotation>,
    plan: Option<SavedPlan>,
}

#[derive(Default)]
pub struct Kept {
    saved: RefCell<Saved>,
    changed: Cell<bool>,
    /// Secondes depuis l’époque Unix, données par la page.
    pub now: Cell<i64>,
}

fn put_first(entries: &mut Vec<Entry>, entry: &Entry) {
    entries.retain(|known| known.query != entry.query);
    entries.insert(0, entry.clone());
}

impl Kept {
    pub fn read(json: &str) -> serde_json::Result<Self> {
        Ok(Self {
            saved: RefCell::new(serde_json::from_str(json)?),
            ..Default::default()
        })
    }

    pub fn saved(&self) -> impl Serialize {
        self.saved.borrow().clone()
    }

    /// Une seule fois après chaque changement.
    pub fn take_changed(&self) -> bool {
        self.changed.take()
    }

    fn edit(&self) -> RefMut<'_, Saved> {
        self.changed.set(true);
        self.saved.borrow_mut()
    }

    fn annotate(&self, verse: &VerseId, change: impl FnOnce(&mut Annotation)) {
        let mut saved = self.edit();
        let marks = &mut saved.annotations;
        let place =
            |a: &Annotation| (&a.book, a.chapter, a.n) == (&verse.book, verse.chapter, verse.n);
        let index = marks.iter().position(place).unwrap_or_else(|| {
            marks.push(Annotation {
                book: verse.book.clone(),
                chapter: verse.chapter,
                n: verse.n,
                color: None,
                note: None,
                updated: 0,
            });
            marks.len() - 1
        });
        marks[index].updated = self.now.get();
        change(&mut marks[index]);
        marks.retain(|a| a.color.is_some() || a.note.is_some());
    }
}

impl ShelfRepository for Kept {
    fn shelf(&self) -> RepositoryResult<Shelf> {
        let saved = self.saved.borrow();
        Ok(Shelf {
            favorites: saved.favorites.clone(),
            history: saved.history.clone(),
            collections: saved.collections.clone(),
        })
    }

    fn set_favorite(&self, entry: &Entry, favorite: bool) -> RepositoryResult<()> {
        let favorites = &mut self.edit().favorites;
        match favorite {
            true => put_first(favorites, entry),
            false => favorites.retain(|known| known.query != entry.query),
        }
        Ok(())
    }

    fn record(&self, entry: &Entry) -> RepositoryResult<()> {
        let history = &mut self.edit().history;
        put_first(history, entry);
        history.truncate(HISTORY_LIMIT);
        Ok(())
    }

    fn clear_history(&self) -> RepositoryResult<()> {
        self.edit().history.clear();
        Ok(())
    }

    fn create_collection(&self, name: &str, entries: &[Entry]) -> RepositoryResult<i64> {
        let collections = &mut self.edit().collections;
        let id = collections.iter().map(|c| c.id).max().unwrap_or(0) + 1;
        let collection = Collection {
            id,
            name: name.into(),
            entries: entries.to_vec(),
        };
        collections.insert(0, collection);
        Ok(id)
    }

    fn save_collection(&self, collection: &Collection) -> RepositoryResult<()> {
        let mut saved = self.edit();
        let mut collections = saved.collections.iter_mut();
        if let Some(known) = collections.find(|known| known.id == collection.id) {
            known.clone_from(collection);
        }
        Ok(())
    }

    fn delete_collection(&self, id: i64) -> RepositoryResult<()> {
        self.edit().collections.retain(|known| known.id != id);
        Ok(())
    }
}

impl AnnotationRepository for Kept {
    fn annotations(&self) -> RepositoryResult<Vec<Annotation>> {
        Ok(self.saved.borrow().annotations.clone())
    }

    fn set_color(&self, verses: &[VerseId], color: Option<MarkColor>) -> RepositoryResult<()> {
        for verse in verses {
            self.annotate(verse, |mark| mark.color = color);
        }
        Ok(())
    }

    fn set_note(&self, verse: &VerseId, note: &str) -> RepositoryResult<()> {
        let note = Some(note.trim()).filter(|note| !note.is_empty());
        self.annotate(verse, |mark| mark.note = note.map(str::to_owned));
        Ok(())
    }
}

impl PlanRepository for Kept {
    fn plan(&self) -> RepositoryResult<Option<Plan>> {
        let plan = self.saved.borrow().plan.clone();
        Ok(plan.map(|SavedPlan { title, steps, done }| Plan { title, steps, done }))
    }

    fn start(&self, draft: &PlanDraft, _: Date) -> RepositoryResult<()> {
        self.edit().plan = Some(SavedPlan {
            title: draft.title.clone(),
            steps: draft.steps.clone(),
            done: vec![None; draft.steps.len()],
        });
        Ok(())
    }

    fn mark(&self, step: usize, done: Option<Date>) -> RepositoryResult<()> {
        let mut saved = self.edit();
        let steps = saved.plan.iter_mut().flat_map(|plan| &mut plan.done);
        if let Some(day) = steps.into_iter().nth(step) {
            *day = done;
        }
        Ok(())
    }

    fn stop(&self) -> RepositoryResult<()> {
        self.edit().plan = None;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn entry(query: &str) -> Entry {
        Entry {
            query: query.into(),
            label: query.into(),
            detail: None,
        }
    }

    fn verse(n: u32) -> VerseId {
        VerseId {
            book: "JHN".into(),
            chapter: 3,
            n,
        }
    }

    #[test]
    fn everything_kept_comes_back() {
        let kept = Kept::default();
        kept.now.set(1_800_000_000);
        for n in 0..150 {
            kept.record(&entry(&format!("ffpm {n}"))).unwrap();
        }
        kept.record(&entry("ffpm 100")).unwrap();
        kept.set_favorite(&entry("Jaona 3"), true).unwrap();
        kept.set_favorite(&entry("ffpm 7"), true).unwrap();
        kept.set_favorite(&entry("Jaona 3"), false).unwrap();
        let first = kept
            .create_collection("Alahady", &[entry("ffpm 2")])
            .unwrap();
        kept.create_collection("Noely", &[]).unwrap();
        kept.set_color(&[verse(16), verse(17)], Some(MarkColor::Green))
            .unwrap();
        kept.set_note(&verse(16), "  Fitiavana \n").unwrap();
        kept.set_color(&[verse(16), verse(17)], None).unwrap();
        let step = |query: &str| PlanStep {
            query: query.into(),
            verses: 30,
        };
        let draft = PlanDraft {
            title: "Jaona".into(),
            steps: vec![step("Jaona 1"), step("Jaona 2")],
        };
        kept.start(&draft, Date::new(2026, 12, 27)).unwrap();
        kept.mark(1, Some(Date::new(2026, 12, 28))).unwrap();
        assert!(kept.take_changed() && !kept.take_changed());

        let written = serde_json::to_string(&kept.saved()).unwrap();
        let reopened = Kept::read(&written).unwrap();
        let shelf = reopened.shelf().unwrap();
        assert_eq!(shelf.favorites, [entry("ffpm 7")]);
        assert_eq!(shelf.history.len(), HISTORY_LIMIT);
        assert_eq!(shelf.history[0], entry("ffpm 100"));
        assert_eq!(shelf.collections[1].id, first);
        let marks = reopened.annotations().unwrap();
        assert_eq!(marks.len(), 1);
        assert_eq!((marks[0].n, marks[0].updated), (16, 1_800_000_000));
        assert_eq!(marks[0].note.as_deref(), Some("Fitiavana"));
        let plan = reopened.plan().unwrap().unwrap();
        assert_eq!(plan.done, [None, Some(Date::new(2026, 12, 28))]);
        assert!(Kept::read("{}").unwrap().plan().unwrap().is_none());
    }
}
