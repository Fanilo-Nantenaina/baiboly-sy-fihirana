//! PPMd : un cinquième de moins que gzip ou xz sur nos textes.

use fihirana_core::failure::Failure;
use fihirana_core::repository::RepositoryResult;
use ppmd_rust::{Ppmd7Decoder, Ppmd7Encoder};
use std::io::{Read, Write};

const ORDER: u32 = 8;
const MEMORY: u32 = 4 << 20;

fn failure(e: impl std::fmt::Display) -> Failure {
    Failure::content(format!("morceau illisible : {e}"))
}

/// La longueur d’origine, puis le texte compressé.
pub fn pack(bytes: &[u8]) -> RepositoryResult<Vec<u8>> {
    let length = u32::try_from(bytes.len()).map_err(failure)?;
    let mut encoder =
        Ppmd7Encoder::new(length.to_le_bytes().to_vec(), ORDER, MEMORY).map_err(failure)?;
    encoder.write_all(bytes).map_err(failure)?;
    encoder.finish(false).map_err(failure)
}

pub fn unpack(packed: &[u8]) -> RepositoryResult<Vec<u8>> {
    let (length, body) = packed
        .split_first_chunk::<4>()
        .ok_or_else(|| failure("trop court"))?;
    let mut bytes = vec![0; u32::from_le_bytes(*length) as usize];
    Ppmd7Decoder::new(body, ORDER, MEMORY)
        .map_err(failure)?
        .read_exact(&mut bytes)
        .map_err(failure)?;
    Ok(bytes)
}

pub fn unpack_text(packed: &[u8]) -> RepositoryResult<String> {
    String::from_utf8(unpack(packed)?).map_err(failure)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn text_comes_back_whole() {
        let text = "Fa toy izao no nitiavan’Andriamanitra izao tontolo izao. ".repeat(40);
        let packed = pack(text.as_bytes()).unwrap();
        assert!(packed.len() < text.len() / 10);
        assert_eq!(unpack_text(&packed).unwrap(), text);
        assert!(unpack(&packed[..3]).is_err());
        assert!(unpack(&packed[..packed.len() / 2]).is_err());
    }
}
