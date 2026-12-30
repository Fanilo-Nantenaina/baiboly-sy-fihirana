use crate::document;
use fihirana_core::lectionary::{
    DatedDay, DatedLectionary, Lectionary, RomanLectionary, SeriesLectionary, merged,
};
use fihirana_core::liturgy::Service;
use fihirana_core::profile::{Cycle, LectionarySource, Profile};
use fihirana_core::related::Pairings;
use fihirana_core::repository::{ContentRepository, RepositoryResult};
use fihirana_core::shelf::Openings;

/// L’Église choisie, avec ce que l’app a lu pour elle.
pub struct Church {
    pub profile: Profile,
    pub lectionary: Box<dyn Lectionary>,
    pub pairings: Pairings,
    pub liturgy: Vec<Service>,
    pub openings: Openings,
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

/// Chants associés aux lectures ; une Église qui n’en publie pas suit celle qui a le même recueil.
fn pairings(
    contents: &dyn ContentRepository,
    lectionary: &dyn Lectionary,
    profile: &Profile,
    profiles: &[Profile],
) -> RepositoryResult<Pairings> {
    let own = Pairings::new(lectionary, contents.book_index());
    if !own.is_empty() {
        return Ok(own);
    }
    let neighbors = profiles
        .iter()
        .filter(|other| other.id != profile.id && other.main_hymnal() == profile.main_hymnal());
    for other in neighbors {
        let theirs = self::lectionary(contents, &other.lectionary, Vec::new())?;
        let theirs = Pairings::new(theirs.as_ref(), contents.book_index());
        if !theirs.is_empty() {
            return Ok(own.borrowing(theirs));
        }
    }
    Ok(own)
}

impl Church {
    pub fn open(
        contents: &dyn ContentRepository,
        profile: Profile,
        profiles: &[Profile],
        published: Vec<DatedDay>,
    ) -> RepositoryResult<Self> {
        let lectionary = lectionary(contents, &profile.lectionary, published)?;
        let liturgy = match &profile.liturgy {
            Some(source) => document::read(contents, &source.document)?,
            None => Vec::new(),
        };
        Ok(Self {
            pairings: pairings(contents, lectionary.as_ref(), &profile, profiles)?,
            lectionary,
            liturgy,
            openings: Openings::default(),
            profile,
        })
    }
}
