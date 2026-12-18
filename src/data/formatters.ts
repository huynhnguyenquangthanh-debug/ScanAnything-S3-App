import {
  getEncryptionRank,
  getNormalizedEncryption,
  isWifiHidden,
  isWifiOpen,
  ScanMode,
  SortOption,
  type BleDevice,
  type ChannelRecommendation,
  type GpsFix,
  type RogueApAlert,
  type SavedTagRecord,
  type ScannedDeviceItem,
  type ScanSessionSnapshot,
  type SessionDiffChangedEntry,
  type SessionDiffEntry,
  type SessionDiffResult,
  type SsidGroup,
  type WifiNetwork,
} from './models';

export function detectRogueAps(networks: WifiNetwork[]): RogueApAlert[] {
  if (networks.length === 0) return [];
  const grouped = new Map<string, WifiNetwork[]>();
  for (const net of networks) {
    const trimmed = net.ssid.trim();
    if (trimmed.length === 0) continue;
    const list = grouped.get(trimmed);
    if (list) {
      list.push(net);
    } else {
      grouped.set(trimmed, [net]);
    }
  }

  const alerts: RogueApAlert[] = [];
  for (const [ssid, group] of grouped.entries()) {
    const encSet = new Set(group.map((n) => getNormalizedEncryption(n)));
    const encryptionTypes = Array.from(encSet).sort();
    if (encryptionTypes.length > 1) {
      alerts.push({ ssid, encryptionTypes, count: group.length });
    }
  }
  return alerts.sort((a, b) => a.ssid.toLowerCase().localeCompare(b.ssid.toLowerCase(), 'vi'));
}

export function computeChannelCounts(networks: WifiNetwork[]): number[] {
  const counts = new Array<number>(13).fill(0);
  for (const net of networks) {
    if (net.channel >= 1 && net.channel <= 13) {
      counts[net.channel - 1] += 1;
    }
  }
  return counts;
}

// Spectral overlap weights for 20 MHz 802.11b/g/n channels separated by 5 MHz steps.
const OVERLAP_WEIGHTS = [1.0, 0.77, 0.55, 0.32, 0.09];
const NON_OVERLAPPING_CANDIDATES = [1, 6, 11];

export function recommendBestChannel(channelCounts: number[]): ChannelRecommendation | null {
  const total = channelCounts.reduce((sum, n) => sum + n, 0);
  if (total === 0) return null;

  const scores: Record<number, number> = {};
  for (let ch = 1; ch <= 13; ch += 1) {
    let interference = 0;
    for (let other = 1; other <= 13; other += 1) {
      const dist = Math.abs(ch - other);
      if (dist < OVERLAP_WEIGHTS.length) {
        interference += (channelCounts[other - 1] ?? 0) * OVERLAP_WEIGHTS[dist];
      }
    }
    scores[ch] = Math.round(interference * 100) / 100;
  }

  let best = NON_OVERLAPPING_CANDIDATES[0];
  for (const candidate of NON_OVERLAPPING_CANDIDATES) {
    if (scores[candidate] < scores[best]) {
      best = candidate;
    }
  }
  return { recommendedChannel: best, scores };
}

export function sortScannedDevices(
  items: ScannedDeviceItem[],
  sortOption: SortOption
): ScannedDeviceItem[] {
  const copy = [...items];
  const displayName = (item: ScannedDeviceItem) =>
    (item.alias && item.alias.trim().length > 0 ? item.alias : item.rawName || item.mac).toLowerCase();

  switch (sortOption) {
    case SortOption.RSSI_DESC:
      return copy.sort((a, b) => b.rssi - a.rssi);
    case SortOption.RSSI_ASC:
      return copy.sort((a, b) => a.rssi - b.rssi);
    case SortOption.NAME_ASC:
      return copy.sort((a, b) => displayName(a).localeCompare(displayName(b), 'vi'));
    case SortOption.CHANNEL_ASC:
      return copy.sort((a, b) => {
        const ca = a.channel ?? 99;
        const cb = b.channel ?? 99;
        return ca !== cb ? ca - cb : b.rssi - a.rssi;
      });
    case SortOption.SECURITY:
      return copy.sort((a, b) => {
        const ra = getEncryptionRank(a.encryption);
        const rb = getEncryptionRank(b.encryption);
        return ra !== rb ? ra - rb : b.rssi - a.rssi;
      });
  }
}

