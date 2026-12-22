package mg.fihirana.device

import android.content.Context
import org.json.JSONArray
import org.json.JSONException
import java.io.File
import java.io.IOException
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class AgendaDay(
    val date: Date,
    val name: String,
    val readings: List<String>,
    val hymns: List<String>,
)

/** Célébrations à venir écrites par l’application, lisibles sans la lancer. */
class Agenda(context: Context) {
    private val file = File(context.filesDir, "agenda.json")

    fun save(days: String) {
        val staging = File(file.path + ".part")
        staging.writeText(days)
        if (!staging.renameTo(file)) throw IOException("agenda non enregistré")
    }

    fun next(today: Date): AgendaDay? = try {
        val iso = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT)
        val from = iso.format(today)
        val days = JSONArray(file.readText())
        (0 until days.length()).map(days::getJSONObject)
            .firstOrNull { it.getString("date") >= from }
            ?.let { day ->
                iso.parse(day.getString("date"))?.let { date ->
                    AgendaDay(
                        date,
                        day.getString("name"),
                        strings(day.getJSONArray("readings")),
                        strings(day.getJSONArray("hymns")),
                    )
                }
            }
    } catch (_: IOException) {
        null
    } catch (_: JSONException) {
        null
    }

    private fun strings(values: JSONArray) = (0 until values.length()).map(values::getString)
}
