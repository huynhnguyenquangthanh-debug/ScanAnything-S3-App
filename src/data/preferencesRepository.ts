import {
  SortOption,
  type BoardProfile,
  type ModuleKey,
  type SavedTagRecord,
  type ScanSessionSnapshot,
} from './models';
import { DEFAULT_BASE_URL } from './urlValidator';

export interface AppPreferences {
  baseUrl: string;
  demoMode: boolean;
  autoRefreshEnabled: boolean;
  autoRefreshIntervalSec: number;
  hiddenModules: ModuleKey[];
  showPinouts: boolean;
  autoLinkRogueLed: boolean;
  sortOption: SortOption;
  groupBySsid: boolean;
  watchlistMacs: string[];
}

const STORAGE_KEY = 'scananything_s3_prefs';
const PROFILES_KEY = 'scananything_s3_profiles';
const HISTORY_KEY = 'scananything_s3_history';
const TAGS_KEY = 'scananything_s3_tags';
const MAX_HISTORY_SESSIONS = 25;

const VALID_INTERVALS = new Set([5, 10, 30]);
const VALID_SORTS = new Set<string>(Object.values(SortOption));

export const DEFAULT_PREFERENCES: AppPreferences = {
  baseUrl: DEFAULT_BASE_URL,
  demoMode: false,
  autoRefreshEnabled: false,
  autoRefreshIntervalSec: 10,
  hiddenModules: [],
  showPinouts: false,
  autoLinkRogueLed: false,
  sortOption: SortOption.RSSI_DESC,
  groupBySsid: false,
  watchlistMacs: [],
};

export const DEFAULT_BOARD_PROFILES: BoardProfile[] = [
  { id: 'default-softap', name: 'SoftAP mặc định', url: DEFAULT_BASE_URL },
  { id: 'home-lan', name: 'Mạch LAN (.local)', url: 'http://scananything.local' },
];

export function sanitizeInterval(seconds: number): number {
  return VALID_INTERVALS.has(seconds) ? seconds : 10;
}

export function loadPreferences(): AppPreferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    const baseUrl =
      typeof parsed.baseUrl === 'string' && parsed.baseUrl.trim().length > 0
        ? parsed.baseUrl
        : DEFAULT_BASE_URL;
    const hiddenModules = Array.isArray(parsed.hiddenModules)
      ? parsed.hiddenModules.filter((k): k is ModuleKey => typeof k === 'string')
      : [];
    const sortOption =
      typeof parsed.sortOption === 'string' && VALID_SORTS.has(parsed.sortOption)
        ? (parsed.sortOption as SortOption)
        : SortOption.RSSI_DESC;
    const watchlistMacs = Array.isArray(parsed.watchlistMacs)
      ? parsed.watchlistMacs
          .filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
          .map((m) => m.trim().toUpperCase())
      : [];
    return {
      baseUrl,
      demoMode: Boolean(parsed.demoMode),
      autoRefreshEnabled: Boolean(parsed.autoRefreshEnabled),
      autoRefreshIntervalSec: sanitizeInterval(Number(parsed.autoRefreshIntervalSec)),
      hiddenModules,
      showPinouts: Boolean(parsed.showPinouts),
      autoLinkRogueLed: Boolean(parsed.autoLinkRogueLed),
      sortOption,
      groupBySsid: Boolean(parsed.groupBySsid),
      watchlistMacs: Array.from(new Set(watchlistMacs)),
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: AppPreferences): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadBoardProfiles(): BoardProfile[] {
  try {
    const raw = window.localStorage.getItem(PROFILES_KEY);
    if (!raw) return [...DEFAULT_BOARD_PROFILES];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return [...DEFAULT_BOARD_PROFILES];
    const valid = parsed.filter(
      (p): p is BoardProfile =>
        typeof p === 'object' &&
        p !== null &&
        typeof (p as BoardProfile).id === 'string' &&
        typeof (p as BoardProfile).name === 'string' &&
        typeof (p as BoardProfile).url === 'string'
    );
    return valid.length > 0 ? valid : [...DEFAULT_BOARD_PROFILES];
  } catch {
    return [...DEFAULT_BOARD_PROFILES];
  }
}

export function saveBoardProfiles(profiles: BoardProfile[]): void {
  try {
    window.localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore storage errors
  }
}

export function loadScanHistory(): ScanSessionSnapshot[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (s): s is ScanSessionSnapshot =>
          typeof s === 'object' &&
          s !== null &&
          typeof (s as ScanSessionSnapshot).id === 'string' &&
          Array.isArray((s as ScanSessionSnapshot).wifiNetworks)
      )
      .slice(0, MAX_HISTORY_SESSIONS);
  } catch {
    return [];
  }
}

export function saveScanHistory(sessions: ScanSessionSnapshot[]): void {
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(sessions.slice(0, MAX_HISTORY_SESSIONS)));
  } catch {
    // Ignore storage errors
  }
}

export function loadSavedTags(): SavedTagRecord[] {
  try {
    const raw = window.localStorage.getItem(TAGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (t): t is SavedTagRecord =>
        typeof t === 'object' &&
        t !== null &&
        typeof (t as SavedTagRecord).id === 'string' &&
        typeof (t as SavedTagRecord).uid === 'string'
    );
  } catch {
    return [];
  }
}

export function saveSavedTags(tags: SavedTagRecord[]): void {
  try {
    window.localStorage.setItem(TAGS_KEY, JSON.stringify(tags));
  } catch {
    // Ignore storage errors
  }
}
