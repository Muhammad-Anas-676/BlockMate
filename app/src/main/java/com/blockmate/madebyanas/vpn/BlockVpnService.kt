package com.blockmate.madebyanas.vpn

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.net.VpnService
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.system.ErrnoException
import android.system.Os
import android.system.OsConstants
import android.system.StructPollfd
import com.blockmate.madebyanas.R
import com.blockmate.madebyanas.core.DnsQuery
import com.blockmate.madebyanas.core.DomainSet
import com.blockmate.madebyanas.core.Reason
import com.blockmate.madebyanas.core.RuleSet
import com.blockmate.madebyanas.core.Verdict
import com.blockmate.madebyanas.core.inWindow
import com.blockmate.madebyanas.data.Keys
import com.blockmate.madebyanas.data.Settings
import com.blockmate.madebyanas.data.SettingsRepo
import com.blockmate.madebyanas.ui.MainActivity
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import java.io.FileDescriptor
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.IOException
import java.util.Calendar
import java.util.concurrent.ArrayBlockingQueue
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicLong

/**
 * Local DNS filter. Only packets for the virtual DNS address enter the tunnel;
 * all other traffic uses the normal network. There is no remote VPN server.
 */
class BlockVpnService : VpnService() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val pending = AtomicLong()
    private lateinit var repo: SettingsRepo
    private var mainJob: Job? = null
    private var wakePipe: Array<FileDescriptor>? = null
    private var reader: Thread? = null

    @Volatile private var rules: RuleSet? = null
    @Volatile private var settings: Settings? = null

    override fun onCreate() {
        super.onCreate()
        repo = SettingsRepo(this)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            shutdown(Protection.OFF)
            stopSelf()
            return START_NOT_STICKY
        }
        showNotification()
        if (mainJob == null) start()
        return START_STICKY
    }

    private fun start() {
        VpnState.set(Protection.STARTING)
        mainJob = scope.launch {
            val social = loadAsset("social.txt")
            val ads = listOfNotNull(loadAsset("ads.txt"), loadAsset("ads_extra.txt"))
            fun build(s: Settings) = RuleSet(
                ownList = if (s.blockOwn) DomainSet.fromLines(s.blockList.asSequence()) else EMPTY,
                allowList = DomainSet.fromLines(s.allowList.asSequence()),
                social = if (s.blockSocial) social else null,
                ads = if (s.blockAds) ads else emptyList(),
                adult = s.blockAdult,
            )
            val first = repo.settings.first()
            settings = first
            rules = build(first)

            val tunnel = establish()
            if (tunnel == null) {
                shutdown(Protection.FAILED)
                stopSelf()
                return@launch
            }
            if (!isActive || !runTunnel(tunnel)) return@launch
            VpnState.set(Protection.ON)

            launch {
                while (isActive) {
                    delay(5_000)
                    saveCount()
                }
            }
            // Settings changes apply while the VPN keeps running.
            var last = first
            repo.settings.collect { s ->
                if (s.copy(totalBlocked = 0) != last.copy(totalBlocked = 0)) {
                    last = s
                    settings = s
                    rules = build(s)
                }
            }
        }
    }

    private fun loadAsset(name: String): DomainSet? = try {
        assets.open(name).bufferedReader().useLines { DomainSet.fromLines(it) }
    } catch (e: IOException) {
        null
    }

    private fun establish(): ParcelFileDescriptor? = try {
        val builder = Builder()
            .setSession("BlockMate")
            .addAddress(TUN_ADDRESS, 32)
            .addDnsServer(DNS_ADDRESS)
            .addRoute(DNS_ADDRESS, 32)
            .allowFamily(OsConstants.AF_INET)
            .allowFamily(OsConstants.AF_INET6)
            // Our own HTTPS lookups must not loop back into the tunnel.
            .addDisallowedApplication(packageName)
            .setConfigureIntent(openAppIntent())
        if (Build.VERSION.SDK_INT >= 29) builder.setMetered(false)
        builder.establish()
    } catch (e: Exception) {
        null
    }

    @Synchronized
    private fun runTunnel(tunnel: ParcelFileDescriptor): Boolean {
        if (mainJob?.isActive != true) {
            tunnel.close()
            return false
        }
        val pipe = Os.pipe()
        wakePipe = pipe
        reader = Thread({ readLoop(tunnel, pipe[0]) }, "dns-reader").also { it.start() }
        return true
    }

    private fun readLoop(tunnel: ParcelFileDescriptor, wake: FileDescriptor) {
        val pool = ThreadPoolExecutor(
            6, 6, 30, TimeUnit.SECONDS, ArrayBlockingQueue(128), ThreadPoolExecutor.DiscardOldestPolicy(),
        )
        val input = FileInputStream(tunnel.fileDescriptor)
        val output = FileOutputStream(tunnel.fileDescriptor)
        val buffer = ByteArray(32_767)
        val tunPoll = StructPollfd().apply { fd = tunnel.fileDescriptor; events = OsConstants.POLLIN.toShort() }
        val wakePoll = StructPollfd().apply { fd = wake; events = OsConstants.POLLIN.toShort() }
        var stopRequested = false
        try {
            while (true) {
                Os.poll(arrayOf(tunPoll, wakePoll), -1)
                if (wakePoll.revents.toInt() != 0) {
                    stopRequested = true
                    break
                }
                if (tunPoll.revents.toInt() and OsConstants.POLLIN == 0) {
                    if (tunPoll.revents.toInt() != 0) break
                    continue
                }
                val length = input.read(buffer)
                if (length <= 0) continue
                val query = DnsQuery.parse(buffer, length) ?: continue
                pool.execute { answer(query, output) }
            }
        } catch (e: IOException) {
            // Reported below.
        } catch (e: ErrnoException) {
            // Reported below.
        } finally {
            pool.shutdownNow()
            try { tunnel.close() } catch (e: IOException) { /* already closed */ }
            try { Os.close(wake) } catch (e: ErrnoException) { /* already closed */ }
            // The tunnel died on its own: stop the service so the status is not misleading.
            if (!stopRequested) {
                val me = Thread.currentThread()
                Handler(Looper.getMainLooper()).post {
                    if (reader === me) {
                        shutdown(Protection.FAILED)
                        stopSelf()
                    }
                }
            }
        }
    }

    private fun answer(query: DnsQuery, output: FileOutputStream) {
        val currentRules = rules ?: return
        val s = settings ?: return
        val now = Calendar.getInstance()
        val minute = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE)
        val active = !s.scheduleOn || inWindow(minute, s.scheduleStart, s.scheduleEnd)
        val reply = when (val verdict = currentRules.decide(query.domain, active)) {
            is Verdict.Block -> {
                record(query.domain, verdict.reason)
                query.nxDomain()
            }
            is Verdict.Forward -> {
                val result = Doh.query(query.payload, verdict.familyFilter)
                if (result != null && verdict.familyFilter && DnsQuery.isSinkholed(result)) {
                    record(query.domain, Reason.ADULT)
                }
                result ?: query.servFail()
            }
        }
        if (reply.size > 60_000) return
        try {
            synchronized(output) { output.write(query.toPacket(reply)) }
        } catch (e: IOException) {
            // Tunnel closed while the lookup was running.
        }
    }

    private fun record(domain: String, reason: Reason) {
        pending.incrementAndGet()
        VpnState.blocked(domain, reason)
    }

    private suspend fun saveCount() {
        val n = pending.getAndSet(0)
        if (n > 0) repo.edit { it[Keys.totalBlocked] = (it[Keys.totalBlocked] ?: 0) + n }
    }

    @Synchronized
    private fun shutdown(state: Protection) {
        mainJob?.cancel()
        mainJob = null
        wakePipe?.let { pipe ->
            try {
                Os.write(pipe[1], byteArrayOf(1), 0, 1)
                reader?.join(1_000)
                Os.close(pipe[1])
            } catch (e: Exception) {
                // The reader already stopped.
            }
        }
        wakePipe = null
        reader = null
        VpnState.set(state)
    }

    /** The user disconnected from system settings, or another VPN app took over. */
    override fun onRevoke() {
        shutdown(Protection.OFF)
        stopSelf()
    }

    override fun onDestroy() {
        if (mainJob != null) shutdown(Protection.OFF)
        // Save the remaining count before the scope goes away.
        CoroutineScope(Dispatchers.IO).launch { saveCount() }
        scope.cancel()
        super.onDestroy()
    }

    private fun openAppIntent() = PendingIntent.getActivity(
        this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE,
    )

    private fun showNotification() {
        val manager = getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL, "Protection status", NotificationManager.IMPORTANCE_LOW),
        )
        val notification = Notification.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle("BlockMate is running")
            .setContentText("Tap to open")
            .setContentIntent(openAppIntent())
            .setOngoing(true)
            .build()
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(1, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED)
        } else {
            startForeground(1, notification)
        }
    }

    companion object {
        private const val ACTION_STOP = "com.blockmate.madebyanas.STOP"
        private const val CHANNEL = "protection"
        private const val TUN_ADDRESS = "10.111.222.1"
        private const val DNS_ADDRESS = "10.111.222.2"
        private val EMPTY = DomainSet.fromLines(emptySequence())

        /** Call only after VpnService.prepare() has returned null. */
        fun start(context: Context) {
            context.startForegroundService(Intent(context, BlockVpnService::class.java))
        }

        fun stop(context: Context) {
            context.startService(Intent(context, BlockVpnService::class.java).setAction(ACTION_STOP))
        }
    }
}
