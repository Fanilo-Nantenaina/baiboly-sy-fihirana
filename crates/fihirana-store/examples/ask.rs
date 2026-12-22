use fihirana_core::query;
use fihirana_store::SqliteRepository;
use std::path::Path;

fn main() {
    let mut args = std::env::args().skip(1);
    let pack = args
        .next()
        .expect("usage : ask <fihirana.sqlite> <requête>");
    let store = SqliteRepository::open(Path::new(&pack)).expect("pack illisible");
    let input: Vec<String> = args.collect();
    let reply = query::reply(&store, "ffpm", &input.join(" ")).expect("requête");
    println!("{}", serde_json::to_string_pretty(&reply).expect("json"));
}
