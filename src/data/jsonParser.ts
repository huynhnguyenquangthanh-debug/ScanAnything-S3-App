import {
  BusType,
  EMPTY_SENSOR_SNAPSHOT,
  TagProtocol,
  normalizeEncryptionLabel,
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
import { isValidMac, normalizeMac, sanitizeAliasName } from './urlValidator';
import { resolveVendor } from './vendorLookup';

const ALIAS_RESERVED_KEYS = new Set(['ok', 'status', 'count', 'error', 'message']);

export const KNOWN_I2C_ADDRESSES: Record<string, string> = {
  '0x23': 'BH1750 (Cảm biến ánh sáng)',
  '0x24': 'PN532 (NFC đa chuẩn)',
  '0x29': 'VL53L0X (Khoảng cách ToF)',
  '0x38': 'AHT20 / AHT10 (Nhiệt ẩm)',
  '0x3C': 'OLED SSD1306 / SH1106',
  '0x3D': 'OLED SSD1306 (phụ)',
  '0x40': 'INA219 / INA226 (Đo nguồn)',
  '0x41': 'INA219 (phụ)',
  '0x48': 'ADS1115 / TMP102',
  '0x50': 'EEPROM AT24C32 (trên DS3231)',
  '0x68': 'DS3231 RTC / MPU6050',
  '0x76': 'BME280 / BMP280 (Môi trường)',
  '0x77': 'BME280 / BMP280 (phụ)',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function firstArray(obj: Record<string, unknown>, keys: string[]): unknown[] | null {
  for (const key of keys) {
    const val = obj[key];
    if (Array.isArray(val)) return val;
  }
  return null;
}

function firstString(obj: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    if (!(key in obj)) continue;
    const val = obj[key];
    if (val === null || val === undefined) continue;
    const str = String(val);
    if (str.trim().length > 0) return str;
  }
  return '';
}

function firstInt(obj: Record<string, unknown>, keys: string[], fallback: number): number {
  for (const key of keys) {
    if (!(key in obj)) continue;
    const val = obj[key];
    if (val === null || val === undefined) continue;
    if (typeof val === 'number' && Number.isFinite(val)) return Math.trunc(val);
    if (typeof val === 'string') {
      const parsed = Number.parseInt(val.trim(), 10);
      if (!Number.isNaN(parsed)) return parsed;
    }
  }
  return fallback;
}

function firstLong(obj: Record<string, unknown>, keys: string[]): number | null {
  for (const key of keys) {
    if (!(key in obj)) continue;
    const val = obj[key];
    if (val === null || val === undefined) continue;
    if (typeof val === 'number' && Number.isFinite(val)) return Math.trunc(val);
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (/^-?\d+$/.test(trimmed)) {
        const parsed = Number.parseInt(trimmed, 10);
        if (Number.isFinite(parsed)) return parsed;
      }
    }
  }
  return null;
}

