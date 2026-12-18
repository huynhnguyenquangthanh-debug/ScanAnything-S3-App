package com.example

import com.example.data.AppError
import com.example.data.CsvExporter
import com.example.data.Esp32UrlValidator
import com.example.data.ScanMode
import com.example.data.ScannedDeviceItem
import com.example.data.SignalStrength
import com.example.data.UrlValidationResult
import com.example.data.VendorLookup
import com.example.data.WifiNetwork
import com.example.data.toSignalStrength
import com.example.ui.computeChannelCounts
import com.example.ui.detectRogueAps
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ScanAnythingLogicTest {

    @Test
    fun urlValidator_allowsPrivateLanAndLocalAndHttps() {
        val defaultRes = Esp32UrlValidator.validate("http://192.168.4.1/")
        assertTrue(defaultRes is UrlValidationResult.Valid)
        assertEquals("http://192.168.4.1", (defaultRes as UrlValidationResult.Valid).normalized)

        val bareIp = Esp32UrlValidator.validate("192.168.1.55:8080")
        assertTrue(bareIp is UrlValidationResult.Valid)
        assertEquals("http://192.168.1.55:8080", (bareIp as UrlValidationResult.Valid).normalized)

        val mdns = Esp32UrlValidator.validate("http://scananything.local")
        assertTrue(mdns is UrlValidationResult.Valid)

        val https = Esp32UrlValidator.validate("https://esp.example.com")
        assertTrue(https is UrlValidationResult.Valid)
        assertFalse((https as UrlValidationResult.Valid).isPrivateLan)
    }

    @Test
    fun urlValidator_blocksPublicHttpMetadataAndBadSchemes() {
        val pubHttp = Esp32UrlValidator.validate("http://example.com")
        assertEquals(UrlValidationResult.Invalid(AppError.PublicHttpBlocked), pubHttp)

        val meta = Esp32UrlValidator.validate("http://169.254.169.254/latest")
        assertEquals(UrlValidationResult.Invalid(AppError.MetadataBlocked), meta)

        val file = Esp32UrlValidator.validate("file:///etc/passwd")
        assertEquals(UrlValidationResult.Invalid(AppError.InvalidUrl), file)

        val creds = Esp32UrlValidator.validate("http://admin:pass@192.168.4.1")
        assertEquals(UrlValidationResult.Invalid(AppError.InvalidUrl), creds)
    }

    @Test
    fun macValidator_acceptsAndNormalizes() {
        assertTrue(Esp32UrlValidator.isValidMac("aa:bb:cc:11:22:33"))
        assertTrue(Esp32UrlValidator.isValidMac("AA-BB-CC-11-22-33"))
        assertFalse(Esp32UrlValidator.isValidMac("AA:BB:CC"))
        assertEquals("AA:BB:CC:11:22:33", Esp32UrlValidator.normalizeMac("aa-bb-cc-11-22-33"))
    }

    @Test
    fun rogueApDetector_flagsSameSsidDifferentEncryption() {
        val nets = listOf(
            WifiNetwork("Cafe", "AA:BB:CC:00:00:01", -50, 6, "WPA2"),
            WifiNetwork("Cafe", "AA:BB:CC:00:00:02", -55, 6, "OPEN"),
            WifiNetwork("Office", "AA:BB:CC:00:00:03", -60, 1, "WPA2"),
            WifiNetwork("Office", "AA:BB:CC:00:00:04", -62, 11, "WPA2"),
            WifiNetwork("", "AA:BB:CC:00:00:05", -70, 3, "OPEN"),
            WifiNetwork("", "AA:BB:CC:00:00:06", -72, 3, "WPA2")
        )
        val alerts = detectRogueAps(nets)
        assertEquals(1, alerts.size)
        assertEquals("Cafe", alerts[0].ssid)
        assertEquals(listOf("OPEN", "WPA2"), alerts[0].encryptionTypes)
    }

    @Test
    fun channelCounts_aggregatesOneThroughThirteen() {
        val nets = listOf(
            WifiNetwork("A", "00:00:00:00:00:01", -50, 1, "WPA2"),
            WifiNetwork("B", "00:00:00:00:00:02", -55, 6, "WPA2"),
            WifiNetwork("C", "00:00:00:00:00:03", -60, 6, "OPEN"),
            WifiNetwork("D", "00:00:00:00:00:04", -65, 13, "WPA3"),
            WifiNetwork("E", "00:00:00:00:00:05", -70, 14, "WPA2")
        )
        val counts = computeChannelCounts(nets)
        assertEquals(13, counts.size)
        assertEquals(1, counts[0])
        assertEquals(2, counts[5])
        assertEquals(1, counts[12])
        assertEquals(4, counts.sum())
    }

    @Test
    fun rssiThresholds_matchSpec() {
        assertEquals(SignalStrength.STRONG, (-60).toSignalStrength())
        assertEquals(SignalStrength.MEDIUM, (-61).toSignalStrength())
        assertEquals(SignalStrength.MEDIUM, (-78).toSignalStrength())
        assertEquals(SignalStrength.WEAK, (-79).toSignalStrength())
    }

    @Test
    fun csvExporter_neutralizesFormulasAndKeepsNumericRssi() {
        val csv = CsvExporter.buildCsv(
            listOf(
                ScannedDeviceItem(
                    mode = ScanMode.WIFI,
                    mac = "AA:BB:CC:11:22:33",
                    rawName = "=CMD|'/C calc'!A0",
                    alias = "+Phòng, khách",
                    rssi = -54,
                    vendor = "Apple",
                    channel = 6,
                    encryption = "WPA2",
                    isOpen = false,
                    isApple = true,
                    isIotCamera = false,
                    isRogueSuspect = false
                )
            )
        )
        assertTrue(csv.startsWith("\uFEFF"))
        assertTrue(csv.contains("'=CMD|'/C calc'!A0"))
        assertTrue(csv.contains("\"'+Phòng, khách\""))
        assertTrue(csv.contains(",-54,"))
    }

    @Test
    fun vendorLookup_classifiesAppleAndIot() {
        assertEquals("Apple", VendorLookup.resolveVendor("F0:18:98:11:22:33"))
        assertTrue(VendorLookup.isApple("Apple", "WiFi"))
        assertTrue(VendorLookup.isIotOrCamera("TP-Link", "Tapo_Cam_C210"))
        assertTrue(VendorLookup.isIotOrCamera("Espressif", "ESP32_Node"))
    }
}
