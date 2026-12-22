import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SettingsProvider } from "../SettingsContext";
import {
    AudioCelebrationProvider,
    useAudioCelebration,
} from "../AudioCelebrationContext";
import { TimerProvider, useTimer } from "../TimerContext";
import { EventCountdownProvider, useEventCountdown } from "../EventCountdownContext";

function TimerHarness() {
    const timer = useTimer();
    return (
        <div>
            <span data-testid="mode">{timer.mode}</span>
            <span data-testid="status">{timer.status}</span>
            <span data-testid="running">{String(timer.running)}</span>
            <button onClick={() => timer.setMode("down")}>mode-down</button>
            <button onClick={() => timer.setMode("up")}>mode-up</button>
            <button
                onClick={() => {
                    timer.setDurationInput("hours", "0");
                    timer.setDurationInput("minutes", "0");
                    timer.setDurationInput("seconds", "0");
                }}
            >
                zero-duration
            </button>
            <button onClick={timer.start}>start</button>
            <button onClick={timer.pause}>pause</button>
            <button onClick={timer.reset}>reset</button>
        </div>
    );
}

function EventHarness({ onCelebration }: { onCelebration: (theme: string) => void }) {
    const events = useEventCountdown();
    const { celebrationRequest } = useAudioCelebration();

    if (celebrationRequest) {
        onCelebration(celebrationRequest.theme);
    }

    return (
        <div>
            <span data-testid="setup-open">{String(events.setupOpen)}</span>
            <span data-testid="form-error">{events.formError}</span>
            <span data-testid="event-status">{events.eventStatus}</span>
            <span data-testid="draft-name">{events.draft.name}</span>
            <span data-testid="draft-date">{events.draft.date}</span>
            <span data-testid="celebration-theme">{celebrationRequest?.theme ?? ""}</span>
            <button onClick={() => events.setSetupOpen(true)}>open-setup</button>
            <button onClick={() => events.setDraftField("type", "tet")}>draft-tet</button>
            <button onClick={() => events.setDraftField("type", "birthday")}>draft-birthday</button>
            <button onClick={() => events.setDraftField("date", "2001-01-01T00:00")}>
                set-past
            </button>
            <button
                onClick={() => {
                    const future = new Date(Date.now() + 60_000);
                    const local = new Date(+future - future.getTimezoneOffset() * 60000)
                        .toISOString()
                        .slice(0, 16);
                    events.setDraftField("type", "birthday");
                    events.setDraftField("date", local);
                }}
            >
                draft-birthday-future
            </button>
            <button onClick={() => events.setDraftField("type", "anniversary")}>
                draft-anniversary
            </button>
            <button
                onClick={() => {
                    const future = new Date(Date.now() + 60_000);
                    const local = new Date(+future - future.getTimezoneOffset() * 60000)
                        .toISOString()
                        .slice(0, 16);
                    events.setDraftField("type", "generic");
                    events.setDraftField("date", local);
                }}
            >
                draft-generic-future
            </button>
            <button onClick={() => events.applyEvent()}>apply</button>
        </div>
    );
}

function renderWithProviders(ui: React.ReactNode, initialPath = "/event") {
    return render(
        <MemoryRouter initialEntries={[initialPath]}>
            <SettingsProvider>
                <AudioCelebrationProvider>
                    <TimerProvider>
                        <EventCountdownProvider>{ui}</EventCountdownProvider>
                    </TimerProvider>
                </AudioCelebrationProvider>
            </SettingsProvider>
        </MemoryRouter>,
    );
}

