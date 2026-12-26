package com.blockmate.madebyanas.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.blockmate.madebyanas.vpn.VpnState
import java.util.Date

@Composable
fun LogScreen() {
    val log by VpnState.log.collectAsState()
    val context = LocalContext.current
    val format = android.text.format.DateFormat.getTimeFormat(context)
    Column(Modifier.fillMaxSize()) {
        if (log.isEmpty()) {
            Text(
                "Nothing blocked in this session. The log is kept in memory only.",
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(16.dp),
            )
        } else {
            TextButton(onClick = { VpnState.clearLog() }, modifier = Modifier.align(Alignment.End)) {
                Text("Clear log")
            }
            LazyColumn {
                items(log, key = { it.id }) { entry ->
                    ListItem(
                        headlineContent = { Text(entry.domain) },
                        supportingContent = { Text("${entry.reason.label} · ${format.format(Date(entry.time))}") },
                    )
                    HorizontalDivider()
                }
            }
        }
    }
}
