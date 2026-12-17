package com.example.ui

import android.content.Context
import android.net.Uri
import androidx.compose.runtime.Immutable
import com.example.R
import com.example.data.AppError
import com.example.data.BleDevice
import com.example.data.ConnectionState
import com.example.data.DeviceAlias
import com.example.data.Esp32UrlValidator
import com.example.data.ModuleStatus
import com.example.data.QuickFilter
import com.example.data.RgbColor
import com.example.data.RogueApAlert
import com.example.data.ScanMode
import com.example.data.ScannedDeviceItem
import com.example.data.SystemInfo
import com.example.data.VendorLookup
import com.example.data.WifiNetwork
import java.util.Locale

const val ROUTE_WAVES = "waves"
const val ROUTE_PROTOCOLS = "protocols"
const val ROUTE_LIBRARY = "library"
const val ROUTE_SYSTEM = "system"

@Immutable
data class AliasDialogState(
    val initialMac: String = "",
    val initialName: String = "",
    val isMacEditable: Boolean = true,
    val isSaving: Boolean = false
)

@Immutable
data class SelectedOtaFile(
    val uri: Uri,
    val displayName: String,
    val sizeBytes: Long
)

@Immutable
data class MainUiState(
    val baseUrl: String = Esp32UrlValidator.DEFAULT_BASE_URL,
    val baseUrlInput: String = Esp32UrlValidator.DEFAULT_BASE_URL,
    val demoMode: Boolean = false,
    val connectionState: ConnectionState = ConnectionState.OFFLINE,
    val activeError: AppError? = null,
    // Tab 1: Waves
    val scanMode: ScanMode = ScanMode.WIFI,
    val isScanning: Boolean = false,
    val scanningMode: ScanMode? = null,
    val hasAttemptedScan: Boolean = false,
    val autoRefreshEnabled: Boolean = false,
    val autoRefreshIntervalSec: Int = 10,
    val searchQuery: String = "",
    val selectedFilter: QuickFilter = QuickFilter.ALL,
    val selectedChannel: Int? = null,
    val wifiNetworks: List<WifiNetwork> = emptyList(),
    val bleDevices: List<BleDevice> = emptyList(),
    val lastUpdatedLabel: String? = null,
    // Tab 2: Protocols
    val moduleStatus: ModuleStatus = ModuleStatus(),
    val isLoadingModules: Boolean = false,
    // Tab 3: Library
    val aliases: List<DeviceAlias> = emptyList(),
    val isLoadingAliases: Boolean = false,
    val librarySearchQuery: String = "",
    val aliasDialog: AliasDialogState? = null,
    // Tab 4: System
    val systemInfo: SystemInfo = SystemInfo(),
    val isLoadingSysInfo: Boolean = false,
    val isTestingConnection: Boolean = false,
    val ledColor: RgbColor = RgbColor(0, 40, 60),
    val isSendingLed: Boolean = false,
    val selectedOtaFile: SelectedOtaFile? = null,
    val isUploadingOta: Boolean = false,
    val otaProgress: Int = 0,
    val isRebooting: Boolean = false
) {
    val aliasMap: Map<String, String>
        get() = aliases.associate { Esp32UrlValidator.normalizeMac(it.mac) to it.name }

    val rogueAlerts: List<RogueApAlert>
        get() = detectRogueAps(wifiNetworks)

    val channelCounts: IntArray
        get() = computeChannelCounts(wifiNetworks)

    val filteredDevices: List<ScannedDeviceItem>
        get() {
            val map = aliasMap
            val rogueSsids = rogueAlerts.mapTo(HashSet()) { it.ssid }
            val query = searchQuery.trim().lowercase(Locale.getDefault())
            val rawItems = if (scanMode == ScanMode.WIFI) {
                wifiNetworks.map { net ->
                    val alias = map[net.mac]
                    ScannedDeviceItem(
                        mode = ScanMode.WIFI,
                        mac = net.mac,
                        rawName = net.ssid,
                        alias = alias,
                        rssi = net.rssi,
                        vendor = net.vendor,
                        channel = net.channel.takeIf { it in 1..14 },
                        encryption = net.normalizedEncryption,
                        isOpen = net.isOpen,
                        isApple = VendorLookup.isApple(net.vendor, net.ssid),
                        isIotCamera = VendorLookup.isIotOrCamera(net.vendor, net.ssid),
                        isRogueSuspect = !net.isHidden && rogueSsids.contains(net.ssid.trim())
                    )
                }
            } else {
                bleDevices.map { dev ->
                    val alias = map[dev.mac]
                    ScannedDeviceItem(
                        mode = ScanMode.BLE,
                        mac = dev.mac,
                        rawName = dev.name,
                        alias = alias,
                        rssi = dev.rssi,
                        vendor = dev.vendor,
                        channel = null,
                        encryption = null,
                        isOpen = false,
                        isApple = VendorLookup.isApple(dev.vendor, dev.name),
                        isIotCamera = VendorLookup.isIotOrCamera(dev.vendor, dev.name),
                        isRogueSuspect = false
                    )
                }
            }

            return rawItems.asSequence()
                .filter { item ->
                    if (scanMode == ScanMode.WIFI && selectedChannel != null) {
                        item.channel == selectedChannel
                    } else {
                        true
                    }
                }
                .filter { item ->
                    when (selectedFilter) {
                        QuickFilter.ALL -> true
                        QuickFilter.APPLE -> item.isApple
                        QuickFilter.IOT_CAMERA -> item.isIotCamera
                        QuickFilter.OPEN -> item.mode == ScanMode.WIFI && item.isOpen
                        QuickFilter.SAVED -> !item.alias.isNullOrBlank()
                    }
                }
                .filter { item ->
                    if (query.isEmpty()) true else {
                        item.rawName.lowercase(Locale.getDefault()).contains(query) ||
                            item.mac.lowercase(Locale.US).contains(query) ||
                            item.vendor.lowercase(Locale.US).contains(query) ||
                            (item.alias?.lowercase(Locale.getDefault())?.contains(query) == true)
                    }
                }
                .sortedByDescending { it.rssi }
                .toList()
        }

    val filteredAliases: List<DeviceAlias>
        get() {
            val q = librarySearchQuery.trim().lowercase(Locale.getDefault())
            if (q.isEmpty()) return aliases
            return aliases.filter {
                it.name.lowercase(Locale.getDefault()).contains(q) ||
                    it.mac.lowercase(Locale.US).contains(q)
            }
        }

    val hasActiveWaveFilters: Boolean
        get() = searchQuery.isNotBlank() || selectedFilter != QuickFilter.ALL || selectedChannel != null
}

