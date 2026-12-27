package mg.fihirana.device

import android.app.Activity
import android.content.Intent

private const val PACKAGE = "application/vnd.android.package-archive"

/** Mise à jour de l’app, confiée à l’installateur du système : il vérifie la signature et demande l’accord. */
class Installer(private val activity: Activity) {
    fun open(path: String) {
        activity.startActivity(
            Intent(Intent.ACTION_VIEW)
                .setDataAndType(activity.sharedFile(path), PACKAGE)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION),
        )
    }
}
