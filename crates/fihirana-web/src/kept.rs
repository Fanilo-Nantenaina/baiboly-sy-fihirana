//! Ce que l’utilisateur garde : en mémoire ici, enregistré par la page.

use fihirana_core::annotations::{Annotation, AnnotationRepository, MarkColor};
use fihirana_core::backup::{Belongings, VERSION};
use fihirana_core::calendar::Date;
use fihirana_core::failure::Failure;
use fihirana_core::plan::{Plan, PlanDraft, PlanRepository};
use fihirana_core::quote::VerseId;
use fihirana_core::repository::RepositoryResult;
use fihirana_core::shelf::{Collection, Entry, Shelf, ShelfRepository};
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::cell::{Cell, RefCell, RefMut};

const HISTORY_LIMIT: usize = 100;

/// Une page restée ouverte sur une version antérieure garde sans y toucher les champs de plus.
#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
#[serde(default)]
struct Saved {
    #[serde(flatten)]
    known: Belongings,
    #[serde(flatten)]
    later: Map<String, Value>,
}

/// Lue avant le reste, dont une version plus récente a pu changer la forme.
#[derive(Deserialize, Default)]
#[serde(default)]
struct Stamp {
    version: u32,
}

/// Les versions 0 et 1 s’écrivent de la même façon.
fn migrated(mut saved: Saved) -> Saved {
    saved.known.version = saved.known.version.max(VERSION);
    saved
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
    /// Illisible, c’est `Content` ; d’une version plus récente, `Storage` : on n’y touche pas.
    pub fn read(json: &str) -> RepositoryResult<Self> {
        let Stamp { version } = serde_json::from_str(json).map_err(Failure::content)?;
        if version > VERSION {
            return Err(Failure::storage("enregistré par une version plus récente"));
        }
        let saved = serde_json::from_str(json).map_err(Failure::content)?;
        Ok(Self {
            saved: RefCell::new(migrated(saved)),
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

    fn edit(&self) -> RefMut<'_, Belongings> {
        self.changed.set(true);
        RefMut::map(self.saved.borrow_mut(), |saved| &mut saved.known)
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
        let Belongings {
            favorites,
            history,
            collections,
            ..
        } = &self.saved.borrow().known;
        Ok(Shelf {
            favorites: favorites.clone(),
            history: history.clone(),
            collections: collections.clone(),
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
        Ok(self.saved.borrow().known.annotations.clone())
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
        Ok(self.saved.borrow().known.plan.clone())
    }

    fn start(&self, draft: &PlanDraft, _: Date) -> RepositoryResult<()> {
        self.edit().plan = Some(Plan {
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
            *day = done.map(|today| day.unwrap_or(today));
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
    use fihirana_core::failure::FailureCode;
    use fihirana_core::plan::PlanStep;

    #[test]
    fn keeps_what_every_adapter_keeps() {
        fihirana_contract::shelf(Kept::default);
        fihirana_contract::plan(Kept::default);
        fihirana_contract::annotations(Kept::default);
    }

    #[test]
    fn everything_kept_comes_back() {
        let kept = Kept::default();
        kept.now.set(1_800_000_000);
        let entry = Entry {
            query: "ffpm 7".into(),
            label: "Hira 7".into(),
            detail: None,
        };
        kept.record(&entry).unwrap();
        kept.set_favorite(&entry, true).unwrap();
        kept.create_collection("Alahady", std::slice::from_ref(&entry))
            .unwrap();
        let verse = VerseId {
            book: "JHN".into(),
            chapter: 3,
            n: 16,
        };
        kept.set_note(&verse, "Fitiavana").unwrap();
        let draft = PlanDraft {
            title: "Jaona".into(),
            steps: vec![PlanStep {
                query: "Jaona 1".into(),
                verses: 30,
            }],
        };
        let day = Date::new(2026, 12, 27);
        kept.start(&draft, day).unwrap();
        kept.mark(0, Some(day)).unwrap();
        assert!(kept.take_changed() && !kept.take_changed());

        let written = serde_json::to_string(&kept.saved()).unwrap();
        let reopened = Kept::read(&written).unwrap();
        assert_eq!(reopened.shelf().unwrap(), kept.shelf().unwrap());
        assert_eq!(reopened.shelf().unwrap().favorites, [entry]);
        assert_eq!(reopened.plan().unwrap(), kept.plan().unwrap());
        assert_eq!(reopened.plan().unwrap().unwrap().done, [Some(day)]);
        assert_eq!(reopened.annotations().unwrap()[0].updated, 1_800_000_000);
        assert!(Kept::read("{}").unwrap().plan().unwrap().is_none());
    }

    #[test]
    fn what_a_later_version_adds_is_kept() {
        let kept = Kept::read(r#"{"version":1,"favorites":[],"colors":["volo"]}"#).unwrap();
        kept.clear_history().unwrap();
        let written = serde_json::to_value(kept.saved()).unwrap();
        assert_eq!(written["colors"][0], "volo");
        let old = Kept::read(r#"{"favorites":[]}"#).unwrap();
        let written = serde_json::to_value(old.saved()).unwrap();
        assert_eq!(written["version"], VERSION);
    }

    #[test]
    fn what_a_later_version_wrote_is_left_alone() {
        let code = |json: &str| Kept::read(json).err().map(|failure| failure.code);
        let later = format!(r#"{{"version":{},"favorites":{{}}}}"#, VERSION + 1);
        assert_eq!(code(&later), Some(FailureCode::Storage));
        assert_eq!(code("{coupé"), Some(FailureCode::Content));
        assert_eq!(code(r#"{"favorites":{}}"#), Some(FailureCode::Content));
    }
}
