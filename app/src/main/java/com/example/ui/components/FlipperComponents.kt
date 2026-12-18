package com.example.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.ui.draw.shadow
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.res.painterResource
import com.example.R
import com.example.ui.theme.FlipperOrange
import com.example.ui.theme.MonoFontFamily
import com.example.ui.theme.FlipperBg
import com.example.ui.theme.FlipperFrameDark
import com.example.ui.theme.FlipperFrameLight
import com.example.ui.theme.FlipperGridLine
import com.example.ui.theme.FlipperOrangeDim
import com.example.ui.theme.FlipperOrangeGlow
import com.example.ui.theme.FlipperSurface
import com.example.ui.theme.FlipperTextMuted
import com.example.ui.theme.FlipperTextOnOrange

val FlipperLcdOrange = Color(0xFFFF9E2C)
val FlipperBlack = Color(0xFF0A0A0A)

// Pixel dolphin mascot (from the user's photo, posterized to pixel art).
@Composable
fun PixelDolphin(
    modifier: Modifier = Modifier,
    pixelSize: Dp = 3.dp,
    color: Color = FlipperOrange
) {
    Image(
        painter = painterResource(id = R.drawable.dolphin_pixel),
        contentDescription = null,
        modifier = modifier.height(pixelSize * 15)
    )
}

// Orange LCD panel in the mascot's style: warm orange gradient, black mono text,
// status row with clock, dolphin on the left.
@Composable
fun FlipperLcdPanel(
    title: String,
    lines: List<String>,
    modifier: Modifier = Modifier,
    scanning: Boolean = false
) {
    val shape = RoundedCornerShape(14.dp)
    val time = remember {
        java.text.SimpleDateFormat("HH:mm", java.util.Locale.getDefault()).format(java.util.Date())
    }
    Box(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .background(
                Brush.verticalGradient(
                    colors = listOf(Color(0xFFFFA63D), Color(0xFFFF8A1E))
                )
            )
            .padding(horizontal = 16.dp, vertical = 14.dp)
    ) {
        Column {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = title,
                    fontFamily = MonoFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 10.sp,
                    letterSpacing = 1.6.sp,
                    color = FlipperBlack
                )
                Text(
                    text = "$time \u2582\u2584\u2586",
                    fontFamily = MonoFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 10.sp,
                    color = FlipperBlack
                )
            }
            Spacer(Modifier.height(10.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(contentAlignment = Alignment.Center) {
                    if (scanning) ScanRings()
                    PixelDolphin(pixelSize = 3.4.dp)
                }
                Spacer(Modifier.width(16.dp))
                Column {
                    lines.forEachIndexed { i, line ->
                        Text(
                            text = line,
                            fontFamily = MonoFontFamily,
                            fontWeight = if (i == 0) FontWeight.Bold else FontWeight.Normal,
                            fontSize = if (i == 0) 15.sp else 12.5.sp,
                            color = FlipperBlack
                        )
                        if (i == 0) Spacer(Modifier.height(4.dp))
                    }
                }
            }
        }
    }
}

// Expanding sonar rings around the dolphin while a scan is running.
@Composable
private fun ScanRings() {
    val transition = rememberInfiniteTransition(label = "scan_rings")
    val phase by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1400, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "scan_phase"
    )
    Canvas(modifier = Modifier.size(84.dp)) {
        val center = Offset(size.width / 2f, size.height / 2f)
        for (i in 0..2) {
            val p = (phase + i / 3f) % 1f
            drawCircle(
                color = FlipperBlack.copy(alpha = (1f - p) * 0.55f),
                radius = 14.dp.toPx() + p * 26.dp.toPx(),
                center = center,
                style = Stroke(width = 2.dp.toPx())
            )
        }
    }
}

// --- Industrial Flipper components (design spec part 2) ---

