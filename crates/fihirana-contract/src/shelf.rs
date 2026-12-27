use fihirana_core::shelf::{Collection, Entry, Shelf, ShelfRepository};

const HISTORY_LIMIT: usize = 100;

fn entry(query: &str) -> Entry {
    Entry {
        query: query.into(),
        label: query.to_uppercase(),
        detail: Some(format!("Aperçu de {query}")),
    }
}

fn queries(entries: &[Entry]) -> Vec<&str> {
    entries.iter().map(|e| e.query.as_str()).collect()
}

pub fn shelf<S: ShelfRepository>(open: impl Fn() -> S) {
    starts_empty(&open());
    history_shows_the_last_openings_first(&open());
    favorites_show_the_last_choice_first(&open());
    collections_keep_their_entries_in_order(&open());
    an_unknown_collection_changes_nothing(&open());
}

fn read(shelf: &impl ShelfRepository) -> Shelf {
    shelf.shelf().unwrap()
}

fn starts_empty(shelf: &impl ShelfRepository) {
    assert_eq!(read(shelf), Shelf::default());
    shelf.clear_history().unwrap();
    shelf.set_favorite(&entry("ffpm 1"), false).unwrap();
    assert_eq!(read(shelf), Shelf::default());
}

fn history_shows_the_last_openings_first(shelf: &impl ShelfRepository) {
    for query in ["ffpm 1", "ffpm 2", "ffpm 1"] {
        shelf.record(&entry(query)).unwrap();
    }
    assert_eq!(read(shelf).history, [entry("ffpm 1"), entry("ffpm 2")]);
    for n in 0..150 {
        shelf.record(&entry(&format!("ffpm {n}"))).unwrap();
    }
    let history = read(shelf).history;
    assert_eq!(history.len(), HISTORY_LIMIT);
    assert_eq!(history[0].query, "ffpm 149");
    assert_eq!(history[HISTORY_LIMIT - 1].query, "ffpm 50");
    shelf.clear_history().unwrap();
    assert!(read(shelf).history.is_empty());
}

fn favorites_show_the_last_choice_first(shelf: &impl ShelfRepository) {
    for query in ["Jaona 3", "ffpm 7", "Salamo 23", "Jaona 3"] {
        shelf.set_favorite(&entry(query), true).unwrap();
    }
    let favorites = read(shelf).favorites;
    assert_eq!(queries(&favorites), ["Jaona 3", "Salamo 23", "ffpm 7"]);
    let renamed = Entry {
        label: "Toko 3".into(),
        detail: None,
        ..entry("Jaona 3")
    };
    shelf.set_favorite(&renamed, true).unwrap();
    shelf.set_favorite(&entry("Salamo 23"), false).unwrap();
    assert_eq!(read(shelf).favorites, [renamed, entry("ffpm 7")]);
}

fn collections_keep_their_entries_in_order(shelf: &impl ShelfRepository) {
    let entries = [entry("ffpm 2"), entry("ffpm 1")];
    let sunday = shelf.create_collection("Alahady", &entries).unwrap();
    let christmas = shelf.create_collection("Noely", &[]).unwrap();
    let collections = read(shelf).collections;
    let ids: Vec<i64> = collections.iter().map(|c| c.id).collect();
    assert_eq!(ids, [christmas, sunday]);
    assert_eq!(collections[1].entries, entries);
    let saved = Collection {
        id: sunday,
        name: "Paka".into(),
        entries: entries.into_iter().rev().collect(),
    };
    shelf.save_collection(&saved).unwrap();
    shelf.delete_collection(christmas).unwrap();
    assert_eq!(read(shelf).collections, [saved]);
}

fn an_unknown_collection_changes_nothing(shelf: &impl ShelfRepository) {
    let absent = Collection {
        id: 12,
        name: "Tsy misy".into(),
        entries: Vec::new(),
    };
    shelf.save_collection(&absent).unwrap();
    shelf.delete_collection(12).unwrap();
    assert!(read(shelf).collections.is_empty());
}
