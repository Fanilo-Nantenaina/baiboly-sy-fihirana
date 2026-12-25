package mg.fihirana.device

import android.app.Activity
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Bundle

/** Page que l’on peut demander hors de l’application. */
enum class Destination(val page: String) {
    SUNDAY("sunday"),
    VERSE("verse"),
    ;

    fun opening(context: Context): PendingIntent = PendingIntent.getActivity(
        context,
        0,
        Intent(context, DestinationActivity::class.java)
            .setAction(page)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    companion object {
        @Volatile
        private var pending: String? = null

        fun request(page: String?) {
            pending = page
        }

        /** Donnée une seule fois à l’interface. */
        fun take(): String? = pending.also { pending = null }
    }
}

/**
 * Retient la page demandée puis passe la main à l’application : une intention remise à une activité
 * recréée arriverait avant le chargement des plugins et serait perdue.
 */
class DestinationActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Destination.request(intent.action)
        packageManager.getLaunchIntentForPackage(packageName)?.let(::startActivity)
        finish()
    }
}
