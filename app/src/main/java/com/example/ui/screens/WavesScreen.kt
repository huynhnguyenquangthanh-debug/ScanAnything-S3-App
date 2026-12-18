package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.BookmarkAdd
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.LockOpen
import androidx.compose.material.icons.outlined.PhoneIphone
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Videocam
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Bluetooth
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.LockOpen
import androidx.compose.material.icons.rounded.Radar
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material.icons.rounded.Wifi
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.ConnectionState
import com.example.data.QuickFilter
import com.example.data.RogueApAlert
import com.example.data.ScanMode
import com.example.data.ScannedDeviceItem
import com.example.data.SignalStrength
import com.example.data.toSignalStrength
import com.example.ui.MainUiState
import com.example.ui.components.ChannelAnalyzerChart
import com.example.ui.components.LiquidGlassActionButton
import com.example.ui.components.LiquidGlassAlertCard
import com.example.ui.components.FlipperCard
import com.example.ui.components.FlipperButton
import com.example.ui.components.FlipperLed
import com.example.ui.components.PixelDolphin
import com.example.ui.components.FlipperLcdPanel
import com.example.ui.components.LiquidGlassCard
import com.example.ui.components.LiquidGlassChip
import com.example.ui.components.LiquidGlassErrorBanner
import com.example.ui.components.LiquidGlassTextField
import com.example.ui.components.LiquidGlassTopHeader
import com.example.ui.components.StatusPillBadge
import com.example.ui.theme.LocalGlassColors
import com.example.ui.theme.MonoFontFamily
import com.example.ui.theme.FlipperBannerBg
import com.example.ui.theme.FlipperLedGreen
import com.example.ui.theme.FlipperLedRed
import com.example.ui.theme.FlipperOrange
import com.example.ui.theme.FlipperOrangeGlow
import com.example.ui.theme.FlipperTextMuted
import com.example.ui.theme.FlipperTextOnOrange

