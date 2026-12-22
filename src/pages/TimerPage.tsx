import { DigitDisplay } from "../components/DigitDisplay";
import { FxPanel } from "../components/FxPanel";
import { useTimer } from "../contexts/TimerContext";
import { splitSeconds } from "../lib/time";

export function TimerPage() {
    const {
        mode,
        setMode,
        running,
        durationInputs,
        setDurationInput,
        displaySeconds,
        status,
        inputsDisabled,
        start,
        pause,
        reset,
    } = useTimer();

    return (
        <section id="timer" className="page">
            <div className="intro">
                <span className="eyebrow">◴ &nbsp; CÔNG CỤ THỜI GIAN</span>
                <h1>
                    Đếm <em>giờ, phút, giây</em>
                </h1>
                <p>Đo và theo dõi thời gian của bạn đến từng giây.</p>
            </div>
            <div className="timer-layout">
                <div className="tabs timer-tabs" role="group" aria-label="Chế độ">
                    <button
                        id="up"
                        type="button"
                        aria-pressed={mode === "up"}
                        onClick={() => setMode("up")}
                    >
                        ◴ Bấm giờ
                    </button>
                    <button
                        id="down"
                        type="button"
                        aria-pressed={mode === "down"}
                        onClick={() => setMode("down")}
                    >
                        ⌛ Đếm ngược
                    </button>
                </div>
                <FxPanel className="timer-panel">
                    <div id="duration" className="duration" hidden={mode === "up"}>
                        <label>
                            Giờ
                            <input
                                id="hours"
                                type="number"
                                min={0}
                                max={999}
                                value={durationInputs.hours}
                                disabled={inputsDisabled}
                                onChange={(e) => setDurationInput("hours", e.target.value)}
                            />
                        </label>
                        <label>
                            Phút
                            <input
                                id="minutes"
                                type="number"
                                min={0}
                                max={59}
                                value={durationInputs.minutes}
                                disabled={inputsDisabled}
                                onChange={(e) => setDurationInput("minutes", e.target.value)}
                            />
                        </label>
                        <label>
                            Giây
                            <input
                                id="seconds"
                                type="number"
                                min={0}
                                max={59}
                                value={durationInputs.seconds}
                                disabled={inputsDisabled}
                                onChange={(e) => setDurationInput("seconds", e.target.value)}
                            />
                        </label>
                    </div>
                    <DigitDisplay id="timerDigits" values={splitSeconds(displaySeconds)} />
                </FxPanel>
                <p className="clock-status" id="timerStatus" role="status">
                    {status}
                </p>
                <div className="actions centered timer-controls">
                    <button id="reset" type="button" className="btn" onClick={reset}>
                        ↺ Đặt lại
                    </button>
                    <button
                        id="start"
                        type="button"
                        className="btn primary"
                        disabled={running}
                        onClick={start}
                    >
                        ▶ Bắt đầu
                    </button>
                    <button
                        id="pause"
                        type="button"
                        className="btn"
                        disabled={!running}
                        onClick={pause}
                    >
                        Ⅱ Tạm dừng
                    </button>
                </div>
            </div>
        </section>
    );
}