function firstDouble(obj: Record<string, unknown>, keys: string[]): number | null {
  for (const key of keys) {
    if (!(key in obj)) continue;
    const val = obj[key];
    if (val === null || val === undefined) continue;
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val === 'string') {
      const parsed = Number(val.trim());
      if (val.trim().length > 0 && Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}

function firstBool(obj: Record<string, unknown>, keys: string[], fallback = false): boolean {
  for (const key of keys) {
    if (!(key in obj)) continue;
    const val = obj[key];
    if (val === null || val === undefined) continue;
    if (typeof val === 'boolean') return val;
    if (typeof val === 'number' && Number.isFinite(val)) return Math.trunc(val) !== 0;
    if (typeof val === 'string') {
      const lower = val.trim().toLowerCase();
      return lower === 'true' || lower === '1' || lower === 'ok' || lower === 'ready';
    }
  }
  return fallback;
}

function hasAnyKey(obj: Record<string, unknown>, keys: string[]): boolean {
  return keys.some((k) => k in obj && obj[k] !== undefined && obj[k] !== null);
}

export function parseWifiList(body: string): WifiNetwork[] {
  const trimmed = body.trim();
  if (trimmed.length === 0) return [];
  const parsed: unknown = JSON.parse(trimmed);
  let array: unknown[];
  if (Array.isArray(parsed)) {
    array = parsed;
  } else if (isRecord(parsed)) {
    array = firstArray(parsed, ['networks', 'wifi', 'aps', 'items', 'list', 'data']) ?? [];
  } else {
    throw new Error('Invalid Wi-Fi JSON');
  }

  const result: WifiNetwork[] = [];
  for (const entry of array) {
    if (!isRecord(entry)) continue;
    const macRaw = firstString(entry, ['bssid', 'mac', 'addr', 'address']);
    if (macRaw.trim().length === 0) continue;
    const mac = normalizeMac(macRaw);
    const ssid = firstString(entry, ['ssid', 'name']);
    const rssi = firstInt(entry, ['rssi', 'signal', 'dbm'], -95);
    const channel = Math.max(0, Math.min(14, firstInt(entry, ['ch', 'channel'], 0)));
    const enc = firstString(entry, ['enc', 'encryption', 'auth', 'authmode', 'security']);
    const vendor = resolveVendor(mac, firstString(entry, ['vendor', 'oui', 'manufacturer']));
    result.push({
      ssid,
      mac,
      rssi,
      channel,
      encryption: normalizeEncryptionLabel(enc),
      vendor,
    });
  }
  return result.sort((a, b) => b.rssi - a.rssi);
}

export function parseBleList(body: string): BleDevice[] {
  const trimmed = body.trim();
  if (trimmed.length === 0) return [];
  const parsed: unknown = JSON.parse(trimmed);
  let array: unknown[];
  if (Array.isArray(parsed)) {
    array = parsed;
  } else if (isRecord(parsed)) {
    array = firstArray(parsed, ['devices', 'ble', 'items', 'list', 'data']) ?? [];
  } else {
    throw new Error('Invalid BLE JSON');
  }

  const result: BleDevice[] = [];
  for (const entry of array) {
    if (!isRecord(entry)) continue;
    const macRaw = firstString(entry, ['mac', 'addr', 'address', 'bssid']);
    if (macRaw.trim().length === 0) continue;
    const mac = normalizeMac(macRaw);
    const name = firstString(entry, ['name', 'local_name', 'device']);
    const rssi = firstInt(entry, ['rssi', 'signal', 'dbm'], -95);
    const vendor = resolveVendor(mac, firstString(entry, ['vendor', 'company', 'manufacturer']));
    const addressType = firstString(entry, ['addr_type', 'type']);
    const txPower = firstDouble(entry, ['tx_power', 'txPower', 'tx']);
    const connectable = hasAnyKey(entry, ['connectable', 'is_connectable'])
      ? firstBool(entry, ['connectable', 'is_connectable'], false)
      : null;
    const rawServices = firstArray(entry, ['service_uuids', 'serviceUuids', 'services', 'uuids']);
    const serviceUuids = rawServices
      ? rawServices
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((item) => item.trim())
          .slice(0, 12)
      : undefined;
    result.push({
      name,
      mac,
      rssi,
      vendor,
      addressType,
      txPower,
      connectable,
      serviceUuids: serviceUuids && serviceUuids.length > 0 ? serviceUuids : undefined,
    });
  }
  return result.sort((a, b) => b.rssi - a.rssi);
}

export function parseModuleStatus(body: string): ModuleStatus {
  const parsed: unknown = JSON.parse(body.trim());
  if (!isRecord(parsed)) throw new Error('Invalid status JSON');
  const modules = isRecord(parsed.modules) ? parsed.modules : parsed;
  const flag = (keys: string[], defaultVal = false): boolean => {
    if (hasAnyKey(modules, keys)) return firstBool(modules, keys, defaultVal);
    if (modules !== parsed && hasAnyKey(parsed, keys)) return firstBool(parsed, keys, defaultVal);
    return defaultVal;
  };

  return {
    ir: flag(['ir', 'infrared']),
    cc1101: flag(['cc1101', 'subghz', 'sub_ghz']),
    rc522: flag(['rc522', 'nfc', 'rfid']),
    hid: flag(['hid', 'usb_hid', 'usbhid']),
    sd: flag(['sd', 'sdcard', 'sd_card']),
    oled: flag(['oled', 'display', 'screen']),
    gps: flag(['gps', 'gnss', 'neo6m', 'atgm336h']),
    lora: flag(['lora', 'sx1262', 'sx1278', 'sx1276']),
    nrf24: flag(['nrf24', 'nrf24l01', 'spectrum_24']),
    pn532: flag(['pn532']),
    rfid125: flag(['rfid125', 'rdm6300', 'lf_rfid', 'em4100']),
    bme280: flag(['bme280', 'bmp280', 'aht20', 'env', 'environment']),
    ina219: flag(['ina219', 'ina226', 'power', 'battery']),
    rtc: flag(['rtc', 'ds3231', 'ds1307']),
    bh1750: flag(['bh1750', 'veml7700', 'light', 'lux']),
    vl53l0x: flag(['vl53l0x', 'tof', 'distance']),
    i2cScanner: flag(['i2cScanner', 'i2c_scanner', 'i2c'], true),
    rs485: flag(['rs485', 'uart', 'max485', 'uart_monitor']),
    can: flag(['can', 'twai', 'obd', 'sn65hvd230']),
    ibutton: flag(['ibutton', 'onewire', 'one_wire', 'ds1990a']),
    buzzer: flag(['buzzer', 'vibration', 'haptic', 'beeper']),
    encoder: flag(['encoder', 'rotary', 'joystick']),
    loaded: true,
  };
}

function appendAliasArray(array: unknown[], out: DeviceAlias[]): void {
  for (const entry of array) {
    if (!isRecord(entry)) continue;
    const mac = firstString(entry, ['mac', 'bssid', 'addr', 'address']);
    const name = firstString(entry, ['name', 'alias', 'label']);
    if (mac.trim().length > 0 && name.trim().length > 0) {
      out.push({
        mac: normalizeMac(mac),
        name: sanitizeAliasName(name),
      });
    }
  }
}

export function parseAliases(body: string): DeviceAlias[] {
  const trimmed = body.trim();
  if (trimmed.length === 0) return [];
  const parsed: unknown = JSON.parse(trimmed);
  const result: DeviceAlias[] = [];
  if (Array.isArray(parsed)) {
    appendAliasArray(parsed, result);
  } else if (isRecord(parsed)) {
    const nestedArray = firstArray(parsed, ['aliases', 'items', 'list', 'data']);
    if (nestedArray !== null) {
      appendAliasArray(nestedArray, result);
    } else {
      const nestedObj = isRecord(parsed.aliases) ? parsed.aliases : parsed;
      for (const [key, value] of Object.entries(nestedObj)) {
        if (ALIAS_RESERVED_KEYS.has(key)) continue;
        if (typeof value === 'string' && value.trim().length > 0 && isValidMac(key)) {
          result.push({
            mac: normalizeMac(key),
            name: sanitizeAliasName(value),
          });
        }
      }
    }
  } else {
    throw new Error('Invalid aliases JSON');
  }
  return result.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase(), 'vi'));
}

