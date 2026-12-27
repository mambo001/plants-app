package io.github.mambo001.plants

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.wear.compose.foundation.lazy.TransformingLazyColumn
import androidx.wear.compose.foundation.lazy.TransformingLazyColumnScope
import androidx.wear.compose.foundation.lazy.items
import androidx.wear.compose.foundation.lazy.rememberTransformingLazyColumnState
import androidx.wear.compose.material3.Button
import androidx.wear.compose.material3.ButtonDefaults
import androidx.wear.compose.material3.FilledTonalButton
import androidx.wear.compose.material3.Icon
import androidx.wear.compose.material3.ListHeader
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.ScreenScaffold
import androidx.wear.compose.material3.SurfaceTransformation
import androidx.wear.compose.material3.Text
import androidx.wear.compose.material3.lazy.TransformationSpec
import androidx.wear.compose.material3.lazy.rememberTransformationSpec
import androidx.wear.compose.material3.lazy.transformedHeight
import java.time.LocalDate

/** What can be sown this month, the crops that close first on top. */
@Composable
fun HomeScreen(
    crops: List<Crop>,
    today: LocalDate,
    isOffline: Boolean,
    onListen: () -> Unit,
    onOpen: (Crop) -> Unit,
    onAll: () -> Unit,
) {
    val groups = groupByClosing(crops, today.month)
    ScrollingScreen { spec ->
        header("Sow in ${today.month.full}", spec)
        listenButton(onListen, spec)
        for ((left, group) in groups) {
            header(
                when (left) {
                    1 -> "Last month"
                    12 -> "Any month"
                    else -> "Until ${today.month.plus(left - 1L).full}"
                },
                spec,
            )
            cropButtons(group, onOpen, spec) { "Harvest ${planCrop(it, today).start}" }
        }
        allButton(onAll, spec)
        if (isOffline) note("Offline. Showing the list saved on this watch.")
    }
}

@Composable
fun CropListScreen(title: String, crops: List<Crop>, onOpen: (Crop) -> Unit) {
    ScrollingScreen { spec ->
        header(title, spec)
        cropButtons(crops, onOpen, spec) { it.alias }
    }
}

/** What a search found when it is not clear which plant was meant. */
@Composable
fun FoundScreen(
    text: String,
    crops: List<Crop>,
    onListen: () -> Unit,
    onOpen: (Crop) -> Unit,
    onAll: () -> Unit,
) {
    ScrollingScreen { spec ->
        header(if (crops.isEmpty()) "No plant found" else "Which one?", spec)
        note("Heard “$text”")
        cropButtons(crops, onOpen, spec) { it.alias }
        listenButton(onListen, spec)
        allButton(onAll, spec)
    }
}

@Composable
fun PlantScreen(crop: Crop, today: LocalDate) {
    val plan = planCrop(crop, today)
    ScrollingScreen {
        item {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                CenteredText(crop.name, MaterialTheme.typography.titleLarge)
                if (crop.alias.isNotEmpty()) {
                    CenteredText(
                        crop.alias,
                        MaterialTheme.typography.bodyMedium,
                        MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
        fact(plan.sow, "Harvest ${plan.harvest}")
        fact("Planting", crop.planting)
        fact("Days to harvest", crop.daysToHarvest)
        fact("Spacing", crop.spacing)
        fact("Sun", crop.sun)
        fact("Water", crop.water)
        fact("Notes", crop.notes)
    }
}

/** Before there is any list: loading, or nothing saved and no connection. */
@Composable
fun WaitingScreen(isOffline: Boolean, onRetry: () -> Unit) {
    ScreenScaffold {
        Column(
            modifier = Modifier.fillMaxSize().padding(horizontal = 28.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterVertically),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            if (isOffline) {
                CenteredText("Could not get the plants. Check the connection.")
                Button(onClick = onRetry, label = { Text("Try again") })
            } else {
                CenteredText("Getting the plants…")
            }
        }
    }
}

/** A list that scrolls with the crown and keeps its items inside a round screen. */
@Composable
private fun ScrollingScreen(content: TransformingLazyColumnScope.(TransformationSpec) -> Unit) {
    val state = rememberTransformingLazyColumnState()
    val spec = rememberTransformationSpec()
    val screen = LocalConfiguration.current
    ScreenScaffold(
        scrollState = state,
        contentPadding = PaddingValues(
            horizontal = (screen.screenWidthDp * 0.055f).dp,
            vertical = (screen.screenHeightDp * 0.16f).dp,
        ),
    ) { padding ->
        TransformingLazyColumn(
            state = state,
            contentPadding = padding,
            modifier = Modifier.fillMaxSize(),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            content(spec)
        }
    }
}

private fun TransformingLazyColumnScope.header(text: String, spec: TransformationSpec) = item {
    ListHeader(
        modifier = Modifier.fillMaxWidth().transformedHeight(this, spec),
        transformation = SurfaceTransformation(spec),
    ) {
        Text(text, textAlign = TextAlign.Center)
    }
}

private fun TransformingLazyColumnScope.cropButtons(
    crops: List<Crop>,
    onOpen: (Crop) -> Unit,
    spec: TransformationSpec,
    detail: (Crop) -> String,
) = items(crops) { crop ->
    val text = detail(crop)
    FilledTonalButton(
        onClick = { onOpen(crop) },
        modifier = Modifier.fillMaxWidth().transformedHeight(this, spec),
        transformation = SurfaceTransformation(spec),
        label = { Text(crop.name) },
        secondaryLabel = if (text.isEmpty()) null else ({ Text(text) }),
    )
}

private fun TransformingLazyColumnScope.listenButton(
    onClick: () -> Unit,
    spec: TransformationSpec,
) = item {
    Button(
        onClick = onClick,
        modifier = Modifier.fillMaxWidth().transformedHeight(this, spec),
        transformation = SurfaceTransformation(spec),
        icon = {
            Icon(
                painterResource(R.drawable.ic_mic),
                contentDescription = null,
            )
        },
        label = { Text("Say a plant") },
    )
}

private fun TransformingLazyColumnScope.allButton(
    onClick: () -> Unit,
    spec: TransformationSpec,
) = item {
    Button(
        onClick = onClick,
        modifier = Modifier.fillMaxWidth().transformedHeight(this, spec),
        transformation = SurfaceTransformation(spec),
        colors = ButtonDefaults.outlinedButtonColors(),
        border = ButtonDefaults.outlinedButtonBorder(enabled = true),
        label = { Text("All plants") },
    )
}

private fun TransformingLazyColumnScope.note(text: String) = item {
    CenteredText(
        text,
        MaterialTheme.typography.bodySmall,
        MaterialTheme.colorScheme.onSurfaceVariant,
    )
}

private fun TransformingLazyColumnScope.fact(label: String, value: String) = item {
    Column(
        modifier = Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 2.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        CenteredText(
            label,
            MaterialTheme.typography.labelMedium,
            MaterialTheme.colorScheme.primary,
        )
        CenteredText(value)
    }
}

@Composable
private fun CenteredText(
    text: String,
    style: TextStyle = MaterialTheme.typography.bodyLarge,
    color: Color = MaterialTheme.colorScheme.onSurface,
) = Text(text, style = style, color = color, textAlign = TextAlign.Center)
