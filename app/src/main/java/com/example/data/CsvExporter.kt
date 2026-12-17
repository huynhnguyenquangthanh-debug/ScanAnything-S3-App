package com.example.data

object CsvExporter {
    private const val UTF8_BOM = "\uFEFF"

    fun buildCsv(items: List<ScannedDeviceItem>): String {
        val sb = StringBuilder()
        sb.append(UTF8_BOM)
        sb.append("Loai,Ten,TenGoiNho,MAC,RSSI_dBm,Kenh,MaHoa,Hang,NghiNgoGiaMao\n")
        for (item in items) {
            val type = if (item.mode == ScanMode.WIFI) "Wi-Fi" else "BLE"
            val name = item.rawName.ifBlank {
                if (item.mode == ScanMode.WIFI) "(Mang an)" else "(Chua dat ten)"
            }
            sb.append(escapeText(type)).append(',')
            sb.append(escapeText(name)).append(',')
            sb.append(escapeText(item.alias.orEmpty())).append(',')
            sb.append(escapeText(item.mac)).append(',')
            sb.append(item.rssi).append(',')
            sb.append(item.channel?.takeIf { it > 0 }?.toString().orEmpty()).append(',')
            sb.append(escapeText(item.encryption.orEmpty())).append(',')
            sb.append(escapeText(item.vendor)).append(',')
            sb.append(if (item.isRogueSuspect) "Co" else "Khong").append('\n')
        }
        return sb.toString()
    }

    internal fun escapeText(value: String): String {
        val sanitized = value.replace("\r\n", " ").replace('\n', ' ').replace('\r', ' ')
        val trimmedStart = sanitized.trimStart()
        val safe = if (trimmedStart.isNotEmpty() && trimmedStart[0] in charArrayOf('=', '+', '-', '@', '\t')) {
            "'$sanitized"
        } else {
            sanitized
        }
        return if (safe.any { it == ',' || it == '"' || it == '\t' }) {
            "\"${safe.replace("\"", "\"\"")}\""
        } else {
            safe
        }
    }
}
