package io.github.mambo001.plants

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

class MainActivity : ComponentActivity() {
    private val model: PlantsViewModel by viewModels()

    /** A search the app was opened with, until it is shown. */
    private var asked: String? by mutableStateOf(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (savedInstanceState == null) asked = intent.search
        setContent {
            PlantsApp(model, asked, onAskedShown = { asked = null })
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        asked = intent.search
    }

    override fun onStart() {
        super.onStart()
        model.refresh()
    }

    private val Intent.search: String? get() = getStringExtra("query")
}
