package mg.fihirana.device

import android.app.Activity
import android.content.Intent
import android.os.Build
import java.util.zip.ZipFile

private const val PACKAGE = "application/vnd.android.package-archive"

/** Mise à jour de l’app à partir d’un paquet reçu. */
class Installer(private val activity: Activity) {
    /**
     * Pose le nouveau moteur ; `false` si le paquet change davantage : l’installateur du système prend
     * alors le relais et demande l’accord.
     */
    fun install(path: String): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && replaced(path)) return true
        activity.startActivity(
            Intent(Intent.ACTION_VIEW)
                .setDataAndType(activity.sharedFile(path), PACKAGE)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION),
        )
        return false
    }

    private fun replaced(path: String): Boolean {
        val app = activity.applicationInfo
        val received = Shell.of(activity, path) ?: return false
        val library = received.library ?: return false
        if (received != Shell.of(activity, app.sourceDir)) return false
        ZipFile(path).use { zip -> zip.getInputStream(zip.getEntry(library)).use(Engine(app)::replace) }
        return true
    }
}