export function parseSystemInfo(body: string): SystemInfo {
  const parsed: unknown = JSON.parse(body.trim());
  if (!isRecord(parsed)) throw new Error('Invalid sysinfo JSON');
  const freeRamBytes = firstLong(parsed, [
    'free_heap',
    'freeHeap',
    'ram_free',
    'free_ram',
    'heap_free',
    'heap',
  ]);
  const freePsramBytes = firstLong(parsed, ['free_psram', 'freePsram', 'psram_free', 'psram']);
  const uptimeRawMs = firstLong(parsed, ['uptime_ms', 'uptimeMs', 'millis']);
  const uptimeDirect = firstLong(parsed, ['uptime_s', 'uptime_sec', 'uptimeSec', 'uptime']);
  const uptimeSeconds =
    uptimeDirect !== null
      ? uptimeDirect > 1e7
        ? Math.floor(uptimeDirect / 1000)
        : uptimeDirect
      : uptimeRawMs !== null
        ? Math.floor(uptimeRawMs / 1000)
        : null;
  const temperatureCelsius = firstDouble(parsed, [
    'temp',
    'temperature',
    'chip_temp',
    'temp_c',
    'cpu_temp',
  ]);
  const ssid = firstString(parsed, ['ssid', 'ap_ssid', 'wifi_ssid']).trim() || null;
  const ip = firstString(parsed, ['ip', 'ip_addr', 'ap_ip', 'local_ip']).trim() || null;
  const chipModel = firstString(parsed, ['chip', 'chip_model', 'model']).trim() || null;
  return {
    freeRamBytes,
    freePsramBytes,
    uptimeSeconds,
    temperatureCelsius,
    ssid,
    ip,
    chipModel,
    loaded: true,
  };
}

