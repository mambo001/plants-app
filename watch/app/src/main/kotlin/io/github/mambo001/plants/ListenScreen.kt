package io.github.mambo001.plants

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.util.Log
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.wear.compose.material3.Icon
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.ScreenScaffold
import androidx.wear.compose.material3.Text
import kotlinx.coroutines.delay

private const val RETRY_DELAY_MS = 600L

/** What ended the listening without any words. */
enum class Silence { NOTHING_SAID, CANNOT_LISTEN }

/**
 * Listens as soon as it is shown, and gives everything it may have heard once
 * the person stops talking. The speech screen of the watch would ask to confirm
 * the words with two more taps.
 */
@Composable
fun ListenScreen(
    names: List<String>,
    onHeard: (List<String>) -> Unit,
    onSilence: (Silence) -> Unit,
    onClose: () -> Unit,
) {
    val context = LocalContext.current
    val haptics = LocalHapticFeedback.current
    var words by remember { mutableStateOf("") }
    var isReady by remember { mutableStateOf(false) }
    var attempt by remember { mutableIntStateOf(0) }
    var isRetrying by remember { mutableStateOf(false) }

    LifecycleResumeEffect(attempt) {
        val recognizer = listen(
            context = context,
            names = names,
            onReady = {
                isReady = true
                haptics.performHapticFeedback(HapticFeedbackType.LongPress)
            },
            onWords = { words = it },
            onHeard = onHeard,
            onError = { error ->
                Log.w("Plants", "Speech error $error")
                when {
                    error == SpeechRecognizer.ERROR_NO_MATCH ||
                        error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT ->
                        onSilence(Silence.NOTHING_SAID)
                    // The assistant that opened the app may still use the microphone.
                    attempt == 0 -> isRetrying = true
                    else -> onSilence(Silence.CANNOT_LISTEN)
                }
            },
        )
        onPauseOrDispose {
            isReady = false
            recognizer.destroy()
        }
    }

    LaunchedEffect(isRetrying) {
        if (isRetrying) {
            delay(RETRY_DELAY_MS)
            attempt++
            isRetrying = false
        }
    }

    ScreenScaffold {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .clickable(onClickLabel = "Stop listening", onClick = onClose)
                .padding(horizontal = 28.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterVertically),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Icon(
                painterResource(R.drawable.ic_mic),
                contentDescription = null,
                modifier = Modifier.size(40.dp),
                tint = if (isReady) MaterialTheme.colorScheme.primary
                else MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Text(
                words.ifEmpty { "Which plant?" },
                style = MaterialTheme.typography.titleLarge,
                textAlign = TextAlign.Center,
            )
            Text(
                if (isReady) "Listening. Tap to close" else "One moment…",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
            )
        }
    }
}

/** Starts listening. Destroy the recognizer to stop. */
private fun listen(
    context: Context,
    names: List<String>,
    onReady: () -> Unit,
    onWords: (String) -> Unit,
    onHeard: (List<String>) -> Unit,
    onError: (Int) -> Unit,
): SpeechRecognizer {
    val recognizer = SpeechRecognizer.createSpeechRecognizer(context)
    recognizer.setRecognitionListener(object : RecognitionListener {
        private fun words(results: Bundle?): List<String> =
            results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                .orEmpty().filter { it.isNotBlank() }

        override fun onReadyForSpeech(params: Bundle?) = onReady()

        override fun onPartialResults(partialResults: Bundle?) {
            words(partialResults).firstOrNull()?.let(onWords)
        }

        override fun onResults(results: Bundle?) {
            val heard = words(results)
            if (heard.isEmpty()) onError(SpeechRecognizer.ERROR_NO_MATCH) else onHeard(heard)
        }

        override fun onError(error: Int) = onError.invoke(error)

        override fun onBeginningOfSpeech() = Unit
        override fun onRmsChanged(rmsdB: Float) = Unit
        override fun onBufferReceived(buffer: ByteArray?) = Unit
        override fun onEndOfSpeech() = Unit
        override fun onEvent(eventType: Int, params: Bundle?) = Unit
    })
    recognizer.startListening(
        speechIntent()
            .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            // Helps with names that are not English. Watches before Android 13 ignore it.
            .putStringArrayListExtra("android.speech.extra.BIASING_STRINGS", ArrayList(names)),
    )
    return recognizer
}

/** Asks for any words, with what else they may have been. */
fun speechIntent(): Intent =
    Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
        .putExtra(
            RecognizerIntent.EXTRA_LANGUAGE_MODEL,
            RecognizerIntent.LANGUAGE_MODEL_FREE_FORM,
        )
        .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5)
