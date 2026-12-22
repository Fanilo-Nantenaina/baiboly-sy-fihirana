package mg.fihirana.device

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Bundle

private const val EXTRA_DESTINATION = "destination"

/** Page demandée hors de l’application, donnée une seule fois à l’interface. */
object Destination {
    @Volatile
    private var pending: String? = null

    fun request(page: String?) {
        pending = page
    }

    fun take(): String? = pending.also { pending = null }
}

/**
 * Retient la page demandée puis passe la main à l’application : une intention remise à une activité
 * recréée arriverait avant le chargement des plugins et serait perdue.
 */
class DestinationActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Destination.request(intent.getStringExtra(EXTRA_DESTINATION))
        packageManager.getLaunchIntentForPackage(packageName)?.let(::startActivity)
        finish()
    }

    companion object {
        fun intentFor(context: Context, destination: String): Intent =
            Intent(context, DestinationActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                .putExtra(EXTRA_DESTINATION, destination)
    }
}
