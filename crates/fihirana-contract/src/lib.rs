//! Les mêmes essais pour SQLite et pour le navigateur : chaque adaptateur donne de quoi en ouvrir un
//! vide, et tout écart fait échouer ses tests.

mod annotations;
mod plan;
mod shelf;

pub use annotations::annotations;
pub use plan::plan;
pub use shelf::shelf;
