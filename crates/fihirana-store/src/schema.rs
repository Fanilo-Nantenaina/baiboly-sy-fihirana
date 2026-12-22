pub const VERSION: u32 = 7;

pub const SQL: &str = "
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE books (
    id TEXT PRIMARY KEY, ord INTEGER NOT NULL, testament TEXT NOT NULL, name TEXT NOT NULL,
    title TEXT NOT NULL, abbrev TEXT NOT NULL, aliases TEXT NOT NULL, chapters INTEGER NOT NULL
);
CREATE TABLE verses (
    book TEXT NOT NULL, chapter INTEGER NOT NULL, verse INTEGER NOT NULL,
    text TEXT NOT NULL, heading TEXT, notes TEXT, breaks TEXT,
    PRIMARY KEY (book, chapter, verse)
) WITHOUT ROWID;
CREATE TABLE hymnals (id TEXT PRIMARY KEY, ord INTEGER NOT NULL, name TEXT NOT NULL, abbrev TEXT NOT NULL, paged INTEGER NOT NULL);
CREATE TABLE hymns (
    hymnal TEXT NOT NULL, number INTEGER NOT NULL, section TEXT, title TEXT,
    subtitle TEXT, note TEXT,
    first_line TEXT NOT NULL, refrain TEXT, stanzas TEXT NOT NULL,
    refrain_first INTEGER NOT NULL, twin INTEGER NOT NULL,
    PRIMARY KEY (hymnal, number)
) WITHOUT ROWID;
CREATE TABLE verse_echoes (
    book TEXT NOT NULL, chapter INTEGER NOT NULL, verse INTEGER NOT NULL,
    to_book TEXT NOT NULL, to_chapter INTEGER NOT NULL, to_verse INTEGER NOT NULL, score REAL NOT NULL,
    PRIMARY KEY (book, chapter, verse, to_book, to_chapter, to_verse)
) WITHOUT ROWID;
CREATE TABLE hymn_echoes (
    hymnal TEXT NOT NULL, number INTEGER NOT NULL,
    book TEXT NOT NULL, chapter INTEGER NOT NULL, verse INTEGER NOT NULL, score REAL NOT NULL,
    PRIMARY KEY (hymnal, number, book, chapter, verse)
) WITHOUT ROWID;
CREATE INDEX hymn_echoes_by_verse ON hymn_echoes (book, chapter, verse);
CREATE TABLE kindred_hymns (
    hymnal TEXT NOT NULL, number INTEGER NOT NULL, rank INTEGER NOT NULL,
    to_hymnal TEXT NOT NULL, to_number INTEGER NOT NULL,
    PRIMARY KEY (hymnal, number, rank)
) WITHOUT ROWID;
CREATE TABLE documents (id TEXT PRIMARY KEY, json TEXT NOT NULL);
CREATE VIRTUAL TABLE search USING fts5(
    kind UNINDEXED, target UNINDEXED, label UNINDEXED, body,
    tokenize = 'unicode61 remove_diacritics 2'
);
";
