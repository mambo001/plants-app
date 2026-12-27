package io.github.mambo001.plants

import java.text.Normalizer

/** What a search found. */
data class Found(
    val crops: List<Crop>,
    /** The crop that has exactly this name, or the only one with these words. */
    val best: Crop?,
)

/**
 * Finds the crop somebody said, by its English, Filipino or other names.
 *
 * Speech is often misheard, so this takes everything it may have been, most
 * likely first. It prefers real names, then a name inside a longer sentence,
 * and last names that only sound alike.
 */
fun findCrops(crops: List<Crop>, heard: List<String>): Found {
    val searches = heard.map(::words).filter { it.isNotEmpty() }

    val known = crops.flatMap(::allNames).flatten().toSet()
    val inSentence = searches.map { search -> search.filter { it in known } }
        .filter { it.isNotEmpty() }

    for (search in searches + inSentence) {
        val found = crops
            .mapNotNull { crop -> score(crop, search)?.let { crop to it } }
            .sortedBy { it.second }
        if (found.isEmpty()) continue
        val hasBest = found.size == 1 ||
            (found[0].second == WHOLE_NAME && found[1].second != WHOLE_NAME)
        return Found(found.map { it.first }, best = if (hasBest) found[0].first else null)
    }

    val similar = searches.firstNotNullOfOrNull { search ->
        findSimilar(crops, search.joinToString("")).ifEmpty { null }
    }
    return Found(similar.orEmpty(), best = null)
}

private const val WHOLE_NAME = -1

private val ACCENTS = Regex("\\p{M}+")
private val NOT_A_WORD = Regex("[^a-z0-9]+")

/** The words of a name without accents, capitals and the ending of a plural. */
private fun words(text: String): List<String> =
    Normalizer.normalize(text.lowercase(), Normalizer.Form.NFD)
        .replace(ACCENTS, "")
        .split(NOT_A_WORD)
        .filter { it.isNotEmpty() }
        .map { word ->
            when {
                word.length > 4 && word.endsWith("oes") -> word.dropLast(2)
                word.length > 3 -> word.removeSuffix("s")
                else -> word
            }
        }

/** The words of the name, of the rest of the title, and of the other names. */
private fun allNames(crop: Crop): List<List<String>> =
    listOf(words(crop.name), words(crop.alias), crop.otherNames.flatMap(::words))

/** How well a crop fits, lowest is best, or null when a word is nowhere. */
private fun score(crop: Crop, search: List<String>): Int? {
    val names = allNames(crop)
    if (names[0] == search || names[1] == search) return WHOLE_NAME
    return search.sumOf { word ->
        val place = names.indexOfFirst { word in it }
        when {
            place >= 0 -> place
            names.flatten().any { it.startsWith(word) } -> names.size
            else -> return null
        }
    }
}

/** Crops with a name that is a few letters off, closest first. */
private fun findSimilar(crops: List<Crop>, search: String): List<Crop> =
    crops.mapNotNull { crop ->
        (listOf(crop.name, crop.alias) + crop.otherNames)
            .flatMap { name -> words(name) + words(name).joinToString("") }
            .filter { it.length > 3 }
            .minOfOrNull { distance(it, search).toDouble() / maxOf(it.length, search.length) }
            ?.takeIf { it <= 0.35 }
            ?.let { crop to it }
    }.sortedBy { it.second }.map { it.first }

/** How many letters to add, remove or replace to get from one word to the other. */
private fun distance(a: String, b: String): Int {
    var row = IntArray(b.length + 1) { it }
    for (i in a.indices) {
        val next = IntArray(b.length + 1)
        next[0] = i + 1
        for (j in b.indices) {
            val replace = row[j] + if (a[i] == b[j]) 0 else 1
            next[j + 1] = minOf(replace, row[j + 1] + 1, next[j] + 1)
        }
        row = next
    }
    return row[b.length]
}
