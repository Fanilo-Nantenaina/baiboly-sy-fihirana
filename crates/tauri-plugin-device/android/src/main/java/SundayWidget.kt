package mg.fihirana.device

import android.content.Context
import android.widget.RemoteViews
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private const val HEIGHT_FOR_READINGS = 84
private const val HEIGHT_FOR_HYMNS = 116

/** Le dimanche à venir ; un appui ouvre son périkopa. */
class SundayWidget : DayWidget() {
    override fun views(context: Context, height: Int): RemoteViews {
        val views = RemoteViews(context.packageName, R.layout.widget_sunday)
        val day = Agenda(context).next(Date())
        if (day == null) empty(context, views) else fill(context, views, day, height)
        views.setOnClickPendingIntent(R.id.widget_sunday, Destination.SUNDAY.opening(context))
        return views
    }

    private fun empty(context: Context, views: RemoteViews) {
        val message = context.getString(R.string.widget_empty)
        show(views, R.id.widget_date, "")
        show(views, R.id.widget_name, message)
        show(views, R.id.widget_readings, "")
        show(views, R.id.widget_hymns, "")
        views.setContentDescription(R.id.widget_sunday, message)
    }

    private fun fill(context: Context, views: RemoteViews, day: AgendaDay, height: Int) {
        val date = SimpleDateFormat("d MMMM yyyy", Locale.forLanguageTag("mg")).format(day.date)
        val readings = day.readings.joinToString(" · ")
        val hymns = context.getString(R.string.widget_sunday_hymns, day.hymns.joinToString(" · "))
            .takeIf { day.hymns.isNotEmpty() }
            .orEmpty()
        show(views, R.id.widget_date, date)
        show(views, R.id.widget_name, day.name)
        show(views, R.id.widget_readings, readings, height >= HEIGHT_FOR_READINGS)
        show(views, R.id.widget_hymns, hymns, height >= HEIGHT_FOR_HYMNS)
        val description = listOf(day.name, date, readings, hymns).filter(String::isNotEmpty)
        views.setContentDescription(R.id.widget_sunday, description.joinToString(". "))
    }
}
