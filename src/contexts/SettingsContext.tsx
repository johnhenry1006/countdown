import {
    createContext,
    useCallback,
    useContext,
    useState,
    type ReactNode,
} from "react";
import {
    loadSettings,
    saveSettings,
    type AppSettings,
    type TimeZoneId,
} from "../lib/settings-storage";

export interface SettingsContextValue {
    settings: AppSettings;
    setZone: (zone: TimeZoneId) => void;
    setAlarmEnabled: (enabled: boolean) => void;
    toggleAlarmEnabled: () => void;
    setAlarmVolume: (volume: number) => void;
    toggleCelebrationAudio: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
    const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

    const update = useCallback((updater: (prev: AppSettings) => AppSettings) => {
        setSettings((prev) => {
            const next = updater(prev);
            saveSettings(next);
            return next;
        });
    }, []);

    const setZone = useCallback(
        (zone: TimeZoneId) => update((prev) => ({ ...prev, zone })),
        [update],
    );

    const setAlarmEnabled = useCallback(
        (alarmEnabled: boolean) => update((prev) => ({ ...prev, alarmEnabled })),
        [update],
    );

    const toggleAlarmEnabled = useCallback(
        () => update((prev) => ({ ...prev, alarmEnabled: !prev.alarmEnabled })),
        [update],
    );

    const setAlarmVolume = useCallback(
        (volume: number) =>
            update((prev) => ({
                ...prev,
                alarmVolume: Math.max(0, Math.min(1, volume)),
            })),
        [update],
    );

    const toggleCelebrationAudio = useCallback(
        () =>
            update((prev) => ({
                ...prev,
                celebrationAudioEnabled: !prev.celebrationAudioEnabled,
            })),
        [update],
    );

    return (
        <SettingsContext.Provider
            value={{
                settings,
                setZone,
                setAlarmEnabled,
                toggleAlarmEnabled,
                setAlarmVolume,
                toggleCelebrationAudio,
            }}
        >
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings(): SettingsContextValue {
    const ctx = useContext(SettingsContext);
    if (!ctx) {
        throw new Error("useSettings must be used within SettingsProvider");
    }
    return ctx;
}
