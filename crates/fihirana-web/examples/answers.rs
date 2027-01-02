//! Pose chaque question de l’interface au moteur et écrit les réponses en TypeScript, chacune avec le
//! type que `src/domain/types.ts` lui donne : la compilation échoue dès que l’un des deux s’écarte.
//! `cargo run -p fihirana-web --example answers > src/testing/answers.ts`, après un import.

use fihirana_web::App;
use serde_json::{Value, json};
use std::fs;
use std::path::PathBuf;

/// Assez pour voir chaque cas, sans noyer la compilation.
const SHOWN: usize = 12;

const HEAD: &str = "\
/** Écrit par `cargo run -p fihirana-web --example answers` : voir ce fichier. */
import type { PlainFailure } from \"../domain/failure\";
import type * as T from \"../domain/types\";

/** Ce que le moteur envoie et que l’interface ne lit pas. */
type Unread = {
  lectionary: { document: string };
  liturgy?: { document: string } | null;
  rites?: { document: string }[];
  moments: unknown;
  themes: unknown;
};
type Profile = T.Profile & Unread;
";

type Case = (&'static str, &'static str, Value, &'static str);

fn day() -> Value {
    json!({ "year": 2026, "month": 12, "day": 27 })
}

fn questions() -> Vec<Case> {
    let series = json!({ "liturgical_year": 2027, "series": 1 });
    let entry = json!({ "query": "ffpm 1", "label": "Hira 1", "detail": "Aloha" });
    let verses =
        json!([{ "book": "JHN", "chapter": 3, "n": 16 }, { "book": "JHN", "chapter": 3, "n": 17 }]);
    let spec = json!({ "scope": { "type": "book", "value": "MAT" }, "pace": { "type": "chapters_per_day", "value": 2 } });
    let sunday = json!({ "from": day(), "direction": "forward", "setting": series });
    let dated = json!({ "from": day(), "setting": series });
    let ask = |input: &str| json!({ "input": input, "scope": "all" });
    vec![
        ("profiles", "profiles", json!({}), "Profile[]"),
        ("flm", "choose_profile", json!({ "id": "flm" }), "Profile"),
        ("hymn", "ask", ask("ffpm 2"), "T.Reply"),
        ("passages", "ask", ask("Jaona 3:16-17"), "T.Reply"),
        ("chapter", "ask", ask("Jaona 3"), "T.Reply"),
        ("prayer", "ask", ask("flm maraina"), "T.Reply"),
        ("board", "ask", ask("1 2 9999"), "T.Reply"),
        ("search", "ask", ask("fitiavana"), "T.Reply"),
        ("nothing", "ask", ask(""), "T.Reply"),
        (
            "more_hits",
            "more_hits",
            json!({ "input": "fitiavana", "kind": "verses", "from": 1, "to": 2 }),
            "T.HitGroup",
        ),
        (
            "related_verse",
            "related",
            json!({ "input": "Jaona 3:16" }),
            "T.Related[]",
        ),
        (
            "related_hymn",
            "related",
            json!({ "input": "ffpm 1" }),
            "T.Related[]",
        ),
        (
            "celebrations",
            "celebrations",
            json!({ "input": "Jaona 3:16", "from": day(), "setting": series }),
            "T.Celebration[]",
        ),
        (
            "suggestions",
            "suggestions",
            json!({ "date": day(), "hour": 7 }),
            "T.Suggestion[]",
        ),
        (
            "quote",
            "quote_verses",
            json!({ "selection": verses }),
            "T.Quote",
        ),
        (
            "quoted_hymn",
            "quote_hymn",
            json!({ "hymnal": "ffpm", "number": 1 }),
            "string",
        ),
        (
            "quoted_prayer",
            "quote_prayer",
            json!({ "church": "flm", "id": "maraina" }),
            "string",
        ),
        ("themes", "hymn_themes", dated.clone(), "T.HymnTheme[]"),
        (
            "years",
            "lectionary_years",
            json!({ "today": day(), "setting": series }),
            "T.LectionaryYear[]",
        ),
        (
            "year",
            "lectionary_year",
            json!({ "year": 2026, "setting": series }),
            "T.DayReadings[]",
        ),
        (
            "prayers",
            "prayers",
            json!({ "church": "flm" }),
            "T.PrayerGroup[]",
        ),
        ("books", "books", json!({}), "T.Book[]"),
        ("hymnals", "hymnals", json!({}), "T.Hymnal[]"),
        (
            "hymn_index",
            "hymn_index",
            json!({ "hymnal": "ffpm" }),
            "T.HymnSummary[]",
        ),
        ("sunday", "sunday", sunday.clone(), "T.Sunday"),
        (
            "month",
            "month",
            json!({ "year": 2026, "month": 12, "setting": series }),
            "T.DayOutline[]",
        ),
        (
            "daily_verse",
            "daily_verse",
            json!({ "date": day() }),
            "T.Quote | null",
        ),
        ("liturgy", "liturgy", json!({}), "T.Service[]"),
        (
            "no_plan",
            "plan",
            json!({ "today": day() }),
            "T.PlanProgress | null",
        ),
        (
            "plan_preview",
            "preview_plan",
            json!({ "spec": spec, "today": day() }),
            "T.PlanPreview",
        ),
        (
            "start",
            "start_plan",
            json!({ "spec": spec, "today": day() }),
            "null",
        ),
        (
            "step",
            "mark_plan_step",
            json!({ "step": 0, "done": day() }),
            "null",
        ),
        (
            "plan",
            "plan",
            json!({ "today": day() }),
            "T.PlanProgress | null",
        ),
        ("stop", "stop_plan", json!({}), "null"),
        (
            "favorite",
            "set_favorite",
            json!({ "entry": entry, "favorite": true }),
            "null",
        ),
        ("record", "record", json!({ "entry": entry }), "null"),
        (
            "collection",
            "create_collection",
            json!({ "name": "Alahady", "entries": [entry] }),
            "number",
        ),
        ("shelf", "shelf", json!({}), "T.Shelf"),
        (
            "save",
            "save_collection",
            json!({ "collection": { "id": 1, "name": "Paka", "entries": [] } }),
            "null",
        ),
        ("remove", "delete_collection", json!({ "id": 1 }), "null"),
        ("clear", "clear_history", json!({}), "null"),
        (
            "color",
            "set_color",
            json!({ "selection": verses, "color": "green" }),
            "null",
        ),
        (
            "note",
            "set_note",
            json!({ "verse": verses[0], "note": "Fitiavana" }),
            "null",
        ),
        (
            "annotations",
            "annotations",
            json!({}),
            "T.AnnotatedVerse[]",
        ),
        (
            "freshness",
            "readings_freshness",
            json!({ "today": day() }),
            "T.Freshness | null",
        ),
        ("crash", "last_crash", json!({}), "string | null"),
        ("unknown", "hafa", json!({}), "PlainFailure"),
        (
            "rite",
            "rite",
            json!({ "id": "batisa-zaza" }),
            "T.Service[]",
        ),
        ("fjkm", "choose_profile", json!({ "id": "fjkm" }), "Profile"),
        ("dated_sunday", "sunday", sunday.clone(), "T.Sunday"),
        (
            "katolika",
            "choose_profile",
            json!({ "id": "katolika" }),
            "Profile",
        ),
        ("mass", "sunday", sunday, "T.Sunday"),
        ("catholic_themes", "hymn_themes", dated, "T.HymnTheme[]"),
        (
            "catholic_index",
            "hymn_index",
            json!({ "hymnal": "vh" }),
            "T.HymnSummary[]",
        ),
    ]
}

fn trimmed(value: Value) -> Value {
    match value {
        Value::Array(items) => items.into_iter().take(SHOWN).map(trimmed).collect(),
        Value::Object(fields) => fields.into_iter().map(|(k, v)| (k, trimmed(v))).collect(),
        other => other,
    }
}

fn open() -> App {
    let usual = || PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../content/web");
    let folder = std::env::args_os().nth(1).map_or_else(usual, PathBuf::from);
    let list = fs::read_to_string(folder.join("parts.json")).expect("contenu importé");
    let list: serde_json::Map<String, Value> = serde_json::from_str(&list).expect("liste lisible");
    let read = |name: &str, part: &Value| {
        let file = folder.join(part["file"].as_str().unwrap_or_default());
        fihirana_seal::close(name, &fs::read(file).expect("morceau présent"))
    };
    let app = App::open(&read("base", &list["base"])).expect("catalogue lisible");
    for (name, part) in list.iter().filter(|(name, _)| *name != "base") {
        app.load(name, &read(name, part)).expect("morceau lisible");
    }
    app
}

fn main() {
    let mut app = open();
    println!("{HEAD}");
    for (name, command, args, kind) in questions() {
        let question = json!({ "command": command, "args": args, "now": 1_800_000_000 });
        let question = serde_json::from_value(question).expect("question bien formée");
        let answer: Value = serde_json::from_str(&app.ask(question)).expect("réponse en JSON");
        let failed = answer.get("error").is_some();
        assert_eq!(failed, kind == "PlainFailure", "{name} : {answer}");
        let value = trimmed(answer[if failed { "error" } else { "value" }].clone());
        println!("export const {name} = {value} satisfies {kind};");
    }
}