@Composable
fun WavesScreen(
    state: MainUiState,
    bottomInsetPadding: Dp,
    onScanWifi: () -> Unit,
    onScanBle: () -> Unit,
    onToggleAutoRefresh: (Boolean) -> Unit,
    onSelectInterval: (Int) -> Unit,
    onSearchChange: (String) -> Unit,
    onSelectFilter: (QuickFilter) -> Unit,
    onToggleChannel: (Int) -> Unit,
    onResetFilters: () -> Unit,
    onSaveAliasClick: (mac: String, currentAlias: String?) -> Unit,
    onExportCsv: () -> Unit,
    onEnableDemoMode: () -> Unit,
    onRetryConnect: () -> Unit,
    onOpenSystemTab: () -> Unit,
    onDismissError: () -> Unit,
    modifier: Modifier = Modifier
) {
    val glass = LocalGlassColors.current
    val filtered = remember(
        state.scanMode,
        state.wifiNetworks,
        state.bleDevices,
        state.aliases,
        state.searchQuery,
        state.selectedFilter,
        state.selectedChannel
    ) { state.filteredDevices }

    val rogueAlerts = remember(state.wifiNetworks) { state.rogueAlerts }
    val channelCounts = remember(state.wifiNetworks) { state.channelCounts }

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
            val subtitle = state.lastUpdatedLabel?.let {
                stringResource(R.string.waves_last_updated, it)
            } ?: stringResource(R.string.app_subtitle)
            LiquidGlassTopHeader(
                title = stringResource(R.string.app_name),
                subtitle = subtitle,
                connectionState = state.connectionState,
                onStatusClick = onOpenSystemTab
            )
        }

        item(key = "flipper_banner") {
            FlipperCard(
                borderColor = com.example.ui.theme.FlipperOrange,
                backgroundColor = com.example.ui.theme.FlipperBannerBg,
                glowColor = com.example.ui.theme.FlipperOrange,
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    PixelDolphin(pixelSize = 3.6.dp)
                    Spacer(Modifier.width(14.dp))
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Text(
                            text = "CH\u00C0O TH\u00C0NH!",
                            color = com.example.ui.theme.FlipperTextOnOrange,
                            fontWeight = FontWeight.ExtraBold,
                            fontFamily = MonoFontFamily,
                            fontSize = 18.sp
                        )
                        Text(
                            text = "ESP32-S3 READY!",
                            color = com.example.ui.theme.FlipperTextOnOrange,
                            fontWeight = FontWeight.Bold,
                            fontFamily = MonoFontFamily,
                            fontSize = 13.sp
                        )
                        Text(
                            text = "Wi-Fi: ${state.wifiNetworks.size}  BLE: ${state.bleDevices.size}",
                            color = com.example.ui.theme.FlipperTextOnOrange,
                            fontFamily = MonoFontFamily,
                            fontSize = 11.sp
                        )
                    }
                    FlipperLed(color = com.example.ui.theme.FlipperLedGreen, size = 10.dp)
                }
            }
        }

        item(key = "flipper_modules") {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                FlipperCard(modifier = Modifier.weight(1f)) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "SUB-GHz (RF)",
                                color = com.example.ui.theme.FlipperOrangeGlow,
                                fontFamily = MonoFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 12.sp
                            )
                            FlipperLed(color = com.example.ui.theme.FlipperOrange)
                        }
                        Text(
                            text = "433.92 MHz",
                            color = com.example.ui.theme.FlipperTextMuted,
                            fontFamily = MonoFontFamily,
                            fontSize = 11.sp
                        )
                        FlipperButton(
                            text = "QU\u00C9T",
                            isPrimary = false,
                            modifier = Modifier.fillMaxWidth(),
                            onClick = onScanWifi
                        )
                    }
                }
                FlipperCard(modifier = Modifier.weight(1f)) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "INFRARED (IR)",
                                color = com.example.ui.theme.FlipperOrangeGlow,
                                fontFamily = MonoFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 12.sp
                            )
                            FlipperLed(color = com.example.ui.theme.FlipperLedRed)
                        }
                        Text(
                            text = "\u0110\u1ECDc / Ph\u00E1t m\u00E3",
                            color = com.example.ui.theme.FlipperTextMuted,
                            fontFamily = MonoFontFamily,
                            fontSize = 11.sp
                        )
                        FlipperButton(
                            text = "H\u1ECCC L\u1EC6NH",
                            isPrimary = true,
                            modifier = Modifier.fillMaxWidth(),
                            onClick = onOpenSystemTab
                        )
                    }
                }
            }
        }

        item(key = "error_banner") {
            LiquidGlassErrorBanner(error = state.activeError, onDismiss = onDismissError)
        }

        // Primary Scan Controls Card
        item(key = "scan_controls") {
            LiquidGlassCard(contentPadding = PaddingValues(14.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    val isWifiScanning = state.isScanning && state.scanningMode == ScanMode.WIFI
                    val isBleScanning = state.isScanning && state.scanningMode == ScanMode.BLE
                    LiquidGlassActionButton(
                        text = stringResource(if (isWifiScanning) R.string.waves_scanning_wifi else R.string.waves_scan_wifi),
                        onClick = onScanWifi,
                        icon = Icons.Rounded.Wifi,
                        isLoading = isWifiScanning,
                        enabled = !state.isUploadingOta,
                        filled = state.scanMode == ScanMode.WIFI,
                        accentStart = glass.cyanAccent,
                        accentEnd = glass.cobaltAccent,
                        modifier = Modifier
                            .weight(1f)
                            .testTag("scan_wifi_button")
                    )
                    LiquidGlassActionButton(
                        text = stringResource(if (isBleScanning) R.string.waves_scanning_ble else R.string.waves_scan_ble),
                        onClick = onScanBle,
                        icon = Icons.Rounded.Bluetooth,
                        isLoading = isBleScanning,
                        enabled = !state.isUploadingOta,
                        filled = state.scanMode == ScanMode.BLE,
                        accentStart = glass.indigoAccent,
                        accentEnd = glass.deepViolet,
                        modifier = Modifier
                            .weight(1f)
                            .testTag("scan_ble_button")
                    )
                }

                Spacer(Modifier.height(10.dp))

                // Auto-Refresh Row
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.weight(1f)
                    ) {
                        val cdAuto = stringResource(R.string.cd_auto_refresh)
                        Switch(
                            checked = state.autoRefreshEnabled,
                            onCheckedChange = onToggleAutoRefresh,
                            colors = SwitchDefaults.colors(
                                checkedThumbColor = Color.White,
                                checkedTrackColor = glass.skyAccent.copy(alpha = 0.72f),
                                uncheckedThumbColor = MaterialTheme.colorScheme.onSurfaceVariant,
                                uncheckedTrackColor = glass.glassInputFill,
                                uncheckedBorderColor = glass.glassBorderTop.copy(alpha = 0.25f)
                            ),
                            modifier = Modifier
                                .semantics { contentDescription = cdAuto }
                                .testTag("auto_refresh_switch")
                        )
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = stringResource(R.string.waves_auto_refresh),
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onSurface,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }

                    Row(
                        horizontalArrangement = Arrangement.spacedBy(0.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        listOf(5, 10, 30).forEach { sec ->
                            IntervalPill(
                                label = stringResource(R.string.waves_interval_seconds, sec),
                                selected = state.autoRefreshIntervalSec == sec,
                                enabled = state.autoRefreshEnabled,
                                onClick = { onSelectInterval(sec) },
                                modifier = Modifier.testTag("interval_${sec}s_chip")
                            )
                        }
                    }
                }
            }
        }

        // Rogue AP / Evil Twin Alert
        item(key = "rogue_alert") {
            AnimatedVisibility(
                visible = state.scanMode == ScanMode.WIFI && rogueAlerts.isNotEmpty(),
                enter = fadeIn() + expandVertically(),
                exit = fadeOut() + shrinkVertically()
            ) {
                RogueApAlertBanner(alerts = rogueAlerts)
            }
        }

        // Wi-Fi Channel Density Analyzer (1-13)
        item(key = "channel_chart") {
            AnimatedVisibility(
                visible = state.scanMode == ScanMode.WIFI,
                enter = fadeIn() + expandVertically(),
                exit = fadeOut() + shrinkVertically()
            ) {
                ChannelAnalyzerChart(
                    channelCounts = channelCounts,
                    selectedChannel = state.selectedChannel,
                    onToggleChannel = onToggleChannel
                )
            }
        }

        // Search & Quick Filter Chips
        item(key = "search_filters") {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                LiquidGlassTextField(
                    value = state.searchQuery,
                    onValueChange = onSearchChange,
                    placeholder = stringResource(R.string.waves_search_placeholder),
                    leadingIcon = Icons.Outlined.Search,
                    onClear = { onSearchChange("") },
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("waves_search_input")
                )

                val filters = remember(state.scanMode) {
                    if (state.scanMode == ScanMode.WIFI) {
                        listOf(
                            QuickFilter.ALL,
                            QuickFilter.APPLE,
                            QuickFilter.IOT_CAMERA,
                            QuickFilter.OPEN,
                            QuickFilter.SAVED
                        )
                    } else {
                        listOf(
                            QuickFilter.ALL,
                            QuickFilter.APPLE,
                            QuickFilter.IOT_CAMERA,
                            QuickFilter.SAVED
                        )
                    }
                }

                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    items(filters, key = { it.name }) { filter ->
                        val (labelRes, icon) = when (filter) {
                            QuickFilter.ALL -> R.string.waves_filter_all to null
                            QuickFilter.APPLE -> R.string.waves_filter_apple to Icons.Outlined.PhoneIphone
                            QuickFilter.IOT_CAMERA -> R.string.waves_filter_iot to Icons.Outlined.Videocam
                            QuickFilter.OPEN -> R.string.waves_filter_open to Icons.Outlined.LockOpen
                            QuickFilter.SAVED -> R.string.waves_filter_saved to Icons.Rounded.Bookmark
                        }
                        LiquidGlassChip(
                            label = stringResource(labelRes),
                            selected = state.selectedFilter == filter,
                            onClick = { onSelectFilter(filter) },
                            leadingIcon = icon,
                            modifier = Modifier.testTag("filter_${filter.name.lowercase()}")
                        )
                    }
                }
            }
        }

        // List Header + Export CSV button
        item(key = "list_header") {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 2.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = stringResource(
                        if (state.scanMode == ScanMode.WIFI) R.string.waves_list_header_wifi else R.string.waves_list_header_ble,
                        filtered.size
                    ),
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onBackground
                )

                ExportCsvButton(
                    enabled = filtered.isNotEmpty(),
                    onClick = onExportCsv,
                    modifier = Modifier.testTag("export_csv_button")
                )
            }
        }

        // Device list or contextual empty state
        if (filtered.isEmpty()) {
            item(key = "empty_state") {
                val rawCount = if (state.scanMode == ScanMode.WIFI) state.wifiNetworks.size else state.bleDevices.size
                when {
                    rawCount > 0 && state.hasActiveWaveFilters -> {
                        NoMatchEmptyCard(onResetFilters = onResetFilters)
                    }
                    state.connectionState == ConnectionState.OFFLINE && !state.demoMode -> {
                        OfflineWelcomeCard(
                            baseUrl = state.baseUrl,
                            onEnableDemo = onEnableDemoMode,
                            onRetry = onRetryConnect
                        )
                    }
                    else -> {
                        ReadyToScanCard(
                            scanMode = state.scanMode,
                            isScanning = state.isScanning,
                            onScan = { if (state.scanMode == ScanMode.WIFI) onScanWifi() else onScanBle() }
                        )
                    }
                }
            }
        } else {
            items(
                items = filtered,
                key = { "${it.mode.name}_${it.mac}" }
            ) { item ->
                DeviceGlassCard(
                    item = item,
                    onSaveAlias = { onSaveAliasClick(item.mac, item.alias) }
                )
            }
        }
    }
}

