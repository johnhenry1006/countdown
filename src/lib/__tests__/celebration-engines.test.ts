import { describe, expect, it, vi } from "vitest";
import { createParticlesEngine } from "../celebration/particles";
import { createSoundtrackEngine } from "../celebration/soundtrack";
import { CELEBRATION_THEMES, CELEBRATION_THEME_ORDER } from "../celebration/themes";

function createMockCanvas() {
    const ctx = {
        setTransform: vi.fn(),
        clearRect: vi.fn(),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        quadraticCurveTo: vi.fn(),
        bezierCurveTo: vi.fn(),
        arc: vi.fn(),
        ellipse: vi.fn(),
        fill: vi.fn(),
        stroke: vi.fn(),
        fillRect: vi.fn(),
        save: vi.fn(),
        restore: vi.fn(),
        translate: vi.fn(),
        rotate: vi.fn(),
        scale: vi.fn(),
        closePath: vi.fn(),
        createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
        globalAlpha: 1,
        fillStyle: "",
        strokeStyle: "",
        lineWidth: 1,
    };
    const canvas = {
        clientWidth: 1024,
        clientHeight: 768,
        width: 1024,
        height: 768,
        getContext: vi.fn(() => ctx),
    } as unknown as HTMLCanvasElement;
    return { canvas, ctx };
}

function createMockAudioContext() {
    const started: number[] = [];
    const stopped: number[] = [];

    const makeGain = () => ({
        gain: {
            value: 1,
            setValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
            cancelScheduledValues: vi.fn(),
            setTargetAtTime: vi.fn(),
        },
        connect: vi.fn(function (this: unknown) {
            return this;
        }),
        disconnect: vi.fn(),
    });

    const makeSource = () => {
        const listeners: Record<string, (() => void)[]> = {};
        return {
            type: "sine",
            frequency: { value: 440 },
            buffer: null,
            playbackRate: { value: 1 },
            connect: vi.fn(() => makeGain()),
            addEventListener: vi.fn((name: string, fn: () => void) => {
                (listeners[name] ??= []).push(fn);
            }),
            start: vi.fn((at: number) => started.push(at)),
            stop: vi.fn((at: number) => stopped.push(at)),
        };
    };

    const audio = {
        currentTime: 0,
        sampleRate: 44100,
        destination: {},
        createGain: vi.fn(makeGain),
        createOscillator: vi.fn(makeSource),
        createBufferSource: vi.fn(makeSource),
        createBuffer: vi.fn((_c: number, length: number) => ({
            getChannelData: () => new Float32Array(length),
        })),
    } as unknown as AudioContext;

    return { audio, started, stopped };
}

describe("createParticlesEngine", () => {
    it("starts, draws frames, and stops cleanly for every celebration theme", () => {
        const callbacks: FrameRequestCallback[] = [];
        const rafSpy = vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
            callbacks.push(cb);
            return callbacks.length;
        });
        const cancelSpy = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

        const { canvas } = createMockCanvas();
        const engine = createParticlesEngine(canvas, () => true);
        expect(engine.available).toBe(true);

        for (const id of CELEBRATION_THEME_ORDER) {
            const theme = CELEBRATION_THEMES[id];
            expect(theme.particles.length).toBeGreaterThan(0);
            callbacks.length = 0;

            engine.start(theme.particles);
            expect(callbacks.length).toBeGreaterThan(0);

            const cb = callbacks.shift()!;
            expect(() => cb(performance.now() + 500)).not.toThrow();

            engine.stop();
            expect(cancelSpy).toHaveBeenCalled();
        }

        rafSpy.mockRestore();
        cancelSpy.mockRestore();
    });
});

describe("createSoundtrackEngine", () => {
    it("plays and stops cleanly for every theme with sound, and skips anniversary", () => {
        const onChange = vi.fn();
        for (const id of CELEBRATION_THEME_ORDER) {
            const theme = CELEBRATION_THEMES[id];
            const { audio, started } = createMockAudioContext();
            const engine = createSoundtrackEngine({
                context: () => audio,
                volume: () => 0.8,
                onChange,
            });

            engine.play(id, !!theme.hasFireworksIntro);

            if (theme.hasSound) {
                expect(engine.playing).toBe(true);
                expect(started.length).toBeGreaterThan(0);
                engine.stop();
                expect(engine.playing).toBe(false);
            } else {
                expect(engine.playing).toBe(false);
                expect(started.length).toBe(0);
            }
        }
    });
});
