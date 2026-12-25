package mg.fihirana.device

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.RemoteViews
import java.util.Calendar

private const val DEFAULT_HEIGHT = 116

/** Ce que dit un jour, sur l’écran d’accueil : redessiné à minuit et quand l’heure change. */
abstract class DayWidget : AppWidgetProvider() {
    /** Contenu du widget pour une hauteur donnée, en dp. */
    protected abstract fun views(context: Context, height: Int): RemoteViews

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        when (intent.action) {
            ACTION_NEW_DAY, Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED -> refresh(context)
        }
    }

    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { draw(context, manager, it) }
        wakeAtMidnight(context)
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        manager: AppWidgetManager,
        id: Int,
        options: Bundle,
    ) = draw(context, manager, id)

    override fun onDisabled(context: Context) = alarms(context).cancel(newDay(context))

    protected fun show(views: RemoteViews, id: Int, text: String, fits: Boolean = true) {
        views.setTextViewText(id, text)
        views.setViewVisibility(id, if (fits && text.isNotEmpty()) View.VISIBLE else View.GONE)
    }

    /** Le système annonce la hauteur minimale en paysage et la maximale en portrait. */
    private fun draw(context: Context, manager: AppWidgetManager, id: Int) {
        val options = manager.getAppWidgetOptions(id)
        val (landscape, portrait) = listOf(
            AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,
            AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT,
        ).map { views(context, options.getInt(it, DEFAULT_HEIGHT)) }
        manager.updateAppWidget(id, RemoteViews(landscape, portrait))
    }

    private fun refresh(context: Context) {
        val manager = AppWidgetManager.getInstance(context)
        val ids = manager.getAppWidgetIds(ComponentName(context, javaClass))
        if (ids.isNotEmpty()) onUpdate(context, manager, ids)
    }

    private fun wakeAtMidnight(context: Context) {
        val midnight = Calendar.getInstance().apply {
            add(Calendar.DAY_OF_YEAR, 1)
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 1)
        }
        alarms(context).set(AlarmManager.RTC, midnight.timeInMillis, newDay(context))
    }

    private fun alarms(context: Context) = context.getSystemService(AlarmManager::class.java)

    private fun newDay(context: Context): PendingIntent = PendingIntent.getBroadcast(
        context,
        0,
        Intent(context, javaClass).setAction(ACTION_NEW_DAY),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    companion object {
        private const val ACTION_NEW_DAY = "mg.fihirana.device.NEW_DAY"

        fun refreshAll(context: Context) =
            listOf(SundayWidget(), VerseWidget()).forEach { it.refresh(context) }
    }
}
