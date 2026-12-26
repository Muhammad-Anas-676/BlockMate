package com.blockmate.madebyanas.vpn

import java.io.ByteArrayOutputStream
import java.io.IOException
import java.net.URL
import javax.net.ssl.HttpsURLConnection

/** DNS over HTTPS (RFC 8484). There is no plain-text fallback. */
object Doh {
    private const val PLAIN = "https://cloudflare-dns.com/dns-query"
    private const val FAMILY = "https://family.cloudflare-dns.com/dns-query"
    private const val MAX = 65_000

    fun query(dns: ByteArray, family: Boolean): ByteArray? = try {
        val connection = URL(if (family) FAMILY else PLAIN).openConnection() as HttpsURLConnection
        connection.requestMethod = "POST"
        connection.connectTimeout = 5_000
        connection.readTimeout = 5_000
        connection.doOutput = true
        connection.instanceFollowRedirects = false
        connection.setRequestProperty("Content-Type", "application/dns-message")
        connection.setRequestProperty("Accept", "application/dns-message")
        connection.outputStream.use { it.write(dns) }
        if (connection.responseCode != 200) {
            connection.errorStream?.close()
            null
        } else {
            connection.inputStream.use { input ->
                val out = ByteArrayOutputStream()
                val buffer = ByteArray(2048)
                while (true) {
                    val n = input.read(buffer)
                    if (n < 0) break
                    out.write(buffer, 0, n)
                    if (out.size() > MAX) throw IOException("answer too large")
                }
                out.toByteArray().takeIf { it.size >= 12 }
            }
        }
    } catch (e: IOException) {
        null
    }
}
