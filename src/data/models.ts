export enum ScanMode {
  WIFI = 'WIFI',
  BLE = 'BLE',
}

export enum QuickFilter {
  ALL = 'ALL',
  WATCHLIST = 'WATCHLIST',
  APPLE = 'APPLE',
  IOT_CAMERA = 'IOT_CAMERA',
  OPEN = 'OPEN',
  RANDOM_MAC = 'RANDOM_MAC',
  SAVED = 'SAVED',
}

export enum SortOption {
  RSSI_DESC = 'RSSI_DESC',
  RSSI_ASC = 'RSSI_ASC',
  NAME_ASC = 'NAME_ASC',
  CHANNEL_ASC = 'CHANNEL_ASC',
  SECURITY = 'SECURITY',
}

export enum ConnectionState {
  OFFLINE = 'OFFLINE',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  DEMO = 'DEMO',
}

export enum SignalStrength {
  STRONG = 'STRONG',
  MEDIUM = 'MEDIUM',
  WEAK = 'WEAK',
}

export enum AppRoute {
  WAVES = 'waves',
  PROTOCOLS = 'protocols',
  LIBRARY = 'library',
  SYSTEM = 'system',
}

export enum ModuleCategory {
  ALL = 'ALL',
  RF = 'RF',
  SENSORS = 'SENSORS',
  BUS = 'BUS',
  PERIPHERALS = 'PERIPHERALS',
}

export enum TagProtocol {
  NFC = 'NFC',
  RFID125 = 'RFID125',
  IBUTTON = 'IBUTTON',
  IR = 'IR',
}

export enum BusType {
  UART = 'UART',
  CAN = 'CAN',
}

export type ModuleKey =
  | 'ir'
  | 'cc1101'
  | 'rc522'
  | 'hid'
  | 'sd'
  | 'oled'
  | 'gps'
  | 'lora'
  | 'nrf24'
  | 'pn532'
  | 'rfid125'
  | 'bme280'
  | 'ina219'
  | 'rtc'
  | 'bh1750'
  | 'vl53l0x'
  | 'i2cScanner'
  | 'rs485'
  | 'can'
  | 'ibutton'
  | 'buzzer'
  | 'encoder';

export function toSignalStrength(rssi: number): SignalStrength {
  if (rssi >= -60) return SignalStrength.STRONG;
  if (rssi >= -78) return SignalStrength.MEDIUM;
  return SignalStrength.WEAK;
}

export interface WifiNetwork {
  ssid: string;
  mac: string;
  rssi: number;
  channel: number;
  encryption: string;
  vendor: string;
}

export interface BleDevice {
  name: string;
  mac: string;
  rssi: number;
  vendor: string;
  addressType: string;
  txPower?: number | null;
  connectable?: boolean | null;
  serviceUuids?: string[];
}

export interface DeviceAlias {
  mac: string;
  name: string;
}

export interface SavedTagRecord {
  id: string;
  protocol: TagProtocol;
  uid: string;
  label: string;
  details: string;
  savedAt: string;
  irProtocol?: string | null;
  rawTimingsUs?: number[];
  ndefUri?: string | null;
}

export interface ModuleStatus {
  // Original 6
  ir: boolean;
  cc1101: boolean;
  rc522: boolean;
  hid: boolean;
  sd: boolean;
  oled: boolean;
  // RF & Positioning
  gps: boolean;
  lora: boolean;
  nrf24: boolean;
  pn532: boolean;
  rfid125: boolean;
  // Sensors & Measurement
  bme280: boolean;
  ina219: boolean;
  rtc: boolean;
  bh1750: boolean;
  vl53l0x: boolean;
  // Bus & Diagnostics
  i2cScanner: boolean;
  rs485: boolean;
  can: boolean;
  ibutton: boolean;
  // Feedback & Input
  buzzer: boolean;
  encoder: boolean;
  loaded: boolean;
}

export interface GpsFix {
  hasFix: boolean;
  lat: number | null;
  lon: number | null;
  altitudeM: number | null;
  speedKmh: number | null;
  satellites: number;
  hdop: number | null;
  updatedAt: string | null;
}

export interface EnvironmentTelemetry {
  temperatureC: number | null;
  humidityPct: number | null;
  pressureHpa: number | null;
}

export interface PowerTelemetry {
  voltageV: number | null;
  currentMa: number | null;
  powerMw: number | null;
  batteryPct: number | null;
}

