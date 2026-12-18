import { ScanMode, type ScannedDeviceItem } from './models';

const UTF8_BOM = '\uFEFF';
const FORMULA_PREFIXES = new Set(['=', '+', '-', '@', '\t']);

export function escapeCsvText(value: string): string {
  const sanitized = value.replace(/\r\n/g, ' ').replace(/\n/g, ' ').replace(/\r/g, ' ');
  const trimmedStart = sanitized.trimStart();
  const safe =
    trimmedStart.length > 0 && FORMULA_PREFIXES.has(trimmedStart[0])
      ? `'${sanitized}`
      : sanitized;
  if (/[,"\t]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsv(items: ScannedDeviceItem[]): string {
  const lines: string[] = [
    `${UTF8_BOM}Loai,Ten,TenGoiNho,MAC,RSSI_dBm,Kenh,MaHoa,Hang,NghiNgoGiaMao`,
  ];
  for (const item of items) {
    const type = item.mode === ScanMode.WIFI ? 'Wi-Fi' : 'BLE';
    const name =
      item.rawName.trim().length > 0
        ? item.rawName
        : item.mode === ScanMode.WIFI
          ? '(Mang an)'
          : '(Chua dat ten)';
    const channel = item.channel !== null && item.channel > 0 ? String(item.channel) : '';
    lines.push(
      [
        escapeCsvText(type),
        escapeCsvText(name),
        escapeCsvText(item.alias ?? ''),
        escapeCsvText(item.mac),
        String(item.rssi),
        channel,
        escapeCsvText(item.encryption ?? ''),
        escapeCsvText(item.vendor),
        item.isRogueSuspect ? 'Co' : 'Khong',
      ].join(',')
    );
  }
  return `${lines.join('\n')}\n`;
}

export function downloadCsvFile(csv: string, fileName: string): boolean {
  try {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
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
