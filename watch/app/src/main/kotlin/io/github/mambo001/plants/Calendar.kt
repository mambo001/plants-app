package io.github.mambo001.plants

import java.time.LocalDate
import java.time.Month
import java.time.temporal.ChronoUnit
import kotlin.math.abs
import kotlin.math.roundToInt

/** From this many days on, a date needs its year. */
private const val ALMOST_A_YEAR = 330

/** Months the crop can still be sown, this one included: 0 to 12. */
fun Crop.monthsLeft(month: Month): Int =
    (0 until 12).firstOrNull { month.plus(it.toLong()) !in openMonths } ?: 12

/** The crops that can be sown in a month by how many months are left, soonest first. */
fun groupByClosing(crops: List<Crop>, month: Month): Map<Int, List<Crop>> =
    crops.filter { month in it.openMonths }
        .sortedWith(compareBy({ it.days.first }, { it.days.last }, { it.title }))
        .groupBy { it.monthsLeft(month) }
        .toSortedMap()

/** "15 Feb", with the year when that is far away, and spaces that do not break. */
fun shortDate(date: LocalDate, today: LocalDate): String {
    val isFar = abs(ChronoUnit.DAYS.between(today, date)) > ALMOST_A_YEAR
    val text = "${date.dayOfMonth} ${date.month.short}" + if (isFar) " ${date.year}" else ""
    return text.replace(' ', '\u00a0')
}

/** When to sow a crop and when to pick it. */
data class Plan(
    /** "Sow today" or "Sow from 1 Jun" */
    val sow: String,
    /** The first harvest: "15 Feb" or "after 3 to 5 years" */
    val start: String,
    /** "15 Feb to 22 Mar" or "after 3 to 5 years" */
    val harvest: String,
)

fun planCrop(crop: Crop, today: LocalDate): Plan {
    val wait = (0L until 12L).first { today.month.plus(it) in crop.openMonths }
    val sow = if (wait == 0L) today else today.withDayOfMonth(1).plusMonths(wait)
    val sowText = if (wait == 0L) "Sow today" else "Sow from ${shortDate(sow, today)}"

    // Slow crops are given in years, a date would look too exact.
    if (crop.days.first >= ALMOST_A_YEAR) {
        val years = "after ${yearsText(crop.days)}"
        return Plan(sowText, start = years, harvest = years)
    }
    val from = shortDate(sow.plusDays(crop.days.first.toLong()), today)
    val to = shortDate(sow.plusDays(crop.days.last.toLong()), today)
    return Plan(sowText, start = from, harvest = if (from == to) from else "$from to $to")
}

private fun yearsText(days: IntRange): String {
    val min = (days.first / 365.0).roundToInt()
    val max = (days.last / 365.0).roundToInt()
    return when {
        min != max -> "$min to $max years"
        min == 1 -> "1 year"
        else -> "$min years"
    }
}
