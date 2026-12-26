package com.blockmate.madebyanas.data

import android.content.Context
import androidx.datastore.core.handlers.ReplaceFileCorruptionHandler
import androidx.datastore.preferences.core.MutablePreferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.emptyPreferences
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.blockmate.madebyanas.theme.Accent
import com.blockmate.madebyanas.theme.ThemeMode
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.store by preferencesDataStore(
    name = "settings",
    corruptionHandler = ReplaceFileCorruptionHandler { emptyPreferences() },
)

data class Settings(
    val mode: ThemeMode,
    val accent: Accent,
    val blockOwn: Boolean,
    val blockAdult: Boolean,
    val blockAds: Boolean,
    val blockSocial: Boolean,
    val blockList: Set<String>,
    val allowList: Set<String>,
    val pinHash: String,
    val delaySeconds: Int,
    val pinFailures: Int,
    val pinLockedUntil: Long,
    val scheduleOn: Boolean,
    val scheduleStart: Int,
    val scheduleEnd: Int,
    val autoStart: Boolean,
    val totalBlocked: Long,
)

object Keys {
    val mode = stringPreferencesKey("theme_mode")
    val accent = stringPreferencesKey("accent")
    val blockOwn = booleanPreferencesKey("block_own")
    val blockAdult = booleanPreferencesKey("block_adult")
    val blockAds = booleanPreferencesKey("block_ads")
    val blockSocial = booleanPreferencesKey("block_social")
    val blockList = stringSetPreferencesKey("block_list")
    val allowList = stringSetPreferencesKey("allow_list")
    val pinHash = stringPreferencesKey("pin_hash")
    val delaySeconds = intPreferencesKey("delay_seconds")
    val pinFailures = intPreferencesKey("pin_failures")
    val pinLockedUntil = longPreferencesKey("pin_locked_until")
    val scheduleOn = booleanPreferencesKey("schedule_on")
    val scheduleStart = intPreferencesKey("schedule_start")
    val scheduleEnd = intPreferencesKey("schedule_end")
    val autoStart = booleanPreferencesKey("auto_start")
    val totalBlocked = longPreferencesKey("total_blocked")
}

class SettingsRepo(context: Context) {
    private val store = context.applicationContext.store

    val settings: Flow<Settings> = store.data.map { p ->
        Settings(
            mode = ThemeMode.entries.firstOrNull { it.name == p[Keys.mode] } ?: ThemeMode.LIGHT,
            accent = Accent.entries.firstOrNull { it.name == p[Keys.accent] } ?: Accent.BLUE,
            blockOwn = p[Keys.blockOwn] ?: true,
            blockAdult = p[Keys.blockAdult] ?: false,
            blockAds = p[Keys.blockAds] ?: false,
            blockSocial = p[Keys.blockSocial] ?: false,
            blockList = p[Keys.blockList] ?: emptySet(),
            allowList = p[Keys.allowList] ?: emptySet(),
            pinHash = p[Keys.pinHash] ?: "",
            delaySeconds = p[Keys.delaySeconds] ?: 0,
            pinFailures = p[Keys.pinFailures] ?: 0,
            pinLockedUntil = p[Keys.pinLockedUntil] ?: 0,
            scheduleOn = p[Keys.scheduleOn] ?: false,
            scheduleStart = p[Keys.scheduleStart] ?: (22 * 60),
            scheduleEnd = p[Keys.scheduleEnd] ?: (6 * 60),
            autoStart = p[Keys.autoStart] ?: false,
            totalBlocked = p[Keys.totalBlocked] ?: 0,
        )
    }

    suspend fun edit(change: (MutablePreferences) -> Unit) {
        store.edit { change(it) }
    }
}
