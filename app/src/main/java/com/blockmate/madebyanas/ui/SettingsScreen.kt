package com.blockmate.madebyanas.ui

import android.content.ActivityNotFoundException
import android.content.Intent
import android.provider.Settings as SystemSettings
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TimeInput
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.blockmate.madebyanas.core.PinHasher
import com.blockmate.madebyanas.data.Keys
import com.blockmate.madebyanas.data.Settings
import com.blockmate.madebyanas.data.SettingsRepo
import com.blockmate.madebyanas.theme.Accent
import com.blockmate.madebyanas.theme.ThemeMode
import com.blockmate.madebyanas.theme.contrast
import com.blockmate.madebyanas.theme.rgb
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.Locale

fun clock(minutes: Int): String = String.format(Locale.US, "%02d:%02d", minutes / 60, minutes % 60)

@Composable
private fun chipBorder(selected: Boolean) = FilterChipDefaults.filterChipBorder(
    enabled = true,
    selected = selected,
    borderColor = MaterialTheme.colorScheme.outline,
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SettingsScreen(repo: SettingsRepo, settings: Settings, guard: Guard, message: (String) -> Unit) {
    val scope = rememberCoroutineScope()
    val context = LocalContext.current
    var pickingStart by remember { mutableStateOf<Boolean?>(null) }
    var settingPin by remember { mutableStateOf(false) }

    fun save(change: (androidx.datastore.preferences.core.MutablePreferences) -> Unit) {
        scope.launch { repo.edit(change) }
    }
    fun guarded(change: (androidx.datastore.preferences.core.MutablePreferences) -> Unit) {
        guard.run(settings) { save(change) }
    }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        SectionCard {
            Column(Modifier.padding(16.dp)) {
                Text("Theme", style = MaterialTheme.typography.titleMedium)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    ThemeMode.entries.forEach { mode ->
                        val selected = settings.mode == mode
                        FilterChip(
                            selected = selected,
                            border = chipBorder(selected),
                            onClick = { save { it[Keys.mode] = mode.name } },
                            label = { Text(mode.label) },
                            leadingIcon = if (selected) {
                                { Icon(Icons.Filled.Check, contentDescription = null) }
                            } else null,
                        )
                    }
                }
                Text("Accent color", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 12.dp))
                FlowRow(maxItemsInEachRow = 5, modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Accent.entries.forEach { accent ->
                        val selected = settings.accent == accent
                        Box(
                            Modifier
                                .size(52.dp)
                                .selectable(selected, role = Role.RadioButton) { save { it[Keys.accent] = accent.name } }
                                .semantics { contentDescription = accent.label },
                            contentAlignment = Alignment.Center,
                        ) {
                            Box(
                                Modifier
                                    .size(40.dp)
                                    .background(rgb(accent.seed), CircleShape)
                                    .border(
                                        if (selected) 3.dp else 1.dp,
                                        if (selected) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.outline,
                                        CircleShape,
                                    ),
                                contentAlignment = Alignment.Center,
                            ) {
                                if (selected) {
                                    val white = contrast(0xFFFFFF, accent.seed) >= contrast(0x000000, accent.seed)
                                    Icon(Icons.Filled.Check, null, tint = if (white) Color.White else Color.Black)
                                }
                            }
                        }
                    }
                }
                Text(settings.accent.label, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }

        SectionCard {
            ListItem(
                headlineContent = { Text("PIN lock") },
                supportingContent = {
                    Text(if (settings.pinHash.isEmpty()) "Off. Anyone can turn protection off." else "On")
                },
                trailingContent = {
                    if (settings.pinHash.isEmpty()) {
                        TextButton(onClick = { settingPin = true }) { Text("Set PIN") }
                    } else {
                        TextButton(onClick = { guarded { it.remove(Keys.pinHash) } }) { Text("Remove") }
                    }
                },
                colors = ListItemDefaults.colors(containerColor = Color.Transparent),
            )
            Column(Modifier.padding(start = 16.dp, end = 16.dp, bottom = 16.dp)) {
                Text("Wait before turning off")
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(0 to "None", 30 to "30s", 60 to "1 min", 300 to "5 min").forEach { (seconds, label) ->
                        FilterChip(
                            selected = settings.delaySeconds == seconds,
                            border = chipBorder(settings.delaySeconds == seconds),
                            onClick = {
                                if (seconds > settings.delaySeconds) save { it[Keys.delaySeconds] = seconds }
                                else if (seconds < settings.delaySeconds) guarded { it[Keys.delaySeconds] = seconds }
                            },
                            label = { Text(label) },
                            leadingIcon = if (settings.delaySeconds == seconds) {
                                { Icon(Icons.Filled.Check, contentDescription = null) }
                            } else null,
                        )
                    }
                }
            }
        }

        SectionCard {
            SwitchRow("Schedule", "Block only between two times", settings.scheduleOn) { on ->
                guarded { it[Keys.scheduleOn] = on }
            }
            if (settings.scheduleOn) {
                Column(Modifier.padding(start = 16.dp, end = 16.dp, bottom = 16.dp)) {
                    OutlinedButton(onClick = { pickingStart = true }, modifier = Modifier.fillMaxWidth()) {
                        Text("Start: ${clock(settings.scheduleStart)}")
                    }
                    OutlinedButton(onClick = { pickingStart = false }, modifier = Modifier.fillMaxWidth()) {
                        Text("End: ${clock(settings.scheduleEnd)}")
                    }
                }
            }
        }

        SectionCard {
            SwitchRow("Auto ON at phone start", "Starts protection after a restart", settings.autoStart) { on ->
                if (on) save { it[Keys.autoStart] = true } else guarded { it[Keys.autoStart] = false }
            }
            ListItem(
                headlineContent = { Text("Keep it running") },
                supportingContent = { Text("In VPN settings, set BlockMate to Always-on. Also turn battery optimization off for it.") },
                trailingContent = {
                    TextButton(onClick = {
                        try {
                            context.startActivity(Intent(SystemSettings.ACTION_VPN_SETTINGS))
                        } catch (e: ActivityNotFoundException) {
                            message("Open Settings and search for VPN")
                        }
                    }) { Text("Open") }
                },
                colors = ListItemDefaults.colors(containerColor = Color.Transparent),
            )
        }
    }

    pickingStart?.let { start ->
        TimeDialog(
            title = if (start) "Start time" else "End time",
            minutes = if (start) settings.scheduleStart else settings.scheduleEnd,
            onDismiss = { pickingStart = null },
        ) { value ->
            pickingStart = null
            guarded { it[if (start) Keys.scheduleStart else Keys.scheduleEnd] = value }
        }
    }
    if (settingPin) {
        NewPinDialog(onDismiss = { settingPin = false }) { pin ->
            settingPin = false
            scope.launch {
                val hash = withContext(Dispatchers.Default) { PinHasher.create(pin) }
                repo.edit { it[Keys.pinHash] = hash; it[Keys.pinFailures] = 0 }
                message("PIN saved")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TimeDialog(title: String, minutes: Int, onDismiss: () -> Unit, onSave: (Int) -> Unit) {
    val state = rememberTimePickerState(initialHour = minutes / 60, initialMinute = minutes % 60, is24Hour = true)
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = { TimeInput(state) },
        confirmButton = { TextButton(onClick = { onSave(state.hour * 60 + state.minute) }) { Text("Save") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
    )
}

@Composable
private fun NewPinDialog(onDismiss: () -> Unit, onSave: (String) -> Unit) {
    var first by remember { mutableStateOf("") }
    var second by remember { mutableStateOf("") }
    val valid = PinHasher.isValidPin(first) && first == second

    @Composable
    fun field(value: String, label: String, change: (String) -> Unit) {
        OutlinedTextField(
            value = value,
            onValueChange = { v -> change(v.filter { it in '0'..'9' }.take(8)) },
            label = { Text(label) },
            singleLine = true,
            visualTransformation = PasswordVisualTransformation(),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
            modifier = Modifier.fillMaxWidth(),
        )
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("New PIN") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("4 to 8 digits. If you forget it, clear the app data to reset.")
                field(first, "PIN") { first = it }
                field(second, "Repeat PIN") { second = it }
            }
        },
        confirmButton = { TextButton(enabled = valid, onClick = { onSave(first) }) { Text("Save") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
    )
}
