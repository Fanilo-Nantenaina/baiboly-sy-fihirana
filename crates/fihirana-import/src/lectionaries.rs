//! Les lectures de chaque Église et les versets du jour.

use crate::bible::model::Book;
use crate::echoes::names;
use crate::output::Output;
use crate::perikopa::{self, Sunday};
use crate::report::Report;
use crate::sources::{Res, Sources};
use crate::{daily, perikopa_roman};
use fihirana_core::calendar::{self, Date, roman};
use fihirana_core::daily::DOCUMENT;
use fihirana_core::lectionary::{DatedDay, merged};
use fihirana_core::reference::BookIndex;
use fihirana_sources::fjkm;
use fihirana_sources::references::Reader;

fn lutheran(sources: &Sources, from: Date, report: &mut Report) -> Res<Vec<Sunday>> {
    let sundays = perikopa::parse(&sources.typed("perikopa-flm.txt")?, report);
    let named = sundays.iter().map(|sunday| sunday.name.as_str());
    perikopa::check_calendar(named, calendar::celebration, from, report);
    Ok(sundays)
}

fn reformed(sources: &Sources, reader: &Reader, report: &mut Report) -> Res<Vec<DatedDay>> {
    let mut days = Vec::new();
    for page in sources.pages("Perikopa-FJKM")?.iter().rev() {
        let fjkm::Page {
            days: published,
            unread,
        } = fjkm::read(page, reader);
        for (place, what) in unread {
            report.review("Perikopa FJKM : page mal comprise", place, what);
        }
        days = merged(days, published);
    }
    Ok(days)
}

/// Rend les dimanches luthériens, dont les chants servent aux rapprochements.
pub fn collect(
    sources: &Sources,
    books: &[Book],
    out: &mut Output,
    report: &mut Report,
) -> Res<Vec<Sunday>> {
    let names = names(books);
    let reader = Reader::new(&names);
    let from = calendar::advent(2026);
    out.document("perikopa/fjkm", &reformed(sources, &reader, report)?)?;
    let text = sources.typed("perikopa-katolika.txt")?;
    let days = perikopa_roman::parse(&text, &reader, report);
    let named = days.iter().map(|day| day.name.as_str());
    perikopa::check_calendar(named, roman::celebration, from, report);
    out.document("perikopa/katolika", &days)?;
    let text = sources.typed("andinin-teny.txt")?;
    let picks = daily::parse(&text, books, &BookIndex::new(&names), report);
    out.document(DOCUMENT, &picks)?;
    let sundays = lutheran(sources, from, report)?;
    out.document("perikopa/flm", &sundays)?;
    Ok(sundays)
}
