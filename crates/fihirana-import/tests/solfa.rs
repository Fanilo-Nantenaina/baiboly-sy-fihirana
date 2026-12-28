//! Le culte FLM ne se montre jamais sans ses partitions ; à lancer après un import, vrai ou d’essai :
//! `cargo test --release -p fihirana-import --test solfa -- --ignored`

use fihirana_core::liturgy::{Service, Step};
use fihirana_core::repository::ContentRepository;
use fihirana_core::score::Tune;
use fihirana_store::SqliteRepository;
use std::path::PathBuf;

#[test]
#[ignore = "lit le contenu importé"]
fn every_sung_part_of_the_service_has_its_score() {
    let content = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../content/fihirana.sqlite");
    let store = SqliteRepository::open(&content).unwrap();
    let document = store.document("litorjia/flm").unwrap().unwrap();
    let services: Vec<Service> = serde_json::from_str(&document).unwrap();
    let sections = services.iter().flat_map(|service| &service.sections);
    let sung: Vec<&Step> = sections
        .flat_map(|section| &section.steps)
        .filter(|step| step.sung)
        .collect();
    assert!(!sung.is_empty());
    for step in sung {
        assert!(
            step.tune.as_ref().is_some_and(Tune::is_whole),
            "{:?}",
            step.lines
        );
    }
}
