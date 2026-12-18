use serde::Serialize;

#[derive(Serialize)]
pub struct Verse {
    pub n: u32,
    pub text: String,
    /// Intertitre affiché avant le verset.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub heading: Option<String>,
    /// Notes de traduction (« Na: », « Gr. », « Heb. », « Ampio hoe »…).
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub notes: Vec<String>,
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
    /// Titre complet (usage actuel, pas celui de la 1865).
    pub title: String,
    pub abbrev: &'static str,
    pub aliases: &'static [&'static str],
    pub chapters: Vec<Chapter>,
}
