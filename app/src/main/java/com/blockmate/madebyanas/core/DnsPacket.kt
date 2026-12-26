package com.blockmate.madebyanas.core

/** A DNS query carried in an IPv4/UDP packet read from the tunnel. */
class DnsQuery(
    val source: ByteArray,
    val destination: ByteArray,
    val sourcePort: Int,
    val payload: ByteArray,
    val domain: String,
    private val questionEnd: Int,
) {
    fun nxDomain(): ByteArray = emptyReply(3)
    fun servFail(): ByteArray = emptyReply(2)

    private fun emptyReply(rcode: Int): ByteArray {
        val out = payload.copyOf(questionEnd)
        out[2] = (0x80 or (payload[2].toInt() and 0x01)).toByte()
        out[3] = (0x80 or rcode).toByte()
        out[4] = 0; out[5] = 1
        for (i in 6..11) out[i] = 0
        return out
    }

    /** Wraps a DNS answer in an IPv4/UDP packet going back to the app that asked. */
    fun toPacket(dns: ByteArray): ByteArray {
        val total = 28 + dns.size
        val p = ByteArray(total)
        p[0] = 0x45
        put16(p, 2, total)
        p[6] = 0x40
        p[8] = 64
        p[9] = 17
        destination.copyInto(p, 12)
        source.copyInto(p, 16)
        put16(p, 10, checksum(p, 20))
        put16(p, 20, 53)
        put16(p, 22, sourcePort)
        put16(p, 24, 8 + dns.size)
        dns.copyInto(p, 28) // UDP checksum 0 is valid on IPv4
        return p
    }

    companion object {
        fun parse(packet: ByteArray, length: Int): DnsQuery? {
            if (length < 28 || length > packet.size || packet[0].toInt() and 0xF0 != 0x40) return null
            val ihl = (packet[0].toInt() and 0x0F) * 4
            if (ihl < 20 || length < ihl + 8 || packet[9].toInt() != 17) return null
            if (get16(packet, 6) and 0x3FFF != 0) return null // fragment
            if (get16(packet, ihl + 2) != 53) return null
            val udpLength = get16(packet, ihl + 4)
            if (udpLength < 8 + 17 || ihl + udpLength > length) return null
            val dns = packet.copyOfRange(ihl + 8, ihl + udpLength)
            if (dns[2].toInt() and 0x80 != 0 || get16(dns, 4) != 1) return null

            var pos = 12
            val name = StringBuilder()
            while (true) {
                if (pos >= dns.size) return null
                val len = dns[pos++].toInt() and 0xFF
                if (len == 0) break
                if (len > 63 || pos + len > dns.size) return null
                if (name.isNotEmpty()) name.append('.')
                for (i in pos until pos + len) name.append((dns[i].toInt() and 0xFF).toChar())
                if (name.length > 253) return null
                pos += len
            }
            if (pos + 4 > dns.size) return null
            return DnsQuery(
                source = packet.copyOfRange(12, 16),
                destination = packet.copyOfRange(16, 20),
                sourcePort = get16(packet, ihl),
                payload = dns,
                domain = name.toString().lowercase(),
                questionEnd = pos + 4,
            )
        }

        /** True when an upstream answer maps the name to 0.0.0.0 or ::, which is how family DNS blocks. */
        fun isSinkholed(dns: ByteArray): Boolean {
            if (dns.size < 12) return false
            var pos = 12
            repeat(get16(dns, 4)) { pos = skipName(dns, pos) + 4 }
            repeat(get16(dns, 6)) {
                pos = skipName(dns, pos)
                if (pos + 10 > dns.size) return false
                val type = get16(dns, pos)
                val len = get16(dns, pos + 8)
                pos += 10
                if (pos + len > dns.size) return false
                val address = (type == 1 && len == 4) || (type == 28 && len == 16)
                if (address && (pos until pos + len).all { dns[it].toInt() == 0 }) return true
                pos += len
            }
            return false
        }

        private fun skipName(dns: ByteArray, start: Int): Int {
            var pos = start
            while (pos < dns.size) {
                val len = dns[pos].toInt() and 0xFF
                if (len == 0) return pos + 1
                if (len and 0xC0 == 0xC0) return pos + 2
                pos += len + 1
            }
            return dns.size
        }

        private fun get16(b: ByteArray, at: Int) = (b[at].toInt() and 0xFF shl 8) or (b[at + 1].toInt() and 0xFF)

        private fun put16(b: ByteArray, at: Int, value: Int) {
            b[at] = (value ushr 8).toByte()
            b[at + 1] = value.toByte()
        }

        fun checksum(b: ByteArray, length: Int): Int {
            var sum = 0
            for (i in 0 until length step 2) sum += get16(b, i)
            while (sum ushr 16 != 0) sum = (sum and 0xFFFF) + (sum ushr 16)
            return sum.inv() and 0xFFFF
        }
    }
}
