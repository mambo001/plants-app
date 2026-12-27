package io.github.mambo001.plants

import android.app.Activity
import android.os.Bundle
import android.util.Log
import android.view.Gravity
import android.widget.ScrollView
import android.widget.TextView
import java.io.IOException
import kotlin.concurrent.thread

/** A first test: shows one plant from the site, to prove the app installs and gets the data. */
class MainActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Round screens cut off the corners, so keep the text away from the edge.
        val side = (resources.displayMetrics.widthPixels * 0.12f).toInt()
        val top = (resources.displayMetrics.heightPixels * 0.18f).toInt()
        val text = TextView(this).apply {
            gravity = Gravity.CENTER
            textSize = 15f
            setPadding(side, top, side, top)
            text = "Loading…"
        }
        setContentView(ScrollView(this).apply {
            isFillViewport = true
            addView(text)
        })

        thread {
            val message = try {
                describe(loadPlants(filesDir))
            } catch (error: IOException) {
                Log.w("Plants", "No plant list", error)
                "Could not get the plants. Check the connection and open the app again."
            }
            runOnUiThread { text.text = message }
        }
    }

    private fun describe(list: PlantList): String {
        val plant = list.find("Carrot") ?: return "Carrot is not in the list."
        val origin = if (list.isFresh) "from the site" else "saved copy"
        return """
            ${plant.title}
            Plant: ${plant.planting}
            Harvest: ${plant.daysToHarvest} days
            Space: ${plant.spacing}

            ${list.plants.size} plants, $origin
        """.trimIndent()
    }
}
