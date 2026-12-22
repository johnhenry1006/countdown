import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "../App";
import { SETTINGS_STORAGE_KEY } from "../lib/settings-storage";

function NavHelper() {
    const navigate = useNavigate();
    return (
        <div>
            <button data-testid="go-preview" onClick={() => navigate("/effects-preview")}>
                go-preview
            </button>
            <button data-testid="go-home" onClick={() => navigate("/")}>
                go-home
            </button>
        </div>
    );
}

function renderAt(initialEntry: string) {
    return render(
        <MemoryRouter initialEntries={[initialEntry]}>
            <AppShell />
            <NavHelper />
        </MemoryRouter>,
    );
}

describe("Review fix regressions", () => {
    beforeEach(() => {
        localStorage.clear();
        delete document.body.dataset.appShell;
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it("handles trailing slash /effects-preview/ without duplicate #celebration dialogs and hides #generalFeatures on /clock/", () => {
        const { container, unmount } = renderAt("/effects-preview/");
        expect(container.querySelectorAll("#celebration")).toHaveLength(1);
        expect(document.body.dataset.appShell).toBe("preview");
        expect(document.title).toContain("Xưởng hiệu ứng");
        unmount();

        const { container: clockContainer } = renderAt("/clock/");
        expect(clockContainer.querySelector("#generalFeatures")).toHaveAttribute("hidden");
    });

    it("unlocks shared AudioContext synchronously on /effects-preview #start click without leaking across visits", () => {
        const resume = vi.fn().mockResolvedValue(undefined);
        const MockAudioContext = vi.fn().mockImplementation(() => ({
            state: "suspended",
            resume,
            close: vi.fn().mockResolvedValue(undefined),
        }));
        vi.stubGlobal("AudioContext", MockAudioContext);

        const { container } = renderAt("/effects-preview");
        fireEvent.click(container.querySelector("#start")!);

        expect(MockAudioContext).toHaveBeenCalledTimes(1);
        expect(resume).toHaveBeenCalled();

        // Navigate away and back to /effects-preview, click #start again: still only 1 AudioContext
        fireEvent.click(screen.getByTestId("go-home"));
        fireEvent.click(screen.getByTestId("go-preview"));
        fireEvent.click(container.querySelector("#start")!);
        expect(MockAudioContext).toHaveBeenCalledTimes(1);
    });

    it("does not pop up a stale celebration modal when returning from /effects-preview after an armed event fired", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-06-15T10:00:00Z"));

        const { container } = renderAt("/event");
        // Arm a birthday event 1 minute in the future
        fireEvent.click(container.querySelector("#eventSetupToggle")!);
        fireEvent.change(container.querySelector("#eventType")!, {
            target: { value: "birthday" },
        });
        const future = new Date(Date.now() + 60_000);
        const local = new Date(+future - future.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16);
        fireEvent.change(container.querySelector("#eventDate")!, {
            target: { value: local },
        });
        fireEvent.submit(container.querySelector("#eventForm")!);

        // Navigate to /effects-preview before event fires, let it fire, then return to /
        fireEvent.click(screen.getByTestId("go-preview"));
        expect(document.body.dataset.appShell).toBe("preview");

        act(() => {
            vi.advanceTimersByTime(61_000);
        });
        act(() => {
            vi.advanceTimersByTime(400);
        });

        // Return to main shell: no stale celebration dialog should pop open
        fireEvent.click(screen.getByTestId("go-home"));
        expect(document.body.dataset.appShell).toBe("main");
        expect(container.querySelector("#celebration")?.hasAttribute("open")).toBe(false);
    });

    it("plays test alarm immediately when alarmEnabled was false and user clicks sound-test", async () => {
        localStorage.setItem(
            SETTINGS_STORAGE_KEY,
            JSON.stringify({
                zone: "Asia/Ho_Chi_Minh",
                alarmEnabled: false,
                alarmVolume: 0.8,
                celebrationAudioEnabled: true,
            }),
        );

        const startOsc = vi.fn();
        const stopOsc = vi.fn();
        const MockAudioContext = vi.fn().mockImplementation(() => ({
            state: "running",
            currentTime: 0,
            destination: {},
            resume: vi.fn().mockResolvedValue(undefined),
            close: vi.fn().mockResolvedValue(undefined),
            createOscillator: () => ({
                type: "triangle",
                frequency: { value: 0 },
                connect: vi.fn(),
                start: startOsc,
                stop: stopOsc,
                onended: null,
            }),
            createGain: () => ({
                gain: {
                    setValueAtTime: vi.fn(),
                    exponentialRampToValueAtTime: vi.fn(),
                },
                connect: vi.fn(),
            }),
        }));
        vi.stubGlobal("AudioContext", MockAudioContext);

        const { container } = renderAt("/settings");
        const testBtn = container.querySelector<HTMLButtonElement>(".sound-test")!;
        expect(screen.getByRole("button", { name: "♪ Âm thanh: Tắt" })).toBeInTheDocument();

        await act(async () => {
            fireEvent.click(testBtn);
            await Promise.resolve();
        });

        expect(startOsc).toHaveBeenCalled();
    });
});
