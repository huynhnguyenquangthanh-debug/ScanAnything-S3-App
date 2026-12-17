package com.example.data

import org.json.JSONArray
import org.json.JSONObject

object Esp32JsonParser {

    fun parseWifiList(body: String): List<WifiNetwork> {
        val trimmed = body.trim()
        if (trimmed.isEmpty()) return emptyList()
        val array = when {
            trimmed.startsWith("[") -> JSONArray(trimmed)
            trimmed.startsWith("{") -> {
                val obj = JSONObject(trimmed)
                obj.optJSONArray("networks")
                    ?: obj.optJSONArray("wifi")
                    ?: obj.optJSONArray("aps")
                    ?: obj.optJSONArray("items")
                    ?: obj.optJSONArray("list")
                    ?: obj.optJSONArray("data")
                    ?: JSONArray()
            }
            else -> throw IllegalArgumentException("Invalid Wi-Fi JSON")
        }
        val result = ArrayList<WifiNetwork>(array.length())
        for (i in 0 until array.length()) {
            val item = array.optJSONObject(i) ?: continue
            val macRaw = item.firstString("bssid", "mac", "addr", "address")
            if (macRaw.isBlank()) continue
            val mac = Esp32UrlValidator.normalizeMac(macRaw)
            val ssid = item.firstString("ssid", "name")
            val rssi = item.firstInt("rssi", "signal", "dbm", default = -95)
            val channel = item.firstInt("ch", "channel", default = 0).coerceIn(0, 14)
            val enc = item.firstString("enc", "encryption", "auth", "authmode", "security")
            val vendor = VendorLookup.resolveVendor(mac, item.firstString("vendor", "oui", "manufacturer"))
            result.add(
                WifiNetwork(
                    ssid = ssid,
                    mac = mac,
                    rssi = rssi,
                    channel = channel,
                    encryption = normalizeEncryptionLabel(enc),
                    vendor = vendor
                )
            )
        }
        return result.sortedByDescending { it.rssi }
    }

    fun parseBleList(body: String): List<BleDevice> {
        val trimmed = body.trim()
        if (trimmed.isEmpty()) return emptyList()
        val array = when {
            trimmed.startsWith("[") -> JSONArray(trimmed)
            trimmed.startsWith("{") -> {
                val obj = JSONObject(trimmed)
                obj.optJSONArray("devices")
                    ?: obj.optJSONArray("ble")
                    ?: obj.optJSONArray("items")
                    ?: obj.optJSONArray("list")
                    ?: obj.optJSONArray("data")
                    ?: JSONArray()
            }
            else -> throw IllegalArgumentException("Invalid BLE JSON")
        }
        val result = ArrayList<BleDevice>(array.length())
        for (i in 0 until array.length()) {
            val item = array.optJSONObject(i) ?: continue
            val macRaw = item.firstString("mac", "addr", "address", "bssid")
            if (macRaw.isBlank()) continue
            val mac = Esp32UrlValidator.normalizeMac(macRaw)
            val name = item.firstString("name", "local_name", "device")
            val rssi = item.firstInt("rssi", "signal", "dbm", default = -95)
            val vendor = VendorLookup.resolveVendor(mac, item.firstString("vendor", "company", "manufacturer"))
            val addrType = item.firstString("addr_type", "type")
            result.add(
                BleDevice(
                    name = name,
                    mac = mac,
                    rssi = rssi,
                    vendor = vendor,
                    addressType = addrType
                )
            )
        }
        return result.sortedByDescending { it.rssi }
    }

    fun parseModuleStatus(body: String): ModuleStatus {
        val obj = JSONObject(body.trim())
        val modules = obj.optJSONObject("modules") ?: obj
        return ModuleStatus(
            ir = modules.firstBool("ir", "infrared"),
            cc1101 = modules.firstBool("cc1101", "subghz", "sub_ghz"),
            rc522 = modules.firstBool("rc522", "nfc", "rfid"),
            hid = modules.firstBool("hid", "usb_hid", "usbhid"),
            sd = modules.firstBool("sd", "sdcard", "sd_card") || obj.firstBool("sd", "sdcard"),
            oled = modules.firstBool("oled", "display", "screen") || obj.firstBool("oled", "display"),
            loaded = true
        )
    }

