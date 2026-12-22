import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";
import { useTicker } from "../hooks/useTicker";
import { useAudioCelebration } from "./AudioCelebrationContext";

export type TimerMode = "up" | "down";

export interface DurationInputs {
    hours: string;
    minutes: string;
    seconds: string;
}

export interface TimerContextValue {
    mode: TimerMode;
    setMode: (mode: TimerMode) => void;
    running: boolean;
    finished: boolean;
    durationInputs: DurationInputs;
    setDurationInput: (field: keyof DurationInputs, value: string) => void;
    displaySeconds: number;
    status: string;
    inputsDisabled: boolean;
    start: () => void;
    pause: () => void;
    reset: () => void;
}

const TimerContext = createContext<TimerContextValue | null>(null);

function parseDuration(inputs: DurationInputs): number | null {
    const raw = [inputs.hours, inputs.minutes, inputs.seconds];
    if (raw.some((v) => v.trim() === "")) return null;
    const h = Number(inputs.hours);
    const m = Number(inputs.minutes);
    const s = Number(inputs.seconds);
    if (
        !Number.isInteger(h) ||
        !Number.isInteger(m) ||
        !Number.isInteger(s) ||
        h < 0 ||
        h > 999 ||
        m < 0 ||
        m > 59 ||
        s < 0 ||
        s > 59
    ) {
        return null;
    }
    return h * 3600 + m * 60 + s;
}

export function TimerProvider({ children }: { children: ReactNode }) {
    const { alarm, ring, unlockAudio } = useAudioCelebration();
    const now = useTicker(150);

    const [mode, setModeState] = useState<TimerMode>("up");
    const [running, setRunning] = useState(false);
    const [finished, setFinished] = useState(false);
    const [acc, setAcc] = useState(0);
    const [startedAt, setStartedAt] = useState(0);
    const [total, setTotal] = useState(300);
    const [status, setStatus] = useState("");
    const [durationInputs, setDurationInputs] = useState<DurationInputs>({
        hours: "0",
        minutes: "5",
        seconds: "0",
    });

    const durationInputsRef = useRef(durationInputs);
    durationInputsRef.current = durationInputs;

    const elapsed = acc + (running ? Math.max(0, (now - startedAt) / 1000) : 0);

    useEffect(() => {
        if (mode === "down" && running) {
            const remaining = Math.max(0, Math.ceil(total - elapsed));
            if (remaining === 0) {
                setRunning(false);
                setAcc(total);
                setFinished(true);
                setStatus("Hết giờ!");
                ring();
            }
        }
    }, [elapsed, mode, ring, running, total]);

    const resetInternal = useCallback(
        (nextMode?: TimerMode) => {
            alarm.stop();
            if (nextMode) {
                setModeState(nextMode);
            }
            setRunning(false);
            setAcc(0);
            setFinished(false);
            setTotal(parseDuration(durationInputsRef.current) ?? 0);
            setStatus("");
        },
        [alarm],
    );

    const setMode = useCallback(
        (nextMode: TimerMode) => {
            resetInternal(nextMode);
        },
        [resetInternal],
    );

    const reset = useCallback(() => {
        resetInternal();
    }, [resetInternal]);

    const setDurationInput = useCallback(
        (field: keyof DurationInputs, value: string) => {
            const next = { ...durationInputsRef.current, [field]: value };
            durationInputsRef.current = next;
            setDurationInputs(next);
            if (!running && acc === 0) {
                setTotal(parseDuration(next) ?? 0);
            }
        },
        [acc, running],
    );

    const start = useCallback(() => {
        if (running) return;
        let nextAcc = acc;
        if (finished) {
            nextAcc = 0;
            setAcc(0);
            setFinished(false);
        }
        if (mode === "down" && nextAcc === 0) {
            const d = parseDuration(durationInputsRef.current);
            if (!d) {
                setStatus("Nhập thời lượng hợp lệ lớn hơn 0.");
                return;
            }
            setTotal(d);
        }
        void unlockAudio();
        setStartedAt(Date.now());
        setRunning(true);
        setStatus("Đang chạy");
    }, [acc, finished, mode, running, unlockAudio]);

    const pause = useCallback(() => {
        if (!running) return;
        const currentElapsed = acc + Math.max(0, (Date.now() - startedAt) / 1000);
        setAcc(currentElapsed);
        setRunning(false);
        setStatus("Đã tạm dừng");
    }, [acc, running, startedAt]);

    const displaySeconds =
        mode === "down" ? Math.max(0, Math.ceil(total - elapsed)) : elapsed;
    const inputsDisabled = running || (acc > 0 && !finished);

    return (
        <TimerContext.Provider
            value={{
                mode,
                setMode,
                running,
                finished,
                durationInputs,
                setDurationInput,
                displaySeconds,
                status,
                inputsDisabled,
                start,
                pause,
                reset,
            }}
        >
            {children}
        </TimerContext.Provider>
    );
}

export function useTimer(): TimerContextValue {
    const ctx = useContext(TimerContext);
    if (!ctx) {
        throw new Error("useTimer must be used within TimerProvider");
    }
    return ctx;
}
