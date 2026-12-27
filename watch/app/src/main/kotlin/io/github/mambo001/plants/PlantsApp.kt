package io.github.mambo001.plants

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.speech.RecognizerIntent
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.wear.compose.material3.AppScaffold
import androidx.wear.compose.material3.ColorScheme
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.navigation.SwipeDismissableNavHost
import androidx.wear.compose.navigation.composable
import androidx.wear.compose.navigation.rememberSwipeDismissableNavController

/** The greens of the site, on the black of a watch. */
private val colors = ColorScheme(
    primary = Color(0xFFA7C957),
    onPrimary = Color(0xFF1D2B21),
    primaryContainer = Color(0xFF386641),
    onPrimaryContainer = Color(0xFFFFFFFF),
    surfaceContainer = Color(0xFF1F2A21),
    onSurface = Color(0xFFF6F8F2),
    onSurfaceVariant = Color(0xFFC9D3C4),
)

@Composable
fun PlantsApp(model: PlantsViewModel, asked: String?, onAskedShown: () -> Unit) {
    MaterialTheme(colorScheme = colors) {
        AppScaffold {
            val crops = model.crops
            if (crops == null) {
                WaitingScreen(isOffline = model.isOffline, onRetry = model::refresh)
            } else {
                PlantScreens(crops, model, asked, onAskedShown)
            }
        }
    }
}

@Composable
private fun PlantScreens(
    crops: List<Crop>,
    model: PlantsViewModel,
    asked: String?,
    onAskedShown: () -> Unit,
) {
    val navigation = rememberSwipeDismissableNavController()
    val open = { crop: Crop -> navigation.navigate("plant/${Uri.encode(crop.title)}") }

    // Shows the plant that was said, or a list when it could be several.
    val search = { heard: List<String> ->
        val found = findCrops(crops, heard)
        navigation.popBackStack("home", inclusive = false)
        if (found.best != null) {
            open(found.best)
        } else {
            navigation.navigate("found/${Uri.encode(heard.first())}")
        }
    }
    val listen = rememberListener(search)

    LaunchedEffect(asked) {
        if (!asked.isNullOrBlank()) search(listOf(asked))
        onAskedShown()
    }

    SwipeDismissableNavHost(navigation, startDestination = "home") {
        composable("home") {
            HomeScreen(
                crops = crops,
                today = model.today,
                isOffline = model.isOffline,
                onListen = listen,
                onOpen = open,
                onAll = { navigation.navigate("all") },
            )
        }
        composable("all") {
            CropListScreen("All plants", crops.sortedBy { it.title }, open)
        }
        composable("found/{text}") { entry ->
            val text = entry.arguments?.getString("text").orEmpty()
            FoundScreen(
                text = text,
                crops = findCrops(crops, listOf(text)).crops,
                onListen = listen,
                onOpen = open,
                onAll = { navigation.navigate("all") },
            )
        }
        composable("plant/{title}") { entry ->
            val title = entry.arguments?.getString("title")
            // A renamed plant keeps its old title in its other names.
            val crop = crops.find { it.title == title }
                ?: crops.find { title in it.otherNames }
            if (crop != null) PlantScreen(crop, model.today)
        }
    }
}

/** Opens the speech input of the watch, and gives everything it may have heard. */
@Composable
private fun rememberListener(onHeard: (List<String>) -> Unit): () -> Unit {
    val context = LocalContext.current
    val launcher = rememberLauncherForActivityResult(
        ActivityResultContracts.StartActivityForResult(),
    ) { result ->
        val heard = result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
        if (result.resultCode == Activity.RESULT_OK && !heard.isNullOrEmpty()) onHeard(heard)
    }
    return {
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(
                RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                RecognizerIntent.LANGUAGE_MODEL_FREE_FORM,
            )
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5)
            .putExtra(RecognizerIntent.EXTRA_PROMPT, "Say a plant")
        try {
            launcher.launch(intent)
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(context, "No speech input on this watch", Toast.LENGTH_SHORT).show()
        }
    }
}