@Composable
private fun IntervalPill(
    label: String,
    selected: Boolean,
    enabled: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val glass = LocalGlassColors.current
    val alpha = if (enabled) 1f else 0.55f
    val shape = CircleShape
    Box(
        modifier = modifier
            .size(48.dp)
            .clickable(
                interactionSource = remember { MutableInteractionSource() },
                indication = ripple(bounded = false, radius = 22.dp, color = Color.White.copy(alpha = 0.25f)),
                onClick = onClick
            ),
        contentAlignment = Alignment.Center
    ) {
        Box(
            modifier = Modifier
                .size(width = 40.dp, height = 30.dp)
                .clip(shape)
                .background(
                    if (selected) glass.skyAccent.copy(alpha = 0.28f * alpha)
                    else glass.glassInputFill.copy(alpha = 0.7f * alpha)
                )
                .border(
                    width = 1.dp,
                    color = if (selected) glass.skyAccent.copy(alpha = 0.7f * alpha)
                    else glass.glassBorderBottom.copy(alpha = alpha),
                    shape = shape
                ),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall.copy(fontFamily = MonoFontFamily),
                color = (if (selected) Color.White else MaterialTheme.colorScheme.onSurfaceVariant).copy(alpha = alpha),
                fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium
            )
        }
    }
}