export interface AuxSensorTelemetry {
  lux: number | null;
  distanceMm: number | null;
  rtcIso: string | null;
}

export interface SensorSnapshot {
  gps: GpsFix;
  env: EnvironmentTelemetry;
  power: PowerTelemetry;
  aux: AuxSensorTelemetry;
  loaded: boolean;
  updatedAt: string | null;
}

export interface I2cDeviceEntry {
  addressHex: string;
  likelyDevice: string;
}

export interface SpectrumData {
  bandLabel: string;
  startMhz: number;
  stepMhz: number;
  levels: number[]; // 0..100 normalized intensity
  peakIndex: number;
  peakFreqMhz: number;
  peakLevel: number;
  updatedAt: string;
}

export interface LoraStatus {
  frequencyMhz: number;
  rssiDbm: number | null;
  snrDb: number | null;
  noiseFloorDbm: number | null;
  lastPingMs: number | null;
  lastMessage: string | null;
  updatedAt: string | null;
}

export interface BusLogLine {
  id: string;
  bus: BusType;
  timestamp: string;
  channel: string;
  payload: string;
}

export interface SystemInfo {
  freeRamBytes: number | null;
  freePsramBytes: number | null;
  uptimeSeconds: number | null;
  temperatureCelsius: number | null;
  ssid: string | null;
  ip: string | null;
  chipModel: string | null;
  loaded: boolean;
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface ScannedDeviceItem {
  mode: ScanMode;
  mac: string;
  rawName: string;
  alias: string | null;
  rssi: number;
  vendor: string;
  channel: number | null;
  encryption: string | null;
  isOpen: boolean;
  isApple: boolean;
  isIotCamera: boolean;
  isRogueSuspect: boolean;
  isNew: boolean;
  isRandomizedMac: boolean;
}

export interface SpectrumHistoryEntry {
  timestamp: string;
  levels: number[];
}

export interface PresenceFrame {
  label: string;
  presentMacs: string[];
}

export interface WatchlistEvent {
  id: string;
  mode: ScanMode;
  mac: string;
  label: string;
  kind: 'joined' | 'left';
  timeLabel: string;
}

export interface SessionDiffEntry {
  mode: ScanMode;
  mac: string;
  name: string;
  rssi: number;
  channel: number | null;
}

export interface SessionDiffChangedEntry {
  mode: ScanMode;
  mac: string;
  name: string;
  oldRssi: number;
  newRssi: number;
  oldChannel: number | null;
  newChannel: number | null;
}

export interface SessionDiffResult {
  added: SessionDiffEntry[];
  removed: SessionDiffEntry[];
  changed: SessionDiffChangedEntry[];
  unchangedCount: number;
}

export interface SsidGroup {
  key: string;
  ssid: string;
  isHidden: boolean;
  items: ScannedDeviceItem[];
  bestRssi: number;
  hasRogue: boolean;
  hasNew: boolean;
  channels: number[];
}

export interface RogueApAlert {
  ssid: string;
  encryptionTypes: string[];
  count: number;
}

export interface ChannelRecommendation {
  recommendedChannel: number;
  scores: Record<number, number>; // channel 1..13 interference score
}

export interface RssiSample {
  timestamp: number;
  label: string;
  rssi: number;
}

export interface TrackedDeviceTarget {
  mode: ScanMode;
  mac: string;
  displayName: string;
  vendor: string;
}

export interface ScanSessionSnapshot {
  id: string;
  createdAt: string;
  note: string;
  wifiCount: number;
  bleCount: number;
  rogueCount: number;
  newCount: number;
  gps: { lat: number; lon: number; altitudeM: number | null } | null;
  wifiNetworks: WifiNetwork[];
  bleDevices: BleDevice[];
}

export interface BoardProfile {
  id: string;
  name: string;
  url: string;
}

export interface AliasDialogState {
  initialMac: string;
  initialName: string;
  isMacEditable: boolean;
  isSaving: boolean;
}

export interface SelectedOtaFile {
  file: File;
  displayName: string;
  sizeBytes: number;
}

export type AppError =
  | { kind: 'InvalidUrl' }
  | { kind: 'PublicHttpBlocked' }
  | { kind: 'MetadataBlocked' }
  | { kind: 'Timeout' }
  | { kind: 'Unreachable' }
  | { kind: 'HttpCode'; code: number }
  | { kind: 'ParseError' };

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: AppError };

