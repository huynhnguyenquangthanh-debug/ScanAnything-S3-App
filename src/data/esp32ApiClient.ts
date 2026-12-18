import {
  parseAliases,
  parseBleList,
  parseBusLogs,
  parseI2cScan,
  parseLoraStatus,
  parseModuleStatus,
  parseNrfSpectrum,
  parseSensorSnapshot,
  parseSubGhzSpectrum,
  parseSystemInfo,
  parseTagRead,
  parseWifiList,
} from './jsonParser';
import {
  BusType,
  TagProtocol,
  clampRgbColor,
  type ApiResult,
  type BleDevice,
  type BusLogLine,
  type DeviceAlias,
  type I2cDeviceEntry,
  type LoraStatus,
  type ModuleStatus,
  type RgbColor,
  type SavedTagRecord,
  type SensorSnapshot,
  type SpectrumData,
  type SystemInfo,
  type WifiNetwork,
} from './models';
import { normalizeMac, sanitizeAliasName, validateEsp32Url } from './urlValidator';

// TODO(web-port): Android's WifiBoundSocketProvider cannot be implemented in web browsers
// (no API to bind sockets to the Wi-Fi SoftAP interface while cellular data is active).
// TODO(web-port): When served from an HTTPS origin, direct http://192.168.4.1 requests may be
// blocked by browser Mixed Content, CORS, or Private Network Access policies unless the app
// is served over HTTP on the same network (with CORS headers on ESP32) or ESP32 uses HTTPS.

const MAX_JSON_RESPONSE_BYTES = 2 * 1024 * 1024;

function buildEndpointUrl(
  baseNormalized: string,
  pathSegments: string[],
  queryParams?: Record<string, string>
): string {
  const joinedPath = pathSegments.map((seg) => encodeURIComponent(seg)).join('/');
  const url = new URL(`${baseNormalized}/${joinedPath}`);
  if (queryParams) {
    for (const [k, v] of Object.entries(queryParams)) {
      url.searchParams.set(k, v);
    }
  }
  return url.toString();
}