@Composable
private fun ExportCsvButton(
    enabled: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val glass = LocalGlassColors.current
    val alpha = if (enabled) 1f else 0.4f
    val shape = CircleShape
    Box(
        modifier = modifier.heightIn(min = 48.dp),
        contentAlignment = Alignment.Center
    ) {
        Row(
            modifier = Modifier
                .minimumInteractiveComponentSize()
                .height(34.dp)
                .clip(shape)
                .background(glass.glassSubtleFillTop.copy(alpha = alpha))
                .border(1.dp, glass.glassBorderTop.copy(alpha = 0.28f * alpha), shape)
                .clickable(
                    enabled = enabled,
                    interactionSource = remember { MutableInteractionSource() },
                    indication = ripple(color = Color.White.copy(alpha = 0.25f)),
                    onClick = onClick
                )
                .padding(horizontal = 12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                imageVector = Icons.Outlined.Download,
                contentDescription = null,
                tint = glass.skyAccent.copy(alpha = alpha),
                modifier = Modifier.size(15.dp)
            )
            Spacer(Modifier.width(5.dp))
            Text(
                text = stringResource(R.string.waves_export_csv),
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurface.copy(alpha = alpha)
            )
        }
    }
}

@Composable
private fun RogueApAlertBanner(alerts: List<RogueApAlert>) {
    val glass = LocalGlassColors.current
    LiquidGlassAlertCard(
        modifier = Modifier
            .fillMaxWidth()
            .testTag("rogue_ap_alert_banner")
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier
                    .size(34.dp)
                    .clip(CircleShape)
                    .background(glass.signalWeak.copy(alpha = 0.22f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Rounded.WarningAmber,
                    contentDescription = null,
                    tint = glass.roseAccent,
                    modifier = Modifier.size(20.dp)
                )
            }
            Spacer(Modifier.width(10.dp))
            Text(
                text = stringResource(R.string.waves_rogue_title),
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onErrorContainer,
                fontWeight = FontWeight.Bold
            )
        }
        Spacer(Modifier.height(6.dp))
        Text(
            text = stringResource(R.string.waves_rogue_body, alerts.size),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onErrorContainer.copy(alpha = 0.9f)
        )
        Spacer(Modifier.height(6.dp))
        val openLabel = stringResource(R.string.waves_enc_open)
        alerts.forEach { alert ->
            val encList = alert.encryptionTypes.joinToString(" / ") {
                if (it == "OPEN") openLabel else it
            }
            Text(
                text = "• " + stringResource(R.string.waves_rogue_item, alert.ssid, encList),
                style = MaterialTheme.typography.bodySmall.copy(fontFamily = MonoFontFamily),
                color = Color.White,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.padding(top = 2.dp)
            )
        }
    }
}

