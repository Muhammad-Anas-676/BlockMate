package com.blockmate.madebyanas.vpn

import com.blockmate.madebyanas.core.Reason
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

enum class Protection { OFF, STARTING, ON, FAILED }

data class LogEntry(val id: Long, val time: Long, val domain: String, val reason: Reason)

/** Shared between the service and the UI. The log lives in memory only and is never written to disk. */
object VpnState {
    private val _protection = MutableStateFlow(Protection.OFF)
    val protection = _protection.asStateFlow()
    private val _log = MutableStateFlow<List<LogEntry>>(emptyList())
    val log = _log.asStateFlow()
    private var nextId = 0L

    fun set(value: Protection) {
        _protection.value = value
    }

    @Synchronized
    fun blocked(domain: String, reason: Reason) {
        val entry = LogEntry(nextId++, System.currentTimeMillis(), domain, reason)
        _log.update { (listOf(entry) + it).take(200) }
    }

    fun clearLog() {
        _log.value = emptyList()
    }
}
