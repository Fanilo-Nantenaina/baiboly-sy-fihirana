package mg.fihirana.device

import android.content.Context
import android.content.pm.ComponentInfo
import android.content.pm.PackageManager
import java.util.zip.ZipFile

@Suppress("DEPRECATION")
private const val DECLARED = PackageManager.GET_SIGNATURES or PackageManager.GET_PERMISSIONS or
    PackageManager.GET_ACTIVITIES or PackageManager.GET_RECEIVERS or
    PackageManager.GET_SERVICES or PackageManager.GET_PROVIDERS

/**
 * Change à chaque version sans rien changer au code Android ni à ses ressources. Le manifeste porte la
 * version : scripts/android-build.ps1 en joint une copie, comparée comme les autres fichiers.
 */
private val VOLATILE = Regex(
    "AndroidManifest\\.xml|assets/tauri\\.conf\\.json|assets/dexopt/.*|META-INF/.*|kotlin-tooling-metadata\\.json|lib/.*",
)

/** Ce qu’un paquet contient en dehors du moteur, et qui l’a signé. */
data class Shell(
    val name: String,
    val signers: Set<Any>,
    val target: Int?,
    val permissions: Set<String>,
    val components: Set<String>,
    val files: Map<String, Long>,
    val library: String?,
) {
    companion object {
        /** `null` si le système n’en reconnaît pas la signature. */
        @Suppress("DEPRECATION")
        fun of(context: Context, path: String): Shell? {
            val info = context.packageManager.getPackageArchiveInfo(path, DECLARED) ?: return null
            val signers = info.signatures?.toSet<Any>().orEmpty().ifEmpty { return null }
            val components: List<Array<out ComponentInfo>?> =
                listOf(info.activities, info.receivers, info.services, info.providers)
            return ZipFile(path).use { zip ->
                val entries = zip.entries().asSequence().toList()
                Shell(
                    info.packageName,
                    signers,
                    info.applicationInfo?.targetSdkVersion,
                    info.requestedPermissions?.toSet().orEmpty(),
                    components.filterNotNull().flatMap { it.asIterable() }.map { it.name }.toSet(),
                    entries.filterNot { VOLATILE.matches(it.name) }.associate { it.name to it.crc },
                    entries.map { it.name }.find { it.startsWith("lib/") && it.endsWith("/$LIBRARY") },
                )
            }
        }
    }
}
