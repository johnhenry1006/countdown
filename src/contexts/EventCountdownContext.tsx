import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";
import { useMatch } from "react-router-dom";
import { prefersReducedMotion } from "../hooks/useReducedMotion";
import { useTicker } from "../hooks/useTicker";
import {
    OCCASION_LABELS,
    type CelebrationThemeId,
    type EventOccasion,
} from "../lib/celebration/themes";
import { getNextNewYear, toLocalDateTimeInput } from "../lib/time";
import { getNextHolidayDate } from "../lib/vietnam-holidays";
import { useAudioCelebration } from "./AudioCelebrationContext";
import { useSettings } from "./SettingsContext";

export interface AppliedEvent {
    target: number;
    type: EventOccasion;
    displayName: string;
}

export interface EventDraft {
    name: string;
    date: string;
    type: EventOccasion;
    displayName: string;
}

export interface EventCountdownContextValue {
    newYearTarget: number;
    homeSeconds: number;
    homeEnding: boolean;
    eventSeconds: number;
    eventEnding: boolean;
    appliedEvent: AppliedEvent;
    eventTitle: string;
    eventStatus: string;
    setupOpen: boolean;
    setSetupOpen: (open: boolean) => void;
    draft: EventDraft;
    setDraftField: <K extends keyof EventDraft>(field: K, value: EventDraft[K]) => void;
    formError: string;
    applyEvent: () => boolean;
    previewEvent: (trigger?: Element | null) => void;
}

const EventCountdownContext = createContext<EventCountdownContextValue | null>(null);