@Composable
private fun DeviceGlassCard(
    item: ScannedDeviceItem,
    onSaveAlias: () -> Unit
) {
    val glass = LocalGlassColors.current
    val strength = item.rssi.toSignalStrength()
    val signalColor = when (strength) {
        SignalStrength.STRONG -> glass.signalStrong
        SignalStrength.MEDIUM -> glass.signalMedium
        SignalStrength.WEAK -> glass.signalWeak
    }
    val hasAlias = !item.alias.isNullOrBlank()
    val displayTitle = when {
        hasAlias -> item.alias!!
        item.rawName.isNotBlank() -> item.rawName
        item.mode == ScanMode.WIFI -> stringResource(R.string.waves_hidden_ssid)
        else -> stringResource(R.string.waves_unnamed_ble)
    }

    LiquidGlassCard(
        cornerRadius = 14.dp,
        contentPadding = PaddingValues(14.dp),
        subtle = !item.isRogueSuspect,
        accentBorder = when {
            item.isRogueSuspect -> glass.roseAccent
            hasAlias -> glass.skyAccent.copy(alpha = 0.7f)
            else -> null
        },
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // Left Signal Meter & Icon
            Box(
                modifier = Modifier
                    .size(44.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(signalColor.copy(alpha = 0.14f))
                    .border(1.dp, signalColor.copy(alpha = 0.35f), RoundedCornerShape(14.dp)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = if (item.mode == ScanMode.WIFI) Icons.Rounded.Wifi else Icons.Rounded.Bluetooth,
                    contentDescription = stringResource(R.string.cd_device_icon),
                    tint = signalColor,
                    modifier = Modifier.size(22.dp)
                )
            }

            Spacer(Modifier.width(12.dp))

            // Middle Details
            Column(modifier = Modifier.weight(1f)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = "\u25B8 " + displayTitle,
                        style = MaterialTheme.typography.titleMedium,
                        color = if (!hasAlias && item.rawName.isBlank()) MaterialTheme.colorScheme.onSurfaceVariant
                        else MaterialTheme.colorScheme.onSurface,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f, fill = false)
                    )
                    if (hasAlias) {
                        Icon(
                            imageVector = Icons.Rounded.Bookmark,
                            contentDescription = null,
                            tint = glass.skyAccent,
                            modifier = Modifier.size(14.dp)
                        )
                    }
                }

                if (hasAlias && item.rawName.isNotBlank()) {
                    Text(
                        text = item.rawName,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }

                Spacer(Modifier.height(2.dp))
                Text(
                    text = buildString {
                        append(item.mac)
                        if (item.vendor.isNotBlank()) {
                            append(" • ")
                            append(item.vendor)
                        }
                    },
                    style = MaterialTheme.typography.bodySmall.copy(
                        fontFamily = MonoFontFamily,
                        fontSize = 11.5.sp
                    ),
                    color = glass.textMuted,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )

                Spacer(Modifier.height(8.dp))

                // Metadata pills row
                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (item.channel != null) {
                        MetaMiniTag(
                            text = stringResource(R.string.waves_channel_short, item.channel),
                            tint = glass.skyAccent
                        )
                    }
                    if (item.encryption != null) {
                        val encText = if (item.isOpen) stringResource(R.string.waves_enc_open) else item.encryption
                        MetaMiniTag(
                            text = encText,
                            tint = if (item.isOpen) glass.signalMedium else glass.violetAccent,
                            icon = if (item.isOpen) Icons.Rounded.LockOpen else Icons.Rounded.Lock
                        )
                    }
                    if (item.isRogueSuspect) {
                        MetaMiniTag(
                            text = stringResource(R.string.waves_rogue_chip),
                            tint = glass.roseAccent
                        )
                    }
                }
            }

            Spacer(Modifier.width(8.dp))

            // Right RSSI & Save Alias
            Column(
                horizontalAlignment = Alignment.End,
                verticalArrangement = Arrangement.SpaceBetween
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    SignalBars(rssi = item.rssi, color = signalColor)
                    Spacer(Modifier.width(5.dp))
                    Text(
                        text = stringResource(R.string.waves_rssi_dbm, item.rssi),
                        style = MaterialTheme.typography.labelLarge.copy(
                            fontFamily = MonoFontFamily,
                            fontSize = 12.5.sp
                        ),
                        color = signalColor,
                        fontWeight = FontWeight.Bold
                    )
                }
                Spacer(Modifier.height(4.dp))
                val saveCd = stringResource(R.string.cd_save_alias, item.mac)
                Box(
                    modifier = Modifier.heightIn(min = 48.dp),
                    contentAlignment = Alignment.CenterEnd
                ) {
                    Row(
                        modifier = Modifier
                            .minimumInteractiveComponentSize()
                            .height(30.dp)
                            .clip(CircleShape)
                            .background(
                                if (hasAlias) glass.skyAccent.copy(alpha = 0.2f)
                                else glass.glassSubtleFillTop
                            )
                            .border(
                                1.dp,
                                if (hasAlias) glass.skyAccent.copy(alpha = 0.55f)
                                else glass.glassBorderTop.copy(alpha = 0.25f),
                                CircleShape
                            )
                            .clickable(
                                interactionSource = remember { MutableInteractionSource() },
                                indication = ripple(color = Color.White.copy(alpha = 0.25f)),
                                onClick = onSaveAlias
                            )
                            .semantics { contentDescription = saveCd }
                            .padding(horizontal = 10.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = if (hasAlias) Icons.Rounded.Bookmark else Icons.Outlined.BookmarkAdd,
                            contentDescription = null,
                            tint = if (hasAlias) glass.skyAccent else MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(13.dp)
                        )
                        Spacer(Modifier.width(4.dp))
                        Text(
                            text = stringResource(
                                if (hasAlias) R.string.waves_action_edit_alias else R.string.waves_action_save
                            ),
                            style = MaterialTheme.typography.labelSmall,
                            color = if (hasAlias) Color.White else MaterialTheme.colorScheme.onSurface
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun MetaMiniTag(
    text: String,
    tint: Color,
    icon: androidx.compose.ui.graphics.vector.ImageVector? = null
) {
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(8.dp))
            .background(tint.copy(alpha = 0.13f))
            .border(0.75.dp, tint.copy(alpha = 0.34f), RoundedCornerShape(8.dp))
            .padding(horizontal = 7.dp, vertical = 3.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        if (icon != null) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = tint,
                modifier = Modifier.size(11.dp)
            )
            Spacer(Modifier.width(3.dp))
        }
        Text(
            text = text,
            style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.5.sp),
            color = tint,
            maxLines = 1
        )
    }
}

