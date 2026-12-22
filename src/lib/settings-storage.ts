export const SETTINGS_STORAGE_KEY = "countdown.settings";

export const VALID_ZONES = [
    "Asia/Ho_Chi_Minh",
    "Asia/Tokyo",
    "Europe/London",
    "America/New_York",
    "UTC",
] as const;

export type TimeZoneId = (typeof VALID_ZONES)[number];

export interface AppSettings {
    zone: TimeZoneId;
    alarmEnabled: boolean;
    alarmVolume: number;
    celebrationAudioEnabled: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
    zone: "Asia/Ho_Chi_Minh",
    alarmEnabled: true,
    alarmVolume: 1,
    celebrationAudioEnabled: true,
};

function isValidZone(value: unknown): value is TimeZoneId {
    return typeof value === "string" && (VALID_ZONES as readonly string[]).includes(value);
}

export function loadSettings(): AppSettings {
    const result: AppSettings = { ...DEFAULT_SETTINGS };
    try {
        const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
        if (!raw) return result;
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return result;
        const record = parsed as Record<string, unknown>;
        if (isValidZone(record.zone)) {
            result.zone = record.zone;
        }
        if (typeof record.alarmEnabled === "boolean") {
            result.alarmEnabled = record.alarmEnabled;
        }
        if (typeof record.alarmVolume === "number" && Number.isFinite(record.alarmVolume)) {
            result.alarmVolume = Math.max(0, Math.min(1, record.alarmVolume));
        }
        if (typeof record.celebrationAudioEnabled === "boolean") {
            result.celebrationAudioEnabled = record.celebrationAudioEnabled;
        }
    } catch {
        // Storage can be unavailable or corrupted in private contexts.
    }
    return result;
}

export function saveSettings(settings: AppSettings): void {
    try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
        // Ignore storage write failures in private contexts.
    }
}
