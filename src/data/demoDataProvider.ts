import { KNOWN_I2C_ADDRESSES } from './jsonParser';
import {
  BusType,
  TagProtocol,
  type BleDevice,
  type BusLogLine,
  type DeviceAlias,
  type I2cDeviceEntry,
  type LoraStatus,
  type ModuleStatus,
  type SavedTagRecord,
  type SensorSnapshot,
  type SpectrumData,
  type SystemInfo,
  type WifiNetwork,
} from './models';

const BASE_WIFI_NETWORKS: WifiNetwork[] = [
  { ssid: 'ScanAnything-S3', mac: '34:85:18:2A:10:04', rssi: -41, channel: 6, encryption: 'WPA2', vendor: 'Espressif' },
  { ssid: 'NhaRieng_5G_Mesh', mac: '04:D4:C4:88:1F:20', rssi: -49, channel: 1, encryption: 'WPA3', vendor: 'ASUS' },
  { ssid: 'Cafe_Saigon', mac: '50:C7:BF:42:91:AA', rssi: -53, channel: 6, encryption: 'WPA2', vendor: 'TP-Link' },
  { ssid: 'Cafe_Saigon', mac: 'DC:54:75:99:0B:12', rssi: -56, channel: 6, encryption: 'OPEN', vendor: 'Espressif' },
  { ssid: 'iPhone 15 Pro', mac: 'F0:18:98:77:4C:31', rssi: -59, channel: 11, encryption: 'WPA2/WPA3', vendor: 'Apple' },
  { ssid: 'Tapo_Cam_C210', mac: '98:DA:C4:11:6D:08', rssi: -63, channel: 1, encryption: 'WPA2', vendor: 'TP-Link' },
  { ssid: 'VanPhong_Tang3', mac: '78:8A:20:5E:30:9C', rssi: -66, channel: 11, encryption: 'WPA2-EAP', vendor: 'Ubiquiti' },
  { ssid: 'VanPhong_Tang3', mac: 'A4:CF:12:44:7E:55', rssi: -68, channel: 11, encryption: 'OPEN', vendor: 'Espressif' },
  { ssid: 'EZVIZ_SanThuong', mac: '44:47:CC:29:AB:14', rssi: -71, channel: 6, encryption: 'WPA2', vendor: 'EZVIZ' },
  { ssid: 'KhachSan_MienPhi', mac: '74:4D:28:63:F0:22', rssi: -74, channel: 3, encryption: 'OPEN', vendor: 'MikroTik' },
  { ssid: '', mac: '48:46:FB:12:8A:90', rssi: -77, channel: 9, encryption: 'WPA2', vendor: 'Huawei' },
  { ssid: 'Sonoff_DenCong', mac: '60:01:94:5A:33:E1', rssi: -80, channel: 1, encryption: 'WPA2', vendor: 'Sonoff' },
  { ssid: 'MacBook_Studio', mac: '3C:06:30:A1:0F:7B', rssi: -84, channel: 13, encryption: 'WPA3', vendor: 'Apple' },
  { ssid: 'Hikvision_CongSau', mac: '28:57:BE:7F:44:19', rssi: -88, channel: 8, encryption: 'WPA/WPA2', vendor: 'Hikvision' },
];

const TRANSIENT_WIFI_NETWORKS: WifiNetwork[] = [
  { ssid: 'Galaxy_Hotspot_4G', mac: '8A:21:4F:7C:09:3E', rssi: -69, channel: 6, encryption: 'WPA2', vendor: 'Samsung' },
  { ssid: 'BambuLab_A1Mini', mac: 'B4:8A:0A:61:2D:F0', rssi: -75, channel: 1, encryption: 'WPA2', vendor: 'Espressif' },
];

