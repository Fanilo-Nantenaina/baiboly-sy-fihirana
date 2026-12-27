//! Frontière avec JavaScript : des octets posés dans la mémoire du module, rien d’autre.
//! Une réponse est précédée de sa longueur, sur quatre octets.

use crate::app::{App, Question, refusal};
use fihirana_core::failure::Failure;
use fihirana_core::repository::RepositoryResult;
use std::sync::{Mutex, MutexGuard};

const PREFIX: usize = size_of::<u32>();

static APP: Mutex<Option<App>> = Mutex::new(None);

fn app() -> MutexGuard<'static, Option<App>> {
    APP.lock().unwrap_or_else(|e| e.into_inner())
}

#[cfg_attr(target_family = "wasm", unsafe(no_mangle))]
pub extern "C" fn reserve(length: usize) -> *mut u8 {
    Box::into_raw(vec![0u8; length].into_boxed_slice()).cast()
}

/// Reprend une zone rendue par `reserve`, remplie par JavaScript, qui ne s’en sert plus ensuite.
///
/// # Safety
/// `start` vient de `reserve(length)`, ou d’une réponse de cette longueur, et n’a pas été repris.
unsafe fn taken(start: *mut u8, length: usize) -> Box<[u8]> {
    // SAFETY: garanti par l’appelant.
    unsafe { Box::from_raw(std::ptr::slice_from_raw_parts_mut(start, length)) }
}

fn reply(text: &str) -> *mut u8 {
    let start = reserve(PREFIX + text.len());
    // SAFETY: la zone vient d’être réservée, à la bonne longueur.
    let mut bytes = unsafe { taken(start, PREFIX + text.len()) };
    bytes[..PREFIX].copy_from_slice(&(text.len() as u32).to_le_bytes());
    bytes[PREFIX..].copy_from_slice(text.as_bytes());
    Box::into_raw(bytes).cast()
}

fn outcome(result: RepositoryResult<()>) -> *mut u8 {
    reply(&result.map_or_else(|error| refusal(&error), |()| "{}".into()))
}

/// # Safety
/// Voir `taken`.
#[cfg_attr(target_family = "wasm", unsafe(no_mangle))]
pub unsafe extern "C" fn release(start: *mut u8, length: usize) {
    // SAFETY: garanti par l’appelant.
    drop(unsafe { taken(start, length) });
}

/// # Safety
/// Voir `taken`, pour chacune des deux zones.
#[cfg_attr(target_family = "wasm", unsafe(no_mangle))]
pub unsafe extern "C" fn open(
    base: *mut u8,
    base_length: usize,
    kept: *mut u8,
    kept_length: usize,
) -> *mut u8 {
    // SAFETY: garanti par l’appelant.
    let (base, kept) = unsafe { (taken(base, base_length), taken(kept, kept_length)) };
    let opened = App::open(&base, &String::from_utf8_lossy(&kept));
    outcome(opened.map(|opened| *app() = Some(opened)))
}

/// # Safety
/// Voir `taken`, pour chacune des deux zones.
#[cfg_attr(target_family = "wasm", unsafe(no_mangle))]
pub unsafe extern "C" fn load(
    name: *mut u8,
    name_length: usize,
    part: *mut u8,
    part_length: usize,
) -> *mut u8 {
    // SAFETY: garanti par l’appelant.
    let (name, part) = unsafe { (taken(name, name_length), taken(part, part_length)) };
    let loaded = app()
        .as_ref()
        .map(|app| app.load(&String::from_utf8_lossy(&name), &part));
    outcome(loaded.unwrap_or(Ok(())))
}

/// # Safety
/// Voir `taken`.
#[cfg_attr(target_family = "wasm", unsafe(no_mangle))]
pub unsafe extern "C" fn ask(question: *mut u8, length: usize) -> *mut u8 {
    // SAFETY: garanti par l’appelant.
    let question = unsafe { taken(question, length) };
    let answer = match (
        app().as_mut(),
        serde_json::from_str::<Question>(&String::from_utf8_lossy(&question)),
    ) {
        (Some(app), Ok(question)) => app.ask(question),
        (None, _) => refusal(&Failure::request("l’app n’est pas ouverte")),
        (_, Err(error)) => refusal(&Failure::request(error)),
    };
    reply(&answer)
}

/// # Safety
/// Voir `taken`.
#[cfg_attr(target_family = "wasm", unsafe(no_mangle))]
pub unsafe extern "C" fn restore(kept: *mut u8, length: usize) -> *mut u8 {
    // SAFETY: garanti par l’appelant.
    let kept = unsafe { taken(kept, length) };
    let kept = String::from_utf8_lossy(&kept);
    let restored = app().as_mut().map(|app| app.restore(&kept));
    outcome(restored.unwrap_or(Ok(())))
}

/// Ce que l’utilisateur garde, à enregistrer.
#[cfg_attr(target_family = "wasm", unsafe(no_mangle))]
pub extern "C" fn written() -> *mut u8 {
    let written = app().as_ref().map(App::written);
    reply(&written.and_then(Result::ok).unwrap_or_default())
}
