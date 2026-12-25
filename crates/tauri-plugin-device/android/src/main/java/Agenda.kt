package mg.fihirana.device

import android.content.Context
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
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

data class AgendaVerse(val label: String, val text: String)

/** Célébrations et versets à venir écrits par l’application, lisibles sans la lancer. */
class Agenda(private val context: Context) {
    fun save(days: String, verses: String) {
        write(DAYS, days)
        write(VERSES, verses)
    }

    fun next(today: Date): AgendaDay? = find(DAYS) { it >= written(today) }?.let(::day)

    fun on(date: Date): AgendaDay? = find(DAYS) { it == written(date) }?.let(::day)

    fun verse(date: Date): AgendaVerse? = find(VERSES) { it == written(date) }
        ?.let { AgendaVerse(it.getString("label"), it.getString("text")) }

    private fun day(day: JSONObject) = AgendaDay(
        checkNotNull(iso().parse(day.getString("date"))),
        day.getString("name"),
        strings(day.getJSONArray("readings")),
        strings(day.getJSONArray("hymns")),
    )

    private fun find(name: String, wanted: (String) -> Boolean): JSONObject? = try {
        val entries = JSONArray(File(context.filesDir, name).readText())
        (0 until entries.length()).map(entries::getJSONObject)
            .firstOrNull { wanted(it.getString("date")) }
    } catch (_: IOException) {
        null
    } catch (_: JSONException) {
        null
    }

    private fun write(name: String, json: String) {
        val file = File(context.filesDir, name)
        val staging = File(file.path + ".part")
        staging.writeText(json)
        if (!staging.renameTo(file)) throw IOException("$name non enregistré")
    }

    private fun iso() = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT)

    private fun written(date: Date) = iso().format(date)

    private fun strings(values: JSONArray) = (0 until values.length()).map(values::getString)

    private companion object {
        const val DAYS = "agenda.json"
        const val VERSES = "verses.json"
    }
}
