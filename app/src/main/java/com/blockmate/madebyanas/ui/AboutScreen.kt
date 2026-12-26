package com.blockmate.madebyanas.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.blockmate.madebyanas.BuildConfig

@Composable
fun AboutScreen() {
    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text("BlockMate ${BuildConfig.VERSION_NAME}", style = MaterialTheme.typography.titleLarge)
        SignatureCard()
        SectionCard {
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Privacy", style = MaterialTheme.typography.titleMedium)
                Text("Website lookups that are not blocked are sent encrypted to Cloudflare DNS. The app has no accounts, analytics or server of its own.")
                Text("Limits", style = MaterialTheme.typography.titleMedium)
                Text("Blocks whole websites, not single videos or posts. Apps or browsers with their own secure DNS can skip it.")
            }
        }
        Text(
            "Ad list: StevenBlack hosts (MIT). Font: Dancing Script (OFL).",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}
