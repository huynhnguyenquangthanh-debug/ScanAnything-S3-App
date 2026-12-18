package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.rounded.CellTower
import androidx.compose.material.icons.rounded.Keyboard
import androidx.compose.material.icons.rounded.Nfc
import androidx.compose.material.icons.rounded.SdCard
import androidx.compose.material.icons.rounded.SettingsRemote
import androidx.compose.material.icons.rounded.Tv
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.ui.MainUiState
import com.example.ui.components.LiquidGlassActionButton
import com.example.ui.components.LiquidGlassCard
import com.example.ui.components.LiquidGlassErrorBanner
import com.example.ui.components.LiquidGlassTopHeader
import com.example.ui.components.StatusPillBadge
import com.example.ui.theme.LocalGlassColors
import com.example.ui.theme.MonoFontFamily

@Composable
fun ProtocolsScreen(
    state: MainUiState,
    bottomInsetPadding: Dp,
    onRefreshModules: () -> Unit,
    onOpenSystemTab: () -> Unit,
    onDismissError: () -> Unit,
    modifier: Modifier = Modifier
) {
    val glass = LocalGlassColors.current
    val modules = state.moduleStatus
    val readyCount = listOf(modules.ir, modules.cc1101, modules.rc522, modules.hid, modules.sd, modules.oled).count { it }

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(
            start = 16.dp,
            end = 16.dp,
            bottom = bottomInsetPadding + 20.dp
        ),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item(key = "header") {
            LiquidGlassTopHeader(
                title = stringResource(R.string.protocols_title),
                subtitle = stringResource(R.string.protocols_subtitle),
                connectionState = state.connectionState,
                onStatusClick = onOpenSystemTab
            )
        }

        item(key = "error_banner") {
            LiquidGlassErrorBanner(error = state.activeError, onDismiss = onDismissError)
        }

        // Summary & Refresh bar
        item(key = "summary") {
            LiquidGlassCard(contentPadding = PaddingValues(16.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
                        Text(
                            text = if (modules.loaded) {
                                stringResource(R.string.protocols_summary_count, readyCount, 6)
                            } else {
                                stringResource(R.string.protocols_unknown)
                            },
                            style = MaterialTheme.typography.titleLarge,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Spacer(Modifier.height(2.dp))
                        Text(
                            text = "/api/status",
                            style = MaterialTheme.typography.bodySmall.copy(fontFamily = MonoFontFamily),
                            color = glass.textMuted
                        )
                    }
                    LiquidGlassActionButton(
                        text = stringResource(R.string.protocols_refresh),
                        onClick = onRefreshModules,
                        icon = Icons.Outlined.Refresh,
                        isLoading = state.isLoadingModules,
                        filled = true,
                        accentStart = glass.cyanAccent,
                        accentEnd = glass.cobaltAccent,
                        modifier = Modifier.testTag("protocols_refresh_button")
                    )
                }
            }
        }

        // 4 Expansion Protocol Cards
        item(key = "mod_ir") {
            ProtocolModuleCard(
                title = stringResource(R.string.protocols_ir_title),
                spec = stringResource(R.string.protocols_ir_chip),
                description = stringResource(R.string.protocols_ir_desc),
                icon = Icons.Rounded.SettingsRemote,
                accentColor = glass.roseAccent,
                available = modules.ir,
                loaded = modules.loaded
            )
        }

        item(key = "mod_cc1101") {
            ProtocolModuleCard(
                title = stringResource(R.string.protocols_cc1101_title),
                spec = stringResource(R.string.protocols_cc1101_chip),
                description = stringResource(R.string.protocols_cc1101_desc),
                icon = Icons.Rounded.CellTower,
                accentColor = glass.cyanAccent,
                available = modules.cc1101,
                loaded = modules.loaded
            )
        }

        item(key = "mod_rc522") {
            ProtocolModuleCard(
                title = stringResource(R.string.protocols_rc522_title),
                spec = stringResource(R.string.protocols_rc522_chip),
                description = stringResource(R.string.protocols_rc522_desc),
                icon = Icons.Rounded.Nfc,
                accentColor = glass.violetAccent,
                available = modules.rc522,
                loaded = modules.loaded
            )
        }

        item(key = "mod_hid") {
            ProtocolModuleCard(
                title = stringResource(R.string.protocols_hid_title),
                spec = stringResource(R.string.protocols_hid_chip),
                description = stringResource(R.string.protocols_hid_desc),
                icon = Icons.Rounded.Keyboard,
                accentColor = glass.tealAccent,
                available = modules.hid,
                loaded = modules.loaded
            )
        }

        // Onboard Peripherals (SD & OLED)
        item(key = "peripherals_header") {
            Text(
                text = stringResource(R.string.protocols_peripherals_header),
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.padding(top = 6.dp)
            )
        }

        item(key = "peripherals_row") {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                PeripheralCompactCard(
                    title = stringResource(R.string.protocols_sd_title),
                    subtitle = stringResource(R.string.protocols_sd_desc),
                    icon = Icons.Rounded.SdCard,
                    available = modules.sd,
                    loaded = modules.loaded,
                    modifier = Modifier.weight(1f)
                )
                PeripheralCompactCard(
                    title = stringResource(R.string.protocols_oled_title),
                    subtitle = stringResource(R.string.protocols_oled_desc),
                    icon = Icons.Rounded.Tv,
                    available = modules.oled,
                    loaded = modules.loaded,
                    modifier = Modifier.weight(1f)
                )
            }
        }
    }
}