@Composable
private fun SignalBars(rssi: Int, color: Color) {
    val activeBars = when {
        rssi >= -55 -> 4
        rssi >= -66 -> 3
        rssi >= -78 -> 2
        else -> 1
    }
    val inactive = LocalGlassColors.current.chartBarEmpty
    val cd = stringResource(R.string.cd_signal_level, rssi)
    Canvas(
        modifier = Modifier
            .size(width = 16.dp, height = 13.dp)
            .semantics { contentDescription = cd }
    ) {
        val gap = 2.dp.toPx()
        val barW = (size.width - gap * 3f) / 4f
        val heights = floatArrayOf(0.35f, 0.56f, 0.78f, 1f)
        for (i in 0..3) {
            val h = size.height * heights[i]
            drawRoundRect(
                color = if (i < activeBars) color else inactive,
                topLeft = Offset(i * (barW + gap), size.height - h),
                size = Size(barW, h),
                cornerRadius = CornerRadius(1.5.dp.toPx(), 1.5.dp.toPx())
            )
        }
    }
}

@Composable
private fun OfflineWelcomeCard(
    baseUrl: String,
    onEnableDemo: () -> Unit,
    onRetry: () -> Unit
) {
    val glass = LocalGlassColors.current
    LiquidGlassCard(
        contentPadding = PaddingValues(0.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(148.dp)
        ) {
            Image(
                painter = painterResource(id = R.drawable.img_esp32_hero_1797488513424),
                contentDescription = stringResource(R.string.cd_esp32_banner),
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize()
            )
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.verticalGradient(
                            colors = listOf(Color.Transparent, glass.glassFillMid.copy(alpha = 0.92f))
                        )
                    )
            )
        }
        Column(modifier = Modifier.padding(start = 18.dp, end = 18.dp, bottom = 18.dp)) {
            Text(
                text = stringResource(R.string.waves_empty_offline_title),
                style = MaterialTheme.typography.titleLarge,
                color = MaterialTheme.colorScheme.onSurface
            )
            Spacer(Modifier.height(6.dp))
            Text(
                text = stringResource(R.string.waves_empty_offline_body, baseUrl),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(Modifier.height(16.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                LiquidGlassActionButton(
                    text = stringResource(R.string.waves_empty_enable_demo),
                    onClick = onEnableDemo,
                    icon = Icons.Rounded.AutoAwesome,
                    filled = true,
                    accentStart = glass.violetAccent,
                    accentEnd = glass.cobaltAccent,
                    modifier = Modifier
                        .weight(1f)
                        .testTag("enable_demo_quick_button")
                )
                LiquidGlassActionButton(
                    text = stringResource(R.string.waves_empty_retry),
                    onClick = onRetry,
                    icon = Icons.Outlined.Refresh,
                    filled = false,
                    accentStart = glass.skyAccent,
                    modifier = Modifier
                        .weight(1f)
                        .testTag("retry_connect_button")
                )
            }
        }
    }
}

