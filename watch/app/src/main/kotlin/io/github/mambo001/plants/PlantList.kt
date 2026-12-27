package io.github.mambo001.plants

import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import org.json.JSONArray
import org.json.JSONException

private const val PLANTS_URL = "https://mambo001.github.io/plants-app/plants.json"
private const val TIMEOUT_MS = 15_000

data class Plant(
    val title: String,
    val planting: String,
    val daysToHarvest: String,
    val spacing: String,
)

/** The plants, and whether they came from the site just now or from the watch. */
class PlantList(val plants: List<Plant>, val isFresh: Boolean) {
    fun find(name: String): Plant? =
        plants.find { it.title.contains(name, ignoreCase = true) }
}

/**
 * Reads the plant list from the site and keeps a copy in [folder] for when the
 * watch is offline. Throws an [IOException] when there is neither. Blocks, so
 * do not call it on the main thread.
 */
fun loadPlants(folder: File): PlantList {
    val copy = File(folder, "plants.json")
    try {
        val text = download()
        val plants = parse(text) // before saving, so a bad answer never replaces a good copy
        val unfinished = File(folder, "plants.json.new")
        unfinished.writeText(text)
        if (!unfinished.renameTo(copy)) throw IOException("Could not save the plant list")
        return PlantList(plants, isFresh = true)
    } catch (error: IOException) {
        if (!copy.exists()) throw error
        return PlantList(parse(copy.readText()), isFresh = false)
    }
}

private fun download(): String {
    val connection = URL(PLANTS_URL).openConnection() as HttpURLConnection
    connection.connectTimeout = TIMEOUT_MS
    connection.readTimeout = TIMEOUT_MS
    try {
        if (connection.responseCode != HttpURLConnection.HTTP_OK) {
            throw IOException("The site answered ${connection.responseCode}")
        }
        return connection.inputStream.bufferedReader().use { it.readText() }
    } finally {
        connection.disconnect()
    }
}

private fun parse(text: String): List<Plant> =
    try {
        val rows = JSONArray(text)
        List(rows.length()) { index ->
            val row = rows.getJSONObject(index)
            Plant(
                title = row.getString("title"),
                planting = row.getString("planting"),
                daysToHarvest = row.getString("daysToHarvest"),
                spacing = row.getString("spacing"),
            )
        }
    } catch (error: JSONException) {
        throw IOException("The plant list could not be read", error)
    }
