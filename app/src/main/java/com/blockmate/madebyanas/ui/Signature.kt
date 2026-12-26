package com.blockmate.madebyanas.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.blockmate.madebyanas.R
import com.blockmate.madebyanas.theme.LocalThemeInfo

/* Copied from my-signature.html: same font, sizes, colours and legibleOn() rule. */

@OptIn(ExperimentalTextApi::class)
private val DancingScript = FontFamily(
    Font(
        R.font.dancing_script,
        weight = FontWeight.Bold,
        variationSettings = FontVariation.Settings(FontVariation.weight(700)),
    )
)

private fun contrastOf(a: Color, b: Color): Float {
    val x = a.luminance() + 0.05f
    val y = b.luminance() + 0.05f
    return if (x > y) x / y else y / x
}

private fun legibleOn(color: Color, background: Color, min: Float = 4.5f): Color {
    val target = if (background.luminance() > 0.5f) Color.Black else Color.White
    var out = color
    var i = 1
    while (i <= 10 && contrastOf(out, background) < min) {
        out = lerp(color, target, i / 10f)
        i++
    }
    return out
}

@Composable
private fun cardBackground(): Color {
    val theme = LocalThemeInfo.current
    return when {
        theme.amoled -> Color(0xFF080809)
        theme.dark -> Color(0xFF111726)
        else -> Color(0xFFF1F4FB)
    }
}

/** The card from the reference file, holding the signature. */
@Composable
fun SignatureCard(modifier: Modifier = Modifier) {
    val theme = LocalThemeInfo.current
    val border = when {
        theme.amoled -> Color.White.copy(alpha = 0.08f)
        theme.dark -> Color.White.copy(alpha = 0.06f)
        else -> Color(0xFF0F172A).copy(alpha = 0.08f)
    }
    Surface(
        modifier = modifier.widthIn(max = 380.dp).fillMaxWidth(),
        shape = RoundedCornerShape(22.dp),
        color = cardBackground(),
        border = BorderStroke(1.dp, border),
        shadowElevation = 6.dp,
    ) {
        MadeByAnasSignature(Modifier.padding(horizontal = 36.dp, vertical = 32.dp))
    }
}

@Composable
fun MadeByAnasSignature(modifier: Modifier = Modifier) {
    val theme = LocalThemeInfo.current
    val card = cardBackground()
    val accent = Color(0xFF000000.toInt() or theme.accent.seed)
    val primary = if (theme.dark) lerp(accent, Color.White, 0.28f) else accent
    val c1 = legibleOn(primary, card)
    val c2 = legibleOn(Color(0xFFFF7A2E), card)
    val soft = legibleOn(if (theme.dark) Color(0xFFCAC4D0) else Color(0xFF49454F), card)
    val base = TextStyle(fontFamily = DancingScript, fontWeight = FontWeight.Bold)

    Column(
        modifier = modifier.fillMaxWidth().clearAndSetSemantics { contentDescription = "Made by Anas" },
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Row(verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(
                "Made by",
                style = base.copy(fontSize = 24.sp, lineHeight = 24.sp, color = soft),
                modifier = Modifier.padding(bottom = 5.dp),
            )
            Text(
                "Anas",
                style = base.copy(
                    fontSize = 46.sp,
                    lineHeight = 46.sp,
                    brush = Brush.linearGradient(listOf(c1, c2)), // top-left to bottom-right
                ),
                modifier = Modifier.padding(horizontal = 4.dp),
            )
        }
        Spacer(Modifier.height(2.dp))
        Box(
            Modifier
                .size(width = 104.dp, height = 3.dp)
                .drawBehind {
                    // Soft 12dp glow in the first gradient colour.
                    for (step in 1..6) {
                        val grow = step * 2.dp.toPx()
                        drawRoundRect(
                            color = c1.copy(alpha = 0.05f),
                            topLeft = Offset(-grow / 2, -grow / 2),
                            size = Size(size.width + grow, size.height + grow),
                            cornerRadius = CornerRadius((size.height + grow) / 2),
                        )
                    }
                }
                .background(Brush.horizontalGradient(listOf(c1, c2)), CircleShape)
        )
    }
}
