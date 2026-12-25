package mg.fihirana.device

import android.content.Context
import android.widget.RemoteViews
import java.util.Date

/** Le verset du jour ; un appui le montre dans l’application. */
class VerseWidget : DayWidget() {
    override fun views(context: Context, height: Int): RemoteViews {
        val views = RemoteViews(context.packageName, R.layout.widget_verse)
        val verse = Agenda(context).verse(Date())
        val text = verse?.text ?: context.getString(R.string.widget_empty)
        val label = verse?.label.orEmpty()
        show(views, R.id.widget_verse_text, text)
        show(views, R.id.widget_verse_reference, label)
        views.setContentDescription(R.id.widget_verse, "$text $label".trim())
        views.setOnClickPendingIntent(R.id.widget_verse, Destination.VERSE.opening(context))
        return views
    }
}
