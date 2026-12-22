import { useCallback, useEffect, useRef, useState } from "react";
import type { CelebrationRequest } from "../contexts/AudioCelebrationContext";
import { prefersReducedMotion, useReducedMotion } from "../hooks/useReducedMotion";
import type { AlarmEngine } from "../lib/alarm";
import { createParticlesEngine, type ParticlesEngine } from "../lib/celebration/particles";
import { createSoundtrackEngine, type SoundtrackEngine } from "../lib/celebration/soundtrack";
import {
    CELEBRATION_IMAGES,
    CELEBRATION_THEMES,
    type CelebrationThemeId,
} from "../lib/celebration/themes";

export interface CelebrationDialogProps {
    request: CelebrationRequest | null;
    onClose: () => void;
    audioInterface?: AlarmEngine;
    audioAllowed: () => boolean;
    volume: () => number;
    showControls?: boolean;
    registerStopper?: (stopper: (() => void) | null) => void;
}

type AudioContextConstructor = typeof AudioContext;

export function CelebrationDialog({
    request,
    onClose,
    audioInterface,
    audioAllowed,
    volume,
    showControls = false,
    registerStopper,
}: CelebrationDialogProps) {
    const dialogRef = useRef<HTMLDialogElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const returnBtnRef = useRef<HTMLButtonElement | null>(null);
    const particlesRef = useRef<ParticlesEngine | null>(null);
    const soundtrackRef = useRef<SoundtrackEngine | null>(null);
    const audioCtxRef = useRef<AudioContext | undefined>(undefined);
    const previousFocusRef = useRef<Element | null>(null);
    const sessionIdRef = useRef(0);
    const soundWantedRef = useRef<Record<"newyear" | "birthday", boolean>>({
        newyear: true,
        birthday: true,
    });
    const fireworksWantedRef = useRef(true);

    const audioAllowedRef = useRef(audioAllowed);
    audioAllowedRef.current = audioAllowed;
    const volumeRef = useRef(volume);
    volumeRef.current = volume;
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    const reducedMotion = useReducedMotion();
    const [fireworksActive, setFireworksActive] = useState(true);
    const [soundPlaying, setSoundPlaying] = useState(false);

    const unlockSound = useCallback(async (): Promise<boolean> => {
        try {
            if (audioInterface) {
                if (!(await audioInterface.unlock())) return false;
                audioCtxRef.current = audioInterface.context();
            } else {
                const Ctor =
                    window.AudioContext ||
                    (window as Window & { webkitAudioContext?: AudioContextConstructor })
                        .webkitAudioContext;
                if (!Ctor) return false;
                audioCtxRef.current ??= new Ctor();
                if (audioCtxRef.current.state !== "running") {
                    await audioCtxRef.current.resume();
                }
            }
            return audioCtxRef.current?.state === "running";
        } catch {
            return false;
        }
    }, [audioInterface]);

    const stopSound = useCallback(() => {
        soundtrackRef.current?.stop();
    }, []);

    const cancelEffects = useCallback(() => {
        ++sessionIdRef.current;
        particlesRef.current?.stop();
        soundtrackRef.current?.stop();
    }, []);

    const syncFireworks = useCallback(() => {
        const particles = particlesRef.current;
        const active =
            fireworksWantedRef.current && !prefersReducedMotion() && !!particles?.available;
        setFireworksActive(active);
        particles?.stop();
        if (active && CELEBRATION_THEMES.newyear.palettes) {
            particles?.startFireworks(CELEBRATION_THEMES.newyear.palettes);
        }
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        const dialog = dialogRef.current;
        if (!canvas || !dialog) return;

        particlesRef.current = createParticlesEngine(
            canvas,
            () => dialog.open && !prefersReducedMotion(),
        );
        soundtrackRef.current = createSoundtrackEngine({
            context: () => audioCtxRef.current,
            volume: () => volumeRef.current(),
            onChange: () => {
                setSoundPlaying(!!soundtrackRef.current?.playing);
            },
        });

        registerStopper?.(() => soundtrackRef.current?.stop());

        const handleClose = () => {
            if (dialog.open) return;
            cancelEffects();
            onCloseRef.current();
            const prev = previousFocusRef.current;
            if (prev instanceof HTMLElement && prev.isConnected && prev !== document.body) {
                prev.focus();
            }
            previousFocusRef.current = null;
        };

        dialog.addEventListener("close", handleClose);
        return () => {
            dialog.removeEventListener("close", handleClose);
            registerStopper?.(null);
            cancelEffects();
            if (dialog.open) {
                dialog.close();
            }
            if (!audioInterface && audioCtxRef.current) {
                void Promise.resolve(audioCtxRef.current.close()).catch(() => {});
                audioCtxRef.current = undefined;
            }
        };
    }, [audioInterface, cancelEffects, registerStopper]);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog || !dialog.open) return;
        if (dialog.dataset.theme === "newyear") {
            syncFireworks();
        } else if (reducedMotion) {
            particlesRef.current?.stop();
        }
    }, [reducedMotion, syncFireworks]);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (!request) {
            if (dialog.open) {
                dialog.close();
            }
            return;
        }

        const chosen = request.theme;
        const theme = CELEBRATION_THEMES[chosen];
        if (dialog.open) {
            cancelEffects();
        }
        if (request.trigger && !dialog.contains(request.trigger)) {
            previousFocusRef.current = request.trigger;
        }
        dialog.dataset.theme = chosen;

        if (!dialog.open) {
            if (typeof dialog.showModal === "function") {
                dialog.showModal();
            } else {
                dialog.setAttribute("open", "");
            }
        } else {
            returnBtnRef.current?.focus();
        }

        if (chosen === "newyear") {
            syncFireworks();
        } else if (!prefersReducedMotion() && particlesRef.current?.available && theme.colors) {
            particlesRef.current.startHighlights(chosen, theme.colors);
        }

        if (theme.hasSound && (chosen === "newyear" || chosen === "birthday")) {
            setSoundPlaying(!!soundtrackRef.current?.playing);
            const token = ++sessionIdRef.current;
            if (soundWantedRef.current[chosen] && audioAllowedRef.current()) {
                void unlockSound().then((ready) => {
                    if (
                        ready &&
                        token === sessionIdRef.current &&
                        dialog.open &&
                        soundWantedRef.current[chosen] &&
                        audioAllowedRef.current() &&
                        !soundtrackRef.current?.playing
                    ) {
                        soundtrackRef.current?.play(chosen, chosen === "newyear");
                    }
                });
            }
        }
    }, [cancelEffects, request, syncFireworks, unlockSound]);

    const handleToggleFireworks = () => {
        fireworksWantedRef.current = !fireworksWantedRef.current;
        syncFireworks();
    };

    const handleToggleSound = async () => {
        const theme = request?.theme;
        if (theme !== "newyear" && theme !== "birthday") return;
        if (soundtrackRef.current?.playing) {
            soundWantedRef.current[theme] = false;
            stopSound();
            return;
        }
        soundWantedRef.current[theme] = true;
        const token = sessionIdRef.current;
        if (
            audioAllowedRef.current() &&
            (await unlockSound()) &&
            token === sessionIdRef.current &&
            dialogRef.current?.open &&
            dialogRef.current.dataset.theme === theme &&
            !soundtrackRef.current?.playing
        ) {
            soundtrackRef.current?.play(theme);
        }
    };

    const chosen: CelebrationThemeId = request?.theme ?? "newyear";
    const theme = CELEBRATION_THEMES[chosen];
    const displayYear = request?.year ?? new Date().getFullYear() + 1;
    const greetingText =
        chosen === "anniversary" && request?.displayName ? request.displayName : theme.title;
    const soundDisabled = !audioAllowed();
    const fireworksDisabled = reducedMotion || (particlesRef.current ? !particlesRef.current.available : false);

    return (
        <dialog ref={dialogRef} id="celebration" aria-labelledby="greeting">
            <canvas ref={canvasRef} id="particles" aria-hidden="true" />
            <div className="stage">
                <div className="message">
                    <div className="eyebrow" id="occasion" hidden={chosen === "birthday"}>
                        {theme.label}
                    </div>
                    <div id="emblem" aria-hidden="true">
                        {chosen === "newyear" && <div className="mark">{displayYear}</div>}
                        {chosen === "birthday" && (
                            <div className="birthday-cake">
                                <img
                                    src={CELEBRATION_IMAGES.birthdayCake}
                                    width={596}
                                    height={690}
                                    alt=""
                                />
                                <span className="candle-flame" />
                            </div>
                        )}
                        {chosen === "anniversary" && (
                            <img
                                className="anniversary-ribbons"
                                src={CELEBRATION_IMAGES.anniversaryRibbons}
                                width={800}
                                height={279}
                                alt=""
                            />
                        )}
                    </div>
                    <h2 id="greeting">{greetingText}</h2>
                    <p id="wish" hidden={!theme.wish}>
                        {theme.wish ?? ""}
                    </p>
                    <button
                        ref={returnBtnRef}
                        className="action return"
                        id="return"
                        type="button"
                        autoFocus
                        onClick={() => dialogRef.current?.close()}
                    >
                        ← Quay lại đồng hồ
                    </button>
                    <div
                        className="sound-and-effects"
                        id="sound-and-effects"
                        hidden={!showControls || !theme.hasSound}
                    >
                        <button
                            className="action"
                            id="toggle-fireworks"
                            type="button"
                            hidden={chosen !== "newyear"}
                            disabled={fireworksDisabled}
                            aria-pressed={fireworksActive}
                            onClick={handleToggleFireworks}
                        >
                            {reducedMotion
                                ? "Pháo hoa · Giảm chuyển động"
                                : fireworksActive
                                  ? "Pháo hoa · Bật"
                                  : "Pháo hoa · Tắt"}
                        </button>
                        <button
                            className="action"
                            id="toggle-sound"
                            type="button"
                            disabled={soundDisabled}
                            aria-pressed={soundPlaying}
                            onClick={() => void handleToggleSound()}
                        >
                            {soundDisabled
                                ? "Âm thanh · Tắt trong Cài đặt"
                                : soundPlaying
                                  ? "Âm thanh · Bật"
                                  : "Âm thanh · Tắt"}
                        </button>
                    </div>
                </div>
            </div>
        </dialog>
    );
}
