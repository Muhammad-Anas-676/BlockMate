package com.blockmate.madebyanas.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.GppGood
import androidx.compose.material.icons.filled.GppMaybe
import androidx.compose.material3.Button
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.blockmate.madebyanas.data.Keys
import com.blockmate.madebyanas.data.Settings
import com.blockmate.madebyanas.data.SettingsRepo
import com.blockmate.madebyanas.vpn.Protection
import kotlinx.coroutines.launch

@Composable
fun HomeScreen(
    repo: SettingsRepo,
    settings: Settings,
    protection: Protection,
    guard: Guard,
    onTurnOn: () -> Unit,
    onTurnOff: () -> Unit,
) {
    val scope = rememberCoroutineScope()
    val on = protection == Protection.ON
    val running = on || protection == Protection.STARTING

    fun toggle(key: androidx.datastore.preferences.core.Preferences.Key<Boolean>, value: Boolean) {
        val save = { scope.launch { repo.edit { it[key] = value } }; Unit }
        if (value) save() else guard.run(settings, save)
    }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        SectionCard {
            Column(Modifier.fillMaxWidth().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Icon(
                    if (on) Icons.Filled.GppGood else Icons.Filled.GppMaybe,
                    contentDescription = null,
                    tint = if (on) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(72.dp),
                )
                Text(
                    when (protection) {
                        Protection.ON -> "Protection is ON"
                        Protection.STARTING -> "Starting…"
                        Protection.FAILED -> "Could not start"
                        Protection.OFF -> "Protection is OFF"
                    },
                    style = MaterialTheme.typography.headlineSmall,
                    modifier = Modifier.padding(top = 8.dp),
                )
                if (protection == Protection.FAILED) {
                    Text(
                        "Turn off any other VPN and try again.",
                        color = MaterialTheme.colorScheme.error,
                        textAlign = TextAlign.Center,
                    )
                }
                if (on && settings.scheduleOn) {
                    Text(
                        "Blocks only ${clock(settings.scheduleStart)} to ${clock(settings.scheduleEnd)}",
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                val button = Modifier.padding(top = 16.dp).fillMaxWidth().heightIn(min = 56.dp)
                if (running) FilledTonalButton(onClick = onTurnOff, modifier = button) { Text("Turn OFF") }
                else Button(onClick = onTurnOn, modifier = button) { Text("Turn ON") }
            }
        }
        SectionCard {
            Column(Modifier.padding(16.dp)) {
                Text("${settings.totalBlocked}", style = MaterialTheme.typography.displaySmall)
                Text("lookups blocked in total", color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        SectionCard {
            SwitchRow("My website list", "${settings.blockList.size} sites", settings.blockOwn) { toggle(Keys.blockOwn, it) }
            SwitchRow("Adult content", "Cloudflare family filter", settings.blockAdult) { toggle(Keys.blockAdult, it) }
            SwitchRow("Ads and trackers", "Known ad domains", settings.blockAds) { toggle(Keys.blockAds, it) }
            SwitchRow("Social media", "Facebook, Instagram, TikTok and more", settings.blockSocial) {
                toggle(Keys.blockSocial, it)
            }
        }
    }
}
