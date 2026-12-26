package com.blockmate.madebyanas.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import com.blockmate.madebyanas.core.PinHasher
import com.blockmate.madebyanas.data.Keys
import com.blockmate.madebyanas.data.Settings
import com.blockmate.madebyanas.data.SettingsRepo
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/** Every action that weakens protection goes through here: PIN first (if set), then the delay (if set). */
class Guard {
    var pending by mutableStateOf<(() -> Unit)?>(null)
        private set

    fun run(settings: Settings, action: () -> Unit) {
        if (settings.pinHash.isEmpty() && settings.delaySeconds == 0) action() else pending = action
    }

    fun close() {
        pending = null
    }
}

@Composable
fun GuardDialog(guard: Guard, repo: SettingsRepo, settings: Settings) {
    val action = guard.pending ?: return
    var unlocked by remember(action) { mutableStateOf(settings.pinHash.isEmpty()) }
    var pin by remember(action) { mutableStateOf("") }
    var error by remember(action) { mutableStateOf("") }
    var checking by remember(action) { mutableStateOf(false) }
    var left by remember(action) { mutableIntStateOf(settings.delaySeconds) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(action, unlocked) {
        if (!unlocked) return@LaunchedEffect
        while (left > 0) {
            delay(1_000)
            left--
        }
    }

    fun check() {
        val wait = (settings.pinLockedUntil - System.currentTimeMillis()) / 1000
        if (wait > 0) {
            // A clock set backwards must not lock the PIN for longer than the normal wait.
            if (wait <= 60) {
                error = "Too many tries. Wait ${wait}s"
                return
            }
        }
        checking = true
        scope.launch {
            val ok = withContext(Dispatchers.Default) { PinHasher.verify(pin, settings.pinHash) }
            checking = false
            pin = ""
            if (ok) {
                repo.edit { it[Keys.pinFailures] = 0 }
                unlocked = true
            } else {
                error = "Wrong PIN"
                repo.edit {
                    val failures = (it[Keys.pinFailures] ?: 0) + 1
                    it[Keys.pinFailures] = failures
                    if (failures % 5 == 0) it[Keys.pinLockedUntil] = System.currentTimeMillis() + 30_000
                }
            }
        }
    }

    AlertDialog(
        onDismissRequest = { guard.close() },
        title = { Text(if (unlocked) "Please confirm" else "Enter PIN") },
        text = {
            Column {
                if (!unlocked) {
                    OutlinedTextField(
                        value = pin,
                        onValueChange = { v -> pin = v.filter { it in '0'..'9' }.take(8); error = "" },
                        label = { Text("PIN") },
                        singleLine = true,
                        isError = error.isNotEmpty(),
                        supportingText = { if (error.isNotEmpty()) Text(error) },
                        visualTransformation = PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                        modifier = Modifier.fillMaxWidth(),
                    )
                } else if (left > 0) {
                    Text("Wait ${left}s before this change. You can still cancel.")
                } else {
                    Text("This will make protection weaker. Continue?")
                }
            }
        },
        confirmButton = {
            TextButton(
                enabled = if (unlocked) left == 0 else pin.length >= 4 && !checking,
                onClick = {
                    if (unlocked) {
                        guard.close()
                        action()
                    } else check()
                },
            ) { Text(if (unlocked) "Continue" else if (checking) "Checking…" else "Unlock") }
        },
        dismissButton = { TextButton(onClick = { guard.close() }) { Text("Cancel") } },
    )
}
