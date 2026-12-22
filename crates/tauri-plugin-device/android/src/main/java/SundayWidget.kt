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
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

private const val DESTINATION = "sunday"
private const val HEIGHT_FOR_READINGS = 84
private const val HEIGHT_FOR_HYMNS = 116

/** Le dimanche à venir sur l’écran d’accueil ; un appui ouvre son périkopa. */
class SundayWidget : AppWidgetProvider() {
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

    /** Le système annonce la hauteur minimale en paysage et la maximale en portrait. */
    private fun draw(context: Context, manager: AppWidgetManager, id: Int) {
        val options = manager.getAppWidgetOptions(id)
        val day = Agenda(context).next(Date())
        val (landscape, portrait) = listOf(
            AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,
            AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT,
        ).map { views(context, day, options.getInt(it, HEIGHT_FOR_HYMNS)) }
        manager.updateAppWidget(id, RemoteViews(landscape, portrait))
    }

    private fun views(context: Context, day: AgendaDay?, height: Int): RemoteViews {
        val views = RemoteViews(context.packageName, R.layout.widget_sunday)
        if (day == null) empty(context, views) else fill(context, views, day, height)
        views.setOnClickPendingIntent(
            R.id.widget_sunday,
            PendingIntent.getActivity(
                context,
                0,
                DestinationActivity.intentFor(context, DESTINATION),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
            ),
        )
        return views
    }

    private fun empty(context: Context, views: RemoteViews) {
        val message = context.getString(R.string.widget_sunday_empty)
        show(views, R.id.widget_date, "", false)
        show(views, R.id.widget_name, message, true)
        show(views, R.id.widget_readings, "", false)
        show(views, R.id.widget_hymns, "", false)
        views.setContentDescription(R.id.widget_sunday, message)
    }

    private fun fill(context: Context, views: RemoteViews, day: AgendaDay, height: Int) {
        val date = SimpleDateFormat("d MMMM yyyy", Locale.forLanguageTag("mg")).format(day.date)
        val readings = day.readings.joinToString(" · ")
        val hymns = context.getString(R.string.widget_sunday_hymns, day.hymns.joinToString(" · "))
            .takeIf { day.hymns.isNotEmpty() }
            .orEmpty()
        show(views, R.id.widget_date, date, true)
        show(views, R.id.widget_name, day.name, true)
        show(views, R.id.widget_readings, readings, height >= HEIGHT_FOR_READINGS)
        show(views, R.id.widget_hymns, hymns, height >= HEIGHT_FOR_HYMNS)
        val description = listOf(day.name, date, readings, hymns).filter(String::isNotEmpty)
        views.setContentDescription(R.id.widget_sunday, description.joinToString(". "))
    }

    private fun show(views: RemoteViews, id: Int, text: String, fits: Boolean) {
        views.setTextViewText(id, text)
        views.setViewVisibility(id, if (fits && text.isNotEmpty()) View.VISIBLE else View.GONE)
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

    companion object {
        private const val ACTION_NEW_DAY = "mg.fihirana.device.NEW_DAY"

        fun refresh(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(ComponentName(context, SundayWidget::class.java))
            if (ids.isNotEmpty()) SundayWidget().onUpdate(context, manager, ids)
        }

        private fun alarms(context: Context) = context.getSystemService(AlarmManager::class.java)

        private fun newDay(context: Context): PendingIntent = PendingIntent.getBroadcast(
            context,
            0,
            Intent(context, SundayWidget::class.java).setAction(ACTION_NEW_DAY),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }
}
