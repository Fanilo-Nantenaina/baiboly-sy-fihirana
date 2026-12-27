use fihirana_core::model::LineBreak;
use serde::Serialize;

#[derive(Serialize)]
pub struct Verse {
    pub n: u32,
    pub text: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub heading: Option<String>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub notes: Vec<String>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub breaks: Vec<LineBreak>,
}

#[derive(Serialize)]
pub struct Chapter {
    pub n: u32,
    pub verses: Vec<Verse>,
}

#[derive(Serialize)]
pub struct Book {
    pub id: &'static str,
    pub order: usize,
    pub testament: &'static str,
    pub name: &'static str,
    pub title: String,
    pub abbrev: &'static str,
    pub aliases: &'static [&'static str],
    pub chapters: Vec<Chapter>,
}

impl Book {
    pub fn contains(&self, (chapter, verse): (u32, Option<u32>)) -> bool {
        let chapter = self.chapters.iter().find(|c| c.n == chapter);
        chapter.is_some_and(|c| verse.is_none_or(|n| c.verses.iter().any(|v| v.n == n)))
    }
}
