//! La base des textes reste illisible sur le disque : SQLite n’en dévoile qu’en mémoire les pages qu’il lit.

use fihirana_seal::{NONCE, Veil};
use rusqlite::{Connection, OpenFlags, ffi};
use std::ffi::{CStr, c_char, c_int, c_void};
use std::fs::File;
use std::io::{self, Read, Seek, SeekFrom, Write};
use std::path::Path;
use std::sync::OnceLock;
use std::{ptr, slice};

const NAME: &CStr = c"veiled";
const SECTOR: c_int = 4096;

/// Voile au passage ce qui s’écrit, derrière de quoi le relire.
pub struct Veiling<W> {
    out: W,
    veil: Veil,
    at: u64,
    block: Vec<u8>,
}

impl<W: Write> Veiling<W> {
    /// `content` nomme ce qui va s’écrire, et rien d’autre.
    pub fn new(mut out: W, content: &str) -> io::Result<Self> {
        let nonce = Veil::nonce_for(content);
        out.write_all(&nonce)?;
        Ok(Self {
            out,
            veil: Veil::new(nonce),
            at: 0,
            block: Vec::new(),
        })
    }
}

impl<W: Write> Write for Veiling<W> {
    fn write(&mut self, bytes: &[u8]) -> io::Result<usize> {
        self.block.clear();
        self.block.extend_from_slice(bytes);
        self.veil.apply(self.at, &mut self.block);
        self.out.write_all(&self.block)?;
        self.at += bytes.len() as u64;
        Ok(bytes.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        self.out.flush()
    }
}

struct Content {
    file: File,
    veil: Veil,
    length: u64,
}

impl Content {
    fn open(path: &str) -> io::Result<Self> {
        let mut file = File::open(path)?;
        let mut nonce = [0; NONCE];
        file.read_exact(&mut nonce)?;
        let length = file.metadata()?.len() - NONCE as u64;
        Ok(Self {
            file,
            veil: Veil::new(nonce),
            length,
        })
    }

