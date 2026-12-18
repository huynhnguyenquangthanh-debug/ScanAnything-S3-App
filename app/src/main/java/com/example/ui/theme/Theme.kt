package com.example.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.unit.dp

private val LiquidGlassDarkColorScheme = darkColorScheme(
    primary = SkyCyan,
    onPrimary = OnCyanDark,
    primaryContainer = CyanContainer,
    onPrimaryContainer = OnCyanContainer,
    secondary = OrchidViolet,
    onSecondary = OnVioletDark,
    secondaryContainer = VioletContainer,
    onSecondaryContainer = OnVioletContainer,
    tertiary = LiquidTeal,
    onTertiary = OnTealDark,
    background = AbyssBlack,
    onBackground = TextPrimary,
    surface = SurfaceNavy,
    onSurface = TextPrimary,
    surfaceVariant = SurfaceElevated,
    onSurfaceVariant = TextSecondary,
    error = RoseError,
    onError = OnRoseDark,
    errorContainer = RoseContainer,
    onErrorContainer = OnRoseContainer,
    outline = OutlineSlate,
    outlineVariant = OutlineSubtle
)

private val LiquidGlassShapes = Shapes(
    small = RoundedCornerShape(18.dp),
    medium = RoundedCornerShape(12.dp),
    large = RoundedCornerShape(14.dp),
    extraLarge = RoundedCornerShape(18.dp)
)

@Composable
fun ScanAnythingTheme(
    content: @Composable () -> Unit
) {
    val glassColors = ExtendedGlassColors()
    CompositionLocalProvider(LocalGlassColors provides glassColors) {
        MaterialTheme(
            colorScheme = LiquidGlassDarkColorScheme,
            typography = AppTypography,
            shapes = LiquidGlassShapes,
            content = content
        )
    }
}