@Composable
private fun NoMatchEmptyCard(onResetFilters: () -> Unit) {
    val glass = LocalGlassColors.current
    LiquidGlassCard(
        modifier = Modifier.fillMaxWidth(),
        contentPadding = PaddingValues(24.dp)
    ) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Icon(
                imageVector = Icons.Outlined.Search,
                contentDescription = null,
                tint = glass.skyAccent,
                modifier = Modifier.size(34.dp)
            )
            Spacer(Modifier.height(10.dp))
            Text(
                text = stringResource(R.string.waves_empty_no_match_title),
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = stringResource(R.string.waves_empty_no_match_body),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(Modifier.height(14.dp))
            LiquidGlassActionButton(
                text = stringResource(R.string.waves_empty_reset_filter),
                onClick = onResetFilters,
                filled = false,
                accentStart = glass.skyAccent,
                modifier = Modifier.testTag("reset_filters_button")
            )
        }
    }
}

@Composable
private fun ReadyToScanCard(
    scanMode: ScanMode,
    isScanning: Boolean,
    onScan: () -> Unit
) {
    val glass = LocalGlassColors.current
    LiquidGlassCard(
        modifier = Modifier.fillMaxWidth(),
        contentPadding = PaddingValues(24.dp)
    ) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Icon(
                imageVector = Icons.Rounded.Radar,
                contentDescription = null,
                tint = glass.skyAccent,
                modifier = Modifier.size(36.dp)
            )
            Spacer(Modifier.height(10.dp))
            Text(
                text = stringResource(R.string.waves_empty_no_scan_title),
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = stringResource(R.string.waves_empty_no_scan_body),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(Modifier.height(14.dp))
            LiquidGlassActionButton(
                text = stringResource(
                    if (scanMode == ScanMode.WIFI) R.string.waves_scan_wifi else R.string.waves_scan_ble
                ),
                onClick = onScan,
                isLoading = isScanning,
                filled = true,
                accentStart = if (scanMode == ScanMode.WIFI) glass.cyanAccent else glass.indigoAccent,
                accentEnd = if (scanMode == ScanMode.WIFI) glass.cobaltAccent else glass.deepViolet
            )
        }
    }
}
