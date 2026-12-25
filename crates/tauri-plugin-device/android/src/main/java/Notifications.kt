package mg.fihirana.device

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

class Notifications(private val context: Context) {
    private val manager = NotificationManagerCompat.from(context)

    val allowed: Boolean
        get() = manager.areNotificationsEnabled() && granted()

    fun eve(day: AgendaDay) = show(
        Reminder.EVE,
        R.string.reminder_eve_channel,
        context.getString(R.string.reminder_eve_title, day.name),
        day.readings.joinToString(" · "),
        Destination.SUNDAY,
    )

    fun verse(verse: AgendaVerse) = show(
        Reminder.VERSE,
        R.string.widget_verse_label,
        verse.label,
        verse.text,
        Destination.VERSE,
    )

    private fun granted() = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
        ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
        PackageManager.PERMISSION_GRANTED

    private fun show(
        reminder: Reminder,
        channel: Int,
        title: String,
        text: String,
        destination: Destination,
    ) {
        if (!allowed) return
        val importance = NotificationManagerCompat.IMPORTANCE_DEFAULT
        manager.createNotificationChannel(
            NotificationChannelCompat.Builder(reminder.name, importance)
                .setName(context.getString(channel))
                .build(),
        )
        val notification = NotificationCompat.Builder(context, reminder.name)
            .setSmallIcon(R.drawable.ic_reminder)
            .setColor(ContextCompat.getColor(context, R.color.widget_accent))
            .setContentTitle(title)
            .setContentText(text)
            .setContentIntent(destination.opening(context))
            .setAutoCancel(true)
            .setGroup(GROUP)
            .setGroupAlertBehavior(NotificationCompat.GROUP_ALERT_CHILDREN)
        try {
            val whole = NotificationCompat.BigTextStyle().bigText(text)
            manager.notify(reminder.ordinal + 1, notification.setStyle(whole).build())
            // Le groupe formé par le système ouvrirait l’application sans la page demandée.
            manager.notify(GROUP_ID, notification.setStyle(null).setGroupSummary(true).build())
        } catch (_: SecurityException) {
            // L’autorisation a été retirée entre-temps.
        }
    }

    private companion object {
        const val GROUP = "reminders"
        const val GROUP_ID = 0
    }
}