@Composable
fun FlipperCard(
    modifier: Modifier = Modifier,
    cornerCut: Dp = 10.dp,
    borderColor: Color = com.example.ui.theme.FlipperFrameLight,
    backgroundColor: Color = com.example.ui.theme.FlipperSurface,
    showRivets: Boolean = true,
    glowColor: Color? = null,
    content: @Composable androidx.compose.foundation.layout.BoxScope.() -> Unit
) {
    val shape = androidx.compose.foundation.shape.CutCornerShape(cornerCut)
    Box(
        modifier = modifier
            .then(
                if (glowColor != null) {
                    Modifier.shadow(
                        elevation = 10.dp,
                        shape = shape,
                        ambientColor = glowColor.copy(alpha = 0.35f),
                        spotColor = glowColor.copy(alpha = 0.45f)
                    )
                } else Modifier
            )
            .clip(shape)
            .background(
                Brush.verticalGradient(
                    colors = listOf(
                        backgroundColor.copy(alpha = 0.98f),
                        com.example.ui.theme.FlipperBg.copy(alpha = 0.95f)
                    )
                )
            )
            .border(width = 1.5.dp, color = borderColor, shape = shape)
            .drawBehind {
                val inset = 4.dp.toPx()
                val cut = cornerCut.toPx() - 2.dp.toPx()
                val w = size.width
                val h = size.height
                val innerPath = androidx.compose.ui.graphics.Path().apply {
                    moveTo(inset + cut, inset)
                    lineTo(w - inset - cut, inset)
                    lineTo(w - inset, inset + cut)
                    lineTo(w - inset, h - inset - cut)
                    lineTo(w - inset - cut, h - inset)
                    lineTo(inset + cut, h - inset)
                    lineTo(inset, h - inset - cut)
                    lineTo(inset, inset + cut)
                    close()
                }
                drawPath(
                    path = innerPath,
                    color = com.example.ui.theme.FlipperFrameDark,
                    style = Stroke(width = 1.dp.toPx())
                )
                if (showRivets) {
                    val r = 2.5.dp.toPx()
                    val offset = 10.dp.toPx()
                    val points = listOf(
                        Offset(offset, offset),
                        Offset(w - offset, offset),
                        Offset(offset, h - offset),
                        Offset(w - offset, h - offset)
                    )
                    points.forEach { p ->
                        drawCircle(color = com.example.ui.theme.FlipperBg, radius = r + 0.8f, center = p)
                        drawCircle(color = com.example.ui.theme.FlipperFrameLight, radius = r, center = p)
                        drawCircle(color = com.example.ui.theme.FlipperFrameDark, radius = r * 0.45f, center = p)
                    }
                }
            }
            .padding(14.dp),
        content = content
    )
}

@Composable
fun FlipperButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    isPrimary: Boolean = true,
    enabled: Boolean = true
) {
    val shape = androidx.compose.foundation.shape.CutCornerShape(6.dp)
    val bgBrush = when {
        !enabled -> Brush.verticalGradient(listOf(com.example.ui.theme.FlipperFrameDark, com.example.ui.theme.FlipperFrameDark))
        isPrimary -> Brush.verticalGradient(listOf(com.example.ui.theme.FlipperOrangeGlow, FlipperOrange))
        else -> Brush.verticalGradient(listOf(com.example.ui.theme.FlipperOrangeDim, Color(0xFF2E1907)))
    }
    val borderColor = when {
        !enabled -> com.example.ui.theme.FlipperFrameLight.copy(alpha = 0.4f)
        isPrimary -> Color(0xFFFFB566)
        else -> FlipperOrange.copy(alpha = 0.85f)
    }
    val textColor = when {
        !enabled -> com.example.ui.theme.FlipperTextMuted
        isPrimary -> com.example.ui.theme.FlipperTextOnOrange
        else -> com.example.ui.theme.FlipperOrangeGlow
    }
    Box(
        modifier = modifier
            .then(
                if (enabled && isPrimary) {
                    Modifier.shadow(
                        elevation = 8.dp,
                        shape = shape,
                        spotColor = FlipperOrange.copy(alpha = 0.6f)
                    )
                } else Modifier
            )
            .clip(shape)
            .background(bgBrush)
            .border(width = 1.dp, color = borderColor, shape = shape)
            .clickable(enabled = enabled, onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 9.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = text.uppercase(),
            color = textColor,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = androidx.compose.ui.text.font.FontFamily.Monospace,
            letterSpacing = 0.8.sp
        )
    }
}

@Composable
fun FlipperLed(
    color: Color = FlipperOrange,
    size: Dp = 8.dp
) {
    Box(
        modifier = Modifier
            .size(size)
            .shadow(elevation = 6.dp, shape = androidx.compose.foundation.shape.CircleShape, spotColor = color)
            .clip(androidx.compose.foundation.shape.CircleShape)
            .background(color)
            .border(0.8.dp, Color.White.copy(alpha = 0.35f), androidx.compose.foundation.shape.CircleShape)
    )
}

@Composable
fun FlipperGridBackground(
    modifier: Modifier = Modifier,
    content: @Composable androidx.compose.foundation.layout.BoxScope.() -> Unit
) {
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(com.example.ui.theme.FlipperBg)
            .drawBehind {
                val step = 18.dp.toPx()
                var x = 0f
                while (x < size.width) {
                    drawLine(
                        color = com.example.ui.theme.FlipperGridLine,
                        start = Offset(x, 0f),
                        end = Offset(x, size.height),
                        strokeWidth = 1f
                    )
                    x += step
                }
                var y = 0f
                while (y < size.height) {
                    drawLine(
                        color = com.example.ui.theme.FlipperGridLine,
                        start = Offset(0f, y),
                        end = Offset(size.width, y),
                        strokeWidth = 1f
                    )
                    y += step
                }
            },
        content = content
    )
}
