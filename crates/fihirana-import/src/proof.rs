//! Relit le contenu importé avec le moteur de l’app : ce qu’un livre désigne doit s’ouvrir.

use crate::report::Report;
use fihirana_core::lectionary::{DatedDay, NamedReading, Reading, RomanDay, Sunday};
use fihirana_core::profile::{self, Cycle, Profile};
use fihirana_core::reference::stands;
use fihirana_core::repository::{ContentRepository, RepositoryResult};
use fihirana_library::document;
use std::collections::BTreeSet;

const REFERENCE: &str = "Perikopa : passage introuvable";
const HYMN: &str = "Perikopa : chant introuvable";
const NAME: &str = "Nom que l’interface ne reconnaîtrait pas";
const SAME_AS: &str = "Perikopa : renvoi à un autre dimanche";

struct Proof<'a> {
    contents: &'a dyn ContentRepository,
    /// Recueil que désigne un numéro seul.
    hymns: BTreeSet<u32>,
    report: &'a mut Report,
}

impl Proof<'_> {
    fn reference(&mut self, day: &str, reference: &str) {
        if !stands(self.contents, reference) {
            self.report.fault(REFERENCE, day, reference);
        }
    }

    fn reading(&mut self, day: &str, reading: &Reading) {
        self.reference(day, &reading.reference);
        let bounds = reading.hymn_ranges.iter().flatten();
        for number in reading.hymns.iter().chain(bounds) {
            if !self.hymns.contains(number) {
                self.report.fault(HYMN, day, number.to_string());
            }
        }
        if reading.hymn_ranges.iter().any(|[first, last]| first > last) {
            self.report.fault(HYMN, day, "plage à l’envers");
        }
    }

    fn named(&mut self, day: &str, readings: &[NamedReading]) {
        for named in readings.iter().filter(|named| !named.absent) {
            self.reading(day, &named.reading);
        }
    }

    fn sundays(&mut self, sundays: &[Sunday]) {
        for sunday in sundays {
            if let Some(reference) = &sunday.old_testament {
                self.reference(&sunday.name, reference);
            }
            for series in &sunday.readings {
                self.reading(&sunday.name, &series.epistle);
                for gospel in &series.gospels {
                    self.reading(&sunday.name, gospel);
                }
            }
            let Some(other) = &sunday.same_as else {
                continue;
            };
            let target = sundays.iter().find(|sunday| sunday.name == *other);
            if target.is_none_or(|target| target.readings.is_empty()) {
                self.report.fault(SAME_AS, &sunday.name, other);
            }
        }
    }

    fn lectionary(&mut self, profile: &Profile) -> RepositoryResult<()> {
        let id = &profile.lectionary.document;
        match profile.lectionary.cycle {
            Cycle::Series => {
                let sundays: Vec<Sunday> = document::read(self.contents, id)?;
                self.sundays(&sundays);
            }
            Cycle::Roman => {
                let days: Vec<RomanDay> = document::read(self.contents, id)?;
                for day in &days {
                    for (year, readings) in ["A", "B", "C"].iter().zip(&day.years) {
                        self.named(&format!("{} ({year})", day.name), readings);
                    }
                }
            }
            Cycle::Dated => {
                let days: Vec<DatedDay> = document::read(self.contents, id)?;
                for day in &days {
                    let on = format!(
                        "{}-{:02}-{:02}",
                        day.date.year, day.date.month, day.date.day
                    );
                    self.named(&on, &day.readings);
                }
            }
        }
        Ok(())
    }
}

/// L’interface reconnaît un chant à « ffpm 452b » et une prière à « fjkm apostolika ».
fn names(contents: &dyn ContentRepository, report: &mut Report) -> RepositoryResult<()> {
    let is_word = |id: &str| !id.is_empty() && id.bytes().all(|b| b.is_ascii_lowercase());
    for hymnal in contents.hymnals()? {
        if !is_word(&hymnal.id) {
            report.fault(NAME, &hymnal.name, &hymnal.id);
        }
        for hymn in contents.hymn_index(&hymnal.id)? {
            let number = hymn.mark.trim_end_matches(|c: char| c.is_ascii_lowercase());
            let letters = hymn.mark.len() - number.len();
            if letters > 1 || number.is_empty() || !number.bytes().all(|b| b.is_ascii_digit()) {
                report.fault(NAME, &hymnal.name, &hymn.mark);
            }
        }
    }
    let profiles: Vec<Profile> = document::read(contents, profile::DOCUMENT)?;
    for Profile { id, .. } in &profiles {
        let prayers = contents.prayers(id)?.into_iter().flat_map(|g| g.prayers);
        for name in prayers.map(|p| p.id.replace('-', "")).chain([id.clone()]) {
            if !is_word(&name) {
                report.fault(NAME, id, name);
            }
        }
    }
    Ok(())
}

pub fn check(contents: &dyn ContentRepository, report: &mut Report) -> RepositoryResult<()> {
    names(contents, report)?;
    let profiles: Vec<Profile> = document::read(contents, profile::DOCUMENT)?;
    for profile in &profiles {
        let hymns = contents.hymn_index(profile.main_hymnal())?;
        let mut proof = Proof {
            contents,
            hymns: hymns.iter().map(|hymn| hymn.number).collect(),
            report,
        };
        proof.lectionary(profile)?;
        for theme in &profile.themes {
            for (hymnal, number) in &theme.hymns {
                if contents.hymn(hymnal, *number)?.is_none() {
                    let place = format!("{} › {}", profile.id, theme.title);
                    report.fault(
                        "Église : chant introuvable",
                        place,
                        format!("{hymnal} {number}"),
                    );
                }
            }
        }
    }
    Ok(())
}
