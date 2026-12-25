package mg.fihirana.device

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import java.util.Calendar
import java.util.Date

private const val NEVER = -1

enum class Reminder {
    /** Veille d’un dimanche ou d’une fête. */
    EVE,
    VERSE,
}

/** Rappels choisis par le lecteur : une heure par rappel, réveillés chaque jour. */
class Reminders(private val context: Context) {
    private val hours = context.getSharedPreferences("reminders", Context.MODE_PRIVATE)
    private val alarms = context.getSystemService(AlarmManager::class.java)

    fun set(reminder: Reminder, hour: Int?) {
        hours.edit().putInt(reminder.name, hour ?: NEVER).apply()
        schedule(reminder)
    }

    fun scheduleAll() = Reminder.entries.forEach(::schedule)

    fun schedule(reminder: Reminder) {
        val hour = hours.getInt(reminder.name, NEVER)
        val ringing = ringing(reminder)
        when {
            hour == NEVER -> alarms.cancel(ringing)
            punctual() -> alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next(hour), ringing)
            else -> alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next(hour), ringing)
        }
    }

    /** Sans cette permission, le système retarde l’alarme jusqu’à une heure. */
    private fun punctual() =
        Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()

    private fun next(hour: Int): Long {
        val ring = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, hour)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
        }
        if (ring.timeInMillis <= System.currentTimeMillis()) ring.add(Calendar.DAY_OF_YEAR, 1)
        return ring.timeInMillis
    }

    private fun ringing(reminder: Reminder): PendingIntent = PendingIntent.getBroadcast(
        context,
        0,
        Intent(context, ReminderReceiver::class.java).setAction(reminder.name),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
}

/** Montre un rappel à son heure, et les reprogramme quand le téléphone les a oubliés. */
class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val reminder = Reminder.entries.find { it.name == intent.action }
        if (reminder == null) {
            Reminders(context).scheduleAll()
            return
        }
        when (reminder) {
            Reminder.EVE -> Agenda(context).on(tomorrow())?.let(Notifications(context)::eve)
            Reminder.VERSE -> Agenda(context).verse(Date())?.let(Notifications(context)::verse)
        }
        Reminders(context).schedule(reminder)
    }

    private fun tomorrow(): Date =
        Calendar.getInstance().apply { add(Calendar.DAY_OF_YEAR, 1) }.time
}