@Composable
private fun ProtocolModuleCard(
    title: String,
    spec: String,
    description: String,
    icon: ImageVector,
    accentColor: Color,
    available: Boolean,
    loaded: Boolean
) {
    val glass = LocalGlassColors.current
    val isReady = loaded && available
    val statusText = when {
        !loaded -> stringResource(R.string.protocols_unknown)
        available -> stringResource(R.string.protocols_ready)
        else -> stringResource(R.string.protocols_waiting)
    }
    val statusColor = when {
        !loaded -> glass.textMuted
        available -> glass.signalStrong
        else -> glass.signalMedium
    }

    LiquidGlassCard(
        cornerRadius = 14.dp,
        contentPadding = PaddingValues(18.dp),
        subtle = !isReady,
        accentBorder = if (isReady) accentColor else null,
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.Top
        ) {
            Box(
                modifier = Modifier
                    .size(52.dp)
                    .clip(RoundedCornerShape(17.dp))
                    .background(
                        Brush.linearGradient(
                            colors = listOf(
                                accentColor.copy(alpha = if (isReady) 0.34f else 0.12f),
                                accentColor.copy(alpha = if (isReady) 0.12f else 0.04f)
                            )
                        )
                    )
                    .border(
                        width = 1.dp,
                        color = accentColor.copy(alpha = if (isReady) 0.6f else 0.2f),
                        shape = RoundedCornerShape(17.dp)
                    ),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = if (isReady) accentColor else accentColor.copy(alpha = 0.55f),
                    modifier = Modifier.size(26.dp)
                )
            }
            Spacer(Modifier.width(14.dp))
            Column(modifier = Modifier.weight(1f)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = title,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.onSurface,
                        modifier = Modifier.weight(1f).padding(end = 8.dp)
                    )
                    StatusPillBadge(text = statusText, color = statusColor)
                }
                Spacer(Modifier.height(3.dp))
                Text(
                    text = spec,
                    style = MaterialTheme.typography.labelSmall.copy(fontFamily = MonoFontFamily),
                    color = accentColor.copy(alpha = if (isReady) 0.95f else 0.65f)
                )
                Spacer(Modifier.height(6.dp))
                Text(
                    text = description,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

@Composable
private fun PeripheralCompactCard(
    title: String,
    subtitle: String,
    icon: ImageVector,
    available: Boolean,
    loaded: Boolean,
    modifier: Modifier = Modifier
) {
    val glass = LocalGlassColors.current
    val isReady = loaded && available
    val statusText = when {
        !loaded -> stringResource(R.string.protocols_unknown)
        available -> stringResource(R.string.protocols_ready)
        else -> stringResource(R.string.protocols_waiting)
    }
    val statusColor = when {
        !loaded -> glass.textMuted
        available -> glass.signalStrong
        else -> glass.signalMedium
    }

    LiquidGlassCard(
        cornerRadius = 14.dp,
        contentPadding = PaddingValues(14.dp),
        subtle = !isReady,
        accentBorder = if (isReady) glass.skyAccent.copy(alpha = 0.6f) else null,
        modifier = modifier
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = if (isReady) glass.skyAccent else glass.textMuted,
            modifier = Modifier.size(24.dp)
        )
        Spacer(Modifier.height(10.dp))
        Text(
            text = title,
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.SemiBold,
            color = MaterialTheme.colorScheme.onSurface
        )
        Spacer(Modifier.height(2.dp))
        Text(
            text = subtitle,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            minLines = 2
        )
        Spacer(Modifier.height(10.dp))
        StatusPillBadge(text = statusText, color = statusColor)
    }
}
