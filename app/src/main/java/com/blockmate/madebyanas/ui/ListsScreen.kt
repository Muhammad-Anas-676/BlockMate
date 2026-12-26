package com.blockmate.madebyanas.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.blockmate.madebyanas.core.DomainSet
import com.blockmate.madebyanas.data.Keys
import com.blockmate.madebyanas.data.Settings
import com.blockmate.madebyanas.data.SettingsRepo
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ListsScreen(repo: SettingsRepo, settings: Settings, guard: Guard, message: (String) -> Unit) {
    var allow by rememberSaveable { mutableStateOf(false) }
    var input by rememberSaveable { mutableStateOf("") }
    val scope = rememberCoroutineScope()
    val key = if (allow) Keys.allowList else Keys.blockList
    val entries = (if (allow) settings.allowList else settings.blockList).sorted()

    fun add() {
        val domain = DomainSet.normalize(input)
        if (domain == null) {
            message("Enter a website like example.com")
            return
        }
        val target = key
        val save = {
            scope.launch { repo.edit { it[target] = (it[target] ?: emptySet()) + domain } }
            input = ""
        }
        // Allowing a site weakens protection, so it needs the PIN.
        if (allow) guard.run(settings, save) else save()
    }

    fun remove(domain: String) {
        val target = key
        val delete = { scope.launch { repo.edit { it[target] = (it[target] ?: emptySet()) - domain } }; Unit }
        if (allow) delete() else guard.run(settings, delete)
    }

    Column(Modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
            listOf("Blocked", "Allowed").forEachIndexed { index, label ->
                SegmentedButton(
                    selected = allow == (index == 1),
                    onClick = { allow = index == 1 },
                    shape = SegmentedButtonDefaults.itemShape(index, 2),
                ) { Text(label) }
            }
        }
        Row(Modifier.padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(
                value = input,
                onValueChange = { input = it.take(300) },
                label = { Text(if (allow) "Always allow this site" else "Block this site") },
                placeholder = { Text("example.com") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri, imeAction = ImeAction.Done),
                keyboardActions = KeyboardActions(onDone = { add() }),
                modifier = Modifier.weight(1f),
            )
            FilledIconButton(onClick = { add() }, modifier = Modifier.padding(start = 8.dp)) {
                Icon(Icons.Filled.Add, contentDescription = "Add")
            }
        }
        if (entries.isEmpty()) {
            Text(
                if (allow) "No allowed sites. Add one if something is blocked by mistake."
                else "No blocked sites yet. Type a website above and tap +.",
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(vertical = 24.dp),
            )
        } else {
            LazyColumn(contentPadding = PaddingValues(vertical = 8.dp)) {
                items(entries, key = { it }) { domain ->
                    ListItem(
                        headlineContent = { Text(domain) },
                        trailingContent = {
                            IconButton(onClick = { remove(domain) }) {
                                Icon(Icons.Filled.Delete, contentDescription = "Remove $domain")
                            }
                        },
                    )
                    HorizontalDivider()
                }
            }
        }
    }
}