    fun parseAliases(body: String): List<DeviceAlias> {
        val trimmed = body.trim()
        if (trimmed.isEmpty()) return emptyList()
        val result = ArrayList<DeviceAlias>()
        when {
            trimmed.startsWith("[") -> {
                appendAliasArray(JSONArray(trimmed), result)
            }
            trimmed.startsWith("{") -> {
                val obj = JSONObject(trimmed)
                val nestedArray = obj.optJSONArray("aliases")
                    ?: obj.optJSONArray("items")
                    ?: obj.optJSONArray("list")
                    ?: obj.optJSONArray("data")
                if (nestedArray != null) {
                    appendAliasArray(nestedArray, result)
                } else {
                    val nestedObj = obj.optJSONObject("aliases") ?: obj
                    val keys = nestedObj.keys()
                    while (keys.hasNext()) {
                        val key = keys.next()
                        if (key in setOf("ok", "status", "count", "error", "message")) continue
                        val value = nestedObj.opt(key)
                        if (value is String && value.isNotBlank() && Esp32UrlValidator.isValidMac(key)) {
                            result.add(
                                DeviceAlias(
                                    mac = Esp32UrlValidator.normalizeMac(key),
                                    name = Esp32UrlValidator.sanitizeAliasName(value)
                                )
                            )
                        }
                    }
                }
            }
            else -> throw IllegalArgumentException("Invalid aliases JSON")
        }
        return result.sortedBy { it.name.lowercase() }
    }

    private fun appendAliasArray(array: JSONArray, out: MutableList<DeviceAlias>) {
        for (i in 0 until array.length()) {
            val item = array.optJSONObject(i) ?: continue
            val mac = item.firstString("mac", "bssid", "addr", "address")
            val name = item.firstString("name", "alias", "label")
            if (mac.isNotBlank() && name.isNotBlank()) {
                out.add(
                    DeviceAlias(
                        mac = Esp32UrlValidator.normalizeMac(mac),
                        name = Esp32UrlValidator.sanitizeAliasName(name)
                    )
                )
            }
        }
    }

    fun parseSystemInfo(body: String): SystemInfo {
        val obj = JSONObject(body.trim())
        val freeRam = obj.firstLong("free_heap", "freeHeap", "ram_free", "free_ram", "heap_free", "heap")
        val freePsram = obj.firstLong("free_psram", "freePsram", "psram_free", "psram")
        val uptimeRawMs = obj.firstLong("uptime_ms", "uptimeMs", "millis")
        val uptimeSec = obj.firstLong("uptime_s", "uptime_sec", "uptimeSec", "uptime")
            ?.let { raw -> if (raw > 10_000_000L) raw / 1000L else raw }
            ?: uptimeRawMs?.div(1000L)
        val temp = obj.firstDouble("temp", "temperature", "chip_temp", "temp_c", "cpu_temp")
        val ssid = obj.firstString("ssid", "ap_ssid", "wifi_ssid").ifBlank { null }
        val ip = obj.firstString("ip", "ip_addr", "ap_ip", "local_ip").ifBlank { null }
        val chip = obj.firstString("chip", "chip_model", "model").ifBlank { null }
        return SystemInfo(
            freeRamBytes = freeRam,
            freePsramBytes = freePsram,
            uptimeSeconds = uptimeSec,
            temperatureCelsius = temp,
            ssid = ssid,
            ip = ip,
            chipModel = chip,
            loaded = true
        )
    }

    private fun JSONObject.firstString(vararg keys: String): String {
        for (key in keys) {
            if (!has(key) || isNull(key)) continue
            val value = opt(key) ?: continue
            val str = value.toString()
            if (str.isNotBlank()) return str
        }
        return ""
    }

    private fun JSONObject.firstInt(vararg keys: String, default: Int): Int {
        for (key in keys) {
            if (!has(key) || isNull(key)) continue
            val value = opt(key) ?: continue
            when (value) {
                is Number -> return value.toInt()
                is String -> value.trim().toIntOrNull()?.let { return it }
            }
        }
        return default
    }

    private fun JSONObject.firstLong(vararg keys: String): Long? {
        for (key in keys) {
            if (!has(key) || isNull(key)) continue
            val value = opt(key) ?: continue
            when (value) {
                is Number -> return value.toLong()
                is String -> value.trim().toLongOrNull()?.let { return it }
            }
        }
        return null
    }

    private fun JSONObject.firstDouble(vararg keys: String): Double? {
        for (key in keys) {
            if (!has(key) || isNull(key)) continue
            val value = opt(key) ?: continue
            when (value) {
                is Number -> return value.toDouble()
                is String -> value.trim().toDoubleOrNull()?.let { return it }
            }
        }
        return null
    }

    private fun JSONObject.firstBool(vararg keys: String): Boolean {
        for (key in keys) {
            if (!has(key) || isNull(key)) continue
            val value = opt(key) ?: continue
            when (value) {
                is Boolean -> return value
                is Number -> return value.toInt() != 0
                is String -> return value.equals("true", true) || value == "1" || value.equals("ok", true)
            }
        }
        return false
    }
}
