use fihirana_core::text::fold;
use std::collections::{BTreeMap, HashMap, HashSet};

/// En dessous, un mot est trop courant pour rapprocher deux textes.
const RARE_ENOUGH: f32 = 2.2;
const PAIR_WEIGHT: f32 = 0.8;

type Features = Vec<(u32, f32)>;

/// Textes comparés par leurs mots rares et leurs suites de deux mots.
pub struct Corpus {
    ids: HashMap<String, u32>,
    rarity: HashMap<String, f32>,
    unknown: f32,
    postings: Vec<Vec<(u32, f32)>>,
    documents: Vec<Features>,
    crowd: usize,
}

fn words(text: &str) -> Vec<String> {
    let mut kept = String::with_capacity(text.len());
    let mut depth = 0;
    for c in text.chars() {
        match c {
            '(' => depth += 1,
            ')' => depth = 0,
            _ if depth == 0 => kept.push(c),
            _ => {}
        }
    }
    fold(&kept).split(' ').map(str::to_owned).collect()
}

impl Corpus {
    /// `crowd` : au-delà de ce nombre de textes, un trait commun ne compte plus.
    pub fn new(texts: &[String], crowd: usize) -> Self {
        let split: Vec<Vec<String>> = texts.iter().map(|text| words(text)).collect();
        let mut frequency: HashMap<&str, u32> = HashMap::new();
        for document in &split {
            for word in document.iter().collect::<HashSet<_>>() {
                *frequency.entry(word).or_default() += 1;
            }
        }
        let total = texts.len() as f32;
        let mut corpus = Self {
            ids: HashMap::new(),
            rarity: frequency
                .into_iter()
                .map(|(word, count)| (word.to_owned(), (total / count as f32).ln()))
                .collect(),
            unknown: total.ln(),
            postings: Vec::new(),
            documents: Vec::new(),
            crowd,
        };
        for (rank, document) in split.iter().enumerate() {
            let named = corpus.weigh(document);
            let features: Features = named
                .into_iter()
                .map(|(name, weight)| {
                    let next = corpus.ids.len() as u32;
                    let id = *corpus.ids.entry(name).or_insert(next);
                    if id == next {
                        corpus.postings.push(Vec::new());
                    }
                    corpus.postings[id as usize].push((rank as u32, weight));
                    (id, weight)
                })
                .collect();
            corpus.documents.push(features);
        }
        corpus
    }

    /// Rangés par nom : l’ordre des additions, donc l’arrondi, est le même à chaque import.
    fn weigh(&self, words: &[String]) -> BTreeMap<String, f32> {
        let rarity = |word: &String| self.rarity.get(word).copied().unwrap_or(self.unknown);
        let mut counts: HashMap<&String, u32> = HashMap::new();
        for word in words {
            *counts.entry(word).or_default() += 1;
        }
        let mut features: BTreeMap<String, f32> = counts
            .into_iter()
            .filter(|(word, _)| rarity(word) > RARE_ENOUGH)
            .map(|(word, count)| (word.clone(), rarity(word) * (1.0 + (count as f32).ln())))
            .collect();
        for pair in words.windows(2) {
            let weight = (rarity(&pair[0]) + rarity(&pair[1])) / 2.0 * PAIR_WEIGHT;
            features.insert(pair.join(" "), weight);
        }
        let norm = features
            .values()
            .map(|w| w * w)
            .sum::<f32>()
            .sqrt()
            .max(1.0);
        features.values_mut().for_each(|w| *w /= norm);
        features
    }

    fn closest(
        &self,
        features: impl Iterator<Item = (u32, f32)>,
        accept: impl Fn(usize) -> bool,
        limit: usize,
    ) -> Vec<(usize, f32)> {
        let mut scores: HashMap<u32, f32> = HashMap::new();
        for (id, weight) in features {
            let sharing = &self.postings[id as usize];
            if sharing.len() <= self.crowd {
                for (rank, other) in sharing {
                    *scores.entry(*rank).or_default() += weight * other;
                }
            }
        }
        let mut found: Vec<(usize, f32)> = scores
            .into_iter()
            .map(|(rank, score)| (rank as usize, score))
            .filter(|(rank, _)| accept(*rank))
            .collect();
        found.sort_by(|a, b| b.1.total_cmp(&a.1).then(a.0.cmp(&b.0)));
        found.truncate(limit);
        found
    }

    pub fn like(
        &self,
        rank: usize,
        accept: impl Fn(usize) -> bool,
        limit: usize,
    ) -> Vec<(usize, f32)> {
        self.closest(self.documents[rank].iter().copied(), accept, limit)
    }

    pub fn like_text(&self, text: &str, limit: usize) -> Vec<(usize, f32)> {
        let features = self.weigh(&words(text));
        let known = features
            .into_iter()
            .filter_map(|(name, weight)| Some((*self.ids.get(&name)?, weight)));
        self.closest(known, |_| true, limit)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rare_words_bring_texts_together() {
        let texts: Vec<String> = [
            "Indro, ny Mpanjakanao avy ho anao mitaingina boriky (Zak. 9. 9)",
            "Ary hoy izy taminy : Avia",
            "Aza matahotra ; indro ny Mpanjakanao avy mitaingina zana-boriky",
            "Ary hoy izy : Tsia",
            "Ny andro lehibe",
            "Ny tany sy ny lanitra",
            "Ary nandeha izy",
            "Ny ranomasina",
            "Ary tonga izy",
            "Ny tendrombohitra",
        ]
        .map(String::from)
        .into();
        let corpus = Corpus::new(&texts, 5);
        let best = corpus.like(0, |other| other != 0, 1);
        assert_eq!(best[0].0, 2);
        assert!(best[0].1 > 0.0);
        assert_eq!(corpus.like_text("avy mitaingina zana-boriky", 1).len(), 1);
    }
}
