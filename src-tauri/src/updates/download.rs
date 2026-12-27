use super::release::Package;
use crate::http;
use sha2::{Digest, Sha256};
use std::fs::{self, File, OpenOptions};
use std::io::{self, Read, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};

const BLOCK: usize = 64 * 1024;
const PROGRESS_STEP: u64 = 512 * 1024;

/// Ce qui est déjà reçu, gardé pour reprendre un téléchargement interrompu.
pub fn part_of(path: &Path) -> PathBuf {
    path.with_extension("part")
}

pub fn length(path: &Path) -> u64 {
    fs::metadata(path).map_or(0, |file| file.len())
}

fn hexadecimal(bytes: &[u8]) -> String {
    bytes.iter().map(|byte| format!("{byte:02x}")).collect()
}

fn digest(path: &Path) -> io::Result<String> {
    let mut file = File::open(path)?;
    let mut hash = Sha256::new();
    let mut block = vec![0; BLOCK];
    loop {
        match file.read(&mut block)? {
            0 => return Ok(hexadecimal(&hash.finalize())),
            count => hash.update(&block[..count]),
        }
    }
}

impl Package {
    fn matches(&self, path: &Path) -> io::Result<bool> {
        let received = digest(path)?;
        Ok(
            length(path) == self.size
                && self.sha256.as_ref().is_none_or(|known| *known == received),
        )
    }
}

pub struct Download<'a> {
    pub package: &'a Package,
    pub path: &'a Path,
    pub stopped: &'a AtomicBool,
    pub progress: &'a dyn Fn(u64),
}

impl Download<'_> {
    /// `false` si l’on a renoncé en route. Tant que des octets arrivent, une coupure se reprend.
    pub fn run(&self) -> io::Result<bool> {
        let (agent, part) = (http::files(), part_of(self.path));
        let mut had = length(&part);
        while had < self.package.size {
            let outcome = self.resume(&agent, &part, had);
            if self.is_stopped() {
                return Ok(false);
            }
            let has = length(&part);
            if has <= had {
                return Err(outcome.err().unwrap_or(io::ErrorKind::UnexpectedEof.into()));
            }
            had = has;
        }
        if !self.package.matches(&part)? {
            fs::remove_file(&part)?;
            return Err(io::Error::other("fichier reçu altéré"));
        }
        fs::rename(part, self.path)?;
        Ok(true)
    }

    fn is_stopped(&self) -> bool {
        self.stopped.load(Ordering::Relaxed)
    }

    fn resume(&self, agent: &ureq::Agent, part: &Path, from: u64) -> io::Result<()> {
        let request = agent
            .get(&self.package.url)
            .header("Range", format!("bytes={from}-"));
        let mut answer = request.call().map_err(ureq::Error::into_io)?;
        let resumed = answer.status() == ureq::http::StatusCode::PARTIAL_CONTENT;
        let (mut file, mut received) = if resumed {
            (
                OpenOptions::new().create(true).append(true).open(part)?,
                from,
            )
        } else {
            (File::create(part)?, 0)
        };
        let mut body = answer.body_mut().as_reader();
        let mut block = vec![0; BLOCK];
        while !self.is_stopped() {
            let count = body.read(&mut block)?;
            if count == 0 {
                break;
            }
            file.write_all(&block[..count])?;
            let before = received;
            received += count as u64;
            if before / PROGRESS_STEP != received / PROGRESS_STEP {
                (self.progress)(received);
            }
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{BufRead, BufReader};
    use std::net::TcpListener;
    use std::thread;

    const CONTENT: &[u8] = b"Izay manan-tsofina dia aoka hihaino";
    const CUT: usize = 9;

    fn range_start(request: impl Read) -> usize {
        let lines = BufReader::new(request).lines().map_while(Result::ok);
        let headers: Vec<String> = lines.take_while(|line| !line.is_empty()).collect();
        let range = headers.iter().find_map(|line| {
            let line = line.to_lowercase();
            Some(
                line.strip_prefix("range: bytes=")?
                    .trim_end_matches('-')
                    .parse(),
            )
        });
        range.expect("en-tête Range").expect("position")
    }

    /// Un serveur qui coupe chaque réponse au bout de `CUT` octets.
    fn cutting_server(answers: usize) -> String {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = format!("http://{}", listener.local_addr().unwrap());
        thread::spawn(move || {
            for stream in listener.incoming().take(answers) {
                let mut stream = stream.unwrap();
                let rest = &CONTENT[range_start(&stream)..];
                let head = format!(
                    "HTTP/1.1 206 Partial Content\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                    rest.len()
                );
                stream.write_all(head.as_bytes()).unwrap();
                stream.write_all(&rest[..rest.len().min(CUT)]).unwrap();
            }
        });
        address
    }

    fn folder(name: &str) -> PathBuf {
        let folder = std::env::temp_dir().join(format!("baiboly-{name}-{}", std::process::id()));
        fs::create_dir_all(&folder).unwrap();
        folder
    }

    fn fetch(name: &str, sha256: String) -> (PathBuf, io::Result<bool>) {
        let folder = folder(name);
        let path = folder.join("0.5.0.apk");
        let package = Package {
            url: cutting_server(CONTENT.len().div_ceil(CUT)),
            size: CONTENT.len() as u64,
            sha256: Some(sha256),
        };
        let outcome = Download {
            package: &package,
            path: &path,
            stopped: &AtomicBool::new(false),
            progress: &|_| {},
        }
        .run();
        (path, outcome)
    }

    #[test]
    fn resumes_a_broken_download_until_the_file_is_whole() {
        let digest = hexadecimal(&Sha256::digest(CONTENT));
        let (path, outcome) = fetch("reprise", digest);
        assert!(outcome.unwrap());
        assert_eq!(fs::read(&path).unwrap(), CONTENT);
        assert!(!part_of(&path).exists());
        fs::remove_dir_all(path.parent().unwrap()).unwrap();
    }

    #[test]
    fn refuses_a_file_that_is_not_the_published_one() {
        let (path, outcome) = fetch("altere", "00".into());
        assert!(outcome.is_err());
        assert!(!path.exists() && !part_of(&path).exists());
        fs::remove_dir_all(path.parent().unwrap()).unwrap();
    }
}
