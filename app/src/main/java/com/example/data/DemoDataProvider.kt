package com.example.data

import kotlin.random.Random

object DemoDataProvider {

    private val baseWifiNetworks = listOf(
        WifiNetwork("ScanAnything-S3", "34:85:18:2A:10:04", -41, 6, "WPA2", "Espressif"),
        WifiNetwork("NhaRieng_5G_Mesh", "04:D4:C4:88:1F:20", -49, 1, "WPA3", "ASUS"),
        WifiNetwork("Cafe_Saigon", "50:C7:BF:42:91:AA", -53, 6, "WPA2", "TP-Link"),
        WifiNetwork("Cafe_Saigon", "DC:54:75:99:0B:12", -56, 6, "OPEN", "Espressif"),
        WifiNetwork("iPhone 15 Pro", "F0:18:98:77:4C:31", -59, 11, "WPA2/WPA3", "Apple"),
        WifiNetwork("Tapo_Cam_C210", "98:DA:C4:11:6D:08", -63, 1, "WPA2", "TP-Link"),
        WifiNetwork("VanPhong_Tang3", "78:8A:20:5E:30:9C", -66, 11, "WPA2-EAP", "Ubiquiti"),
        WifiNetwork("VanPhong_Tang3", "A4:CF:12:44:7E:55", -68, 11, "OPEN", "Espressif"),
        WifiNetwork("EZVIZ_SanThuong", "44:47:CC:29:AB:14", -71, 6, "WPA2", "EZVIZ"),
        WifiNetwork("KhachSan_MienPhi", "74:4D:28:63:F0:22", -74, 3, "OPEN", "MikroTik"),
        WifiNetwork("", "48:46:FB:12:8A:90", -77, 9, "WPA2", "Huawei"),
        WifiNetwork("Sonoff_DenCong", "60:01:94:5A:33:E1", -80, 1, "WPA2", "Sonoff"),
        WifiNetwork("MacBook_Studio", "3C:06:30:A1:0F:7B", -84, 13, "WPA3", "Apple"),
        WifiNetwork("Hikvision_CongSau", "28:57:BE:7F:44:19", -88, 8, "WPA/WPA2", "Hikvision")
    )

    private val baseBleDevices = listOf(
        BleDevice("AirPods Pro", "AC:BC:32:51:90:1E", -46, "Apple", "random"),
        BleDevice("iPhone của Minh", "68:96:7B:20:44:8A", -52, "Apple", "random"),
        BleDevice("ESP32_Temp_Sensor", "EC:62:60:11:3B:7D", -58, "Espressif", "public"),
        BleDevice("Mi Smart Band 9", "50:EC:50:8C:22:09", -62, "Xiaomi", "public"),
        BleDevice("Apple Watch S10", "8C:85:90:3E:71:C4", -67, "Apple", "random"),
        BleDevice("Sony WH-1000XM5", "70:26:05:94:0A:52", -72, "Sony", "public"),
        BleDevice("SmartLock_CuaChinh", "10:D5:61:4B:88:30", -76, "Tuya", "public"),
        BleDevice("Galaxy Buds3", "CC:07:AB:65:12:DF", -81, "Samsung", "random"),
        BleDevice("", "D4:36:39:F1:07:66", -86, "Nordic", "random")
    )

    fun initialAliases(): List<DeviceAlias> = listOf(
        DeviceAlias("34:85:18:2A:10:04", "Mạch ScanAnything-S3"),
        DeviceAlias("04:D4:C4:88:1F:20", "Bộ phát phòng khách"),
        DeviceAlias("98:DA:C4:11:6D:08", "Camera cửa trước"),
        DeviceAlias("AC:BC:32:51:90:1E", "Tai nghe AirPods cá nhân"),
        DeviceAlias("EC:62:60:11:3B:7D", "Cảm biến nhiệt ban công")
    )

    fun sampleWifi(jitter: Boolean = false): List<WifiNetwork> = baseWifiNetworks.map { net ->
        if (!jitter) net else net.copy(rssi = (net.rssi + Random.nextInt(-3, 4)).coerceIn(-96, -32))
    }.sortedByDescending { it.rssi }

    fun sampleBle(jitter: Boolean = false): List<BleDevice> = baseBleDevices.map { dev ->
        if (!jitter) dev else dev.copy(rssi = (dev.rssi + Random.nextInt(-3, 4)).coerceIn(-96, -34))
    }.sortedByDescending { it.rssi }

    fun sampleModules(): ModuleStatus = ModuleStatus(
        ir = true,
        cc1101 = false,
        rc522 = true,
        hid = false,
        sd = true,
        oled = true,
        loaded = true
    )

    fun sampleSystemInfo(uptimeBoostSec: Long = 0L): SystemInfo = SystemInfo(
        freeRamBytes = 248L * 1024L,
        freePsramBytes = 7_642L * 1024L,
        uptimeSeconds = 4_962L + uptimeBoostSec,
        temperatureCelsius = 43.6,
        ssid = "ScanAnything-S3",
        ip = "192.168.4.1",
        chipModel = "ESP32-S3",
        loaded = true
    )
}
