//! Les textes sortent fermés de la construction ; l’app seule les rouvre, au moment de les lire.

use chacha20::ChaCha20;
use chacha20::cipher::{KeyIvInit, StreamCipher, StreamCipherSeek};
use chacha20poly1305::aead::{Aead, KeyInit, Payload};
use chacha20poly1305::{ChaCha20Poly1305, Nonce};
use sha2::{Digest, Sha256};
use std::hint::black_box;

include!(concat!(env!("OUT_DIR"), "/key.rs"));

pub const NONCE: usize = 12;

/// Une clé par usage.
#[inline(never)]
fn key(purpose: &str) -> [u8; 32] {
    let mut whole = [0; 32];
    for ((byte, masked), mask) in whole
        .iter_mut()
        .zip(black_box(&MASKED))
        .zip(black_box(&MASK))
    {
        *byte = masked ^ mask;
    }
    digest(&[&whole, purpose.as_bytes()])
}

fn digest(parts: &[&[u8]]) -> [u8; 32] {
    let mut hash = Sha256::new();
    for part in parts {
        hash.update(part);
    }
    hash.finalize().into()
}

fn cipher() -> ChaCha20Poly1305 {
    ChaCha20Poly1305::new(&key("parts").into())
}

/// Tiré du contenu : un texte inchangé se ferme de la même façon, et ne se retélécharge pas.
fn nonce_of(name: &str, content: &[u8]) -> [u8; NONCE] {
    let hash = digest(&[&key("nonce"), name.as_bytes(), b"\n", content]);
    std::array::from_fn(|at| hash[at])
}

/// Le même format que `scripts/seal.mjs`. Aucun échec possible : la longueur est loin de la limite.
pub fn close(name: &str, content: &[u8]) -> Vec<u8> {
    let nonce = nonce_of(name, content);
    let payload = Payload {
        msg: content,
        aad: name.as_bytes(),
    };
    let closed = cipher().encrypt(&Nonce::from(nonce), payload);
    [&nonce[..], &closed.expect("texte trop long")].concat()
}

/// `None` pour un contenu abîmé, d’un autre nom, ou fermé par une autre clé.
pub fn open(name: &str, closed: &[u8]) -> Option<Vec<u8>> {
    let (nonce, content) = closed.split_first_chunk::<NONCE>()?;
    let payload = Payload {
        msg: content,
        aad: name.as_bytes(),
    };
    cipher().decrypt(&Nonce::from(*nonce), payload).ok()
}

/// Un fichier illisible sur le disque, dont chaque passage se lit sans les autres.
pub struct Veil(ChaCha20);

impl Veil {
    /// `nonce` ne sert qu’à un seul contenu.
    pub fn new(nonce: [u8; NONCE]) -> Self {
        Self(ChaCha20::new(&key("file").into(), &nonce.into()))
    }

    /// Le nom du contenu qu’un fichier va garder.
    pub fn nonce_for(content: &str) -> [u8; NONCE] {
        nonce_of("file", content.as_bytes())
    }

    /// Voile ou dévoile ces octets, qui commencent à `offset`.
    pub fn apply(&mut self, offset: u64, bytes: &mut [u8]) {
        self.0.seek(offset);
        self.0.apply_keystream(bytes);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const TEXT: &[u8] = "Fa toy izao no nitiavan’Andriamanitra izao tontolo izao.".as_bytes();

    #[test]
    fn a_closed_text_opens_under_its_own_name_only() {
        let closed = close("base", TEXT);
        assert_eq!(open("base", &closed).unwrap(), TEXT);
        assert_eq!(closed, close("base", TEXT));
        assert_eq!(open("baiboly-01", &closed), None);
        assert_eq!(open("base", TEXT), None);
        assert_eq!(open("base", &closed[..NONCE - 1]), None);
        for at in [0, NONCE, closed.len() - 1] {
            let mut damaged = closed.clone();
            damaged[at] ^= 1;
            assert_eq!(open("base", &damaged), None);
        }
    }

    #[test]
    fn nothing_readable_is_left() {
        let closed = close("base", TEXT);
        assert!(
            !closed
                .windows(6)
                .any(|it| TEXT.windows(6).any(|text| text == it))
        );
    }

    #[test]
    fn a_veiled_file_reads_from_anywhere() {
        let nonce = Veil::nonce_for("1");
        let mut whole: Vec<u8> = (0..1000_u32).map(|it| it as u8).collect();
        let plain = whole.clone();
        Veil::new(nonce).apply(0, &mut whole);
        assert_ne!(whole, plain);
        let mut veil = Veil::new(nonce);
        for (from, to) in [(700, 1000), (0, 100), (63, 65), (999, 1000)] {
            let mut part = whole[from..to].to_vec();
            veil.apply(from as u64, &mut part);
            assert_eq!(part, plain[from..to]);
        }
        assert_ne!(nonce, Veil::nonce_for("2"));
    }
}
