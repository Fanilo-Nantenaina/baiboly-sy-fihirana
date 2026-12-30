use fihirana_import::run::{Outcome, run};
use std::path::PathBuf;
use std::{env, process};

fn main() {
    let args: Vec<PathBuf> = env::args_os().skip(1).map(PathBuf::from).collect();
    let [sources, out] = args.as_slice() else {
        eprintln!("usage : fihirana-import <dossier-sources> <dossier-sortie>");
        process::exit(2);
    };
    let Outcome { faults, new_doubts } = run(sources, out).unwrap_or_else(|e| {
        eprintln!("erreur : {e}");
        process::exit(1);
    });
    let report = out.join("RAPPORT.md");
    println!(
        "{faults} faute(s), {new_doubts} doute(s) nouveau(x) → {}",
        report.display()
    );
    if faults > 0 {
        process::exit(3);
    }
}
