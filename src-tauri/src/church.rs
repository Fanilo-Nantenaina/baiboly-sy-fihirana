use crate::document;
use fihirana_core::lectionary::{
    DatedDay, DatedLectionary, Lectionary, RomanLectionary, SeriesLectionary, merged,
};
use fihirana_core::liturgy::Service;
use fihirana_core::profile::{Cycle, LectionarySource, Profile};
use fihirana_core::related::Pairings;
use fihirana_core::repository::{ContentRepository, RepositoryResult};

/// L’Église choisie, avec ce que l’app a lu pour elle.
pub struct Church {
    pub profile: Profile,
    pub lectionary: Box<dyn Lectionary>,
    pub pairings: Pairings,
    pub liturgy: Vec<Service>,
}

fn lectionary(
    contents: &dyn ContentRepository,
    LectionarySource {
        cycle, document, ..
    }: &LectionarySource,
    published: Vec<DatedDay>,
) -> RepositoryResult<Box<dyn Lectionary>> {
    Ok(match cycle {
        Cycle::Series => Box::new(SeriesLectionary::new(document::read(contents, document)?)),
        Cycle::Roman => Box::new(RomanLectionary::new(document::read(contents, document)?)),
        Cycle::Dated => {
            let known = document::read(contents, document)?;
            Box::new(DatedLectionary::new(merged(known, published)))
        }
    })
}

impl Church {
    pub fn open(
        contents: &dyn ContentRepository,
        profile: Profile,
        published: Vec<DatedDay>,
    ) -> RepositoryResult<Self> {
        let lectionary = lectionary(contents, &profile.lectionary, published)?;
        let liturgy = match &profile.liturgy {
            Some(source) => document::read(contents, &source.document)?,
            None => Vec::new(),
        };
        Ok(Self {
            pairings: Pairings::new(lectionary.as_ref(), contents.book_index()),
            lectionary,
            liturgy,
            profile,
        })
    }
}
