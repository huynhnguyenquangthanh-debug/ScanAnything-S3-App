package com.example.data

import androidx.compose.runtime.Immutable

enum class ScanMode {
    WIFI,
    BLE
}

enum class QuickFilter {
    ALL,
    APPLE,
    IOT_CAMERA,
    OPEN,
    SAVED
}

enum class ConnectionState {
    OFFLINE,
    CONNECTING,
    CONNECTED,
    DEMO
}

enum class SignalStrength {
    STRONG, // >= -60 dBm
    MEDIUM, // >= -78 dBm
    WEAK    // < -78 dBm
}

fun Int.toSignalStrength(): SignalStrength = when {
    this >= -60 -> SignalStrength.STRONG
    this >= -78 -> SignalStrength.MEDIUM
    else -> SignalStrength.WEAK
}

@Immutable
data class WifiNetwork(
    val ssid: String,
    val mac: String,
    val rssi: Int,
    val channel: Int,
    val encryption: String,
    val vendor: String = ""
) {
    val isHidden: Boolean get() = ssid.isBlank()
    val normalizedEncryption: String get() = normalizeEncryptionLabel(encryption)
    val isOpen: Boolean get() = normalizedEncryption == "OPEN"
}

@Immutable
data class BleDevice(
    val name: String,
    val mac: String,
    val rssi: Int,
    val vendor: String = "",
    val addressType: String = ""
)

@Immutable
data class ScannedDeviceItem(
    val mode: ScanMode,
    val mac: String,
    val rawName: String,
    val alias: String?,
    val rssi: Int,
    val vendor: String,
    val channel: Int?,
    val encryption: String?,
    val isOpen: Boolean,
    val isApple: Boolean,
    val isIotCamera: Boolean,
    val isRogueSuspect: Boolean
)

@Immutable
data class RogueApAlert(
    val ssid: String,
    val encryptionTypes: List<String>,
    val count: Int
)

@Immutable
data class ModuleStatus(
    val ir: Boolean = false,
    val cc1101: Boolean = false,
    val rc522: Boolean = false,
    val hid: Boolean = false,
    val sd: Boolean = false,
    val oled: Boolean = false,
    val loaded: Boolean = false
)

@Immutable
data class DeviceAlias(
    val mac: String,
    val name: String
)

@Immutable
data class SystemInfo(
    val freeRamBytes: Long? = null,
    val freePsramBytes: Long? = null,
    val uptimeSeconds: Long? = null,
    val temperatureCelsius: Double? = null,
    val ssid: String? = null,
    val ip: String? = null,
    val chipModel: String? = null,
    val loaded: Boolean = false
)

@Immutable
data class RgbColor(
    val r: Int = 0,
    val g: Int = 40,
    val b: Int = 60
) {
    fun clamped(): RgbColor = RgbColor(
        r = r.coerceIn(0, MAX_LED_CHANNEL),
        g = g.coerceIn(0, MAX_LED_CHANNEL),
        b = b.coerceIn(0, MAX_LED_CHANNEL)
    )

    companion object {
        const val MAX_LED_CHANNEL = 60
    }
}

sealed interface AppError {
    data object InvalidUrl : AppError
    data object PublicHttpBlocked : AppError
    data object MetadataBlocked : AppError
    data object Timeout : AppError
    data object Unreachable : AppError
    data class HttpCode(val code: Int) : AppError
    data object ParseError : AppError
}

sealed interface ApiResult<out T> {
    data class Success<T>(val data: T) : ApiResult<T>
    data class Failure(val error: AppError) : ApiResult<Nothing>
}

fun normalizeEncryptionLabel(raw: String): String {
    val upper = raw.trim().uppercase()
    return when {
        upper.isEmpty() || upper == "0" || upper == "OPEN" || upper == "NONE" || upper == "WIFI_AUTH_OPEN" -> "OPEN"
        upper == "1" || upper.contains("WEP") -> "WEP"
        upper == "2" || upper == "WPA" || upper == "WPA_PSK" || upper == "WIFI_AUTH_WPA_PSK" -> "WPA"
        upper == "4" || upper == "WPA/WPA2" || upper.contains("WPA_WPA2") -> "WPA/WPA2"
        upper == "5" || upper.contains("ENTERPRISE") || upper.contains("EAP") -> "WPA2-EAP"
        upper == "7" || upper.contains("WPA2_WPA3") || upper == "WPA2/WPA3" -> "WPA2/WPA3"
        upper == "6" || upper.contains("WPA3") -> "WPA3"
        upper == "3" || upper.contains("WPA2") -> "WPA2"
        else -> upper
    }
}