const BASE_BLE_DEVICES: BleDevice[] = [
  { name: 'AirPods Pro', mac: 'AC:BC:32:51:90:1E', rssi: -46, vendor: 'Apple', addressType: 'random', txPower: 8, connectable: true, serviceUuids: ['180A', '180F'] },
  { name: 'iPhone của Minh', mac: '68:96:7B:20:44:8A', rssi: -52, vendor: 'Apple', addressType: 'random', txPower: 12, connectable: true, serviceUuids: ['1800', 'FEB9'] },
  { name: 'ESP32_Temp_Sensor', mac: 'EC:62:60:11:3B:7D', rssi: -58, vendor: 'Espressif', addressType: 'public', txPower: -59, connectable: true, serviceUuids: ['181A', '180F'] },
  { name: 'Mi Smart Band 9', mac: '50:EC:50:8C:22:09', rssi: -62, vendor: 'Xiaomi', addressType: 'public', txPower: -58, connectable: true, serviceUuids: ['180D', '180F'] },
  { name: 'Apple Watch S10', mac: '8C:85:90:3E:71:C4', rssi: -67, vendor: 'Apple', addressType: 'random', txPower: 10, connectable: true, serviceUuids: ['180F', '180D'] },
  { name: 'Sony WH-1000XM5', mac: '70:26:05:94:0A:52', rssi: -72, vendor: 'Sony', addressType: 'public', txPower: -56, connectable: true, serviceUuids: ['180A', '180F', 'FE9F'] },
  { name: 'SmartLock_CuaChinh', mac: '10:D5:61:4B:88:30', rssi: -76, vendor: 'Tuya', addressType: 'public', txPower: -60, connectable: true, serviceUuids: ['FFE0', '180F'] },
  { name: 'Galaxy Buds3', mac: 'CC:07:AB:65:12:DF', rssi: -81, vendor: 'Samsung', addressType: 'random', txPower: -57, connectable: true, serviceUuids: ['180F', 'FE9F'] },
  { name: '', mac: 'D4:36:39:F1:07:66', rssi: -86, vendor: 'Nordic', addressType: 'random', txPower: -65, connectable: false, serviceUuids: ['FEAA'] },
];

const TRANSIENT_BLE_DEVICES: BleDevice[] = [
  { name: 'Garmin Forerunner', mac: 'E2:94:10:6B:33:A7', rssi: -64, vendor: 'Garmin', addressType: 'random', txPower: -58, connectable: true, serviceUuids: ['180D', '180F', '180A'] },
  { name: 'Tile_Mate_2024', mac: 'D0:4E:55:19:C8:41', rssi: -79, vendor: 'Nordic', addressType: 'random', txPower: -62, connectable: false, serviceUuids: ['FEAA'] },
];

function randomJitter(minInclusive: number, maxInclusive: number): number {
  return Math.floor(Math.random() * (maxInclusive - minInclusive + 1)) + minInclusive;
}

function randomFloat(min: number, max: number, digits = 2): number {
  const val = min + Math.random() * (max - min);
  const factor = 10 ** digits;
  return Math.round(val * factor) / factor;
}

