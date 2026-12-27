package io.github.mambo001.plants

import java.io.IOException
import java.time.Month
import java.time.format.TextStyle
import java.util.Locale
import org.json.JSONArray
import org.json.JSONException

/** A plant of the guide. Reads the cells the same way as `src/app/crops.ts`. */
data class Crop(
    val title: String,
    val otherNames: List<String>,
    val planting: String,
    val daysToHarvest: String,
    val spacing: String,
    val sun: String,
    val water: String,
    val notes: String,
) {
    private val parts = TITLE.matchEntire(title)?.groupValues

    /** The first part of the title, such as "Bitter Gourd". */
    val name = parts?.get(1) ?: title

    /** The rest of the title, such as "Ampalaya", or empty. */
    val alias = parts?.get(2) ?: ""

    /** The months it can be sown in. */
    val openMonths: Set<Month> = readMonths(planting)

    /** Days from sowing to harvest, quickest and slowest. */
    val days: IntRange = readDays(daysToHarvest)

    private companion object {
        /** "Bitter Gourd / Ampalaya" or "Arugula (Rocket)" */
        val TITLE = Regex("""(.+?)(?: / | \()(.+?)\)?""")
    }
}

/** "Jan" */
val Month.short: String get() = getDisplayName(TextStyle.SHORT, Locale.ENGLISH).take(3)

/** "January" */
val Month.full: String get() = getDisplayName(TextStyle.FULL, Locale.ENGLISH)

/** Reads "Any month", "Nov–Feb" or "Oct–Feb, May–Sep". */
private fun readMonths(planting: String): Set<Month> {
    if (planting == "Any month") return Month.entries.toSet()
    return planting.split(", ").flatMap { range ->
        val ends = range.split("–").map { name -> Month.entries.first { it.short == name } }
        val length = (ends.last().value - ends.first().value + 12) % 12
        (0..length).map { ends.first().plus(it.toLong()) }
    }.toSet()
}

/** Reads "60", "55–65" or "120–180+". */
private fun readDays(daysToHarvest: String): IntRange {
    val (min, max) = Regex("""^(\d+)(?:–(\d+))?""").find(daysToHarvest)!!.destructured
    return min.toInt()..(max.ifEmpty { min }).toInt()
}

/** Reads `plants.json`. Throws an [IOException] when it is not a plant list. */
fun readCrops(json: String): List<Crop> =
    try {
        val rows = JSONArray(json)
        List(rows.length()) { index ->
            val row = rows.getJSONObject(index)
            val otherNames = row.optJSONArray("otherNames") ?: JSONArray()
            Crop(
                title = row.getString("title"),
                otherNames = List(otherNames.length(), otherNames::getString),
                planting = row.getString("planting"),
                daysToHarvest = row.getString("daysToHarvest"),
                spacing = row.getString("spacing"),
                sun = row.getString("sun"),
                water = row.getString("water"),
                notes = row.getString("notes"),
            )
        }.ifEmpty { throw IOException("The plant list is empty") }
    } catch (error: JSONException) {
        throw IOException("The plant list could not be read", error)
    } catch (error: RuntimeException) {
        throw IOException("The plant list has a value the app does not know", error)
    }
