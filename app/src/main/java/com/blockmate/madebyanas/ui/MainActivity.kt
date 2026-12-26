package com.blockmate.madebyanas.ui

import android.Manifest
import android.app.Activity
import android.content.ActivityNotFoundException
import android.net.VpnService
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.List
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import com.blockmate.madebyanas.data.Settings
import com.blockmate.madebyanas.data.SettingsRepo
import com.blockmate.madebyanas.theme.AppTheme
import com.blockmate.madebyanas.vpn.BlockVpnService
import com.blockmate.madebyanas.vpn.VpnState
import kotlinx.coroutines.launch

private enum class Tab(val label: String, val icon: ImageVector) {
    HOME("Home", Icons.Filled.Shield),
    LISTS("Lists", Icons.AutoMirrored.Filled.List),
    LOG("Log", Icons.Filled.History),
    SETTINGS("Settings", Icons.Filled.Settings),
    ABOUT("About", Icons.Filled.Info),
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val repo = SettingsRepo(this)
        setContent {
            val settings by repo.settings.collectAsState(initial = null)
            settings?.let { s ->
                AppTheme(this, s.mode, s.accent) { App(repo, s) }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun App(repo: SettingsRepo, settings: Settings) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val snackbar = remember { SnackbarHostState() }
    var tab by rememberSaveable { mutableStateOf(Tab.HOME) }
    val protection by VpnState.protection.collectAsState()
    val guard = remember { Guard() }

    fun message(text: String) {
        scope.launch { snackbar.showSnackbar(text) }
    }

    val consent = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        if (it.resultCode == Activity.RESULT_OK) BlockVpnService.start(context)
        else message("VPN permission is needed to block sites")
    }
    fun connect() {
        try {
            val intent = VpnService.prepare(context)
            if (intent == null) BlockVpnService.start(context) else consent.launch(intent)
        } catch (e: ActivityNotFoundException) {
            message("This phone cannot show the VPN permission screen")
        }
    }
    // The notification permission is optional: protection starts either way.
    val notifications = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { connect() }
    fun turnOn() {
        if (Build.VERSION.SDK_INT >= 33) notifications.launch(Manifest.permission.POST_NOTIFICATIONS) else connect()
    }

    BackHandler(enabled = tab != Tab.HOME) { tab = Tab.HOME }

    Scaffold(
        topBar = { TopAppBar(title = { Text(if (tab == Tab.HOME) "BlockMate" else tab.label) }) },
        bottomBar = {
            NavigationBar {
                Tab.entries.forEach { item ->
                    NavigationBarItem(
                        selected = tab == item,
                        onClick = { tab = item },
                        icon = { Icon(item.icon, contentDescription = null) },
                        label = { Text(item.label, maxLines = 1) },
                    )
                }
            }
        },
        snackbarHost = { SnackbarHost(snackbar) },
    ) { padding ->
        Box(Modifier.fillMaxSize().padding(padding).consumeWindowInsets(padding).imePadding()) {
            when (tab) {
                Tab.HOME -> HomeScreen(
                    repo, settings, protection, guard,
                    onTurnOn = { turnOn() },
                    onTurnOff = { guard.run(settings) { BlockVpnService.stop(context) } },
                )
                Tab.LISTS -> ListsScreen(repo, settings, guard, ::message)
                Tab.LOG -> LogScreen()
                Tab.SETTINGS -> SettingsScreen(repo, settings, guard, ::message)
                Tab.ABOUT -> AboutScreen()
            }
        }
    }
    GuardDialog(guard, repo, settings)
}
