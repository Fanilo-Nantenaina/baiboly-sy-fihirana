//! Les textes arrivent un par un, à mesure des questions ; à lancer après un import, vrai ou d’essai :
//! `cargo test --release -p fihirana-web --test arrival -- --ignored`

use fihirana_web::App;
use serde_json::{Value, json};
use std::fs;
use std::path::PathBuf;

fn saturday() -> Value {
    json!({ "year": 2026, "month": 12, "day": 26 })
}

struct Site {
    app: App,
    parts: Value,
    fetched: Vec<String>,
}

fn part(parts: &Value, name: &str) -> Vec<u8> {
    let folder = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../content/web");
    let text = fs::read(folder.join(parts[name]["file"].as_str().unwrap())).unwrap();
    fihirana_seal::close(name, &text)
}

impl Site {
    fn open() -> Self {
        let list = concat!(env!("CARGO_MANIFEST_DIR"), "/../../content/web/parts.json");
        let parts = serde_json::from_str(&fs::read_to_string(list).unwrap()).unwrap();
        Self {
            app: App::open(&part(&parts, "base")).unwrap(),
            parts,
            fetched: Vec::new(),
        }
    }

    fn once(&mut self, command: &str, args: &Value, without: &[Value]) -> Value {
        let question = json!({ "command": command, "args": args, "without": without, "now": 0 });
        let answer = self.app.ask(serde_json::from_value(question).unwrap());
        serde_json::from_str(&answer).unwrap()
    }

    /// Ce que fait la page : apporter le nécessaire, se passer du reste.
    fn ask(&mut self, command: &str, args: Value) -> Value {
        let mut without = Vec::new();
        for _ in 0..12 {
            let answer = self.once(command, &args, &without);
            assert!(answer.get("error").is_none(), "{command} : {answer}");
            if let Some(value) = answer.get("value") {
                return value.clone();
            }
            for name in answer["needed"].as_array().unwrap() {
                let name = name.as_str().unwrap();
                self.app.load(name, &part(&self.parts, name)).unwrap();
                self.fetched.push(name.to_owned());
            }
            without.extend(answer["useful"].as_array().unwrap().iter().cloned());
        }
        panic!("{command} n’aboutit pas");
    }

    fn weight(&self) -> u64 {
        let sizes = self
            .fetched
            .iter()
            .map(|name| self.parts[name]["size"].as_u64().unwrap());
        sizes.sum()
    }
}

#[test]
#[ignore = "lit le contenu importé"]
fn a_question_fetches_only_what_it_needs() {
    let mut site = Site::open();
    assert_eq!(site.ask("profiles", json!({})).as_array().unwrap().len(), 3);
    assert!(site.fetched.is_empty());
    let answer = site.ask("ask", json!({ "input": "Jaona 3:16", "scope": "all" }));
    assert!(answer.to_string().contains("tia"), "{answer}");
    assert_eq!(site.fetched.len(), 2, "une Église et un livre");
    for (command, args) in [
        ("choose_profile", json!({ "id": "flm" })),
        (
            "sunday",
            json!({ "from": saturday(), "direction": "forward", "setting": { "liturgical_year": 2027, "series": 1 } }),
        ),
        ("daily_verse", json!({ "date": saturday() })),
        ("suggestions", json!({ "date": saturday(), "hour": 9 })),
        ("shelf", json!({})),
        ("plan", json!({ "today": saturday() })),
        ("annotations", json!({})),
        ("ask", json!({ "input": "fitiavana" })),
        ("related", json!({ "input": "ffpm 1" })),
        ("hymn_index", json!({ "hymnal": "ffpm" })),
    ] {
        site.ask(command, args);
        println!(
            "{command:16} {:7} octets  {:?}",
            site.weight(),
            site.fetched
        );
    }
}

#[test]
#[ignore = "lit le contenu importé"]
fn favourites_do_not_wait_for_their_texts() {
    let mut site = Site::open();
    let entry = json!({ "query": "Jaona 3", "label": "Jaona 3", "detail": "Ary nisy" });
    site.ask("set_favorite", json!({ "entry": entry, "favorite": true }));
    let shelf = site.ask("shelf", json!({}));
    assert_eq!(shelf["favorites"][0]["detail"], "Ary nisy");
    assert_eq!(site.fetched.len(), 1);
}

#[test]
#[ignore = "lit le contenu importé"]
fn background_order_leaves_the_other_churches_hymns_aside() {
    let mut site = Site::open();
    site.ask("choose_profile", json!({ "id": "fjkm" }));
    let order = site.ask("parts_in_order_of_use", json!({}));
    let names: Vec<&str> = order
        .as_array()
        .unwrap()
        .iter()
        .filter_map(Value::as_str)
        .collect();
    assert_eq!(names[..2], ["fiangonana-fjkm", "hira-ffpm-1"]);
    assert!(!names.iter().any(|name| name.starts_with("hira-vh")));
}