fun detectRogueAps(networks: List<WifiNetwork>): List<RogueApAlert> {
    if (networks.isEmpty()) return emptyList()
    return networks
        .filter { it.ssid.isNotBlank() }
        .groupBy { it.ssid.trim() }
        .mapNotNull { (ssid, group) ->
            val encTypes = group.map { it.normalizedEncryption }.distinct().sorted()
            if (encTypes.size > 1) {
                RogueApAlert(ssid = ssid, encryptionTypes = encTypes, count = group.size)
            } else {
                null
            }
        }
        .sortedBy { it.ssid.lowercase(Locale.getDefault()) }
}

fun computeChannelCounts(networks: List<WifiNetwork>): IntArray {
    val counts = IntArray(13)
    for (net in networks) {
        if (net.channel in 1..13) {
            counts[net.channel - 1]++
        }
    }
    return counts
}

fun formatBytesVi(bytes: Long?): String {
    if (bytes == null || bytes < 0L) return "—"
    return when {
        bytes < 1024L -> "$bytes B"
        bytes < 1024L * 1024L -> String.format(Locale.forLanguageTag("vi-VN"), "%.0f KB", bytes / 1024.0)
        else -> String.format(Locale.forLanguageTag("vi-VN"), "%.2f MB", bytes / (1024.0 * 1024.0))
    }
}

fun formatUptimeVi(seconds: Long?): String {
    if (seconds == null || seconds < 0L) return "—"
    val days = seconds / 86_400L
    val hours = (seconds % 86_400L) / 3_600L
    val mins = (seconds % 3_600L) / 60L
    val secs = seconds % 60L
    return when {
        days > 0L -> "${days}ng ${hours}g ${mins}p"
        hours > 0L -> "${hours}g ${mins}p ${secs}s"
        mins > 0L -> "${mins}p ${secs}s"
        else -> "${secs}s"
    }
}

fun formatTempVi(celsius: Double?): String {
    if (celsius == null) return "—"
    return String.format(Locale.forLanguageTag("vi-VN"), "%.1f °C", celsius)
}

fun AppError.toLocalizedMessage(context: Context): String = when (this) {
    AppError.InvalidUrl -> context.getString(R.string.error_invalid_url)
    AppError.PublicHttpBlocked -> context.getString(R.string.error_public_http_blocked)
    AppError.MetadataBlocked -> context.getString(R.string.error_metadata_blocked)
    AppError.Timeout -> context.getString(R.string.error_timeout)
    AppError.Unreachable -> context.getString(R.string.error_unreachable)
    is AppError.HttpCode -> context.getString(R.string.error_http_code, code)
    AppError.ParseError -> context.getString(R.string.error_parse)
}
