package io.github.mambo001.plants

import android.content.Intent
import android.os.Bundle
import android.os.SystemClock
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

/** After this long away, coming back counts as opening the app again. */
private const val NEW_VISIT_MS = 60_000L

/** What to do when the app is opened. */
sealed interface Request {
    data object Listen : Request
    data class Search(val text: String) : Request
}

class MainActivity : ComponentActivity() {
    private val model: PlantsViewModel by viewModels()

    /** Until it is done. */
    private var request: Request? by mutableStateOf(null)
    private var leftAt: Long? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (savedInstanceState == null) request = intent.request
        setContent {
            PlantsApp(model, request, onRequestDone = { request = null })
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        request = intent.request
    }

    override fun onStart() {
        super.onStart()
        model.refresh()
        val left = leftAt ?: return
        if (request == null && SystemClock.elapsedRealtime() - left > NEW_VISIT_MS) {
            request = Request.Listen
        }
    }

    override fun onStop() {
        super.onStop()
        leftAt = SystemClock.elapsedRealtime()
    }

    private val Intent.request: Request
        get() = getStringExtra("query")?.takeIf { it.isNotBlank() }
            ?.let(Request::Search) ?: Request.Listen
}
