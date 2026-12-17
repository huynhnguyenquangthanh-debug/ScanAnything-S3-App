package com.example.ui.theme

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color

// Core Cosmic Midnight & Liquid Glass Palette
val AbyssBlack = Color(0xFF050814)
val MidnightSapphire = Color(0xFF0A1128)
val DeepObsidianViolet = Color(0xFF130B2E)
val SurfaceNavy = Color(0xFF0D152C)
val SurfaceElevated = Color(0xFF162040)

val SkyCyan = Color(0xFF38BDF8)
val ElectricCyan = Color(0xFF22D3EE)
val CobaltGlow = Color(0xFF3B82F6)
val IndigoPulse = Color(0xFF6366F1)
val OrchidViolet = Color(0xFFA78BFA)
val DeepVioletAccent = Color(0xFF7C3AED)
val LiquidTeal = Color(0xFF2DD4BF)

val TextPrimary = Color(0xFFF4F7FF)
val TextSecondary = Color(0xFFA9B7D4)
val TextMuted = Color(0xFF7484A6)

val OnCyanDark = Color(0xFF031522)
val CyanContainer = Color(0xFF0D3554)
val OnCyanContainer = Color(0xFFCFF0FF)
val OnVioletDark = Color(0xFF1B0F3A)
val VioletContainer = Color(0xFF2D1E5B)
val OnVioletContainer = Color(0xFFEBE2FF)
val OnTealDark = Color(0xFF03231F)

val RoseError = Color(0xFFFB7185)
val CrimsonError = Color(0xFFEF4444)
val OnRoseDark = Color(0xFF3A0612)
val RoseContainer = Color(0xFF4C0D1E)
val OnRoseContainer = Color(0xFFFFD8DF)

val OutlineSlate = Color(0xFF3D4F73)
val OutlineSubtle = Color(0xFF25324E)

// Signal & Status Semantic Colors
val SignalGreen = Color(0xFF34D399)
val SignalAmber = Color(0xFFFBBF24)
val SignalRed = Color(0xFFF87171)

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
val LedSwatchOff = Color(0xFF1A2238)

@Immutable
data class ExtendedGlassColors(
    val bgTop: Color = AbyssBlack,
    val bgMid: Color = MidnightSapphire,
    val bgBottom: Color = DeepObsidianViolet,
    val orbCyan: Color = Color(0x2422D3EE),
    val orbViolet: Color = Color(0x288B5CF6),
    val orbCobalt: Color = Color(0x223B82F6),
    val glassFillTop: Color = Color(0x24FFFFFF),
    val glassFillMid: Color = Color(0x8E101933),
    val glassFillBottom: Color = Color(0x660B1124),
    val glassSubtleFillTop: Color = Color(0x18FFFFFF),
    val glassSubtleFillBottom: Color = Color(0x66121C38),
    val glassBorderTop: Color = Color(0x52FFFFFF),
    val glassBorderMid: Color = Color(0x2438BDF8),
    val glassBorderBottom: Color = Color(0x16FFFFFF),
    val glassSpecular: Color = Color(0x3DFFFFFF),
    val glassDockFillTop: Color = Color(0xD9141E3C),
    val glassDockFillBottom: Color = Color(0xE80A1024),
    val glassDockActiveTop: Color = Color(0x4738BDF8),
    val glassDockActiveBottom: Color = Color(0x338B5CF6),
    val glassDockActiveBorder: Color = Color(0x7093C5FD),
    val glassAlertFillTop: Color = Color(0xB8561024),
    val glassAlertFillBottom: Color = Color(0xA62D0814),
    val glassAlertBorderTop: Color = Color(0x99FB7185),
    val glassAlertBorderBottom: Color = Color(0x40EF4444),
    val glassDialogFillTop: Color = Color(0xF2151F3E),
    val glassDialogFillBottom: Color = Color(0xF50B1125),
    val glassInputFill: Color = Color(0x70091024),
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
    val chartGrid: Color = Color(0x1EFFFFFF),
    val chartBarEmpty: Color = Color(0x14FFFFFF)
)

val LocalGlassColors = staticCompositionLocalOf { ExtendedGlassColors() }
