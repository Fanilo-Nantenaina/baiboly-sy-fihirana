//! Une adresse du dehors s’ouvre dans le navigateur du téléphone, jamais à la place de l’app.

use tauri::{AppHandle, Url};

/// Les pages de l’app viennent de `localhost`.
pub fn is_outside(address: &Url) -> bool {
    let host = address.host_str().unwrap_or_default();
    address.scheme() == "https" && !host.ends_with("localhost")
}

#[cfg(target_os = "android")]
pub fn open(app: &AppHandle, address: &Url) {
    use tauri::Manager;
    let Some(window) = app.webview_windows().into_values().next() else {
        return;
    };
    let address = address.to_string();
    let asked = window.with_webview(move |webview| {
        webview.jni_handle().exec(move |env, activity, _| {
            // Sans navigateur, le système lève une exception : elle n’a pas à fermer l’app.
            if view(env, activity, &address).is_err() {
                let _ = env.exception_clear();
            }
        });
    });
    if let Err(error) = asked {
        eprintln!("{error}");
    }
}

#[cfg(not(target_os = "android"))]
pub fn open(_: &AppHandle, _: &Url) {}

#[cfg(target_os = "android")]
fn view(
    env: &mut jni::JNIEnv<'_>,
    activity: &jni::objects::JObject<'_>,
    address: &str,
) -> jni::errors::Result<()> {
    let address = env.new_string(address)?;
    let address = env
        .call_static_method(
            "android/net/Uri",
            "parse",
            "(Ljava/lang/String;)Landroid/net/Uri;",
            &[(&address).into()],
        )?
        .l()?;
    let action = env.new_string("android.intent.action.VIEW")?;
    let intent = env.new_object(
        "android/content/Intent",
        "(Ljava/lang/String;Landroid/net/Uri;)V",
        &[(&action).into(), (&address).into()],
    )?;
    env.call_method(
        activity,
        "startActivity",
        "(Landroid/content/Intent;)V",
        &[(&intent).into()],
    )?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_another_site_is_outside() {
        let outside = |address: &str| is_outside(&address.parse().unwrap());
        assert!(outside("https://www.fjkm.mg/mofonaina/"));
        for address in [
            "http://tauri.localhost/",
            "https://tauri.localhost/index.html",
            "tauri://localhost/",
            "http://localhost:1420/",
        ] {
            assert!(!outside(address), "{address}");
        }
    }
}
