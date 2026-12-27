package io.github.mambo001.plants

import android.Manifest
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.pm.PackageManager
import android.net.Uri
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.wear.compose.material3.AppScaffold
import androidx.wear.compose.material3.ColorScheme
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.navigation.SwipeDismissableNavHost
import androidx.wear.compose.navigation.composable
import androidx.wear.compose.navigation.rememberSwipeDismissableNavController

private const val LISTEN = "listen/{isAuto}"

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
fun PlantsApp(model: PlantsViewModel, request: Request?, onRequestDone: () -> Unit) {
    MaterialTheme(colorScheme = colors) {
        AppScaffold {
            val crops = model.crops
            if (crops == null) {
                WaitingScreen(isOffline = model.isOffline, onRetry = model::refresh)
            } else {
                PlantScreens(crops, model, request, onRequestDone)
            }
        }
    }
}

@Composable
private fun PlantScreens(
    crops: List<Crop>,
    model: PlantsViewModel,
    request: Request?,
    onRequestDone: () -> Unit,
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
            navigation.navigate("found/${Uri.encode(heard.joinToString("\n"))}")
        }
    }
    val openSpeechScreen = rememberSpeechScreen(search)
    val startListening = rememberListener(
        onListen = { isAuto -> navigation.navigate("listen/$isAuto") { launchSingleTop = true } },
        onUnavailable = openSpeechScreen,
    )
    val listen = { startListening(false) }

    LaunchedEffect(request) {
        when (request) {
            is Request.Search -> search(listOf(request.text))
            Request.Listen -> startListening(true)
            null -> return@LaunchedEffect
        }
        onRequestDone()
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
        composable(LISTEN) { entry ->
            val isAuto = entry.arguments?.getString("isAuto") == "true"
            val close = { navigation.popBackStack(LISTEN, inclusive = true) }
            ListenScreen(
                names = crops.flatMap { listOf(it.name, it.alias) }.filter { it.isNotEmpty() },
                onHeard = search,
                onSilence = { silence ->
                    close()
                    if (silence == Silence.CANNOT_LISTEN && !isAuto) openSpeechScreen()
                },
                onClose = { close() },
            )
        }
        composable("all") {
            CropListScreen("All plants", crops.sortedBy { it.title }, open)
        }
        composable("found/{text}") { entry ->
            val heard = entry.arguments?.getString("text").orEmpty().split("\n")
            FoundScreen(
                text = heard.first(),
                crops = findCrops(crops, heard).crops,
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

/**
 * Gives a function that starts listening. It takes whether the app listens by
 * itself, because then nothing else should open when it is not possible.
 */
@Composable
private fun rememberListener(
    onListen: (isAuto: Boolean) -> Unit,
    onUnavailable: () -> Unit,
): (Boolean) -> Unit {
    val context = LocalContext.current
    var isAuto by rememberSaveable { mutableStateOf(false) }
    val permission = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { isAllowed ->
        if (isAllowed) onListen(isAuto) else if (!isAuto) onUnavailable()
    }
    return { auto ->
        isAuto = auto
        when {
            !SpeechRecognizer.isRecognitionAvailable(context) -> if (!auto) onUnavailable()
            context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) ==
                PackageManager.PERMISSION_GRANTED -> onListen(auto)
            else -> permission.launch(Manifest.permission.RECORD_AUDIO)
        }
    }
}

/** Opens the speech screen of the watch, for when the app cannot listen itself. */
@Composable
private fun rememberSpeechScreen(onHeard: (List<String>) -> Unit): () -> Unit {
    val context = LocalContext.current
    val launcher = rememberLauncherForActivityResult(
        ActivityResultContracts.StartActivityForResult(),
    ) { result ->
        val heard = result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
        if (result.resultCode == Activity.RESULT_OK && !heard.isNullOrEmpty()) onHeard(heard)
    }
    return {
        try {
            launcher.launch(speechIntent().putExtra(RecognizerIntent.EXTRA_PROMPT, "Say a plant"))
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(context, "No speech input on this watch", Toast.LENGTH_SHORT).show()
        }
    }
}
