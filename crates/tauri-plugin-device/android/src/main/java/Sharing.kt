package mg.fihirana.device

import android.app.Activity
import android.content.ClipData
import android.content.Intent
import android.net.Uri
import androidx.core.content.FileProvider
import java.io.File

/** Adresse sous laquelle une autre application peut lire un fichier du cache. */
internal fun Activity.sharedFile(path: String): Uri =
    FileProvider.getUriForFile(this, "$packageName.fileprovider", File(path))

/** Envoi vers une autre application, par le sélecteur du système. */
class Sharing(private val activity: Activity) {
    fun text(text: String, title: String?) {
        val message = Intent(Intent.ACTION_SEND)
            .setType("text/plain")
            .putExtra(Intent.EXTRA_TEXT, text)
        title?.let {
            message.putExtra(Intent.EXTRA_TITLE, it).putExtra(Intent.EXTRA_SUBJECT, it)
        }
        activity.startActivity(Intent.createChooser(message, title))
    }

    fun image(path: String, title: String) {
        val image = activity.sharedFile(path)
        val message = Intent(Intent.ACTION_SEND)
            .setType("image/png")
            .putExtra(Intent.EXTRA_STREAM, image)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        message.clipData = ClipData.newRawUri(title, image)
        activity.startActivity(Intent.createChooser(message, title))
    }
}
