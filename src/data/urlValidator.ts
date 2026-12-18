import type { AppError } from './models';

export type UrlValidationResult =
  | { valid: true; normalized: string; url: URL; isPrivateLan: boolean }
  | { valid: false; error: AppError };

export const DEFAULT_BASE_URL = 'http://192.168.4.1';
export const MAX_ALIAS_LENGTH = 48;

const MAC_REGEX = /^[0-9A-Fa-f]{2}([:-][0-9A-Fa-f]{2}){5}$/;
const IPV4_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function formatHost(host: string): string {
  return host.includes(':') && !host.startsWith('[') ? `[${host}]` : host;
}

function isCloudMetadataHost(host: string): boolean {
  return (
    host === '169.254.169.254' ||
    host === 'metadata.google.internal' ||
    host === 'metadata' ||
    host === '100.100.100.200'
  );
}

export function isLocalOrLanHost(host: string): boolean {
  if (
    host === 'localhost' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.lan') ||
    host.endsWith('.home')
  ) {
    return true;
  }
  const match = IPV4_REGEX.exec(host);
  if (!match) return false;
  const octets = match.slice(1).map((part) => Number.parseInt(part, 10));
  if (octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return false;
  const [a, b] = octets;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true; // metadata already rejected above
  return false;
}

export function validateEsp32Url(rawInput: string): UrlValidationResult {
  const trimmed = rawInput.trim().replace(/\/+$/, '');
  if (trimmed.length === 0) {
    return { valid: false, error: { kind: 'InvalidUrl' } };
  }

  let candidate: string;
  if (/^https?:\/\//i.test(trimmed)) {
    candidate = trimmed;
  } else if (trimmed.includes('://')) {
    return { valid: false, error: { kind: 'InvalidUrl' } };
  } else {
    candidate = `http://${trimmed}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { valid: false, error: { kind: 'InvalidUrl' } };
  }

  const scheme = parsed.protocol.replace(/:$/, '').toLowerCase();
  if (scheme !== 'http' && scheme !== 'https') {
    return { valid: false, error: { kind: 'InvalidUrl' } };
  }
  if (parsed.username.length > 0 || parsed.password.length > 0) {
    return { valid: false, error: { kind: 'InvalidUrl' } };
  }
  if (candidate.includes('?') || candidate.includes('#') || parsed.search || parsed.hash) {
    return { valid: false, error: { kind: 'InvalidUrl' } };
  }

  const bareHost = parsed.hostname.replace(/^\[/, '').replace(/\]$/, '').toLowerCase();
  if (bareHost.length === 0) {
    return { valid: false, error: { kind: 'InvalidUrl' } };
  }

  if (isCloudMetadataHost(bareHost)) {
    return { valid: false, error: { kind: 'MetadataBlocked' } };
  }

  const isPrivateLan = isLocalOrLanHost(bareHost);
  if (scheme === 'http' && !isPrivateLan) {
    return { valid: false, error: { kind: 'PublicHttpBlocked' } };
  }

  const defaultPort = scheme === 'https' ? '443' : '80';
  const portSuffix = parsed.port && parsed.port !== defaultPort ? `:${parsed.port}` : '';
  const cleanPath = parsed.pathname.replace(/\/+$/, '');
  const normalized = `${scheme}://${formatHost(bareHost)}${portSuffix}${cleanPath}`;

  return { valid: true, normalized, url: parsed, isPrivateLan };
}

export function normalizeMac(raw: string): string {
  return raw.trim().replace(/-/g, ':').toUpperCase();
}

export function isValidMac(raw: string): boolean {
  return MAC_REGEX.test(raw.trim());
}

export function sanitizeAliasName(raw: string): string {
  return raw.trim().replace(/[\r\n\t]+/g, ' ').slice(0, MAX_ALIAS_LENGTH);
}

export function isValidAliasName(raw: string): boolean {
  const cleaned = raw.trim();
  return cleaned.length > 0 && cleaned.length <= MAX_ALIAS_LENGTH;
}
