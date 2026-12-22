import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    DEFAULT_SETTINGS,
    SETTINGS_STORAGE_KEY,
    loadSettings,
    saveSettings,
} from "../settings-storage";

describe("settings-storage", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("returns defaults when localStorage is empty", () => {
        expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    });

    it("loads valid persisted settings from countdown.settings", () => {
        localStorage.setItem(
            SETTINGS_STORAGE_KEY,
            JSON.stringify({
                zone: "Asia/Tokyo",
                alarmEnabled: false,
                alarmVolume: 0.45,
                celebrationAudioEnabled: false,
            }),
        );
        expect(loadSettings()).toEqual({
            zone: "Asia/Tokyo",
            alarmEnabled: false,
            alarmVolume: 0.45,
            celebrationAudioEnabled: false,
        });
    });

    it("falls back safely on corrupt JSON, invalid zone, and out-of-range volume", () => {
        localStorage.setItem(SETTINGS_STORAGE_KEY, "{not valid json");
        expect(loadSettings()).toEqual(DEFAULT_SETTINGS);

        localStorage.setItem(
            SETTINGS_STORAGE_KEY,
            JSON.stringify({
                zone: "Mars/Olympus",
                alarmEnabled: "yes",
                alarmVolume: 5,
                celebrationAudioEnabled: 1,
            }),
        );
        expect(loadSettings()).toEqual({
            zone: DEFAULT_SETTINGS.zone,
            alarmEnabled: true,
            alarmVolume: 1,
            celebrationAudioEnabled: true,
        });

        localStorage.setItem(
            SETTINGS_STORAGE_KEY,
            JSON.stringify({
                zone: "UTC",
                alarmEnabled: true,
                alarmVolume: -3,
                celebrationAudioEnabled: false,
            }),
        );
        expect(loadSettings()).toEqual({
            zone: "UTC",
            alarmEnabled: true,
            alarmVolume: 0,
            celebrationAudioEnabled: false,
        });
    });

    it("does not throw when localStorage throws SecurityError", () => {
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
            throw new Error("SecurityError");
        });
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
            throw new Error("SecurityError");
        });
        expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
        expect(() => saveSettings(DEFAULT_SETTINGS)).not.toThrow();
    });
});