export function parseSensorSnapshot(body: string): SensorSnapshot {
  const trimmed = body.trim();
  if (trimmed.length === 0) return { ...EMPTY_SENSOR_SNAPSHOT, loaded: true };
  const parsed: unknown = JSON.parse(trimmed);
  if (!isRecord(parsed)) throw new Error('Invalid sensors JSON');

  const nowIso = new Date().toISOString();
  const gpsObj = isRecord(parsed.gps) ? parsed.gps : parsed;
  const envObj = isRecord(parsed.env) ? parsed.env : parsed;
  const powerObj = isRecord(parsed.power) ? parsed.power : parsed;
  const auxObj = isRecord(parsed.aux) ? parsed.aux : parsed;

  const lat = firstDouble(gpsObj, ['lat', 'latitude']);
  const lon = firstDouble(gpsObj, ['lon', 'lng', 'longitude']);
  const hasFix = firstBool(
    gpsObj,
    ['fix', 'has_fix', 'hasFix', 'valid'],
    lat !== null && lon !== null && (lat !== 0 || lon !== 0)
  );
  const satellites = Math.max(0, firstInt(gpsObj, ['sats', 'satellites', 'sat'], 0));

  const voltageV = firstDouble(powerObj, ['voltage_v', 'voltageV', 'voltage', 'v', 'bus_v']);
  const currentMa = firstDouble(powerObj, ['current_ma', 'currentMa', 'current', 'ma']);
  const powerMwRaw = firstDouble(powerObj, ['power_mw', 'powerMw', 'power', 'mw']);
  const powerMw =
    powerMwRaw !== null
      ? powerMwRaw
      : voltageV !== null && currentMa !== null
        ? Math.round(voltageV * currentMa * 10) / 10
        : null;
  const batteryPctRaw = firstDouble(powerObj, ['battery_pct', 'batteryPct', 'soc', 'pct', 'battery']);
  const batteryPct =
    batteryPctRaw !== null ? Math.max(0, Math.min(100, Math.round(batteryPctRaw))) : null;

  const updatedAt = firstString(parsed, ['updated_at', 'updatedAt', 'timestamp']).trim() || nowIso;

  return {
    gps: {
      hasFix,
      lat,
      lon,
      altitudeM: firstDouble(gpsObj, ['alt', 'alt_m', 'altitude', 'altitudeM']),
      speedKmh: firstDouble(gpsObj, ['speed', 'speed_kmh', 'speedKmh']),
      satellites,
      hdop: firstDouble(gpsObj, ['hdop']),
      updatedAt: firstString(gpsObj, ['updated_at', 'updatedAt', 'time']).trim() || updatedAt,
    },
    env: {
      temperatureC: firstDouble(envObj, ['temp_c', 'temperature_c', 'temperatureC', 'temp', 'temperature']),
      humidityPct: firstDouble(envObj, ['humidity', 'humidity_pct', 'humidityPct', 'hum', 'rh']),
      pressureHpa: firstDouble(envObj, ['pressure', 'pressure_hpa', 'pressureHpa', 'hpa']),
    },
    power: {
      voltageV,
      currentMa,
      powerMw,
      batteryPct,
    },
    aux: {
      lux: firstDouble(auxObj, ['lux', 'light', 'illuminance']),
      distanceMm: firstDouble(auxObj, ['distance_mm', 'distanceMm', 'distance', 'tof_mm', 'mm']),
      rtcIso: firstString(auxObj, ['rtc', 'rtc_iso', 'rtcIso', 'rtc_time']).trim() || null,
    },
    loaded: true,
    updatedAt,
  };
}

function normalizeI2cHex(raw: unknown): string | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const n = Math.trunc(raw);
    if (n < 0 || n > 127) return null;
    return `0x${n.toString(16).toUpperCase().padStart(2, '0')}`;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.length === 0) return null;
    const hexMatch = /^0x([0-9a-fA-F]{1,2})$/.exec(trimmed);
    if (hexMatch) {
      return `0x${hexMatch[1].toUpperCase().padStart(2, '0')}`;
    }
    const dec = Number.parseInt(trimmed, 10);
    if (!Number.isNaN(dec) && dec >= 0 && dec <= 127) {
      return `0x${dec.toString(16).toUpperCase().padStart(2, '0')}`;
    }
  }
  return null;
}

