import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";
import { createAlarmEngine, type AlarmEngine } from "../lib/alarm";
import type { CelebrationThemeId } from "../lib/celebration/themes";
import { useSettings } from "./SettingsContext";

export interface CelebrationRequest {
    id: number;
    theme: CelebrationThemeId;
    trigger?: Element | null;
    year?: number;
    displayName?: string;
}

export interface AudioCelebrationContextValue {
    alarm: AlarmEngine;
    ring: (overrides?: { enabled?: boolean; volume?: number }) => void;
    stopAllAudio: () => void;
    stopCelebrationSound: () => void;
    unlockAudio: () => Promise<boolean>;
    openCelebration: (
        theme: CelebrationThemeId,
        opts?: { trigger?: Element | null; year?: number; displayName?: string; preview?: boolean },
    ) => void;
    celebrationRequest: CelebrationRequest | null;
    closeCelebration: () => void;
    registerCelebrationStopper: (stopper: (() => void) | null) => void;
}

const AudioCelebrationContext = createContext<AudioCelebrationContextValue | null>(null);

export function AudioCelebrationProvider({ children }: { children: ReactNode }) {
    const { settings } = useSettings();
    const alarmRef = useRef<AlarmEngine | null>(null);
    if (!alarmRef.current) {
        alarmRef.current = createAlarmEngine();
    }
    const alarm = alarmRef.current;

    const settingsRef = useRef(settings);
    settingsRef.current = settings;

    const celebrationStopperRef = useRef<(() => void) | null>(null);
    const requestSeqRef = useRef(0);
    const [celebrationRequest, setCelebrationRequest] = useState<CelebrationRequest | null>(null);

    const stopCelebrationSound = useCallback(() => {
        celebrationStopperRef.current?.();
    }, []);

    const stopAllAudio = useCallback(() => {
        alarm.stop();
        celebrationStopperRef.current?.();
    }, [alarm]);

    const unlockAudio = useCallback(() => alarm.unlock(), [alarm]);

    const ring = useCallback(
        (overrides?: { enabled?: boolean; volume?: number }) => {
            alarm.ring({
                enabled: overrides?.enabled ?? settingsRef.current.alarmEnabled,
                volume: overrides?.volume ?? settingsRef.current.alarmVolume,
            });
        },
        [alarm],
    );

    const openCelebration = useCallback(
        (
            theme: CelebrationThemeId,
            opts?: {
                trigger?: Element | null;
                year?: number;
                displayName?: string;
                preview?: boolean;
            },
        ) => {
            if (!opts?.preview) {
                alarm.stop();
            }
            const id = ++requestSeqRef.current;
            setCelebrationRequest({
                id,
                theme,
                trigger: opts?.trigger ?? document.activeElement,
                year: opts?.year,
                displayName: opts?.displayName ?? "",
            });
        },
        [alarm],
    );

    const closeCelebration = useCallback(() => {
        setCelebrationRequest(null);
    }, []);

    const registerCelebrationStopper = useCallback((stopper: (() => void) | null) => {
        celebrationStopperRef.current = stopper;
    }, []);

    useEffect(() => {
        const onFirstClick = () => {
            if (settingsRef.current.alarmEnabled && settingsRef.current.alarmVolume > 0) {
                void alarm.unlock();
            }
        };
        document.addEventListener("click", onFirstClick, { once: true });
        return () => document.removeEventListener("click", onFirstClick);
    }, [alarm]);

    const prevAlarmEnabledRef = useRef(settings.alarmEnabled);
    const prevAlarmVolumeRef = useRef(settings.alarmVolume);
    const prevCelebrationAudioRef = useRef(settings.celebrationAudioEnabled);

    useEffect(() => {
        const alarmToggledOff = prevAlarmEnabledRef.current && !settings.alarmEnabled;
        const volumeChanged = prevAlarmVolumeRef.current !== settings.alarmVolume;
        const celebrationToggledOff =
            prevCelebrationAudioRef.current && !settings.celebrationAudioEnabled;

        if (alarmToggledOff || volumeChanged) {
            stopAllAudio();
        } else if (celebrationToggledOff) {
            stopCelebrationSound();
        }

        prevAlarmEnabledRef.current = settings.alarmEnabled;
        prevAlarmVolumeRef.current = settings.alarmVolume;
        prevCelebrationAudioRef.current = settings.celebrationAudioEnabled;
    }, [
        settings.alarmEnabled,
        settings.alarmVolume,
        settings.celebrationAudioEnabled,
        stopAllAudio,
        stopCelebrationSound,
    ]);

    return (
        <AudioCelebrationContext.Provider
            value={{
                alarm,
                ring,
                stopAllAudio,
                stopCelebrationSound,
                unlockAudio,
                openCelebration,
                celebrationRequest,
                closeCelebration,
                registerCelebrationStopper,
            }}
        >
            {children}
        </AudioCelebrationContext.Provider>
    );
}

export function useAudioCelebration(): AudioCelebrationContextValue {
    const ctx = useContext(AudioCelebrationContext);
    if (!ctx) {
        throw new Error("useAudioCelebration must be used within AudioCelebrationProvider");
    }
    return ctx;
}
