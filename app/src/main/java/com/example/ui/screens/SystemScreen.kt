package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CloudUpload
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.Lightbulb
import androidx.compose.material.icons.outlined.Memory
import androidx.compose.material.icons.outlined.PowerSettingsNew
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.RestartAlt
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.Storage
import androidx.compose.material.icons.outlined.Thermostat
import androidx.compose.material.icons.outlined.Wifi
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Lan
import androidx.compose.material.icons.rounded.NetworkCheck
import androidx.compose.material.icons.rounded.PowerSettingsNew
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import com.example.R
import com.example.data.RgbColor
import com.example.data.RgbColor.Companion.MAX_LED_CHANNEL
import com.example.ui.MainUiState
import com.example.ui.components.LiquidGlassActionButton
import com.example.ui.components.LiquidGlassAlertCard
import com.example.ui.components.LiquidGlassCard
import com.example.ui.components.LiquidGlassErrorBanner
import com.example.ui.components.LiquidGlassTextField
import com.example.ui.components.LiquidGlassTopHeader
import com.example.ui.formatBytesVi
import com.example.ui.formatTempVi
import com.example.ui.formatUptimeVi
import com.example.ui.theme.LedSwatchAmber
import com.example.ui.theme.LedSwatchBlue
import com.example.ui.theme.LedSwatchCyan
import com.example.ui.theme.LedSwatchGreen
import com.example.ui.theme.LedSwatchIndigo
import com.example.ui.theme.LedSwatchOff
import com.example.ui.theme.LedSwatchOrange
import com.example.ui.theme.LedSwatchPink
import com.example.ui.theme.LedSwatchPurple
import com.example.ui.theme.LedSwatchRed
import com.example.ui.theme.LedSwatchWhite
import com.example.ui.theme.LocalGlassColors
import com.example.ui.theme.MonoFontFamily
import kotlin.math.roundToInt

private data class LedPreset(
    val labelRes: Int,
    val displayColor: Color,
    val rgb: RgbColor
)

private val LedPalettePresets = listOf(
    LedPreset(R.string.system_led_red, LedSwatchRed, RgbColor(60, 0, 0)),
    LedPreset(R.string.system_led_orange, LedSwatchOrange, RgbColor(60, 24, 0)),
    LedPreset(R.string.system_led_amber, LedSwatchAmber, RgbColor(60, 48, 0)),
    LedPreset(R.string.system_led_green, LedSwatchGreen, RgbColor(0, 60, 0)),
    LedPreset(R.string.system_led_cyan, LedSwatchCyan, RgbColor(0, 54, 60)),
    LedPreset(R.string.system_led_blue, LedSwatchBlue, RgbColor(0, 0, 60)),
    LedPreset(R.string.system_led_indigo, LedSwatchIndigo, RgbColor(22, 12, 60)),
    LedPreset(R.string.system_led_purple, LedSwatchPurple, RgbColor(48, 0, 60)),
    LedPreset(R.string.system_led_pink, LedSwatchPink, RgbColor(60, 12, 42)),
    LedPreset(R.string.system_led_white, LedSwatchWhite, RgbColor(50, 50, 50))
)