export function parseI2cScan(body: string): I2cDeviceEntry[] {
  const trimmed = body.trim();
  if (trimmed.length === 0) return [];
  const parsed: unknown = JSON.parse(trimmed);
  let array: unknown[];
  if (Array.isArray(parsed)) {
    array = parsed;
  } else if (isRecord(parsed)) {
    array = firstArray(parsed, ['devices', 'addresses', 'i2c', 'items', 'list', 'data']) ?? [];
  } else {
    throw new Error('Invalid I2C JSON');
  }

  const seen = new Map<string, string>();
  for (const entry of array) {
    if (isRecord(entry)) {
      const hex = normalizeI2cHex(entry.address ?? entry.addr ?? entry.hex);
      if (!hex) continue;
      const customName = firstString(entry, ['name', 'device', 'label', 'likelyDevice']).trim();
      seen.set(hex, customName || KNOWN_I2C_ADDRESSES[hex] || 'Thiết bị I2C chưa rõ');
    } else {
      const hex = normalizeI2cHex(entry);
      if (!hex) continue;
      seen.set(hex, KNOWN_I2C_ADDRESSES[hex] || 'Thiết bị I2C chưa rõ');
    }
  }

  return Array.from(seen.entries())
    .sort(([a], [b]) => Number.parseInt(a, 16) - Number.parseInt(b, 16))
    .map(([addressHex, likelyDevice]) => ({ addressHex, likelyDevice }));
}

function normalizeSpectrumLevel(raw: unknown): number {
  let num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) return 0;
  // Support dBm inputs (e.g. -110..-20) as well as 0..100 normalized values
  if (num < 0) {
    num = ((num - -110) / 80) * 100;
  }
  return Math.max(0, Math.min(100, Math.round(num)));
}

