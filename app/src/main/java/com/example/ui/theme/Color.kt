package com.example.ui.theme

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color

// Flipper Zero inspired palette: matte black shell, safety orange, warm cream.
// Color names kept from the previous theme so screens/components stay untouched.
val AbyssBlack = Color(0xFF0A0A0A)
val MidnightSapphire = Color(0xFF101010)
val DeepObsidianViolet = Color(0xFF0A0A0A)
val SurfaceNavy = Color(0xFF161616)
val SurfaceElevated = Color(0xFF212121)

val SkyCyan = Color(0xFFFF8200)
val ElectricCyan = Color(0xFFFF9E2C)
val CobaltGlow = Color(0xFFFF8200)
val IndigoPulse = Color(0xFFFFB25E)
val OrchidViolet = Color(0xFFFFC98A)
val DeepVioletAccent = Color(0xFFE56E00)
val LiquidTeal = Color(0xFFFF8200)

val TextPrimary = Color(0xFFFFF6E9)
val TextSecondary = Color(0xFFD8C7AE)
val TextMuted = Color(0xFF9A8A72)

val OnCyanDark = Color(0xFF1A0E00)
val CyanContainer = Color(0xFF3A2200)
val OnCyanContainer = Color(0xFFFFD9AE)
val OnVioletDark = Color(0xFF1A0E00)
val VioletContainer = Color(0xFF2E2A24)
val OnVioletContainer = Color(0xFFFFE9CF)
val OnTealDark = Color(0xFF1A0E00)

val RoseError = Color(0xFFFF5A4E)
val CrimsonError = Color(0xFFE63B2E)
val OnRoseDark = Color(0xFF2A0500)
val RoseContainer = Color(0xFF40120C)
val OnRoseContainer = Color(0xFFFFD5CF)

val OutlineSlate = Color(0xFF4A4034)
val OutlineSubtle = Color(0xFF2E2A24)

// Signal & Status Semantic Colors
val SignalGreen = Color(0xFF7BD88F)
val SignalAmber = Color(0xFFFFB020)
val SignalRed = Color(0xFFFF5A4E)

// RGB LED Quick Swatch Colors (display representation)
val LedSwatchRed = Color(0xFFFF3B5C)
val LedSwatchOrange = Color(0xFFFF8A2B)
val LedSwatchAmber = Color(0xFFFFCE3A)
val LedSwatchGreen = Color(0xFF2EE58B)
val LedSwatchCyan = Color(0xFF22D3EE)
val LedSwatchBlue = Color(0xFF3B82F6)
val LedSwatchIndigo = Color(0xFF6D5BFF)
val LedSwatchPurple = Color(0xFFB35CFF)
val LedSwatchPink = Color(0xFFFF5CA8)
val LedSwatchWhite = Color(0xFFF2F6FF)
val LedSwatchOff = Color(0xFF26221C)

@Immutable
data class ExtendedGlassColors(
    val bgTop: Color = AbyssBlack,
    val bgMid: Color = MidnightSapphire,
    val bgBottom: Color = DeepObsidianViolet,
    val orbCyan: Color = Color(0x00000000),
    val orbViolet: Color = Color(0x00000000),
    val orbCobalt: Color = Color(0x00000000),
    val glassFillTop: Color = Color(0xFF171512),
    val glassFillMid: Color = Color(0xFF141311),
    val glassFillBottom: Color = Color(0xFF141311),
    val glassSubtleFillTop: Color = Color(0xFF181818),
    val glassSubtleFillBottom: Color = Color(0xFF121212),
    val glassBorderTop: Color = Color(0x2EFFF6E9),
    val glassBorderMid: Color = Color(0x1EFFF6E9),
    val glassBorderBottom: Color = Color(0x26FFF6E9),
    val glassSpecular: Color = Color(0x00000000),
    val glassDockFillTop: Color = Color(0xFF161616),
    val glassDockFillBottom: Color = Color(0xFF0E0E0E),
    val glassDockActiveTop: Color = Color(0xFFFF8200),
    val glassDockActiveBottom: Color = Color(0xFFE56E00),
    val glassDockActiveBorder: Color = Color(0xFFFF9E2C),
    val glassAlertFillTop: Color = Color(0xFF33120C),
    val glassAlertFillBottom: Color = Color(0xFF240D09),
    val glassAlertBorderTop: Color = Color(0x99FF5A4E),
    val glassAlertBorderBottom: Color = Color(0x40E63B2E),
    val glassDialogFillTop: Color = Color(0xFF1E1E1E),
    val glassDialogFillBottom: Color = Color(0xFF141414),
    val glassInputFill: Color = Color(0xFF0E0E0E),
    val signalStrong: Color = SignalGreen,
    val signalMedium: Color = SignalAmber,
    val signalWeak: Color = SignalRed,
    val demoAccent: Color = SignalAmber,
    val cyanAccent: Color = ElectricCyan,
    val skyAccent: Color = SkyCyan,
    val cobaltAccent: Color = CobaltGlow,
    val indigoAccent: Color = IndigoPulse,
    val violetAccent: Color = OrchidViolet,
    val deepViolet: Color = DeepVioletAccent,
    val tealAccent: Color = LiquidTeal,
    val roseAccent: Color = RoseError,
    val textMuted: Color = TextMuted,
    val chartGrid: Color = Color(0x1EFFF6E9),
    val chartBarEmpty: Color = Color(0x14FFF6E9)
)

val LocalGlassColors = staticCompositionLocalOf { ExtendedGlassColors() }

// --- Flipper industrial palette (from design spec) ---
val FlipperBg = Color(0xFF0D0E10)
val FlipperSurface = Color(0xFF17191D)
val FlipperSurfaceAlt = Color(0xFF1F2227)
val FlipperFrameDark = Color(0xFF2B2F36)
val FlipperFrameLight = Color(0xFF454A54)
val FlipperOrange = Color(0xFFFF7A00)
val FlipperOrangeGlow = Color(0xFFFF9A2E)
val FlipperOrangeDim = Color(0xFF4A280B)
val FlipperBannerBg = Color(0xFFE8862E)
val FlipperTextPrimary = Color(0xFFF2ECE4)
val FlipperTextMuted = Color(0xFF9AA0A6)
val FlipperTextOnOrange = Color(0xFF120C06)
val FlipperLedRed = Color(0xFFFF3B30)
val FlipperLedGreen = Color(0xFF34C759)
val FlipperGridLine = Color(0xFF1D2025)
