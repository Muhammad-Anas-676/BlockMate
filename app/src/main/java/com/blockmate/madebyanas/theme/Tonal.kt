package com.blockmate.madebyanas.theme

import kotlin.math.atan2
import kotlin.math.cbrt
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin

/*
 * Pure colour maths (no Android imports), part of the reusable theme module.
 * Tones are CIE L*, so the contrast between two tones is predictable for every accent.
 * Colours are 0xRRGGBB integers.
 */

enum class Accent(val label: String, val seed: Int) {
    BLUE("Blue", 0x0A6CF5), PURPLE("Purple", 0x7C4DFF), TEAL("Teal", 0x009688), GREEN("Green", 0x2E9E4F),
    GOLD("Gold", 0xC79200), ORANGE("Orange", 0xF4691E), RED("Red", 0xE53935), PINK("Pink", 0xE91E63),
    INDIGO("Indigo", 0x3F51B5), CYAN("Cyan", 0x00ACC1)
}

private fun linear(c: Int): Double {
    val s = c / 255.0
    return if (s <= 0.04045) s / 12.92 else ((s + 0.055) / 1.055).pow(2.4)
}

private fun encode(v: Double): Int {
    val s = if (v <= 0.0031308) v * 12.92 else 1.055 * v.pow(1 / 2.4) - 0.055
    return (s * 255).roundToInt().coerceIn(0, 255)
}

fun luminance(rgb: Int): Double =
    0.2126 * linear(rgb shr 16 and 255) + 0.7152 * linear(rgb shr 8 and 255) + 0.0722 * linear(rgb and 255)

fun contrast(a: Int, b: Int): Double {
    val x = luminance(a) + 0.05
    val y = luminance(b) + 0.05
    return if (x > y) x / y else y / x
}

private fun hueAndChroma(rgb: Int): Pair<Double, Double> {
    val r = linear(rgb shr 16 and 255)
    val g = linear(rgb shr 8 and 255)
    val b = linear(rgb and 255)
    fun f(t: Double) = if (t > 0.008856) cbrt(t) else 7.787 * t + 16.0 / 116
    val fx = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047)
    val fy = f(0.2126 * r + 0.7152 * g + 0.0722 * b)
    val fz = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883)
    val a = 500 * (fx - fy)
    val bb = 200 * (fy - fz)
    return atan2(bb, a) to hypot(a, bb)
}

/** Colour with the given L* tone; chroma is reduced until it fits in sRGB. */
fun tone(hue: Double, chroma: Double, l: Double): Int {
    var c = chroma
    while (true) {
        val fy = (l + 16) / 116
        val fx = fy + c * cos(hue) / 500
        val fz = fy - c * sin(hue) / 200
        fun inv(t: Double) = if (t * t * t > 0.008856) t * t * t else (t - 16.0 / 116) / 7.787
        val x = 0.95047 * inv(fx)
        val y = inv(fy)
        val z = 1.08883 * inv(fz)
        val r = 3.2406 * x - 1.5372 * y - 0.4986 * z
        val g = -0.9689 * x + 1.8758 * y + 0.0415 * z
        val b = 0.0557 * x - 0.2040 * y + 1.0570 * z
        val inGamut = listOf(r, g, b).all { it in -0.001..1.001 }
        if (inGamut || c <= 0.5) {
            return (encode(r.coerceIn(0.0, 1.0)) shl 16) or (encode(g.coerceIn(0.0, 1.0)) shl 8) or
                encode(b.coerceIn(0.0, 1.0))
        }
        c -= 1.0
    }
}

class Roles(
    val primary: Int, val onPrimary: Int, val primaryContainer: Int, val onPrimaryContainer: Int,
    val secondary: Int, val onSecondary: Int, val secondaryContainer: Int, val onSecondaryContainer: Int,
    val tertiary: Int, val onTertiary: Int, val tertiaryContainer: Int, val onTertiaryContainer: Int,
    val surface: Int, val onSurface: Int, val surfaceVariant: Int, val onSurfaceVariant: Int,
    val lowest: Int, val low: Int, val container: Int, val high: Int, val highest: Int,
    val outline: Int, val outlineVariant: Int, val inverseSurface: Int, val inverseOnSurface: Int,
    val inversePrimary: Int,
)

fun rolesFor(accent: Accent, dark: Boolean, amoled: Boolean): Roles {
    val (h, c) = hueAndChroma(accent.seed)
    fun p(l: Int) = tone(h, c, l.toDouble())
    fun s(l: Int) = tone(h, min(c, 24.0), l.toDouble())
    fun t(l: Int) = tone(h + 1.05, min(c, 36.0), l.toDouble())
    fun n(l: Int) = tone(h, 4.0, l.toDouble())
    fun nv(l: Int) = tone(h, 9.0, l.toDouble())
    return if (!dark) Roles(
        p(40), p(100), p(90), p(10), s(40), s(100), s(90), s(10), t(40), t(100), t(90), t(10),
        n(98), n(10), nv(90), nv(30), n(100), n(96), n(94), n(92), n(90),
        nv(48), nv(80), n(20), n(95), p(80),
    ) else Roles(
        p(80), p(15), p(30), p(92), s(80), s(15), s(30), s(92), t(80), t(15), t(30), t(92),
        if (amoled) 0 else n(6), n(92), nv(if (amoled) 18 else 30), nv(82),
        if (amoled) 0 else n(4),
        if (amoled) n(4) else n(10),
        if (amoled) n(7) else n(12),
        if (amoled) n(10) else n(17),
        if (amoled) n(13) else n(22),
        nv(60), nv(30), n(90), n(20), p(40),
    )
}