function buildSpectrum(
  levelsRaw: unknown[],
  expectedCount: number,
  bandLabel: string,
  startMhz: number,
  stepMhz: number
): SpectrumData {
  const levels = new Array<number>(expectedCount).fill(0);
  const limit = Math.min(expectedCount, levelsRaw.length);
  let peakIndex = 0;
  let peakLevel = -1;
  for (let i = 0; i < limit; i += 1) {
    const val = normalizeSpectrumLevel(levelsRaw[i]);
    levels[i] = val;
    if (val > peakLevel) {
      peakLevel = val;
      peakIndex = i;
    }
  }
  if (peakLevel < 0) peakLevel = 0;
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

export function parseNrfSpectrum(body: string): SpectrumData {
  const parsed: unknown = JSON.parse(body.trim());
  let rawLevels: unknown[];
  if (Array.isArray(parsed)) {
    rawLevels = parsed;
  } else if (isRecord(parsed)) {
    rawLevels = firstArray(parsed, ['levels', 'channels', 'spectrum', 'data', 'values']) ?? [];
  } else {
    throw new Error('Invalid nRF24 JSON');
  }
  return buildSpectrum(rawLevels, 126, '2.4 GHz ISM (2400–2525 MHz)', 2400, 1);
}

export function parseSubGhzSpectrum(body: string, band: 315 | 433 | 868): SpectrumData {
  const parsed: unknown = JSON.parse(body.trim());
  let rawLevels: unknown[];
  if (Array.isArray(parsed)) {
    rawLevels = parsed;
  } else if (isRecord(parsed)) {
    rawLevels = firstArray(parsed, ['levels', 'rssi', 'spectrum', 'data', 'values']) ?? [];
  } else {
    throw new Error('Invalid Sub-GHz JSON');
  }
  const count = rawLevels.length > 0 ? Math.min(128, rawLevels.length) : 64;
  const startMap: Record<315 | 433 | 868, number> = { 315: 310, 433: 430, 868: 863 };
  const spanMap: Record<315 | 433 | 868, number> = { 315: 10, 433: 8, 868: 10 };
  const startMhz = isRecord(parsed)
    ? (firstDouble(parsed, ['start_mhz', 'startMhz']) ?? startMap[band])
    : startMap[band];
  const stepMhz = isRecord(parsed)
    ? (firstDouble(parsed, ['step_mhz', 'stepMhz']) ?? spanMap[band] / Math.max(1, count - 1))
    : spanMap[band] / Math.max(1, count - 1);
  return buildSpectrum(rawLevels, count, `Sub-GHz ${band} MHz`, startMhz, stepMhz);
}

export function parseLoraStatus(body: string, frequencyMhz: number): LoraStatus {
  const parsed: unknown = JSON.parse(body.trim());
  if (!isRecord(parsed)) throw new Error('Invalid LoRa JSON');
  return {
    frequencyMhz: firstDouble(parsed, ['freq', 'freq_mhz', 'frequencyMhz']) ?? frequencyMhz,
    rssiDbm: firstDouble(parsed, ['rssi', 'rssi_dbm', 'rssiDbm']),
    snrDb: firstDouble(parsed, ['snr', 'snr_db', 'snrDb']),
    noiseFloorDbm: firstDouble(parsed, ['noise_floor', 'noiseFloor', 'noise_dbm']),
    lastPingMs: firstDouble(parsed, ['rtt_ms', 'rtt', 'ping_ms', 'latency_ms']),
    lastMessage: firstString(parsed, ['message', 'msg', 'reply', 'payload', 'status']).trim() || null,
    updatedAt: new Date().toISOString(),
  };
}

export function parseTagRead(body: string, protocol: TagProtocol): SavedTagRecord | null {
  const trimmed = body.trim();
  if (trimmed.length === 0) return null;
  const parsed: unknown = JSON.parse(trimmed);
  if (!isRecord(parsed)) throw new Error('Invalid tag JSON');
  const detected = firstBool(parsed, ['found', 'detected', 'ok'], true);
  const uid = firstString(parsed, ['uid', 'code', 'id', 'rom', 'value', 'hex']).trim().toUpperCase();
  if (!detected || uid.length === 0) return null;
  const label = firstString(parsed, ['label', 'name', 'type', 'sak', 'proto_name']).trim() || `${protocol} ${uid.slice(0, 8)}`;
  const rawArr = firstArray(parsed, ['raw_us', 'timings', 'raw_timings', 'raw']);
  const rawTimingsUs = rawArr
    ? rawArr
        .map((v) => (typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : Number.NaN))
        .filter((v) => Number.isFinite(v) && v > 0 && v <= 100_000)
        .map((v) => Math.round(v))
        .slice(0, 256)
    : undefined;
  const rawStringFallback = typeof parsed.raw === 'string' ? parsed.raw.trim() : '';
  const details =
    firstString(parsed, ['details', 'info', 'ndef', 'text', 'protocol']).trim() ||
    rawStringFallback ||
    'Đọc chỉ đọc từ mô-đun';
  const irProtocol =
    protocol === TagProtocol.IR
      ? firstString(parsed, ['ir_proto', 'irProtocol', 'protocol']).trim() || null
      : null;
  const ndefUri = firstString(parsed, ['ndef_uri', 'ndefUri', 'uri', 'url']).trim() || null;
  return {
    id: `tag-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    protocol,
    uid,
    label,
    details,
    savedAt: new Date().toISOString(),
    irProtocol,
    rawTimingsUs: rawTimingsUs && rawTimingsUs.length > 0 ? rawTimingsUs : undefined,
    ndefUri,
  };
}

export function parseBusLogs(body: string, bus: BusType): BusLogLine[] {
  const trimmed = body.trim();
  if (trimmed.length === 0) return [];
  const parsed: unknown = JSON.parse(trimmed);
  let array: unknown[];
  if (Array.isArray(parsed)) {
    array = parsed;
  } else if (isRecord(parsed)) {
    array = firstArray(parsed, ['logs', 'frames', 'lines', 'items', 'data']) ?? [];
  } else {
    throw new Error('Invalid bus logs JSON');
  }

  const now = new Date();
  const fallbackTs = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
  const out: BusLogLine[] = [];

  for (let i = 0; i < array.length; i += 1) {
    const entry = array[i];
    if (typeof entry === 'string' && entry.trim().length > 0) {
      out.push({
        id: `${bus}-${Date.now()}-${i}`,
        bus,
        timestamp: fallbackTs,
        channel: bus === BusType.CAN ? 'STD' : 'RX',
        payload: entry.trim(),
      });
    } else if (isRecord(entry)) {
      const payload = firstString(entry, ['payload', 'data', 'frame', 'msg', 'message', 'line', 'hex']).trim();
      if (payload.length === 0) continue;
      out.push({
        id: `${bus}-${Date.now()}-${i}`,
        bus,
        timestamp: firstString(entry, ['timestamp', 'ts', 'time']).trim() || fallbackTs,
        channel: firstString(entry, ['channel', 'can_id', 'id', 'dir']).trim() || (bus === BusType.CAN ? '0x000' : 'RX'),
        payload,
      });
    }
  }
  return out;
}
