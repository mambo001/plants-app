package io.github.mambo001.plants

import android.app.Application
import android.util.Log
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import java.io.IOException
import java.time.LocalDate
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class PlantsViewModel(app: Application) : AndroidViewModel(app) {
    private val store = PlantStore(app.filesDir)
    private var refreshing: Job? = null

    /** Null until there is a list to show. */
    var crops: List<Crop>? by mutableStateOf(null)
        private set

    /** The site could not be reached, so the list may be older. */
    var isOffline by mutableStateOf(false)
        private set

    var today: LocalDate by mutableStateOf(LocalDate.now())
        private set

    /** Shows the copy on the watch at once, then looks for a newer list. */
    fun refresh() {
        today = LocalDate.now()
        if (refreshing?.isActive == true) return
        refreshing = viewModelScope.launch {
            if (crops == null) {
                isOffline = false
                crops = withContext(Dispatchers.IO) { store.saved() }
            }
            try {
                withContext(Dispatchers.IO) { store.refresh() }?.let { crops = it }
                isOffline = false
            } catch (error: IOException) {
                Log.w("Plants", "Could not refresh the plant list", error)
                isOffline = true
            }
        }
    }
}
