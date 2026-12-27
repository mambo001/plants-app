package io.github.mambo001.plants

import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

private const val PLANTS_URL = "https://mambo001.github.io/plants-app/plants.json"
private const val TIMEOUT_MS = 15_000

/**
 * The plant list, kept in [folder] so that it also works offline. The functions
 * block, so do not call them on the main thread.
 */
class PlantStore(folder: File) {
    private val copy = File(folder, "plants.json")
    private val unfinished = File(folder, "plants.json.new")
    /** Names the version of the copy, so that the site only sends a newer one. */
    private val version = File(folder, "plants.version")

    /** The copy on the watch, or null when there is none that can be read. */
    fun saved(): List<Crop>? =
        try {
            if (copy.exists()) readCrops(copy.readText()) else null
        } catch (_: IOException) {
            version.delete() // so that the next refresh gets the whole list
            null
        }

    /** Gets the list from the site. Null when the copy already is the newest. */
    fun refresh(): List<Crop>? {
        val connection = URL(PLANTS_URL).openConnection() as HttpURLConnection
        connection.connectTimeout = TIMEOUT_MS
        connection.readTimeout = TIMEOUT_MS
        if (copy.exists() && version.exists()) {
            connection.setRequestProperty("If-None-Match", version.readText())
        }
        try {
            when (val status = connection.responseCode) {
                HttpURLConnection.HTTP_NOT_MODIFIED -> return null
                HttpURLConnection.HTTP_OK -> Unit
                else -> throw IOException("The site answered $status")
            }
            val json = connection.inputStream.bufferedReader().use { it.readText() }
            val crops = readCrops(json) // before saving, so a bad list never replaces a good one

            version.delete()
            unfinished.writeText(json)
            if (!unfinished.renameTo(copy)) throw IOException("Could not save the plant list")
            connection.getHeaderField("ETag")?.let(version::writeText)
            return crops
        } finally {
            connection.disconnect()
        }
    }
}