async function readBoundedText(response: Response, maxBytes: number): Promise<string> {
  if (!response.body) {
    const text = await response.text();
    return text.slice(0, maxBytes);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let received = 0;
  let output = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      const remaining = maxBytes - received;
      if (remaining <= 0) {
        await reader.cancel();
        break;
      }
      if (value.byteLength > remaining) {
        output += decoder.decode(value.subarray(0, remaining), { stream: false });
        received += remaining;
        await reader.cancel();
        break;
      }
      output += decoder.decode(value, { stream: true });
      received += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  output += decoder.decode();
  return output;
}

export class RequestCancelledError extends Error {
  constructor() {
    super('Request cancelled');
    this.name = 'RequestCancelledError';
  }
}

interface ExecuteTextOptions<T> {
  baseUrl: string;
  pathSegments: string[];
  queryParams?: Record<string, string>;
  method: 'GET' | 'POST' | 'DELETE';
  timeoutMs: number;
  signal?: AbortSignal;
  parser: (body: string) => T;
}

async function executeText<T>(options: ExecuteTextOptions<T>): Promise<ApiResult<T>> {
  const validation = validateEsp32Url(options.baseUrl);
  if (!validation.valid) {
    return { ok: false, error: validation.error };
  }
  const endpoint = buildEndpointUrl(
    validation.normalized,
    options.pathSegments,
    options.queryParams
  );
  const controller = new AbortController();
  let timedOut = false;
  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) {
      window.clearTimeout(timer);
      throw new RequestCancelledError();
    }
    options.signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const response = await fetch(endpoint, {
      method: options.method,
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    const bodyStr = await readBoundedText(response, MAX_JSON_RESPONSE_BYTES);
    if (!response.ok) {
      return { ok: false, error: { kind: 'HttpCode', code: response.status } };
    }
    try {
      return { ok: true, data: options.parser(bodyStr) };
    } catch {
      return { ok: false, error: { kind: 'ParseError' } };
    }
  } catch (err) {
    if (options.signal?.aborted) {
      throw new RequestCancelledError();
    }
    if (timedOut || (err instanceof DOMException && err.name === 'AbortError')) {
      return { ok: false, error: { kind: 'Timeout' } };
    }
    return { ok: false, error: { kind: 'Unreachable' } };
  } finally {
    window.clearTimeout(timer);
    if (options.signal) {
      options.signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export function getStatus(baseUrl: string, quickTimeout = false): Promise<ApiResult<ModuleStatus>> {
  return executeText({
    baseUrl,
    pathSegments: ['api', 'status'],
    method: 'GET',
    timeoutMs: quickTimeout ? 3000 : 6000,
    parser: parseModuleStatus,
  });
}

export function scanWifi(baseUrl: string, signal?: AbortSignal): Promise<ApiResult<WifiNetwork[]>> {
  return executeText({
    baseUrl,
    pathSegments: ['api', 'wifi'],
    method: 'GET',
    timeoutMs: 10_000,
    signal,
    parser: parseWifiList,
  });
}

export function scanBle(
  baseUrl: string,
  durationMs = 4000,
  signal?: AbortSignal
): Promise<ApiResult<BleDevice[]>> {
  const safeMs = Math.max(1000, Math.min(15_000, Math.round(durationMs)));
  return executeText({
    baseUrl,
    pathSegments: ['api', 'ble'],
    queryParams: { ms: String(safeMs) },
    method: 'GET',
    timeoutMs: 12_000,
    signal,
    parser: parseBleList,
  });
}

export function getAliases(baseUrl: string): Promise<ApiResult<DeviceAlias[]>> {
  return executeText({
    baseUrl,
    pathSegments: ['api', 'aliases'],
    method: 'GET',
    timeoutMs: 6000,
    parser: parseAliases,
  });
}

export function saveAlias(baseUrl: string, mac: string, name: string): Promise<ApiResult<void>> {
  return executeText({
    baseUrl,
    pathSegments: ['api', 'aliases'],
    queryParams: {
      mac: normalizeMac(mac),
      name: sanitizeAliasName(name),
    },
    method: 'POST',
    timeoutMs: 6000,
    parser: () => undefined,
  });
}

export function deleteAlias(baseUrl: string, mac: string): Promise<ApiResult<void>> {
  return executeText({
    baseUrl,
    pathSegments: ['api', 'aliases'],
    queryParams: { mac: normalizeMac(mac) },
    method: 'DELETE',
    timeoutMs: 6000,
    parser: () => undefined,
  });
}

export function getSystemInfo(baseUrl: string): Promise<ApiResult<SystemInfo>> {
  return executeText({
    baseUrl,
    pathSegments: ['api', 'sysinfo'],
    method: 'GET',
    timeoutMs: 6000,
    parser: parseSystemInfo,
  });
}

export function setLed(baseUrl: string, color: RgbColor): Promise<ApiResult<void>> {
  const c = clampRgbColor(color);
  return executeText({
    baseUrl,
    pathSegments: ['api', 'led'],
    queryParams: {
      r: String(c.r),
      g: String(c.g),
      b: String(c.b),
    },
    method: 'GET',
    timeoutMs: 4000,
    parser: () => undefined,
  });
}

// TODO(web-port): Browser fetch() cannot distinguish an ESP32 resetting mid-response
// (EOFException in OkHttp) from an unreachable host.
export async function reboot(baseUrl: string): Promise<ApiResult<void>> {
  return executeText({
    baseUrl,
    pathSegments: ['api', 'reboot'],
    method: 'POST',
    timeoutMs: 4000,
    parser: () => undefined,
  });
}

export function uploadOta(
  baseUrl: string,
  file: File,
  fileName: string,
  onProgress: (percent: number) => void
): Promise<ApiResult<void>> {
  const validation = validateEsp32Url(baseUrl);
  if (!validation.valid) {
    return Promise.resolve({ ok: false, error: validation.error });
  }
  const endpoint = buildEndpointUrl(validation.normalized, ['api', 'ota']);
  const safeName = fileName.replace(/[^A-Za-z0-9._-]/g, '_') || 'firmware.bin';
  const formData = new FormData();
  formData.append('update', file, safeName);

  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    let lastPercent = -1;
    xhr.open('POST', endpoint, true);
    xhr.timeout = 90_000;
    xhr.upload.onprogress = (event) => {
      const total = event.lengthComputable && event.total > 0 ? event.total : file.size;
      if (total > 0) {
        const percent = Math.max(0, Math.min(100, Math.floor((event.loaded * 100) / total)));
        if (percent !== lastPercent) {
          lastPercent = percent;
          onProgress(percent);
        }
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        if (lastPercent < 100) onProgress(100);
        resolve({ ok: true, data: undefined });
      } else {
        resolve({ ok: false, error: { kind: 'HttpCode', code: xhr.status } });
      }
    };
    xhr.ontimeout = () => resolve({ ok: false, error: { kind: 'Timeout' } });
    xhr.onerror = () => resolve({ ok: false, error: { kind: 'Unreachable' } });
    xhr.onabort = () => resolve({ ok: false, error: { kind: 'Timeout' } });
    try {
      xhr.send(formData);
    } catch {
      resolve({ ok: false, error: { kind: 'Unreachable' } });
    }
  });
}

export function getSensors(baseUrl: string): Promise<ApiResult<SensorSnapshot>> {
  return executeText({
    baseUrl,
    pathSegments: ['api', 'sensors'],
    method: 'GET',
    timeoutMs: 6000,
    parser: parseSensorSnapshot,
  });
}

export function scanI2c(baseUrl: string): Promise<ApiResult<I2cDeviceEntry[]>> {
  return executeText({
    baseUrl,
    pathSegments: ['api', 'i2c'],
    method: 'GET',
    timeoutMs: 6000,
    parser: parseI2cScan,
  });
}

export function scanNrf24(baseUrl: string): Promise<ApiResult<SpectrumData>> {
  return executeText({
    baseUrl,
    pathSegments: ['api', 'nrf24'],
    method: 'GET',
    timeoutMs: 8000,
    parser: parseNrfSpectrum,
  });
}

export function scanSubGhz(
  baseUrl: string,
  band: 315 | 433 | 868
): Promise<ApiResult<SpectrumData>> {
  return executeText({
    baseUrl,
    pathSegments: ['api', 'subghz', 'rssi'],
    queryParams: { band: String(band) },
    method: 'GET',
    timeoutMs: 8000,
    parser: (body) => parseSubGhzSpectrum(body, band),
  });
}

export function pingLora(baseUrl: string, frequencyMhz: number): Promise<ApiResult<LoraStatus>> {
  const safeFreq = Math.max(410, Math.min(930, frequencyMhz));
  return executeText({
    baseUrl,
    pathSegments: ['api', 'lora', 'ping'],
    queryParams: { freq: String(Math.round(safeFreq * 100) / 100) },
    method: 'POST',
    timeoutMs: 8000,
    parser: (body) => parseLoraStatus(body, safeFreq),
  });
}

export function scanTag(
  baseUrl: string,
  protocol: TagProtocol
): Promise<ApiResult<SavedTagRecord | null>> {
  return executeText({
    baseUrl,
    pathSegments: ['api', 'tags', 'scan'],
    queryParams: { proto: protocol },
    method: 'GET',
    timeoutMs: 8000,
    parser: (body) => parseTagRead(body, protocol),
  });
}

export function getBusLogs(baseUrl: string, bus: BusType): Promise<ApiResult<BusLogLine[]>> {
  return executeText({
    baseUrl,
    pathSegments: ['api', 'bus', 'logs'],
    queryParams: { bus },
    method: 'GET',
    timeoutMs: 6000,
    parser: (body) => parseBusLogs(body, bus),
  });
}

export function triggerBuzzer(
  baseUrl: string,
  frequencyHz = 1800,
  durationMs = 120
): Promise<ApiResult<void>> {
  const safeFreq = Math.max(200, Math.min(6000, Math.round(frequencyHz)));
  const safeMs = Math.max(20, Math.min(1500, Math.round(durationMs)));
  return executeText({
    baseUrl,
    pathSegments: ['api', 'buzzer'],
    queryParams: { freq: String(safeFreq), ms: String(safeMs) },
    method: 'POST',
    timeoutMs: 4000,
    parser: () => undefined,
  });
}

// Consumer line-of-sight 38 kHz IR remote control only (e.g. TV, fan, AC).
export function sendIrSignal(
  baseUrl: string,
  code: string,
  irProtocol?: string | null
): Promise<ApiResult<void>> {
  const cleanCode = code.trim().slice(0, 96);
  const queryParams: Record<string, string> = { code: cleanCode };
  if (irProtocol && irProtocol.trim().length > 0) {
    queryParams.proto = irProtocol.trim().slice(0, 24);
  }
  return executeText({
    baseUrl,
    pathSegments: ['api', 'ir', 'send'],
    queryParams,
    method: 'POST',
    timeoutMs: 5000,
    parser: () => undefined,
  });
}