export function EventCountdownProvider({ children }: { children: ReactNode }) {
    const { settings } = useSettings();
    const { openCelebration, ring, unlockAudio } = useAudioCelebration();
    const isHome = Boolean(useMatch("/"));
    const isEventPage = Boolean(useMatch("/event"));
    const isPreview = Boolean(useMatch("/effects-preview"));
    const now = useTicker(150);

    const [newYearDate] = useState(() => getNextNewYear());
    const newYearTarget = +newYearDate;

    const [appliedEvent, setAppliedEvent] = useState<AppliedEvent>({
        target: newYearTarget,
        type: "newyear",
        displayName: "",
    });
    const [eventArmed, setEventArmed] = useState(false);
    const [builtInNewYearReached, setBuiltInNewYearReached] = useState(false);
    const [eventTitle, setEventTitle] = useState("Năm mới");
    const [eventStatus, setEventStatus] = useState("");
    const [setupOpen, setSetupOpen] = useState(false);
    const [formError, setFormError] = useState("");
    const [draft, setDraft] = useState<EventDraft>(() => ({
        name: "Năm mới",
        date: toLocalDateTimeInput(newYearDate),
        type: "newyear",
        displayName: "",
    }));

    const pendingCelebrationRef = useRef<number | undefined>(undefined);
    const draftRef = useRef(draft);
    draftRef.current = draft;

    useEffect(() => {
        return () => {
            if (pendingCelebrationRef.current !== undefined) {
                window.clearTimeout(pendingCelebrationRef.current);
            }
        };
    }, []);

    const scheduleCelebration = useCallback(
        (event: { target: number; type: CelebrationThemeId; displayName?: string }, trigger: Element | null) => {
            if (pendingCelebrationRef.current !== undefined) {
                window.clearTimeout(pendingCelebrationRef.current);
            }
            const year = Number.isFinite(event.target)
                ? new Date(event.target).getFullYear()
                : undefined;
            const delay = prefersReducedMotion() ? 0 : 320;
            pendingCelebrationRef.current = window.setTimeout(() => {
                openCelebration(event.type, {
                    trigger,
                    year,
                    displayName: event.displayName ?? "",
                });
            }, delay);
        },
        [openCelebration],
    );

    useEffect(() => {
        const appliedReached = eventArmed && appliedEvent.target <= now;
        if (appliedReached) {
            setEventArmed(false);
            setEventStatus("Sự kiện đã đến!");
            if (appliedEvent.type === "generic") {
                ring();
            } else if (!isPreview) {
                scheduleCelebration(
                    {
                        target: appliedEvent.target,
                        type: appliedEvent.type,
                        displayName: appliedEvent.displayName,
                    },
                    document.activeElement,
                );
            }
        }

        if (!builtInNewYearReached && newYearTarget <= now) {
            setBuiltInNewYearReached(true);
            const onBuiltInPage =
                isHome ||
                (isEventPage &&
                    !eventArmed &&
                    appliedEvent.target === newYearTarget);
            if (onBuiltInPage && !appliedReached) {
                if (appliedEvent.target === newYearTarget) {
                    setEventStatus("Sự kiện đã đến!");
                }
                scheduleCelebration(
                    { target: newYearTarget, type: "newyear" },
                    document.activeElement,
                );
            }
        }
    }, [
        appliedEvent,
        builtInNewYearReached,
        eventArmed,
        isEventPage,
        isHome,
        isPreview,
        newYearTarget,
        now,
        ring,
        scheduleCelebration,
    ]);

    const setDraftField = useCallback(
        <K extends keyof EventDraft>(field: K, value: EventDraft[K]) => {
            let clearedError = false;
            setDraft((prev) => {
                const next = { ...prev, [field]: value };
                if (field === "type") {
                    const nextType = value as EventOccasion;
                    if (prev.name === OCCASION_LABELS[prev.type]) {
                        next.name = OCCASION_LABELS[nextType];
                    }
                    const nextHoliday = getNextHolidayDate(nextType);
                    if (nextHoliday) {
                        next.date = toLocalDateTimeInput(nextHoliday);
                        clearedError = true;
                    }
                }
                draftRef.current = next;
                return next;
            });
            if (field === "date" || clearedError) {
                setFormError("");
            }
        },
        [],
    );

    const applyEvent = useCallback(() => {
        const current = draftRef.current;
        const target = +new Date(current.date);
        if (!Number.isFinite(target) || target <= Date.now()) {
            setFormError("Vui lòng chọn thời điểm trong tương lai.");
            return false;
        }
        if (pendingCelebrationRef.current !== undefined) {
            window.clearTimeout(pendingCelebrationRef.current);
        }
        setAppliedEvent({
            target,
            type: current.type,
            displayName: current.type === "anniversary" ? current.displayName.trim() : "",
        });
        setEventArmed(true);
        void unlockAudio();
        setEventTitle(current.name.trim() || "Sự kiện");
        setEventStatus("");
        setFormError("");
        setSetupOpen(false);
        return true;
    }, [unlockAudio]);

    const previewEvent = useCallback(
        (trigger?: Element | null) => {
            const current = draftRef.current;
            if (current.type === "generic") return;
            if (settings.alarmEnabled && settings.alarmVolume > 0) {
                void unlockAudio();
            }
            const target = +new Date(current.date);
            const year = Number.isFinite(target) ? new Date(target).getFullYear() : undefined;
            openCelebration(current.type, {
                trigger: trigger ?? document.activeElement,
                year,
                displayName: current.type === "anniversary" ? current.displayName.trim() : "",
                preview: true,
            });
        },
        [openCelebration, settings.alarmEnabled, settings.alarmVolume, unlockAudio],
    );

    const homeSeconds = Math.ceil((newYearTarget - now) / 1000);
    const eventSeconds = Math.ceil((appliedEvent.target - now) / 1000);
    const homeEnding = !builtInNewYearReached && homeSeconds >= 0 && homeSeconds <= 3;
    const eventEnding =
        ((eventArmed && appliedEvent.type !== "generic") ||
            (!builtInNewYearReached && appliedEvent.target === newYearTarget)) &&
        eventSeconds >= 0 &&
        eventSeconds <= 3;

    return (
        <EventCountdownContext.Provider
            value={{
                newYearTarget,
                homeSeconds,
                homeEnding,
                eventSeconds,
                eventEnding,
                appliedEvent,
                eventTitle,
                eventStatus,
                setupOpen,
                setSetupOpen,
                draft,
                setDraftField,
                formError,
                applyEvent,
                previewEvent,
            }}
        >
            {children}
        </EventCountdownContext.Provider>
    );
}

export function useEventCountdown(): EventCountdownContextValue {
    const ctx = useContext(EventCountdownContext);
    if (!ctx) {
        throw new Error("useEventCountdown must be used within EventCountdownProvider");
    }
    return ctx;
}
