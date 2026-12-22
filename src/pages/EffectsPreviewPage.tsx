import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CelebrationDialog } from "../components/CelebrationDialog";
import {
    useAudioCelebration,
    type CelebrationRequest,
} from "../contexts/AudioCelebrationContext";
import { usePanelGlow } from "../hooks/useInteractions";
import { prefersReducedMotion } from "../hooks/useReducedMotion";
import type { CelebrationThemeId } from "../lib/celebration/themes";
import { pad } from "../lib/time";

const SCENARIOS: Record<CelebrationThemeId, string> = {
    newyear: "Năm mới",
    birthday: "Sinh nhật",
    anniversary: "Ngày kỷ niệm",
};

const PRESETS: readonly {
    theme: CelebrationThemeId;
    icon: string;
    title: string;
    desc: string;
}[] = [
    { theme: "newyear", icon: "✦", title: "Năm mới", desc: "Pháo hoa đỏ và vàng kim" },
    { theme: "birthday", icon: "✧", title: "Sinh nhật", desc: "Ánh nến và confetti" },
    { theme: "anniversary", icon: "∞", title: "Ngày kỷ niệm", desc: "Hai dải sáng gặp nhau" },
];

export function EffectsPreviewPage() {
    const [selected, setSelected] = useState<CelebrationThemeId>("newyear");
    const [seconds, setSeconds] = useState(3);
    const [ticking, setTicking] = useState(false);
    const [status, setStatus] = useState("");
    const [request, setRequest] = useState<CelebrationRequest | null>(null);

    const { alarm } = useAudioCelebration();
    const clockRef = useRef<HTMLElement | null>(null);
    const startBtnRef = useRef<HTMLButtonElement | null>(null);
    const nowBtnRef = useRef<HTMLButtonElement | null>(null);
    const timeoutRef = useRef<number | undefined>(undefined);
    const pendingEndRef = useRef<number | undefined>(undefined);
    const seqRef = useRef(0);

    usePanelGlow(clockRef);

    const clearTimers = useCallback(() => {
        if (timeoutRef.current !== undefined) {
            window.clearTimeout(timeoutRef.current);
            timeoutRef.current = undefined;
        }
        if (pendingEndRef.current !== undefined) {
            window.clearTimeout(pendingEndRef.current);
            pendingEndRef.current = undefined;
        }
    }, []);

    const reset = useCallback(() => {
        clearTimers();
        setTicking(false);
        setSeconds(3);
        setStatus("");
    }, [clearTimers]);

    useEffect(() => clearTimers, [clearTimers]);

    const openNow = useCallback(
        (theme: CelebrationThemeId, trigger: Element | null) => {
            clearTimers();
            if (theme !== "anniversary") {
                void alarm.unlock();
            }
            setRequest({
                id: ++seqRef.current,
                theme,
                trigger,
            });
        },
        [alarm, clearTimers],
    );

    const handleSelectPreset = (theme: CelebrationThemeId) => {
        reset();
        setSelected(theme);
    };

    const handleStart = () => {
        clearTimers();
        if (selected !== "anniversary") {
            void alarm.unlock();
        }
        const end = performance.now() + 3000;
        const activeTheme = selected;
        setTicking(true);
        setStatus("Bắt đầu đếm ngược 3 giây.");

        const update = () => {
            const left = Math.max(0, end - performance.now());
            setSeconds(Math.ceil(left / 1000));
            if (left > 0) {
                timeoutRef.current = window.setTimeout(update, Math.min(left + 8, 65));
            } else {
                pendingEndRef.current = window.setTimeout(
                    () => openNow(activeTheme, startBtnRef.current),
                    prefersReducedMotion() ? 0 : 320,
                );
            }
        };
        update();
    };

    return (
        <>
            <header>
                <Link className="brand" to="/">
                    <span aria-hidden="true">◴</span> Count<b>Down</b>
                </Link>
                <Link className="back" to="/">
                    ← Trang chính
                </Link>
            </header>
            <main>
                <section className="hero">
                    <div>
                        <div className="eyebrow">Phòng thử · 01</div>
                        <h1>
                            Khoảnh khắc
                            <br />
                            <em>chạm mốc.</em>
                        </h1>
                        <p className="intro">
                            Chọn một dịp, thử ba giây cuối và xem lời chúc mở ra trên toàn màn hình.
                        </p>
                    </div>
                    <section
                        ref={clockRef}
                        className={ticking ? "clock ticking" : "clock"}
                        id="clock"
                        data-second={String(seconds)}
                        aria-label="Đồng hồ thử"
                    >
                        <div className="clock-head">
                            <span>
                                <i className="dot" aria-hidden="true" />
                                Đồng hồ thử
                            </span>
                            <span id="scenario">{SCENARIOS[selected]}</span>
                        </div>
                        <div className="digits" aria-hidden="true">
                            <strong>00</strong>
                            <span>:</span>
                            <strong id="seconds">{pad(seconds)}</strong>
                        </div>
                        <div className="clock-actions">
                            <button
                                ref={startBtnRef}
                                className="action primary"
                                id="start"
                                type="button"
                                disabled={ticking}
                                onClick={handleStart}
                            >
                                Đếm ngược 3 giây
                            </button>
                            <button
                                ref={nowBtnRef}
                                className="action"
                                id="now"
                                type="button"
                                onClick={() => openNow(selected, nowBtnRef.current)}
                            >
                                Xem ngay <span aria-hidden="true">↗</span>
                            </button>
                        </div>
                        <span role="status" className="sr" id="status">
                            {status}
                        </span>
                    </section>
                </section>
                <fieldset className="presets">
                    <legend>Chọn màn chúc mừng</legend>
                    <div className="preset-grid" id="presets">
                        {PRESETS.map((preset) => (
                            <button
                                key={preset.theme}
                                className="preset"
                                type="button"
                                data-theme={preset.theme}
                                aria-pressed={selected === preset.theme}
                                onClick={() => handleSelectPreset(preset.theme)}
                            >
                                <span className="preset-icon" aria-hidden="true">
                                    {preset.icon}
                                </span>
                                <span>
                                    <b>{preset.title}</b>
                                    <small>{preset.desc}</small>
                                </span>
                            </button>
                        ))}
                    </div>
                </fieldset>
            </main>
            <footer>Bản xem thử độc lập · Màn Năm mới và Sinh nhật có âm thanh</footer>
            <CelebrationDialog
                request={request}
                onClose={() => {
                    setRequest(null);
                    reset();
                }}
                audioInterface={alarm}
                audioAllowed={() => true}
                volume={() => 1}
                showControls
            />
        </>
    );
}