export function groupDevicesBySsid(items: ScannedDeviceItem[]): SsidGroup[] {
  const groups: SsidGroup[] = [];
  const byKey = new Map<string, SsidGroup>();

  for (const item of items) {
    const trimmed = item.rawName.trim();
    const isHidden = trimmed.length === 0;
    const key = isHidden ? `__hidden__${item.mac}` : `ssid:${trimmed}`;
    const existing = byKey.get(key);
    if (existing) {
      existing.items.push(item);
      if (item.rssi > existing.bestRssi) existing.bestRssi = item.rssi;
      if (item.isRogueSuspect) existing.hasRogue = true;
      if (item.isNew) existing.hasNew = true;
      if (item.channel !== null && !existing.channels.includes(item.channel)) {
        existing.channels.push(item.channel);
        existing.channels.sort((a, b) => a - b);
      }
    } else {
      const created: SsidGroup = {
        key,
        ssid: trimmed,
        isHidden,
        items: [item],
        bestRssi: item.rssi,
        hasRogue: item.isRogueSuspect,
        hasNew: item.isNew,
        channels: item.channel !== null ? [item.channel] : [],
      };
      byKey.set(key, created);
      groups.push(created);
    }
  }
  return groups;
}

const viIntFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
const viOneDecFormatter = new Intl.NumberFormat('vi-VN', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const viMbFormatter = new Intl.NumberFormat('vi-VN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatBytesVi(bytes: number | null): string {
  if (bytes === null || bytes < 0 || !Number.isFinite(bytes)) return '—';
  if (bytes < 1024) return `${Math.trunc(bytes)} B`;
  if (bytes < 1024 * 1024) return `${viIntFormatter.format(bytes / 1024)} KB`;
  return `${viMbFormatter.format(bytes / (1024 * 1024))} MB`;
}

export function formatUptimeVi(seconds: number | null): string {
  if (seconds === null || seconds < 0 || !Number.isFinite(seconds)) return '—';
  const total = Math.floor(seconds);
  const days = Math.floor(total / 86_400);
  const hours = Math.floor((total % 86_400) / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (days > 0) return `${days}ng ${hours}g ${mins}p`;
  if (hours > 0) return `${hours}g ${mins}p ${secs}s`;
  if (mins > 0) return `${mins}p ${secs}s`;
  return `${secs}s`;
}

export function formatTempVi(celsius: number | null): string {
  if (celsius === null || !Number.isFinite(celsius)) return '—';
  return `${viOneDecFormatter.format(celsius)} °C`;
}

export function formatDecimalVi(value: number | null, digits: 0 | 1 | 2 = 1): string {
  if (value === null || !Number.isFinite(value)) return '—';
  if (digits === 0) return viIntFormatter.format(value);
  if (digits === 2) return viMbFormatter.format(value);
  return viOneDecFormatter.format(value);
}

export function formatCoord(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return value.toFixed(6);
}

export function formatNowTimeLabel(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function formatIsoDateTimeVi(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${dd}/${mo} ${hh}:${mm}:${ss}`;
}

export function formatFileTimestamp(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mo = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${yyyy}${mo}${dd}_${hh}${mm}${ss}`;
}

export function isLocallyAdministeredMac(mac: string): boolean {
  const cleaned = mac.replace(/[^0-9a-fA-F]/g, '');
  if (cleaned.length < 2) return false;
  const firstByte = Number.parseInt(cleaned.slice(0, 2), 16);
  if (Number.isNaN(firstByte)) return false;
  // Unicast (bit 0 == 0) + Locally Administered Address (bit 1 == 1)
  return (firstByte & 0x02) !== 0 && (firstByte & 0x01) === 0;
}

export function estimateDistanceMeters(rssi: number, txPower?: number | null): string {
  if (!Number.isFinite(rssi)) return '—';
  const ref =
    txPower !== null && txPower !== undefined && Number.isFinite(txPower)
      ? txPower <= -30
        ? txPower
        : Math.max(-80, Math.min(-40, txPower - 60))
      : -59;
  const pathLossExp = 2.4;
  const distance = 10 ** ((ref - rssi) / (10 * pathLossExp));
  if (!Number.isFinite(distance) || distance < 0.5) return '< 0,5 m';
  if (distance > 30) return '> 30 m';
  if (distance < 10) return `~${viOneDecFormatter.format(distance)} m`;
  return `~${viIntFormatter.format(distance)} m`;
}

const BLE_SIG_SERVICES: Record<string, string> = {
  '1800': 'Generic Access',
  '1801': 'Generic Attribute',
  '180A': 'Device Info',
  '180D': 'Heart Rate',
  '180F': 'Battery',
  '1812': 'HID',
  '181A': 'Env Sensing',
  FE9F: 'Google Fast Pair',
  FEAA: 'Eddystone',
  FEB9: 'Apple Continuity',
  FEF3: 'Google Nearby',
  FD6F: 'Exposure Notification',
  FFE0: 'UART / Serial',
};

export function decodeBleServiceUuid(uuid: string): string {
  const normalized = uuid.trim().replace(/^0x/i, '').toUpperCase();
  if (normalized.length === 0) return 'Không rõ';
  const shortHex = normalized.length === 36 && normalized.endsWith('-0000-1000-8000-00805F9B34FB')
    ? normalized.slice(4, 8)
    : normalized;
  const label = BLE_SIG_SERVICES[shortHex];
  return label ? `0x${shortHex} · ${label}` : shortHex;
}

function indexSessionEntries(snapshot: ScanSessionSnapshot): Map<string, SessionDiffEntry> {
  const map = new Map<string, SessionDiffEntry>();
  for (const net of snapshot.wifiNetworks) {
    const mac = net.mac.toUpperCase();
    map.set(`${ScanMode.WIFI}_${mac}`, {
      mode: ScanMode.WIFI,
      mac,
      name: net.ssid.trim() || 'Mạng ẩn',
      rssi: net.rssi,
      channel: net.channel,
    });
  }
  for (const dev of snapshot.bleDevices) {
    const mac = dev.mac.toUpperCase();
    map.set(`${ScanMode.BLE}_${mac}`, {
      mode: ScanMode.BLE,
      mac,
      name: dev.name.trim() || 'Thiết bị chưa đặt tên',
      rssi: dev.rssi,
      channel: null,
    });
  }
  return map;
}

export function computeSessionDiff(
  older: ScanSessionSnapshot,
  newer: ScanSessionSnapshot
): SessionDiffResult {
  const oldMap = indexSessionEntries(older);
  const newMap = indexSessionEntries(newer);
  const added: SessionDiffEntry[] = [];
  const removed: SessionDiffEntry[] = [];
  const changed: SessionDiffChangedEntry[] = [];
  let unchangedCount = 0;

  for (const [key, nextEntry] of newMap.entries()) {
    const prevEntry = oldMap.get(key);
    if (!prevEntry) {
      added.push(nextEntry);
    } else if (
      prevEntry.channel !== nextEntry.channel ||
      Math.abs(nextEntry.rssi - prevEntry.rssi) >= 5
    ) {
      changed.push({
        mode: nextEntry.mode,
        mac: nextEntry.mac,
        name: nextEntry.name,
        oldRssi: prevEntry.rssi,
        newRssi: nextEntry.rssi,
        oldChannel: prevEntry.channel,
        newChannel: nextEntry.channel,
      });
    } else {
      unchangedCount += 1;
    }
  }

  for (const [key, prevEntry] of oldMap.entries()) {
    if (!newMap.has(key)) {
      removed.push(prevEntry);
    }
  }

  added.sort((a, b) => b.rssi - a.rssi);
  removed.sort((a, b) => b.rssi - a.rssi);
  changed.sort(
    (a, b) => Math.abs(b.newRssi - b.oldRssi) - Math.abs(a.newRssi - a.oldRssi)
  );

  return { added, removed, changed, unchangedCount };
}

export function buildScanSummaryMarkdown(params: {
  wifiNetworks: WifiNetwork[];
  bleDevices: BleDevice[];
  rogueAlerts: RogueApAlert[];
  channelRecommendation: ChannelRecommendation | null;
  activeNewCount: number;
  activeVanishedCount: number;
  lastUpdatedLabel: string | null;
  gps: GpsFix | null;
}): string {
  const {
    wifiNetworks,
    bleDevices,
    rogueAlerts,
    channelRecommendation,
    activeNewCount,
    activeVanishedCount,
    lastUpdatedLabel,
    gps,
  } = params;

  const openOrWep = wifiNetworks.filter(
    (n) => isWifiOpen(n) || getNormalizedEncryption(n).includes('WEP')
  ).length;
  const hiddenCount = wifiNetworks.filter((n) => isWifiHidden(n)).length;
  const randomWifi = wifiNetworks.filter((n) => isLocallyAdministeredMac(n.mac)).length;
  const randomBle = bleDevices.filter(
    (d) => isLocallyAdministeredMac(d.mac) || d.addressType.toLowerCase().includes('random')
  ).length;

  const lines: string[] = [
    `# Báo cáo quét ScanAnything-S3`,
    `- Thời điểm: ${lastUpdatedLabel ?? formatNowTimeLabel()}`,
    `- Wi-Fi: ${wifiNetworks.length} mạng (${openOrWep} mở/WEP, ${hiddenCount} ẩn, ${randomWifi} MAC ngẫu nhiên)`,
    `- BLE: ${bleDevices.length} thiết bị (${randomBle} địa chỉ ngẫu nhiên)`,
    `- Biến động phiên: +${activeNewCount} mới, -${activeVanishedCount} vừa rời`,
  ];

  if (channelRecommendation) {
    const ch = channelRecommendation.recommendedChannel;
    lines.push(`- Kênh 2,4 GHz đề xuất: Kênh ${ch} (điểm nhiễu ${channelRecommendation.scores[ch] ?? 0})`);
  }

  if (rogueAlerts.length > 0) {
    lines.push(
      `- Cảnh báo SSID nghi ngờ (${rogueAlerts.length}): ${rogueAlerts
        .map((a) => `${a.ssid} [${a.encryptionTypes.join('/')}]`)
        .join(', ')}`
    );
  } else {
    lines.push(`- Cảnh báo SSID nghi ngờ: Không có`);
  }

  if (gps && gps.hasFix && gps.lat !== null && gps.lon !== null) {
    lines.push(`- Tọa độ GPS: ${gps.lat.toFixed(6)}, ${gps.lon.toFixed(6)} (${gps.satellites} vệ tinh)`);
  }

  return lines.join('\n');
}

export function buildIrTextSnippet(tag: SavedTagRecord): string {
  const safeName = tag.label.replace(/[\r\n]+/g, ' ').trim() || tag.uid;
  const hasRaw = Array.isArray(tag.rawTimingsUs) && tag.rawTimingsUs.length > 0;
  const proto = tag.irProtocol?.trim() || (tag.uid.includes(':') ? tag.uid.split(':')[0] : 'NEC');
  const lines = [
    'Filetype: IR signals file',
    'Version: 1',
    `name: ${safeName}`,
    `type: ${hasRaw ? 'raw' : 'parsed'}`,
    `protocol: ${proto}`,
    `code: ${tag.uid}`,
    'frequency: 38000',
    'duty_cycle: 0.330000',
  ];
  if (hasRaw && tag.rawTimingsUs) {
    lines.push(`data: ${tag.rawTimingsUs.join(' ')}`);
  }
  return `${lines.join('\n')}\n`;
}
