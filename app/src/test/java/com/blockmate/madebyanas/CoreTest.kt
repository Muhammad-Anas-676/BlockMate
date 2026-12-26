package com.blockmate.madebyanas

import com.blockmate.madebyanas.core.DnsQuery
import com.blockmate.madebyanas.core.DomainSet
import com.blockmate.madebyanas.core.PinHasher
import com.blockmate.madebyanas.core.Reason
import com.blockmate.madebyanas.core.RuleSet
import com.blockmate.madebyanas.core.Verdict
import com.blockmate.madebyanas.core.inWindow
import com.blockmate.madebyanas.theme.Accent
import com.blockmate.madebyanas.theme.contrast
import com.blockmate.madebyanas.theme.rolesFor
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class CoreTest {
    private fun set(vararg d: String) = DomainSet.fromLines(d.asSequence())

    @Test fun domainMatchingCoversSubdomainsOnly() {
        val s = set("example.com", "0.0.0.0 ads.test.net # comment", "localhost")
        assertTrue(s.matches("example.com"))
        assertTrue(s.matches("a.b.EXAMPLE.com."))
        assertTrue(s.matches("ads.test.net"))
        assertFalse(s.matches("notexample.com"))
        assertFalse(s.matches("test.net"))
        assertEquals(2, s.size)
    }

    @Test fun userInputIsNormalized() {
        assertEquals("example.com", DomainSet.normalize(" https://www.Example.com:443/a?b=1 "))
        assertNull(DomainSet.normalize("hello"))
        assertNull(DomainSet.normalize("bad domain.com"))
        assertNull(DomainSet.normalize(""))
    }

    @Test fun allowListWinsAndScheduleDisablesBlocking() {
        val r = RuleSet(set("x.com", "y.com"), set("y.com"), set("face.com"), listOf(set("ad.com")), true)
        assertEquals(Verdict.Block(Reason.OWN_LIST), r.decide("x.com", true))
        assertEquals(Verdict.Forward(false), r.decide("y.com", true))
        assertEquals(Verdict.Block(Reason.SOCIAL), r.decide("m.face.com", true))
        assertEquals(Verdict.Block(Reason.ADS), r.decide("ad.com", true))
        assertEquals(Verdict.Forward(true), r.decide("ok.com", true))
        assertEquals(Verdict.Forward(false), r.decide("x.com", false))
    }

    @Test fun scheduleWindowCanCrossMidnight() {
        assertTrue(inWindow(23 * 60, 22 * 60, 6 * 60))
        assertTrue(inWindow(60, 22 * 60, 6 * 60))
        assertFalse(inWindow(12 * 60, 22 * 60, 6 * 60))
        assertTrue(inWindow(10, 10, 10))
        assertFalse(inWindow(20, 10, 20))
    }

    private fun queryPacket(name: String): ByteArray {
        val q = mutableListOf<Byte>()
        name.split('.').forEach { q.add(it.length.toByte()); q.addAll(it.toByteArray().toList()) }
        val dns = byteArrayOf(0x12, 0x34, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0) + q.toByteArray() + byteArrayOf(0, 0, 1, 0, 1)
        val p = ByteArray(28 + dns.size)
        p[0] = 0x45; p[3] = p.size.toByte(); p[9] = 17
        byteArrayOf(10, 1, 1, 1).copyInto(p, 12); byteArrayOf(10, 1, 1, 2).copyInto(p, 16)
        p[20] = 0x30; p[23] = 53; p[25] = (8 + dns.size).toByte()
        dns.copyInto(p, 28)
        return p
    }

    @Test fun dnsQueryIsParsedAndAnswered() {
        val packet = queryPacket("Example.com")
        val q = DnsQuery.parse(packet, packet.size)!!
        assertEquals("example.com", q.domain)
        val reply = q.toPacket(q.nxDomain())
        assertEquals(0, DnsQuery.checksum(reply, 20))
        assertEquals(2, reply[15].toInt()) // source is now the DNS server
        assertEquals(1, reply[19].toInt())
        assertEquals(53, reply[21].toInt())
        assertEquals(3, reply[31].toInt() and 0x0F)
    }

    @Test fun malformedPacketsAreRejected() {
        val packet = queryPacket("example.com")
        for (len in 0 until packet.size) assertNull(DnsQuery.parse(packet, len))
        val random = java.util.Random(1)
        repeat(20_000) {
            val bad = packet.copyOf()
            repeat(3) { bad[random.nextInt(bad.size)] = random.nextInt().toByte() }
            DnsQuery.parse(bad, bad.size) // must not throw
            DnsQuery.isSinkholed(bad) // must not throw
        }
    }

    @Test fun sinkholeAnswerIsDetected() {
        val head = byteArrayOf(0, 1, -127, -128, 0, 1, 0, 1, 0, 0, 0, 0, 1, 'a'.code.toByte(), 0, 0, 1, 0, 1)
        val rr = byteArrayOf(-64, 12, 0, 1, 0, 1, 0, 0, 0, 60, 0, 4)
        assertTrue(DnsQuery.isSinkholed(head + rr + byteArrayOf(0, 0, 0, 0)))
        assertFalse(DnsQuery.isSinkholed(head + rr + byteArrayOf(1, 1, 1, 1)))
    }

    @Test fun pinHashVerifies() {
        val h = PinHasher.create("2580")
        assertTrue(PinHasher.verify("2580", h))
        assertFalse(PinHasher.verify("2581", h))
        assertFalse(PinHasher.isValidPin("12a4"))
    }

    @Test fun everyThemeAndAccentIsReadable() {
        for (accent in Accent.entries) for ((dark, amoled) in listOf(false to false, true to false, true to true)) {
            val r = rolesFor(accent, dark, amoled)
            val text = listOf(
                r.onPrimary to r.primary, r.onPrimaryContainer to r.primaryContainer,
                r.onSecondary to r.secondary, r.onSecondaryContainer to r.secondaryContainer,
                r.onTertiary to r.tertiary, r.onTertiaryContainer to r.tertiaryContainer,
                r.inverseOnSurface to r.inverseSurface, r.inversePrimary to r.inverseSurface,
            ) + listOf(r.surface, r.lowest, r.low, r.container, r.high, r.highest)
                .flatMap { listOf(r.onSurface to it, r.onSurfaceVariant to it, r.primary to it) }
            val label = "$accent dark=$dark amoled=$amoled"
            text.forEach { assertTrue(label, contrast(it.first, it.second) >= 4.5) }
            listOf(r.surface, r.low, r.container, r.high, r.highest)
                .forEach { assertTrue("outline $label", contrast(r.outline, it) >= 3.0) }
        }
    }
}