    /// Le nombre d’octets lus : moins que demandé, seulement à la fin.
    fn read(&mut self, at: u64, bytes: &mut [u8]) -> io::Result<usize> {
        let left = self.length.saturating_sub(at);
        let count = bytes.len().min(usize::try_from(left).unwrap_or(usize::MAX));
        let (found, missing) = bytes.split_at_mut(count);
        missing.fill(0);
        self.file.seek(SeekFrom::Start(NONCE as u64 + at))?;
        self.file.read_exact(found)?;
        self.veil.apply(at, found);
        Ok(count)
    }
}

/// Ce que SQLite réserve pour chaque fichier ouvert ; `methods` en premier, comme il l’attend.
#[repr(C)]
struct Opened {
    methods: *const ffi::sqlite3_io_methods,
    content: *mut Content,
}

/// # Safety
/// `file` a été rempli par `open`, et SQLite ne s’en sert que d’un fil à la fois.
unsafe fn content<'a>(file: *mut ffi::sqlite3_file) -> &'a mut Content {
    // SAFETY: garanti par l’appelant.
    unsafe { &mut *(*file.cast::<Opened>()).content }
}

unsafe extern "C" fn open(
    _: *mut ffi::sqlite3_vfs,
    name: ffi::sqlite3_filename,
    file: *mut ffi::sqlite3_file,
    flags: c_int,
    out_flags: *mut c_int,
) -> c_int {
    let file = file.cast::<Opened>();
    // SAFETY: SQLite a réservé `szOsFile` octets ; sans méthodes, il ne ferme pas ce qui n’a pas pu s’ouvrir.
    unsafe { (*file).methods = ptr::null() };
    if name.is_null() || flags & ffi::SQLITE_OPEN_MAIN_DB == 0 {
        return ffi::SQLITE_CANTOPEN;
    }
    // SAFETY: le nom est une chaîne terminée par un zéro.
    let path = unsafe { CStr::from_ptr(name) }.to_str();
    let Some(content) = path.ok().and_then(|path| Content::open(path).ok()) else {
        return ffi::SQLITE_CANTOPEN;
    };
    // SAFETY: la zone est réservée, et `out_flags` est nul ou valide.
    unsafe {
        (*file).content = Box::into_raw(Box::new(content));
        (*file).methods = &METHODS;
        if let Some(out_flags) = out_flags.as_mut() {
            *out_flags = ffi::SQLITE_OPEN_READONLY;
        }
    }
    ffi::SQLITE_OK
}

unsafe extern "C" fn close(file: *mut ffi::sqlite3_file) -> c_int {
    // SAFETY: `open` a créé ce contenu, que SQLite ne ferme qu’une fois.
    drop(unsafe { Box::from_raw((*file.cast::<Opened>()).content) });
    ffi::SQLITE_OK
}

unsafe extern "C" fn read(
    file: *mut ffi::sqlite3_file,
    out: *mut c_void,
    amount: c_int,
    at: ffi::sqlite3_int64,
) -> c_int {
    let (Ok(amount), Ok(at)) = (usize::try_from(amount), u64::try_from(at)) else {
        return ffi::SQLITE_IOERR_READ;
    };
    // SAFETY: SQLite donne une zone de `amount` octets.
    let (content, bytes) = unsafe {
        (
            content(file),
            slice::from_raw_parts_mut(out.cast::<u8>(), amount),
        )
    };
    match content.read(at, bytes) {
        Ok(count) if count == amount => ffi::SQLITE_OK,
        Ok(_) => ffi::SQLITE_IOERR_SHORT_READ,
        Err(_) => ffi::SQLITE_IOERR_READ,
    }
}

unsafe extern "C" fn size(file: *mut ffi::sqlite3_file, out: *mut ffi::sqlite3_int64) -> c_int {
    // SAFETY: SQLite donne où écrire la taille.
    unsafe { *out = content(file).length.cast_signed() };
    ffi::SQLITE_OK
}

unsafe extern "C" fn write(
    _: *mut ffi::sqlite3_file,
    _: *const c_void,
    _: c_int,
    _: ffi::sqlite3_int64,
) -> c_int {
    ffi::SQLITE_READONLY
}

unsafe extern "C" fn truncate(_: *mut ffi::sqlite3_file, _: ffi::sqlite3_int64) -> c_int {
    ffi::SQLITE_READONLY
}

/// Rien ne s’écrit : ni attente du disque, ni verrou.
unsafe extern "C" fn nothing(_: *mut ffi::sqlite3_file, _: c_int) -> c_int {
    ffi::SQLITE_OK
}

unsafe extern "C" fn reserved(_: *mut ffi::sqlite3_file, out: *mut c_int) -> c_int {
    // SAFETY: SQLite donne où écrire la réponse.
    unsafe { *out = 0 };
    ffi::SQLITE_OK
}

unsafe extern "C" fn control(_: *mut ffi::sqlite3_file, _: c_int, _: *mut c_void) -> c_int {
    ffi::SQLITE_NOTFOUND
}

unsafe extern "C" fn sector(_: *mut ffi::sqlite3_file) -> c_int {
    SECTOR
}

unsafe extern "C" fn traits(_: *mut ffi::sqlite3_file) -> c_int {
    ffi::SQLITE_IOCAP_IMMUTABLE
}

/// Ni journal ni autre fichier à côté.
unsafe extern "C" fn access(
    _: *mut ffi::sqlite3_vfs,
    _: *const c_char,
    _: c_int,
    out: *mut c_int,
) -> c_int {
    // SAFETY: SQLite donne où écrire la réponse.
    unsafe { *out = 0 };
    ffi::SQLITE_OK
}

static METHODS: ffi::sqlite3_io_methods = ffi::sqlite3_io_methods {
    iVersion: 1,
    xClose: Some(close),
    xRead: Some(read),
    xWrite: Some(write),
    xTruncate: Some(truncate),
    xSync: Some(nothing),
    xFileSize: Some(size),
    xLock: Some(nothing),
    xUnlock: Some(nothing),
    xCheckReservedLock: Some(reserved),
    xFileControl: Some(control),
    xSectorSize: Some(sector),
    xDeviceCharacteristics: Some(traits),
    xShmMap: None,
    xShmLock: None,
    xShmBarrier: None,
    xShmUnmap: None,
    xFetch: None,
    xUnfetch: None,
};

/// Le système de fichiers ordinaire, sauf ce qui ouvre et lit.
fn register() -> c_int {
    static REGISTERED: OnceLock<c_int> = OnceLock::new();
    // SAFETY: celui qu’on copie vit autant que le programme, et le nôtre n’est jamais libéré.
    *REGISTERED.get_or_init(|| unsafe {
        let usual = ffi::sqlite3_vfs_find(ptr::null());
        if usual.is_null() {
            return ffi::SQLITE_ERROR;
        }
        let ours = ffi::sqlite3_vfs {
            szOsFile: size_of::<Opened>() as c_int,
            pNext: ptr::null_mut(),
            zName: NAME.as_ptr(),
            xOpen: Some(open),
            xAccess: Some(access),
            ..*usual
        };
        ffi::sqlite3_vfs_register(Box::leak(Box::new(ours)), 0)
    })
}

pub fn connect(path: &Path) -> rusqlite::Result<Connection> {
    let code = register();
    if code != ffi::SQLITE_OK {
        return Err(rusqlite::Error::SqliteFailure(ffi::Error::new(code), None));
    }
    let flags = OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX;
    Connection::open_with_flags_and_vfs(path, flags, NAME)
}
