package mg.fihirana.device

import android.app.Activity
import android.app.AppComponentFactory
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.os.Build
import androidx.annotation.RequiresApi
import dalvik.system.PathClassLoader
import java.io.File
import java.io.InputStream

internal const val LIBRARY = "libbaiboly_app.so"

private const val SHELL = "mg.fihirana.device."

/** Lancements laissés à un moteur neuf pour afficher l’app, avant de revenir à celui du paquet. */
private const val TRIALS = 2

/**
 * Interface, règles et textes tiennent dans une seule bibliothèque : une version plus récente se pose
 * dans les données de l’app, sans passer par l’installateur du système.
 */
class Engine(private val app: ApplicationInfo) {
    private val home = File(app.dataDir, "no_backup")
    private val folder = File(home, "engine")
    private val owner = File(folder, "owner")
    private val launches = File(folder, "launches")

    /** Dossier où charger le moteur, s’il a été posé sur le paquet installé aujourd’hui. */
    fun usable(): File? = folder.takeIf {
        read(owner) == app.sourceDir && (read(launches)?.toIntOrNull() ?: 0) < TRIALS
    }

    fun replace(library: InputStream) {
        val staging = File(home, "engine.part")
        staging.deleteRecursively()
        staging.mkdirs()
        val file = File(staging, LIBRARY)
        file.outputStream().use { output ->
            library.copyTo(output)
            output.fd.sync()
        }
        // Android 17 refuse de charger une bibliothèque modifiable.
        check(file.setReadOnly())
        File(staging, owner.name).writeText(app.sourceDir)
        folder.deleteRecursively()
        check(staging.renameTo(folder))
    }

    fun launching() {
        if (usable() == null) folder.deleteRecursively() else count(1 + (read(launches)?.toIntOrNull() ?: 0))
    }

    /** L’app s’est affichée : ce moteur est gardé. */
    fun confirm() {
        if (usable() != null) count(0)
    }

    /** Un disque plein ne doit pas empêcher l’app de s’ouvrir. */
    private fun count(launches: Int) = runCatching { this.launches.writeText("$launches") }

    private fun read(file: File) = runCatching { file.readText() }.getOrNull()
}

/** Fait chercher le moteur dans les données de l’app avant le paquet. */
@RequiresApi(Build.VERSION_CODES.Q)
class ShellFactory : AppComponentFactory() {
    /** Remis à zéro au premier écran : un processus ne compte qu’un lancement. */
    private var engine: Engine? = null

    override fun instantiateClassLoader(cl: ClassLoader, app: ApplicationInfo): ClassLoader {
        engine = Engine(app)
        val folder = engine?.usable() ?: return cl
        return PathClassLoader(app.sourceDir, folder.path, cl.parent)
    }

    /** Seul l’écran principal charge le moteur ; ceux de ce module s’en passent. */
    override fun instantiateActivity(cl: ClassLoader, className: String, intent: Intent?): Activity {
        if (!className.startsWith(SHELL)) {
            engine?.launching()
            engine = null
        }
        return super.instantiateActivity(cl, className, intent)
    }
}
