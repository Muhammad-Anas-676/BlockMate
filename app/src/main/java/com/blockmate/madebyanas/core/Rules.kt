package com.blockmate.madebyanas.core

enum class Reason(val label: String) {
    OWN_LIST("My list"), SOCIAL("Social media"), ADS("Ads / tracker"),
    ADULT("Adult content"), BROWSER_DNS("Browser secure DNS")
}

sealed interface Verdict {
    data class Block(val reason: Reason) : Verdict
    data class Forward(val familyFilter: Boolean) : Verdict
}

class RuleSet(
    val ownList: DomainSet,
    val allowList: DomainSet,
    val social: DomainSet?,
    val ads: List<DomainSet>,
    val adult: Boolean,
) {
    /** [active] is false outside the schedule window: everything is then forwarded unfiltered. */
    fun decide(domain: String, active: Boolean): Verdict {
        if (!active || allowList.matches(domain)) return Verdict.Forward(false)
        // Tells Firefox not to switch to its own DNS-over-HTTPS.
        if (domain.equals("use-application-dns.net", ignoreCase = true)) return Verdict.Block(Reason.BROWSER_DNS)
        if (ownList.matches(domain)) return Verdict.Block(Reason.OWN_LIST)
        if (social?.matches(domain) == true) return Verdict.Block(Reason.SOCIAL)
        if (ads.any { it.matches(domain) }) return Verdict.Block(Reason.ADS)
        return Verdict.Forward(adult)
    }
}

/** Minutes are counted from midnight. A window may cross midnight; equal ends mean all day. */
fun inWindow(now: Int, start: Int, end: Int): Boolean = when {
    start == end -> true
    start < end -> now in start until end
    else -> now >= start || now < end
}
