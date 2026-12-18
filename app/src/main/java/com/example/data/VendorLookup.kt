package com.example.data

import java.util.Locale

object VendorLookup {
    private val ouiMap: Map<String, String> = mapOf(
        // Apple
        "00:03:93" to "Apple", "00:1C:B3" to "Apple", "00:25:00" to "Apple",
        "14:7D:DA" to "Apple", "20:A2:E4" to "Apple", "28:CF:E9" to "Apple",
        "34:C0:59" to "Apple", "3C:06:30" to "Apple", "40:A6:D9" to "Apple",
        "48:43:7C" to "Apple", "5C:F9:38" to "Apple", "60:F8:1D" to "Apple",
        "68:96:7B" to "Apple", "70:56:81" to "Apple", "7C:D1:C3" to "Apple",
        "84:38:35" to "Apple", "8C:85:90" to "Apple", "90:8D:6C" to "Apple",
        "98:01:A7" to "Apple", "A4:5E:60" to "Apple", "AC:BC:32" to "Apple",
        "B8:27:EB" to "Raspberry Pi", "BC:52:B7" to "Apple", "C8:2A:14" to "Apple",
        "D0:03:4B" to "Apple", "DC:2B:2A" to "Apple", "E0:AC:CB" to "Apple",
        "F0:18:98" to "Apple", "F4:5C:89" to "Apple", "F8:FF:C2" to "Apple",
        // Espressif (ESP32 / ESP8266)
        "08:3A:F2" to "Espressif", "24:0A:C4" to "Espressif", "24:6F:28" to "Espressif",
        "30:AE:A4" to "Espressif", "34:85:18" to "Espressif", "48:27:E2" to "Espressif",
        "58:CF:79" to "Espressif", "7C:9E:BD" to "Espressif", "84:CC:A8" to "Espressif",
        "A0:B7:65" to "Espressif", "A4:CF:12" to "Espressif", "CC:50:E3" to "Espressif",
        "DC:54:75" to "Espressif", "EC:62:60" to "Espressif", "F4:12:FA" to "Espressif",
        // IoT / Cameras
        "00:12:12" to "Hikvision", "28:57:BE" to "Hikvision", "44:19:B6" to "Hikvision",
        "54:C4:15" to "Hikvision", "C0:56:E3" to "Hikvision", "BC:AD:28" to "Hikvision",
        "14:A7:8B" to "Dahua", "3C:EF:8C" to "Dahua", "90:02:A9" to "Dahua",
        "A0:BD:1D" to "Dahua", "E0:50:8B" to "Dahua",
        "38:A4:ED" to "Xiaomi", "50:EC:50" to "Xiaomi", "64:CE:01" to "Xiaomi",
        "78:11:DC" to "Xiaomi", "04:CF:8C" to "Xiaomi", "54:48:E6" to "Xiaomi",
        "50:C7:BF" to "TP-Link", "B0:BE:76" to "TP-Link", "98:DA:C4" to "TP-Link",
        "6C:5A:B0" to "TP-Link", "C0:06:C3" to "TP-Link", "E8:48:B8" to "TP-Link",
        "74:4D:28" to "MikroTik", "D4:CA:6D" to "MikroTik",
        "10:D5:61" to "Tuya", "50:8A:06" to "Tuya", "D8:1F:12" to "Tuya",
        "68:C6:3A" to "Tuya", "84:E3:42" to "Tuya",
        "60:01:94" to "Sonoff", "D8:F1:5B" to "Sonoff",
        "44:47:CC" to "EZVIZ", "88:DE:39" to "EZVIZ", "58:03:FB" to "EZVIZ",
        "EC:71:DB" to "Reolink", "2C:AA:8E" to "Wyze", "D0:3F:27" to "Wyze",
        "34:3E:A4" to "Ring", "54:E0:19" to "Ring", "9C:76:13" to "Ring",
        "54:EF:44" to "Aqara", "00:15:8D" to "Aqara",
        // General / Consumer / Networking
        "00:1A:11" to "Google", "3C:5A:B4" to "Google", "54:60:09" to "Google",
        "F4:F5:D8" to "Google", "94:EB:2C" to "Google",
        "00:16:32" to "Samsung", "34:23:BA" to "Samsung", "8C:77:12" to "Samsung",
        "B4:79:A7" to "Samsung", "CC:07:AB" to "Samsung", "D0:22:BE" to "Samsung",
        "04:D4:C4" to "ASUS", "2C:56:DC" to "ASUS", "AC:9E:17" to "ASUS",
        "00:24:D7" to "Intel", "3C:A9:F4" to "Intel", "80:86:F2" to "Intel",
        "04:18:D6" to "Ubiquiti", "78:8A:20" to "Ubiquiti", "F0:9F:C2" to "Ubiquiti",
        "00:1E:10" to "Huawei", "48:46:FB" to "Huawei", "C8:D1:5E" to "Huawei",
        "00:1D:BA" to "Sony", "70:26:05" to "Sony", "AC:9B:0A" to "Sony",
        "2C:41:A1" to "Bose", "04:52:C7" to "Bose",
        "30:C0:1B" to "JBL", "B8:69:C2" to "JBL",
        "E4:5F:01" to "Raspberry Pi", "DC:A6:32" to "Raspberry Pi",
        "D4:36:39" to "Nordic"
    )

    private val iotVendorKeywords = listOf(
        "espressif", "esp32", "esp8266", "hikvision", "dahua", "ezviz", "tapo",
        "tuya", "sonoff", "itead", "aqara", "xiaomi", "reolink", "wyze", "ring",
        "imou", "ycc365", "shelly", "philips hue", "signify", "raspberry",
        "nordic", "broadlink", "yeelight", "eufy", "arlo", "blink", "kasa",
        "nest", "smart", "v380", "yi tech"
    )

    private val iotNameKeywords = listOf(
        "cam", "camera", "ipcam", "ipc-", "ezviz", "tapo", "imou", "hik",
        "dahua", "esp_", "esp32", "esp-", "tuya", "smartlife", "sonoff",
        "shelly", "tasmota", "mi_", "mi-", "yeelight", "aqara", "sensor",
        "lock", "doorbell", "plug", "bulb", "v380", "wyze", "reolink",
        "ring", "printer", "iot", "mijia", "scananything"
    )

    private val appleNameKeywords = listOf(
        "iphone", "ipad", "macbook", "airpods", "apple", "watch", "imac",
        "homepod", "airtag", "findmy", "mbp", "mba"
    )

    fun resolveVendor(mac: String, providedVendor: String = ""): String {
        val cleaned = providedVendor.trim()
        if (cleaned.isNotEmpty() && !cleaned.equals("unknown", ignoreCase = true)) {
            return cleaned
        }
        val normalized = Esp32UrlValidator.normalizeMac(mac)
        if (normalized.length < 8) return ""
        return ouiMap[normalized.substring(0, 8)].orEmpty()
    }

    fun isApple(vendor: String, name: String): Boolean {
        val v = vendor.lowercase(Locale.US)
        val n = name.lowercase(Locale.US)
        if (v.contains("apple")) return true
        return appleNameKeywords.any { n.contains(it) }
    }

    fun isIotOrCamera(vendor: String, name: String): Boolean {
        val v = vendor.lowercase(Locale.US)
        val n = name.lowercase(Locale.US)
        if (iotVendorKeywords.any { v.contains(it) }) return true
        return iotNameKeywords.any { n.contains(it) }
    }
}
