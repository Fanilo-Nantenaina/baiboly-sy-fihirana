//! Documents JSON mis bout à bout, chacun précédé de son nom.

const DOCUMENT: char = '\u{1d}';
const NAME: char = '\u{1f}';

pub fn write<'a>(documents: impl IntoIterator<Item = (&'a str, &'a str)>) -> String {
    let named = documents
        .into_iter()
        .map(|(id, json)| format!("{id}{NAME}{json}"));
    named.collect::<Vec<_>>().join(&DOCUMENT.to_string())
}

pub fn read(text: &str) -> Vec<(String, String)> {
    text.split(DOCUMENT)
        .filter_map(|document| document.split_once(NAME))
        .map(|(id, json)| (id.to_owned(), json.to_owned()))
        .collect()
}