@Composable
fun SystemScreen(
    state: MainUiState,
    bottomInsetPadding: Dp,
    onToggleDemoMode: (Boolean) -> Unit,
    onBaseUrlInputChange: (String) -> Unit,
    onSaveAndTestConnection: () -> Unit,
    onRefreshSysInfo: () -> Unit,
    onLedPreviewChange: (RgbColor) -> Unit,
    onApplyLed: (RgbColor, Boolean) -> Unit,
    onPickOtaFile: () -> Unit,
    onUploadOta: () -> Unit,
    onRebootConfirm: () -> Unit,
    onDismissError: () -> Unit,
    modifier: Modifier = Modifier
) {
    val glass = LocalGlassColors.current
    val focusManager = LocalFocusManager.current
    var showRebootDialog by remember { mutableStateOf(false) }

    if (showRebootDialog) {
        ConfirmRebootDialog(
            onDismiss = { showRebootDialog = false },
            onConfirm = {
                showRebootDialog = false
                onRebootConfirm()
            }
        )
    }

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(
            start = 16.dp,
            end = 16.dp,
            bottom = bottomInsetPadding + 20.dp
        ),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item(key = "header") {
            LiquidGlassTopHeader(
                title = stringResource(R.string.system_title),
                subtitle = stringResource(R.string.system_subtitle),
                connectionState = state.connectionState,
                onStatusClick = onSaveAndTestConnection
            )
        }

        item(key = "error_banner") {
            LiquidGlassErrorBanner(error = state.activeError, onDismiss = onDismissError)
        }

        // Demo Mode Toggle Card
        item(key = "demo_mode") {
            LiquidGlassCard(
                accentBorder = if (state.demoMode) glass.demoAccent else null,
                contentPadding = PaddingValues(16.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = Modifier
                            .size(44.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(glass.demoAccent.copy(alpha = if (state.demoMode) 0.25f else 0.12f))
                            .border(
                                1.dp,
                                glass.demoAccent.copy(alpha = if (state.demoMode) 0.65f else 0.25f),
                                RoundedCornerShape(14.dp)
                            ),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.AutoAwesome,
                            contentDescription = null,
                            tint = glass.demoAccent,
                            modifier = Modifier.size(22.dp)
                        )
                    }
                    Spacer(Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f).padding(end = 10.dp)) {
                        Text(
                            text = stringResource(R.string.system_demo_title),
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Spacer(Modifier.height(2.dp))
                        Text(
                            text = stringResource(R.string.system_demo_desc),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    val cdDemo = stringResource(R.string.cd_demo_mode)
                    Switch(
                        checked = state.demoMode,
                        onCheckedChange = onToggleDemoMode,
                        colors = SwitchDefaults.colors(
                            checkedThumbColor = Color.White,
                            checkedTrackColor = glass.demoAccent.copy(alpha = 0.8f),
                            uncheckedThumbColor = MaterialTheme.colorScheme.onSurfaceVariant,
                            uncheckedTrackColor = glass.glassInputFill,
                            uncheckedBorderColor = glass.glassBorderTop.copy(alpha = 0.25f)
                        ),
                        modifier = Modifier
                            .semantics { contentDescription = cdDemo }
                            .testTag("demo_mode_switch")
                    )
                }
            }
        }

        // Connection / Base URL Card with ESP32-S3 banner
        item(key = "connection") {
            LiquidGlassCard(contentPadding = PaddingValues(0.dp)) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(112.dp)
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
                                    colors = listOf(Color.Transparent, glass.glassFillMid.copy(alpha = 0.94f))
                                )
                            )
                    )
                    Text(
                        text = stringResource(R.string.system_connection_title),
                        style = MaterialTheme.typography.titleLarge,
                        color = Color.White,
                        modifier = Modifier
                            .align(Alignment.BottomStart)
                            .padding(horizontal = 16.dp, vertical = 10.dp)
                    )
                }
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = stringResource(R.string.system_url_label),
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Spacer(Modifier.height(6.dp))
                    LiquidGlassTextField(
                        value = state.baseUrlInput,
                        onValueChange = onBaseUrlInputChange,
                        placeholder = stringResource(R.string.system_url_placeholder),
                        leadingIcon = Icons.Outlined.Language,
                        textStyle = MaterialTheme.typography.bodyMedium.copy(fontFamily = MonoFontFamily),
                        keyboardOptions = KeyboardOptions(
                            keyboardType = KeyboardType.Uri,
                            imeAction = ImeAction.Done
                        ),
                        keyboardActions = KeyboardActions(
                            onDone = {
                                focusManager.clearFocus()
                                onSaveAndTestConnection()
                            }
                        ),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("base_url_input")
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = stringResource(R.string.system_url_hint),
                        style = MaterialTheme.typography.bodySmall,
                        color = glass.textMuted
                    )
                    Spacer(Modifier.height(14.dp))
                    LiquidGlassActionButton(
                        text = stringResource(
                            if (state.isTestingConnection) R.string.system_testing else R.string.system_save_test
                        ),
                        onClick = {
                            focusManager.clearFocus()
                            onSaveAndTestConnection()
                        },
                        icon = Icons.Rounded.NetworkCheck,
                        isLoading = state.isTestingConnection,
                        filled = true,
                        accentStart = glass.cyanAccent,
                        accentEnd = glass.cobaltAccent,
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("test_connection_button")
                    )
                }
            }
        }

        // Hardware Info (/api/sysinfo)
        item(key = "hardware") {
            val info = state.systemInfo
            val na = stringResource(R.string.system_metric_na)
            LiquidGlassCard(contentPadding = PaddingValues(16.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = stringResource(R.string.system_hardware_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    IconButton(
                        onClick = onRefreshSysInfo,
                        modifier = Modifier.testTag("sysinfo_refresh_button")
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Refresh,
                            contentDescription = stringResource(R.string.system_hardware_refresh),
                            tint = glass.skyAccent,
                            modifier = Modifier.size(20.dp)
                        )
                    }
                }
                Spacer(Modifier.height(6.dp))
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        MetricTile(
                            label = stringResource(R.string.system_metric_ram),
                            value = formatBytesVi(info.freeRamBytes),
                            icon = Icons.Outlined.Memory,
                            tint = glass.cyanAccent,
                            modifier = Modifier.weight(1f)
                        )
                        MetricTile(
                            label = stringResource(R.string.system_metric_psram),
                            value = formatBytesVi(info.freePsramBytes),
                            icon = Icons.Outlined.Storage,
                            tint = glass.violetAccent,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        MetricTile(
                            label = stringResource(R.string.system_metric_uptime),
                            value = formatUptimeVi(info.uptimeSeconds),
                            icon = Icons.Outlined.Schedule,
                            tint = glass.tealAccent,
                            modifier = Modifier.weight(1f)
                        )
                        MetricTile(
                            label = stringResource(R.string.system_metric_temp),
                            value = formatTempVi(info.temperatureCelsius),
                            icon = Icons.Outlined.Thermostat,
                            tint = glass.signalMedium,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        MetricTile(
                            label = stringResource(R.string.system_metric_ssid),
                            value = info.ssid ?: na,
                            icon = Icons.Outlined.Wifi,
                            tint = glass.skyAccent,
                            modifier = Modifier.weight(1f)
                        )
                        MetricTile(
                            label = stringResource(R.string.system_metric_ip),
                            value = info.ip ?: na,
                            icon = Icons.Rounded.Lan,
                            tint = glass.indigoAccent,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }
        }

        // RGB LED Controller
        item(key = "rgb_led") {
            RgbLedCard(
                color = state.ledColor,
                isSending = state.isSendingLed,
                onPreviewChange = onLedPreviewChange,
                onApply = onApplyLed
            )
        }

        // OTA Update Card
        item(key = "ota") {
            LiquidGlassCard(contentPadding = PaddingValues(16.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Outlined.CloudUpload,
                        contentDescription = null,
                        tint = glass.violetAccent,
                        modifier = Modifier.size(22.dp)
                    )
                    Spacer(Modifier.width(10.dp))
                    Text(
                        text = stringResource(R.string.system_ota_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }
                Spacer(Modifier.height(6.dp))
                Text(
                    text = stringResource(R.string.system_ota_desc),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(Modifier.height(14.dp))

                state.selectedOtaFile?.let { file ->
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(glass.glassInputFill)
                            .border(1.dp, glass.violetAccent.copy(alpha = 0.4f), RoundedCornerShape(14.dp))
                            .padding(12.dp)
                    ) {
                        Text(
                            text = stringResource(
                                R.string.system_ota_selected,
                                file.displayName,
                                formatBytesVi(file.sizeBytes.takeIf { it > 0 })
                            ),
                            style = MaterialTheme.typography.bodySmall.copy(fontFamily = MonoFontFamily),
                            color = MaterialTheme.colorScheme.onSurface,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    Spacer(Modifier.height(10.dp))
                }

                AnimatedVisibility(visible = state.isUploadingOta) {
                    Column(modifier = Modifier.padding(bottom = 12.dp)) {
                        LinearProgressIndicator(
                            progress = { (state.otaProgress / 100f).coerceIn(0f, 1f) },
                            color = glass.violetAccent,
                            trackColor = glass.glassInputFill,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(8.dp)
                                .clip(CircleShape)
                        )
                        Spacer(Modifier.height(6.dp))
                        Text(
                            text = stringResource(R.string.system_ota_uploading, state.otaProgress),
                            style = MaterialTheme.typography.labelSmall.copy(fontFamily = MonoFontFamily),
                            color = glass.violetAccent
                        )
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    LiquidGlassActionButton(
                        text = stringResource(R.string.system_ota_pick),
                        onClick = onPickOtaFile,
                        icon = Icons.Outlined.FolderOpen,
                        enabled = !state.isUploadingOta,
                        filled = false,
                        accentStart = glass.violetAccent,
                        modifier = Modifier
                            .weight(1f)
                            .testTag("ota_pick_file_button")
                    )
                    LiquidGlassActionButton(
                        text = stringResource(R.string.system_ota_upload),
                        onClick = onUploadOta,
                        icon = Icons.Outlined.CloudUpload,
                        isLoading = state.isUploadingOta,
                        enabled = state.selectedOtaFile != null && !state.isUploadingOta,
                        filled = true,
                        accentStart = glass.indigoAccent,
                        accentEnd = glass.deepViolet,
                        modifier = Modifier
                            .weight(1f)
                            .testTag("ota_upload_button")
                    )
                }
            }
        }

        // Reboot Card
        item(key = "reboot") {
            LiquidGlassAlertCard(
                cornerRadius = 14.dp,
                contentPadding = PaddingValues(16.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
                        Text(
                            text = stringResource(R.string.system_reboot_title),
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.onErrorContainer
                        )
                        Spacer(Modifier.height(2.dp))
                        Text(
                            text = stringResource(R.string.system_reboot_desc),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onErrorContainer.copy(alpha = 0.85f)
                        )
                    }
                    LiquidGlassActionButton(
                        text = stringResource(R.string.system_reboot_button),
                        onClick = { showRebootDialog = true },
                        icon = Icons.Outlined.RestartAlt,
                        isLoading = state.isRebooting,
                        enabled = !state.isUploadingOta,
                        filled = true,
                        accentStart = glass.roseAccent,
                        accentEnd = MaterialTheme.colorScheme.errorContainer,
                        modifier = Modifier.testTag("reboot_button")
                    )
                }
            }
        }
    }
}

@Composable
private fun MetricTile(
    label: String,
    value: String,
    icon: ImageVector,
    tint: Color,
    modifier: Modifier = Modifier
) {
    val glass = LocalGlassColors.current
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(glass.glassInputFill)
            .border(1.dp, glass.glassBorderBottom, RoundedCornerShape(16.dp))
            .padding(12.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = tint,
                modifier = Modifier.size(16.dp)
            )
            Spacer(Modifier.width(6.dp))
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
        Spacer(Modifier.height(6.dp))
        Text(
            text = value,
            style = MaterialTheme.typography.titleMedium.copy(fontFamily = MonoFontFamily),
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.onSurface,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

@Composable
private fun RgbLedCard(
    color: RgbColor,
    isSending: Boolean,
    onPreviewChange: (RgbColor) -> Unit,
    onApply: (RgbColor, Boolean) -> Unit
) {
    val glass = LocalGlassColors.current
    val isOff = color.r == 0 && color.g == 0 && color.b == 0
    val previewColor = if (isOff) {
        LedSwatchOff
    } else {
        Color(
            red = (color.r.toFloat() / MAX_LED_CHANNEL).coerceIn(0f, 1f),
            green = (color.g.toFloat() / MAX_LED_CHANNEL).coerceIn(0f, 1f),
            blue = (color.b.toFloat() / MAX_LED_CHANNEL).coerceIn(0f, 1f),
            alpha = 1f
        )
    }

    LiquidGlassCard(contentPadding = PaddingValues(16.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Outlined.Lightbulb,
                        contentDescription = null,
                        tint = if (isOff) glass.textMuted else previewColor,
                        modifier = Modifier.size(20.dp)
                    )
                    Spacer(Modifier.width(8.dp))
                    Text(
                        text = stringResource(R.string.system_led_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }
                Spacer(Modifier.height(2.dp))
                Text(
                    text = stringResource(R.string.system_led_range),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            // Live glowing LED orb
            val ledCd = stringResource(R.string.cd_led_preview)
            Box(
                modifier = Modifier
                    .size(46.dp)
                    .drawBehind {
                        if (!isOff) {
                            drawCircle(
                                brush = Brush.radialGradient(
                                    colors = listOf(previewColor.copy(alpha = 0.65f), Color.Transparent),
                                    radius = size.minDimension * 0.9f
                                ),
                                radius = size.minDimension * 0.9f
                            )
                        }
                    }
                    .clip(CircleShape)
                    .background(previewColor)
                    .border(2.dp, Color.White.copy(alpha = 0.5f), CircleShape)
                    .semantics { contentDescription = ledCd }
            )
        }

        Spacer(Modifier.height(14.dp))

        // 4 Quick Preset Buttons: Đỏ / Xanh lá / Xanh dương / Tắt
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            LedQuickButton(
                label = stringResource(R.string.system_led_red),
                color = LedSwatchRed,
                onClick = { onApply(RgbColor(60, 0, 0), false) },
                modifier = Modifier.weight(1f).testTag("led_red_button")
            )
            LedQuickButton(
                label = stringResource(R.string.system_led_green),
                color = LedSwatchGreen,
                onClick = { onApply(RgbColor(0, 60, 0), false) },
                modifier = Modifier.weight(1f).testTag("led_green_button")
            )
            LedQuickButton(
                label = stringResource(R.string.system_led_blue),
                color = LedSwatchBlue,
                onClick = { onApply(RgbColor(0, 0, 60), false) },
                modifier = Modifier.weight(1f).testTag("led_blue_button")
            )
            LedQuickButton(
                label = stringResource(R.string.system_led_off),
                color = glass.textMuted,
                isOff = true,
                onClick = { onApply(RgbColor(0, 0, 0), false) },
                modifier = Modifier.weight(1f).testTag("led_off_button")
            )
        }

        Spacer(Modifier.height(14.dp))
        Text(
            text = stringResource(R.string.system_led_palette_label),
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Spacer(Modifier.height(6.dp))

        // 2 rows x 5 swatches color picker (each 48dp touch target)
        LedPalettePresets.chunked(5).forEach { rowPresets ->
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                rowPresets.forEach { preset ->
                    val selected = color == preset.rgb
                    val name = stringResource(preset.labelRes)
                    val swatchCd = stringResource(R.string.cd_color_swatch, name)
                    Box(
                        modifier = Modifier
                            .size(48.dp)
                            .clickable(
                                interactionSource = remember { MutableInteractionSource() },
                                indication = ripple(bounded = false, radius = 22.dp, color = Color.White.copy(alpha = 0.3f)),
                                onClick = { onApply(preset.rgb, false) }
                            )
                            .semantics { contentDescription = swatchCd },
                        contentAlignment = Alignment.Center
                    ) {
                        Box(
                            modifier = Modifier
                                .size(34.dp)
                                .clip(CircleShape)
                                .background(preset.displayColor)
                                .border(
                                    width = if (selected) 2.5.dp else 1.dp,
                                    color = if (selected) Color.White else Color.White.copy(alpha = 0.32f),
                                    shape = CircleShape
                                ),
                            contentAlignment = Alignment.Center
                        ) {
                            if (selected) {
                                Icon(
                                    imageVector = Icons.Rounded.Check,
                                    contentDescription = null,
                                    tint = if (preset.displayColor == LedSwatchWhite || preset.displayColor == LedSwatchAmber) {
                                        Color.Black
                                    } else {
                                        Color.White
                                    },
                                    modifier = Modifier.size(16.dp)
                                )
                            }
                        }
                    }
                }
            }
        }

        Spacer(Modifier.height(10.dp))

        // RGB Sliders (0..60)
        LedChannelSlider(
            label = stringResource(R.string.system_led_channel_r),
            value = color.r,
            trackColor = LedSwatchRed,
            onChange = { onPreviewChange(color.copy(r = it)) },
            onFinished = { onApply(color, false) }
        )
        LedChannelSlider(
            label = stringResource(R.string.system_led_channel_g),
            value = color.g,
            trackColor = LedSwatchGreen,
            onChange = { onPreviewChange(color.copy(g = it)) },
            onFinished = { onApply(color, false) }
        )
        LedChannelSlider(
            label = stringResource(R.string.system_led_channel_b),
            value = color.b,
            trackColor = LedSwatchBlue,
            onChange = { onPreviewChange(color.copy(b = it)) },
            onFinished = { onApply(color, false) }
        )

        Spacer(Modifier.height(10.dp))

        LiquidGlassActionButton(
            text = "${stringResource(R.string.system_led_apply)} (${color.r}, ${color.g}, ${color.b})",
            onClick = { onApply(color, true) },
            isLoading = isSending,
            filled = false,
            accentStart = if (isOff) glass.textMuted else previewColor,
            modifier = Modifier
                .fillMaxWidth()
                .testTag("led_apply_button")
        )
    }
}

@Composable
private fun LedQuickButton(
    label: String,
    color: Color,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    isOff: Boolean = false
) {
    val glass = LocalGlassColors.current
    val shape = RoundedCornerShape(14.dp)
    Column(
        modifier = modifier
            .height(52.dp)
            .clip(shape)
            .background(if (isOff) glass.glassInputFill else color.copy(alpha = 0.2f))
            .border(1.dp, if (isOff) glass.glassBorderBottom else color.copy(alpha = 0.55f), shape)
            .clickable(
                interactionSource = remember { MutableInteractionSource() },
                indication = ripple(color = Color.White.copy(alpha = 0.25f)),
                onClick = onClick
            )
            .padding(horizontal = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        if (isOff) {
            Icon(
                imageVector = Icons.Rounded.PowerSettingsNew,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.size(16.dp)
            )
        } else {
            Box(
                modifier = Modifier
                    .size(11.dp)
                    .clip(CircleShape)
                    .background(color)
                    .border(1.dp, Color.White.copy(alpha = 0.55f), CircleShape)
            )
        }
        Spacer(Modifier.height(4.dp))
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurface,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

@Composable
private fun LedChannelSlider(
    label: String,
    value: Int,
    trackColor: Color,
    onChange: (Int) -> Unit,
    onFinished: () -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.width(64.dp)
        )
        Slider(
            value = value.toFloat(),
            onValueChange = { onChange(it.roundToInt().coerceIn(0, MAX_LED_CHANNEL)) },
            onValueChangeFinished = onFinished,
            valueRange = 0f..MAX_LED_CHANNEL.toFloat(),
            colors = SliderDefaults.colors(
                thumbColor = Color.White,
                activeTrackColor = trackColor,
                inactiveTrackColor = LocalGlassColors.current.glassInputFill
            ),
            modifier = Modifier.weight(1f)
        )
        Text(
            text = value.toString().padStart(2, ' '),
            style = MaterialTheme.typography.labelMedium.copy(fontFamily = MonoFontFamily),
            color = MaterialTheme.colorScheme.onSurface,
            modifier = Modifier.width(28.dp)
        )
    }
}

@Composable
private fun ConfirmRebootDialog(
    onDismiss: () -> Unit,
    onConfirm: () -> Unit
) {
    val glass = LocalGlassColors.current
    Dialog(onDismissRequest = onDismiss) {
        val shape = RoundedCornerShape(26.dp)
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(shape)
                .background(
                    Brush.verticalGradient(
                        colors = listOf(glass.glassDialogFillTop, glass.glassDialogFillBottom)
                    )
                )
                .border(1.dp, glass.glassAlertBorderTop, shape)
                .padding(22.dp)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Outlined.PowerSettingsNew,
                    contentDescription = null,
                    tint = glass.roseAccent,
                    modifier = Modifier.size(24.dp)
                )
                Spacer(Modifier.width(8.dp))
                Text(
                    text = stringResource(R.string.system_reboot_dialog_title),
                    style = MaterialTheme.typography.titleLarge,
                    color = MaterialTheme.colorScheme.onSurface
                )
            }
            Spacer(Modifier.height(10.dp))
            Text(
                text = stringResource(R.string.system_reboot_dialog_body),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(Modifier.height(20.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                LiquidGlassActionButton(
                    text = stringResource(R.string.action_cancel),
                    onClick = onDismiss,
                    filled = false,
                    accentStart = glass.textMuted,
                    modifier = Modifier.weight(1f)
                )
                LiquidGlassActionButton(
                    text = stringResource(R.string.system_reboot_button),
                    onClick = onConfirm,
                    filled = true,
                    accentStart = glass.roseAccent,
                    accentEnd = MaterialTheme.colorScheme.errorContainer,
                    modifier = Modifier.weight(1f).testTag("reboot_confirm_button")
                )
            }
        }
    }
}
