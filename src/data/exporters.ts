import {
  ScanMode,
  TagProtocol,
  type BleDevice,
  type DeviceAlias,
  type SavedTagRecord,
  type ScannedDeviceItem,
  type WifiNetwork,
} from './models';
import { isLocallyAdministeredMac } from './formatters';
import { isValidAliasName, isValidMac, normalizeMac, sanitizeAliasName } from './urlValidator';
import { buildCsv } from './csvExporter';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export interface GpsPoint {
  lat: number;
  lon: number;
  altitudeM?: number | null;
}

export function downloadTextFile(content: string, fileName: string, mimeType: string): boolean {
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export function buildGpxFromScan(
  title: string,
  gps: GpsPoint,
  wifiNetworks: WifiNetwork[],
  bleDevices: BleDevice[],
  createdAtIso: string
): string {
  const latStr = gps.lat.toFixed(6);
  const lonStr = gps.lon.toFixed(6);
  const eleTag =
    gps.altitudeM !== undefined && gps.altitudeM !== null && Number.isFinite(gps.altitudeM)
      ? `<ele>${gps.altitudeM.toFixed(1)}</ele>`
      : '';

  const waypoints: string[] = [];
  for (const net of wifiNetworks) {
    const name = net.ssid.trim() || '(Mang an)';
    const desc = `Wi-Fi | MAC: ${net.mac} | RSSI: ${net.rssi} dBm | CH: ${net.channel} | ${net.encryption} | ${net.vendor || 'Unknown'}`;
    waypoints.push(
      `  <wpt lat="${latStr}" lon="${lonStr}">${eleTag}<time>${escapeXml(createdAtIso)}</time><name>${escapeXml(name)}</name><desc>${escapeXml(desc)}</desc><type>Wi-Fi</type></wpt>`
    );
  }
  for (const dev of bleDevices) {
    const name = dev.name.trim() || '(Chua dat ten)';
    const desc = `BLE | MAC: ${dev.mac} | RSSI: ${dev.rssi} dBm | ${dev.vendor || 'Unknown'}`;
    waypoints.push(
      `  <wpt lat="${latStr}" lon="${lonStr}">${eleTag}<time>${escapeXml(createdAtIso)}</time><name>${escapeXml(name)}</name><desc>${escapeXml(desc)}</desc><type>BLE</type></wpt>`
    );
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="ScanAnything-S3" xmlns="http://www.topografix.com/GPX/1/1">',
    `  <metadata><name>${escapeXml(title)}</name><time>${escapeXml(createdAtIso)}</time></metadata>`,
    ...waypoints,
    '</gpx>',
    '',
  ].join('\n');
}

export function buildCsvForSession(wifiNetworks: WifiNetwork[], bleDevices: BleDevice[]): string {
  const items: ScannedDeviceItem[] = [
    ...wifiNetworks.map((net) => ({
      mode: ScanMode.WIFI,
      mac: net.mac,
      rawName: net.ssid,
      alias: null,
      rssi: net.rssi,
      vendor: net.vendor,
      channel: net.channel,
      encryption: net.encryption,
      isOpen: net.encryption === 'OPEN',
      isApple: false,
      isIotCamera: false,
      isRogueSuspect: false,
      isNew: false,
      isRandomizedMac: isLocallyAdministeredMac(net.mac),
    })),
    ...bleDevices.map((dev) => ({
      mode: ScanMode.BLE,
      mac: dev.mac,
      rawName: dev.name,
      alias: null,
      rssi: dev.rssi,
      vendor: dev.vendor,
      channel: null,
      encryption: null,
      isOpen: false,
      isApple: false,
      isIotCamera: false,
      isRogueSuspect: false,
      isNew: false,
      isRandomizedMac:
        isLocallyAdministeredMac(dev.mac) || dev.addressType.toLowerCase().includes('random'),
    })),
  ];
  return buildCsv(items);
}

export function buildAliasesJson(aliases: DeviceAlias[]): string {
  return JSON.stringify(
    {
      format: 'scananything-s3-aliases',
      version: 1,
      exportedAt: new Date().toISOString(),
      aliases: aliases.map((a) => ({ mac: a.mac, name: a.name })),
    },
    null,
    2
  );
}

export function parseAliasesJsonImport(rawText: string): DeviceAlias[] | null {
  try {
    const parsed: unknown = JSON.parse(rawText);
    const list: unknown[] = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' &&
          parsed !== null &&
          Array.isArray((parsed as { aliases?: unknown }).aliases)
        ? ((parsed as { aliases: unknown[] }).aliases)
        : [];
    if (list.length === 0) return [];
    const dedup = new Map<string, string>();
    for (const item of list) {
      if (typeof item !== 'object' || item === null) continue;
      const rec = item as { mac?: unknown; name?: unknown };
      if (typeof rec.mac !== 'string' || typeof rec.name !== 'string') continue;
      if (!isValidMac(rec.mac) || !isValidAliasName(rec.name)) continue;
      dedup.set(normalizeMac(rec.mac), sanitizeAliasName(rec.name));
    }
    return Array.from(dedup.entries()).map(([mac, name]) => ({ mac, name }));
  } catch {
    return null;
  }
}

const VALID_TAG_PROTOCOLS = new Set<string>(Object.values(TagProtocol));

export function buildTagsJson(tags: SavedTagRecord[]): string {
  return JSON.stringify(
    {
      format: 'scananything-s3-tags',
      version: 1,
      exportedAt: new Date().toISOString(),
      tags,
    },
    null,
    2
  );
}

export function parseTagsJsonImport(rawText: string): SavedTagRecord[] | null {
  try {
    const parsed: unknown = JSON.parse(rawText);
    const list: unknown[] = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' &&
          parsed !== null &&
          Array.isArray((parsed as { tags?: unknown }).tags)
        ? (parsed as { tags: unknown[] }).tags
        : [];
    if (list.length === 0) return [];
    const dedup = new Map<string, SavedTagRecord>();
    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      if (typeof item !== 'object' || item === null) continue;
      const rec = item as Record<string, unknown>;
      const protocol = typeof rec.protocol === 'string' ? rec.protocol.toUpperCase() : '';
      const uid = typeof rec.uid === 'string' ? rec.uid.trim().slice(0, 96) : '';
      if (!VALID_TAG_PROTOCOLS.has(protocol) || uid.length === 0) continue;
      const dedupKey = `${protocol}:${uid.toUpperCase()}`;
      if (dedup.has(dedupKey)) continue;
      const label =
        typeof rec.label === 'string' && rec.label.trim().length > 0
          ? rec.label.trim().slice(0, 48)
          : `${protocol} ${uid.slice(0, 10)}`;
      const details =
        typeof rec.details === 'string' ? rec.details.trim().slice(0, 240) : '';
      const savedAt =
        typeof rec.savedAt === 'string' && rec.savedAt.trim().length > 0
          ? rec.savedAt
          : new Date().toISOString();
      const irProtocol =
        protocol === TagProtocol.IR &&
        typeof rec.irProtocol === 'string' &&
        rec.irProtocol.trim().length > 0
          ? rec.irProtocol.trim().slice(0, 24)
          : null;
      const ndefUri =
        typeof rec.ndefUri === 'string' && rec.ndefUri.trim().length > 0
          ? rec.ndefUri.trim().slice(0, 240)
          : null;
      const rawTimingsUs = Array.isArray(rec.rawTimingsUs)
        ? rec.rawTimingsUs
            .map((v) => Number(v))
            .filter((v) => Number.isFinite(v) && v > 0 && v <= 100_000)
            .map((v) => Math.round(v))
            .slice(0, 256)
        : undefined;
      dedup.set(dedupKey, {
        id:
          typeof rec.id === 'string' && rec.id.trim().length > 0
            ? rec.id.trim().slice(0, 64)
            : `tag-imp-${Date.now()}-${i}`,
        protocol: protocol as TagProtocol,
        uid,
        label,
        details,
        savedAt,
        irProtocol,
        ndefUri,
        rawTimingsUs: rawTimingsUs && rawTimingsUs.length > 0 ? rawTimingsUs : undefined,
      });
    }
    return Array.from(dedup.values());
  } catch {
    return null;
  }
}