function clampInt(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function formatClockTime(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  const s = String(date.getSeconds()).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function initialDemoAliases(): DeviceAlias[] {
  return [
    { mac: '34:85:18:2A:10:04', name: 'Mạch ScanAnything-S3' },
    { mac: '04:D4:C4:88:1F:20', name: 'Bộ phát phòng khách' },
    { mac: '98:DA:C4:11:6D:08', name: 'Camera cửa trước' },
    { mac: 'AC:BC:32:51:90:1E', name: 'Tai nghe AirPods cá nhân' },
    { mac: 'EC:62:60:11:3B:7D', name: 'Cảm biến nhiệt ban công' },
  ];
}

export function sampleWifiNetworks(jitter = false): WifiNetwork[] {
  const source = jitter
    ? [
        ...BASE_WIFI_NETWORKS,
        ...TRANSIENT_WIFI_NETWORKS.filter(() => Math.random() < 0.55),
      ]
    : BASE_WIFI_NETWORKS;
  return source
    .map((net) =>
      jitter
        ? { ...net, rssi: clampInt(net.rssi + randomJitter(-4, 4), -96, -32) }
        : { ...net }
    )
    .sort((a, b) => b.rssi - a.rssi);
}

export function sampleBleDevices(jitter = false): BleDevice[] {
  const source = jitter
    ? [
        ...BASE_BLE_DEVICES,
        ...TRANSIENT_BLE_DEVICES.filter(() => Math.random() < 0.55),
      ]
    : BASE_BLE_DEVICES;
  return source
    .map((dev) =>
      jitter
        ? { ...dev, rssi: clampInt(dev.rssi + randomJitter(-4, 4), -96, -34) }
        : { ...dev }
    )
    .sort((a, b) => b.rssi - a.rssi);
}

export function sampleModuleStatus(): ModuleStatus {
  return {
    ir: true,
    cc1101: true,
    rc522: true,
    hid: false,
    sd: true,
    oled: true,
    gps: true,
    lora: false,
    nrf24: true,
    pn532: false,
    rfid125: true,
    bme280: true,
    ina219: true,
    rtc: true,
    bh1750: true,
    vl53l0x: false,
    i2cScanner: true,
    rs485: true,
    can: false,
    ibutton: false,
    buzzer: true,
    encoder: false,
    loaded: true,
  };
}

export function sampleSystemInfo(uptimeBoostSec = 0): SystemInfo {
  return {
    freeRamBytes: 248 * 1024,
    freePsramBytes: 7642 * 1024,
    uptimeSeconds: 4962 + uptimeBoostSec,
    temperatureCelsius: 43.6,
    ssid: 'ScanAnything-S3',
    ip: '192.168.4.1',
    chipModel: 'ESP32-S3',
    loaded: true,
  };
}

export function sampleSensorSnapshot(jitter = false): SensorSnapshot {
  const nowIso = new Date().toISOString();
  const voltageV = jitter ? randomFloat(3.86, 4.02, 2) : 3.94;
  const currentMa = jitter ? randomFloat(145, 225, 1) : 178.4;
  const powerMw = Math.round(voltageV * currentMa * 10) / 10;
  const batteryPct = clampInt(((voltageV - 3.3) / (4.2 - 3.3)) * 100, 5, 100);

  return {
    gps: {
      hasFix: true,
      lat: jitter ? 10.776889 + randomFloat(-0.00018, 0.00018, 6) : 10.776889,
      lon: jitter ? 106.700806 + randomFloat(-0.00018, 0.00018, 6) : 106.700806,
      altitudeM: jitter ? randomFloat(11.2, 13.8, 1) : 12.4,
      speedKmh: jitter ? randomFloat(0.0, 2.8, 1) : 0.4,
      satellites: jitter ? clampInt(8 + randomJitter(-1, 2), 5, 12) : 9,
      hdop: jitter ? randomFloat(0.8, 1.3, 2) : 0.96,
      updatedAt: nowIso,
    },
    env: {
      temperatureC: jitter ? randomFloat(28.4, 30.8, 1) : 29.6,
      humidityPct: jitter ? randomFloat(61.0, 68.5, 1) : 64.2,
      pressureHpa: jitter ? randomFloat(1009.4, 1011.2, 1) : 1010.3,
    },
    power: {
      voltageV,
      currentMa,
      powerMw,
      batteryPct,
    },
    aux: {
      lux: jitter ? randomFloat(260, 440, 0) : 342,
      distanceMm: jitter ? randomFloat(410, 485, 0) : 448,
      rtcIso: nowIso,
    },
    loaded: true,
    updatedAt: nowIso,
  };
}

export function sampleI2cDevices(): I2cDeviceEntry[] {
  const addresses = ['0x23', '0x3C', '0x40', '0x50', '0x68', '0x76'];
  return addresses.map((addressHex) => ({
    addressHex,
    likelyDevice: KNOWN_I2C_ADDRESSES[addressHex] ?? 'Thiết bị I2C chưa rõ',
  }));
}

function finalizeSpectrum(
  levels: number[],
  bandLabel: string,
  startMhz: number,
  stepMhz: number
): SpectrumData {
  let peakIndex = 0;
  let peakLevel = 0;
  for (let i = 0; i < levels.length; i += 1) {
    if (levels[i] > peakLevel) {
      peakLevel = levels[i];
      peakIndex = i;
    }
  }
  return {
    bandLabel,
    startMhz,
    stepMhz,
    levels,
    peakIndex,
    peakFreqMhz: Math.round((startMhz + peakIndex * stepMhz) * 100) / 100,
    peakLevel,
    updatedAt: new Date().toISOString(),
  };
}

export function sampleNrfSpectrum(): SpectrumData {
  const count = 126;
  const levels: number[] = [];
  // Wi-Fi ch 1 (2412), ch 6 (2437), ch 11 (2462) + an ISM wireless dongle hump near 2478 MHz
  const peaks = [
    { center: 12, width: 9, amp: randomJitter(52, 68) },
    { center: 37, width: 10, amp: randomJitter(72, 92) },
    { center: 62, width: 9, amp: randomJitter(44, 62) },
    { center: 78 + randomJitter(-2, 2), width: 3, amp: randomJitter(38, 66) },
  ];
  for (let i = 0; i < count; i += 1) {
    let val = randomJitter(4, 14);
    for (const peak of peaks) {
      const dist = (i - peak.center) / peak.width;
      val += peak.amp * Math.exp(-(dist * dist));
    }
    levels.push(clampInt(val, 2, 100));
  }
  return finalizeSpectrum(levels, '2.4 GHz ISM (2400–2525 MHz)', 2400, 1);
}

export function sampleSubGhzSpectrum(band: 315 | 433 | 868): SpectrumData {
  const count = 64;
  const config: Record<315 | 433 | 868, { start: number; span: number; carrier: number }> = {
    315: { start: 310, span: 10, carrier: 315.0 },
    433: { start: 430, span: 8, carrier: 433.92 },
    868: { start: 863, span: 10, carrier: 868.35 },
  };
  const { start, span, carrier } = config[band];
  const step = span / (count - 1);
  const centerIdx = (carrier - start) / step;
  const sideIdx = clampInt(centerIdx + randomJitter(-14, 14), 6, count - 7);
  const mainAmp = randomJitter(58, 86);
  const sideAmp = randomJitter(20, 42);
  const levels: number[] = [];

  for (let i = 0; i < count; i += 1) {
    const d1 = (i - centerIdx) / 2.2;
    const d2 = (i - sideIdx) / 3.4;
    const val = randomJitter(5, 16) + mainAmp * Math.exp(-(d1 * d1)) + sideAmp * Math.exp(-(d2 * d2));
    levels.push(clampInt(val, 2, 100));
  }
  return finalizeSpectrum(levels, `Sub-GHz ${band} MHz`, start, step);
}

export function sampleLoraStatus(frequencyMhz: number): LoraStatus {
  const rssiDbm = randomFloat(-104, -74, 1);
  const snrDb = randomFloat(2.5, 11.5, 1);
  const noiseFloorDbm = randomFloat(-119, -113, 1);
  const lastPingMs = randomJitter(38, 142);
  return {
    frequencyMhz,
    rssiDbm,
    snrDb,
    noiseFloorDbm,
    lastPingMs,
    lastMessage: `PONG OK · SF9 · BW125 (${frequencyMhz} MHz)`,
    updatedAt: new Date().toISOString(),
  };
}

let demoTagCounter = 0;

function encodeNecDemoTimings(codeHex: number): number[] {
  const timings: number[] = [9000, 4500];
  for (let bit = 31; bit >= 0; bit -= 1) {
    timings.push(562);
    timings.push(((codeHex >>> bit) & 1) === 1 ? 1687 : 562);
  }
  timings.push(562);
  return timings;
}

const DEMO_IR_TV_TIMINGS = encodeNecDemoTimings(0x20df10ef);
const DEMO_IR_FAN_TIMINGS = encodeNecDemoTimings(0x00ffa25d);

interface DemoTagTemplate {
  uid: string;
  label: string;
  details: string;
  irProtocol?: string | null;
  rawTimingsUs?: number[];
  ndefUri?: string | null;
}

export function sampleTagRead(protocol: TagProtocol): SavedTagRecord {
  demoTagCounter += 1;
  const samples: Record<TagProtocol, DemoTagTemplate[]> = {
    [TagProtocol.NFC]: [
      {
        uid: '04:A3:2F:91:C2:58:80',
        label: 'Thẻ NFC NTAG215',
        details: 'ISO14443-A · SAK 0x00 · NDEF: https://scananything.local',
        ndefUri: 'https://scananything.local',
      },
      { uid: '7B:41:E9:0C', label: 'Thẻ MIFARE Classic 1K', details: 'ISO14443-A · SAK 0x08 · UID 4 byte (chỉ đọc)' },
    ],
    [TagProtocol.RFID125]: [
      { uid: '0009482716', label: 'Thẻ gửi xe 125 kHz', details: 'EM4100 · Hex 00:90:B5:DC · 9600 bps (chỉ đọc)' },
      { uid: '0011204589', label: 'Thẻ thang máy tầng 5', details: 'EM4100 · Hex 00:AA:F7:ED · 9600 bps (chỉ đọc)' },
    ],
    [TagProtocol.IBUTTON]: [
      { uid: '01:5C:84:21:00:00:00:9B', label: 'Khóa từ DS1990A #1', details: 'Family 0x01 · ROM 64-bit · CRC hợp lệ' },
      { uid: '01:A2:17:09:00:00:00:44', label: 'Khóa cửa kho DS1990A', details: 'Family 0x01 · ROM 64-bit · CRC hợp lệ' },
    ],
    [TagProtocol.IR]: [
      {
        uid: 'NEC:0x20DF10EF',
        label: 'TV phòng khách — Nguồn',
        details: 'NEC 32-bit · 38 kHz · Địa chỉ 0x04 · Lệnh 0x08',
        irProtocol: 'NEC',
        rawTimingsUs: [...DEMO_IR_TV_TIMINGS],
      },
      {
        uid: 'NEC:0x00FFA25D',
        label: 'Quạt đứng — Bật/Tắt',
        details: 'NEC 32-bit · 38 kHz · Địa chỉ 0x00 · Lệnh 0x45',
        irProtocol: 'NEC',
        rawTimingsUs: [...DEMO_IR_FAN_TIMINGS],
      },
    ],
  };
  const pool = samples[protocol];
  const pick = pool[demoTagCounter % pool.length];
  return {
    id: `tag-${Date.now()}-${demoTagCounter}`,
    protocol,
    uid: pick.uid,
    label: pick.label,
    details: pick.details,
    savedAt: new Date().toISOString(),
    irProtocol: pick.irProtocol ?? null,
    rawTimingsUs: pick.rawTimingsUs,
    ndefUri: pick.ndefUri ?? null,
  };
}

export function initialDemoSavedTags(): SavedTagRecord[] {
  const now = Date.now();
  return [
    {
      id: 'demo-tag-nfc-1',
      protocol: TagProtocol.NFC,
      uid: '04:A3:2F:91:C2:58:80',
      label: 'Thẻ ra vào văn phòng',
      details: 'ISO14443-A · NTAG215 · UID 7 byte',
      savedAt: new Date(now - 3600_000 * 6).toISOString(),
      ndefUri: 'https://scananything.local',
    },
    {
      id: 'demo-tag-ir-1',
      protocol: TagProtocol.IR,
      uid: 'NEC:0x20DF10EF',
      label: 'Điều khiển TV — Nút nguồn',
      details: 'NEC 32-bit · 38 kHz · Giải mã từ mắt thu IR',
      savedAt: new Date(now - 3600_000 * 2).toISOString(),
      irProtocol: 'NEC',
      rawTimingsUs: [...DEMO_IR_TV_TIMINGS],
    },
    {
      id: 'demo-tag-rfid-1',
      protocol: TagProtocol.RFID125,
      uid: '0009482716',
      label: 'Thẻ gửi xe tầng hầm',
      details: 'EM4100 · 125 kHz · Đọc chỉ đọc qua RDM6300',
      savedAt: new Date(now - 3600_000).toISOString(),
    },
  ];
}

export function sampleBusLogs(bus: BusType): BusLogLine[] {
  const base = Date.now();
  if (bus === BusType.CAN) {
    return [
      { id: `can-${base}-1`, bus, timestamp: formatClockTime(new Date(base - 2400)), channel: '0x7DF', payload: '02 01 0C 00 00 00 00 00  [OBD-II RPM req]' },
      { id: `can-${base}-2`, bus, timestamp: formatClockTime(new Date(base - 1900)), channel: '0x7E8', payload: '04 41 0C 0B B8 00 00 00  [750 rpm]' },
      { id: `can-${base}-3`, bus, timestamp: formatClockTime(new Date(base - 1200)), channel: '0x7E8', payload: '03 41 05 7A 00 00 00 00  [Coolant 82 °C]' },
      { id: `can-${base}-4`, bus, timestamp: formatClockTime(new Date(base - 500)), channel: '0x7E8', payload: '03 41 0D 00 00 00 00 00  [Speed 0 km/h]' },
      { id: `can-${base}-5`, bus, timestamp: formatClockTime(new Date(base)), channel: '0x214', payload: '12 00 A4 08 00 00 01 3F  [Battery 12.6 V]' },
    ];
  }
  return [
    { id: `uart-${base}-1`, bus, timestamp: formatClockTime(new Date(base - 2100)), channel: 'RX0', payload: '[BOOT] ESP32-S3 SensorNode v1.4 · 115200 8N1' },
    { id: `uart-${base}-2`, bus, timestamp: formatClockTime(new Date(base - 1500)), channel: 'RS485', payload: '01 03 04 01 28 02 82 B9 4A  [T=29.6°C H=64.2%]' },
    { id: `uart-${base}-3`, bus, timestamp: formatClockTime(new Date(base - 900)), channel: 'RX0', payload: '[NMEA] $GPGGA,071522.00,1046.613,N,10642.048,E,1,09,0.96,12.4,M' },
    { id: `uart-${base}-4`, bus, timestamp: formatClockTime(new Date(base - 300)), channel: 'RS485', payload: '02 04 02 0F 64 F8 91  [Vbus=3.940 V]' },
  ];
}
