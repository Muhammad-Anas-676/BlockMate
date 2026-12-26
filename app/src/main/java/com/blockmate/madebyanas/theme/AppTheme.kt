package com.blockmate.madebyanas.theme

import android.graphics.Color as AndroidColor
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext

enum class ThemeMode(val label: String) { LIGHT("Light"), DARK("Dark"), AMOLED("AMOLED"), SYSTEM("Follow system") }

data class ThemeInfo(val dark: Boolean, val amoled: Boolean, val accent: Accent)

val LocalThemeInfo = staticCompositionLocalOf { ThemeInfo(dark = false, amoled = false, accent = Accent.BLUE) }

fun rgb(value: Int) = Color(0xFF000000.toInt() or value)

private fun schemeFor(r: Roles, dark: Boolean): ColorScheme {
    val base = if (dark) darkColorScheme() else lightColorScheme()
    return base.copy(
        primary = rgb(r.primary), onPrimary = rgb(r.onPrimary),
        primaryContainer = rgb(r.primaryContainer), onPrimaryContainer = rgb(r.onPrimaryContainer),
        secondary = rgb(r.secondary), onSecondary = rgb(r.onSecondary),
        secondaryContainer = rgb(r.secondaryContainer), onSecondaryContainer = rgb(r.onSecondaryContainer),
        tertiary = rgb(r.tertiary), onTertiary = rgb(r.onTertiary),
        tertiaryContainer = rgb(r.tertiaryContainer), onTertiaryContainer = rgb(r.onTertiaryContainer),
        background = rgb(r.surface), onBackground = rgb(r.onSurface),
        surface = rgb(r.surface), onSurface = rgb(r.onSurface),
        surfaceVariant = rgb(r.surfaceVariant), onSurfaceVariant = rgb(r.onSurfaceVariant),
        surfaceTint = rgb(r.primary),
        surfaceContainerLowest = rgb(r.lowest), surfaceContainerLow = rgb(r.low),
        surfaceContainer = rgb(r.container), surfaceContainerHigh = rgb(r.high),
        surfaceContainerHighest = rgb(r.highest),
        outline = rgb(r.outline), outlineVariant = rgb(r.outlineVariant),
        inverseSurface = rgb(r.inverseSurface), inverseOnSurface = rgb(r.inverseOnSurface),
        inversePrimary = rgb(r.inversePrimary),
    )
}

/** Reusable app theme: copy the theme folder into another app and wrap its content in this. */
@Composable
fun AppTheme(activity: ComponentActivity?, mode: ThemeMode, accent: Accent, content: @Composable () -> Unit) {
    val dark = when (mode) {
        ThemeMode.LIGHT -> false
        ThemeMode.SYSTEM -> isSystemInDarkTheme()
        else -> true
    }
    val amoled = mode == ThemeMode.AMOLED
    val context = LocalContext.current
    DisposableEffect(context, dark) {
        // Keeps status and navigation bar icons visible in every mode.
        val style = if (dark) SystemBarStyle.dark(AndroidColor.TRANSPARENT)
        else SystemBarStyle.light(AndroidColor.TRANSPARENT, AndroidColor.TRANSPARENT)
        activity?.enableEdgeToEdge(statusBarStyle = style, navigationBarStyle = style)
        onDispose {}
    }
    CompositionLocalProvider(LocalThemeInfo provides ThemeInfo(dark, amoled, accent)) {
        MaterialTheme(colorScheme = schemeFor(rolesFor(accent, dark, amoled), dark), content = content)
    }
}
