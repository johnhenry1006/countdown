import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CelebrationDialog } from "../components/CelebrationDialog";
import {
    useAudioCelebration,
    type CelebrationRequest,
} from "../contexts/AudioCelebrationContext";
import { usePanelGlow } from "../hooks/useInteractions";
import { prefersReducedMotion } from "../hooks/useReducedMotion";
import {
    CELEBRATION_THEMES,
    CELEBRATION_THEME_ORDER,
    OCCASION_GROUPS,
    type CelebrationThemeId,
} from "../lib/celebration/themes";
import { pad } from "../lib/time";
import { getNextHolidayDate } from "../lib/vietnam-holidays";

const GROUPED_PRESETS = OCCASION_GROUPS.map((group) => ({
    ...group,
    items: CELEBRATION_THEME_ORDER.filter(
        (id) => CELEBRATION_THEMES[id].group === group.id,
    ).map((id) => CELEBRATION_THEMES[id]),
}));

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
            if (CELEBRATION_THEMES[theme].hasSound) {
                void alarm.unlock();
            }
            const nextDate = getNextHolidayDate(theme);
            setRequest({
                id: ++seqRef.current,
                theme,
                year: nextDate?.getFullYear(),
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
        if (CELEBRATION_THEMES[selected].hasSound) {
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
                            Chọn một dịp lễ Việt Nam hoặc sự kiện cá nhân, thử ba giây cuối và xem
                            hiệu ứng mở ra trên toàn màn hình.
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
                            <span id="scenario">{CELEBRATION_THEMES[selected].label}</span>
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
                    <div className="preset-groups" id="presets">
                        {GROUPED_PRESETS.map((group) => (
                            <div key={group.id} className="preset-group">
                                <h2 className="preset-group-title">{group.label}</h2>
                                <div className="preset-grid">
                                    {group.items.map((preset) => (
                                        <button
                                            key={preset.id}
                                            className="preset"
                                            type="button"
                                            data-theme={preset.id}
                                            aria-pressed={selected === preset.id}
                                            onClick={() => handleSelectPreset(preset.id)}
                                        >
                                            <span className="preset-icon" aria-hidden="true">
                                                {preset.previewIcon}
                                            </span>
                                            <span>
                                                <b>{preset.label}</b>
                                                <small>{preset.previewDesc}</small>
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </fieldset>
            </main>
            <footer>
                Bản xem thử độc lập · Các dịp lễ Việt Nam đều có hiệu ứng hình ảnh và giai điệu riêng
            </footer>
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
