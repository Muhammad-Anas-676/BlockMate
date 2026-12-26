package com.blockmate.madebyanas.core

import java.net.IDN

/** Compact domain set: one 64-bit FNV-1a hash per entry, so large lists stay small in memory. */
class DomainSet private constructor(private val hashes: LongArray) {
    val size: Int get() = hashes.size

    /** True if the domain or any of its parent domains is listed. */
    fun matches(domain: String): Boolean {
        var d = domain.lowercase().trimEnd('.')
        while (d.contains('.')) {
            if (hashes.binarySearch(hash(d)) >= 0) return true
            d = d.substringAfter('.')
        }
        return false
    }

    companion object {
        private val VALID = Regex("^(?=.{3,253}$)([a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9_])?\\.)+[a-z][a-z0-9-]{1,62}$")

        private fun hash(s: String): Long {
            var h = -0x340d631b7bdddcdbL
            for (c in s) {
                h = h xor c.code.toLong()
                h *= 0x100000001b3L
            }
            return h
        }

        /** Turns user input such as "https://www.Example.com/page" into "example.com", or null. */
        fun normalize(input: String): String? {
            var s = input.trim().lowercase()
            s = s.substringAfter("://").substringBefore('/').substringBefore('?').substringBefore('#')
            s = s.substringAfterLast('@').substringBefore(':').trimEnd('.')
            s = s.removePrefix("*.").removePrefix("www.")
            val ascii = try { IDN.toASCII(s) } catch (e: IllegalArgumentException) { return null }
            return ascii.takeIf { VALID.matches(it) }
        }

        /** Accepts plain domain lines and hosts-file lines ("0.0.0.0 domain"). */
        fun fromLines(lines: Sequence<String>): DomainSet {
            var buffer = LongArray(1024)
            var count = 0
            for (line in lines) {
                val clean = line.substringBefore('#').trim()
                if (clean.isEmpty()) continue
                val token = if (clean.startsWith("0.0.0.0") || clean.startsWith("127.0.0.1")) {
                    clean.substringAfter(' ', "").trim().substringBefore(' ')
                } else clean
                val d = token.lowercase()
                if (!VALID.matches(d)) continue
                if (count == buffer.size) buffer = buffer.copyOf(count * 2)
                buffer[count++] = hash(d)
            }
            val result = buffer.copyOf(count)
            result.sort()
            return DomainSet(result)
        }
    }
}
