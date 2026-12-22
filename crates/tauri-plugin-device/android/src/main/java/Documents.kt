package mg.fihirana.device

import android.content.Context
import android.content.Intent
import android.net.Uri
import java.io.File
import java.io.IOException

private const val ANY_BINARY = "application/octet-stream"

/** Échange de fichiers avec le sélecteur du système, sans permission de stockage. */
class Documents(private val context: Context) {
    fun creation(name: String): Intent = Intent(Intent.ACTION_CREATE_DOCUMENT)
        .addCategory(Intent.CATEGORY_OPENABLE)
        .setType(ANY_BINARY)
        .putExtra(Intent.EXTRA_TITLE, name)

    fun selection(): Intent = Intent(Intent.ACTION_OPEN_DOCUMENT)
        .addCategory(Intent.CATEGORY_OPENABLE)
        .setType("*/*")

    fun write(path: String, document: Uri) {
        val output = context.contentResolver.openOutputStream(document, "wt")
            ?: throw IOException("document inaccessible")
        output.use { target -> File(path).inputStream().use { it.copyTo(target) } }
    }

    fun read(document: Uri, path: String) {
        val input = context.contentResolver.openInputStream(document)
            ?: throw IOException("document inaccessible")
        input.use { source -> File(path).outputStream().use { source.copyTo(it) } }
    }
}
