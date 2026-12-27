use semver::Version;
use serde::Deserialize;
use std::io;

/// `BAIBOLY_RELEASES`, à la compilation, fait suivre à une copie du projet ses propres versions.
const LATEST: &str = match option_env!("BAIBOLY_RELEASES") {
    Some(address) => address,
    None => "https://api.github.com/repos/Fanilo-Nantenaina/baiboly-sy-fihirana/releases/latest",
};

/// Fin du nom de l’APK fait pour ce processeur.
const SUFFIX: &str = if cfg!(target_arch = "aarch64") {
    "-arm64.apk"
} else if cfg!(target_arch = "x86_64") {
    "-x86_64.apk"
} else if cfg!(target_arch = "x86") {
    "-x86.apk"
} else {
    "-arm.apk"
};

#[derive(Clone, Debug, PartialEq)]
pub struct Package {
    pub url: String,
    pub size: u64,
    pub sha256: Option<String>,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Release {
    pub version: Version,
    pub notes: String,
    pub package: Package,
}

#[derive(Deserialize)]
struct Asset {
    name: String,
    size: u64,
    browser_download_url: String,
    digest: Option<String>,
}

#[derive(Deserialize)]
struct Reply {
    tag_name: String,
    body: Option<String>,
    assets: Vec<Asset>,
}

fn package(asset: Asset) -> Package {
    let sha256 = asset
        .digest
        .as_deref()
        .and_then(|d| d.strip_prefix("sha256:"));
    Package {
        sha256: sha256.map(str::to_owned),
        url: asset.browser_download_url,
        size: asset.size,
    }
}

/// La version publiée, si elle dépasse `current` et convient à cet appareil.
fn newer(reply: &str, current: &Version) -> io::Result<Option<Release>> {
    let Reply {
        tag_name,
        body,
        assets,
    } = serde_json::from_str(reply)?;
    let version = Version::parse(tag_name.trim_start_matches('v')).map_err(io::Error::other)?;
    let asset = assets.into_iter().find(|a| a.name.ends_with(SUFFIX));
    Ok(asset.filter(|_| version > *current).map(|asset| Release {
        version,
        notes: body.unwrap_or_default(),
        package: package(asset),
    }))
}

pub fn latest(agent: &ureq::Agent, current: &Version) -> io::Result<Option<Release>> {
    match agent.get(LATEST).call() {
        Ok(mut answer) => {
            let reply = answer.body_mut().read_to_string();
            newer(&reply.map_err(ureq::Error::into_io)?, current)
        }
        Err(ureq::Error::StatusCode(404)) => Ok(None),
        Err(error) => Err(error.into_io()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn reply(tag: &str, suffix: &str) -> String {
        format!(
            r#"{{"tag_name":"{tag}","body":"- Vaovao","assets":[
                {{"name":"lisitra.txt","size":1,"browser_download_url":"https://e/l","digest":null}},
                {{"name":"Baiboly{suffix}","size":42,"browser_download_url":"https://e/a","digest":"sha256:ab"}}]}}"#
        )
    }

    fn found(tag: &str, suffix: &str) -> Option<Release> {
        newer(&reply(tag, suffix), &Version::new(0, 9, 0)).unwrap()
    }

    #[test]
    fn offers_only_a_later_version() {
        let release = found("v0.10.0", SUFFIX).unwrap();
        assert_eq!(release.version, Version::new(0, 10, 0));
        assert_eq!(release.notes, "- Vaovao");
        let package = release.package;
        assert_eq!((package.url.as_str(), package.size), ("https://e/a", 42));
        assert_eq!(package.sha256.as_deref(), Some("ab"));
        assert_eq!(found("v0.9.0", SUFFIX), None);
        assert_eq!(found("v0.8.9", SUFFIX), None);
    }

    #[test]
    fn skips_a_release_without_a_package_for_this_device() {
        assert_eq!(found("v0.10.0", "-autre.apk"), None);
    }
}