export function isWifiHidden(net: WifiNetwork): boolean {
  return net.ssid.trim().length === 0;
}

export function getNormalizedEncryption(net: WifiNetwork): string {
  return normalizeEncryptionLabel(net.encryption);
}

export function isWifiOpen(net: WifiNetwork): boolean {
  return getNormalizedEncryption(net) === 'OPEN';
}

export const EMPTY_MODULE_STATUS: ModuleStatus = {
  ir: false,
  cc1101: false,
  rc522: false,
  hid: false,
  sd: false,
  oled: false,
  gps: false,
  lora: false,
  nrf24: false,
  pn532: false,
  rfid125: false,
  bme280: false,
  ina219: false,
  rtc: false,
  bh1750: false,
  vl53l0x: false,
  i2cScanner: true, // built-in GPIO capability on ESP32-S3
  rs485: false,
  can: false,
  ibutton: false,
  buzzer: false,
  encoder: false,
  loaded: false,
};

export const EMPTY_SENSOR_SNAPSHOT: SensorSnapshot = {
  gps: {
    hasFix: false,
    lat: null,
    lon: null,
    altitudeM: null,
    speedKmh: null,
    satellites: 0,
    hdop: null,
    updatedAt: null,
  },
  env: { temperatureC: null, humidityPct: null, pressureHpa: null },
  power: { voltageV: null, currentMa: null, powerMw: null, batteryPct: null },
  aux: { lux: null, distanceMm: null, rtcIso: null },
  loaded: false,
  updatedAt: null,
};

export const EMPTY_LORA_STATUS: LoraStatus = {
  frequencyMhz: 433.92,
  rssiDbm: null,
  snrDb: null,
  noiseFloorDbm: null,
  lastPingMs: null,
  lastMessage: null,
  updatedAt: null,
};

export const EMPTY_SYSTEM_INFO: SystemInfo = {
  freeRamBytes: null,
  freePsramBytes: null,
  uptimeSeconds: null,
  temperatureCelsius: null,
  ssid: null,
  ip: null,
  chipModel: null,
  loaded: false,
};

export const MAX_LED_CHANNEL = 60;

export function clampRgbColor(color: RgbColor): RgbColor {
  const clamp = (v: number) => Math.max(0, Math.min(MAX_LED_CHANNEL, Math.round(v)));
  return { r: clamp(color.r), g: clamp(color.g), b: clamp(color.b) };
}

export function rgbColorsEqual(a: RgbColor, b: RgbColor): boolean {
  return a.r === b.r && a.g === b.g && a.b === b.b;
}

export function normalizeEncryptionLabel(raw: string): string {
  const upper = raw.trim().toUpperCase();
  if (
    upper.length === 0 ||
    upper === '0' ||
    upper === 'OPEN' ||
    upper === 'NONE' ||
    upper === 'WIFI_AUTH_OPEN'
  ) {
    return 'OPEN';
  }
  if (upper === '1' || upper.includes('WEP')) return 'WEP';
  if (upper === '2' || upper === 'WPA' || upper === 'WPA_PSK' || upper === 'WIFI_AUTH_WPA_PSK') {
    return 'WPA';
  }
  if (upper === '4' || upper === 'WPA/WPA2' || upper.includes('WPA_WPA2')) return 'WPA/WPA2';
  if (upper === '5' || upper.includes('ENTERPRISE') || upper.includes('EAP')) return 'WPA2-EAP';
  if (upper === '7' || upper.includes('WPA2_WPA3') || upper === 'WPA2/WPA3') return 'WPA2/WPA3';
  if (upper === '6' || upper.includes('WPA3')) return 'WPA3';
  if (upper === '3' || upper.includes('WPA2')) return 'WPA2';
  return upper;
}

export function getEncryptionRank(encryption: string | null): number {
  if (!encryption) return 9;
  const norm = normalizeEncryptionLabel(encryption);
  switch (norm) {
    case 'OPEN':
      return 0;
    case 'WEP':
      return 1;
    case 'WPA':
      return 2;
    case 'WPA/WPA2':
      return 3;
    case 'WPA2':
      return 4;
    case 'WPA2-EAP':
      return 5;
    case 'WPA2/WPA3':
      return 6;
    case 'WPA3':
      return 7;
    default:
      return 8;
  }
}