describe("TimerContext & EventCountdownContext", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-06-15T10:00:00Z"));
        localStorage.clear();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("handles TimerContext mode switching, validation, start, pause, and reset", () => {
        renderWithProviders(<TimerHarness />, "/timer");

        expect(screen.getByTestId("mode")).toHaveTextContent("up");
        fireEvent.click(screen.getByText("mode-down"));
        expect(screen.getByTestId("mode")).toHaveTextContent("down");

        fireEvent.click(screen.getByText("zero-duration"));
        fireEvent.click(screen.getByText("start"));
        expect(screen.getByTestId("status")).toHaveTextContent(
            "Nhập thời lượng hợp lệ lớn hơn 0.",
        );
        expect(screen.getByTestId("running")).toHaveTextContent("false");

        fireEvent.click(screen.getByText("mode-up"));
        fireEvent.click(screen.getByText("start"));
        expect(screen.getByTestId("status")).toHaveTextContent("Đang chạy");
        expect(screen.getByTestId("running")).toHaveTextContent("true");

        fireEvent.click(screen.getByText("pause"));
        expect(screen.getByTestId("status")).toHaveTextContent("Đã tạm dừng");
        expect(screen.getByTestId("running")).toHaveTextContent("false");

        fireEvent.click(screen.getByText("reset"));
        expect(screen.getByTestId("status")).toHaveTextContent("");
    });

    it("rejects past dates and preserves armed birthday event despite unapplied anniversary draft edits", () => {
        const openedThemes: string[] = [];
        renderWithProviders(
            <EventHarness onCelebration={(t) => openedThemes.push(t)} />,
            "/event",
        );

        fireEvent.click(screen.getByText("open-setup"));
        expect(screen.getByTestId("setup-open")).toHaveTextContent("true");

        fireEvent.click(screen.getByText("set-past"));
        fireEvent.click(screen.getByText("apply"));
        expect(screen.getByTestId("form-error")).toHaveTextContent(
            "Vui lòng chọn thời điểm trong tương lai.",
        );
        expect(screen.getByTestId("setup-open")).toHaveTextContent("true");

        // Arm a valid birthday event in the future
        fireEvent.click(screen.getByText("draft-birthday-future"));
        fireEvent.click(screen.getByText("apply"));
        expect(screen.getByTestId("setup-open")).toHaveTextContent("false");
        expect(screen.getByTestId("form-error")).toHaveTextContent("");

        // Unapplied edit to anniversary must not alter the armed birthday theme
        fireEvent.click(screen.getByText("draft-anniversary"));

        // Advance time past the armed target so the ticker reaches zero,
        // then advance past the 320ms celebration delay.
        act(() => {
            vi.advanceTimersByTime(61_000);
        });
        act(() => {
            vi.advanceTimersByTime(400);
        });

        expect(screen.getByTestId("event-status")).toHaveTextContent("Sự kiện đã đến!");
        expect(screen.getByTestId("celebration-theme")).toHaveTextContent("birthday");
        expect(openedThemes.filter((t) => t === "anniversary")).toHaveLength(0);
    });

    it("triggers alarm status without opening celebration for generic events", () => {
        renderWithProviders(<EventHarness onCelebration={() => {}} />, "/event");

        fireEvent.click(screen.getByText("draft-generic-future"));
        fireEvent.click(screen.getByText("apply"));

        act(() => {
            vi.advanceTimersByTime(65_000);
        });

        expect(screen.getByTestId("event-status")).toHaveTextContent("Sự kiện đã đến!");
        expect(screen.getByTestId("celebration-theme")).toHaveTextContent("");
    });

    it("auto-fills upcoming holiday date for Vietnamese holidays and preserves date for personal occasions", () => {
        // System time is 2026-06-15 -> next Tet is 2027-02-06T00:00
        renderWithProviders(<EventHarness onCelebration={() => {}} />, "/event");

        fireEvent.click(screen.getByText("draft-tet"));
        expect(screen.getByTestId("draft-name")).toHaveTextContent("Tết Nguyên Đán");
        expect(screen.getByTestId("draft-date")).toHaveTextContent("2027-02-06T00:00");

        // Switching to birthday keeps the current date intact
        fireEvent.click(screen.getByText("draft-birthday"));
        expect(screen.getByTestId("draft-name")).toHaveTextContent("Sinh nhật");
        expect(screen.getByTestId("draft-date")).toHaveTextContent("2027-02-06T00:00");
    });
});
