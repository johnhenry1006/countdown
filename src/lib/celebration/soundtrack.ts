import type { CelebrationThemeId } from "./themes";

export interface SoundtrackEngine {
    readonly playing: boolean;
    play: (theme: CelebrationThemeId, withIntro?: boolean) => void;
    stop: () => void;
}

interface SoundtrackSession {
    bus: GainNode;
    sources: Set<AudioScheduledSourceNode>;
}

export function createSoundtrackEngine({
    context,
    volume,
    onChange,
}: {
    context: () => AudioContext | undefined;
    volume: () => number;
    onChange: () => void;
}): SoundtrackEngine {
    let soundtrack: SoundtrackSession | null = null;

    function stop(): void {
        const audio = context();
        if (soundtrack && audio) {
            const session = soundtrack;
            soundtrack = null;
            session.bus.gain.cancelScheduledValues(audio.currentTime);
            session.bus.gain.setTargetAtTime(0, audio.currentTime, 0.012);
            for (const source of session.sources) {
                try {
                    source.stop(audio.currentTime + 0.065);
                } catch {
                    // Ignore already stopped sources.
                }
            }
            window.setTimeout(() => session.bus.disconnect(), 80);
        } else {
            soundtrack = null;
        }
        onChange();
    }

    function play(theme: CelebrationThemeId, withIntro = false): void {
        const audioCtx = context();
        if (!audioCtx) return;
        const audio: AudioContext = audioCtx;
        const bus = audio.createGain();
        bus.gain.value = 0.43 * volume();
        bus.connect(audio.destination);
        const session: SoundtrackSession = { bus, sources: new Set() };
        soundtrack = session;
        onChange();

        const beginning = audio.currentTime + 0.045;
        const beat = 0.43;

        function schedule<T extends AudioScheduledSourceNode>(
            source: T,
            at: number,
            duration: number,
        ): T {
            session.sources.add(source);
            source.addEventListener("ended", () => session.sources.delete(source), { once: true });
            source.start(at);
            source.stop(at + duration);
            return source;
        }

        if (withIntro) {
            const boom = audio.createBuffer(1, Math.round(audio.sampleRate * 0.52), audio.sampleRate);
            const samples = boom.getChannelData(0);
            let soft = 0;
            for (let i = 0; i < samples.length; i++) {
                const t = i / audio.sampleRate;
                const noise = Math.random() * 2 - 1;
                soft = 0.89 * soft + 0.11 * noise;
                samples[i] = (soft * 1.36 + noise * 0.21) * Math.min(1, t * 250) * Math.exp(-9 * t);
            }
            [1.02, 1.28, 1.61, 1.94].forEach((offset, i) => {
                const burst = audio.createBufferSource();
                const level = audio.createGain();
                burst.buffer = boom;
                burst.playbackRate.value = 0.84 + i * 0.12;
                level.gain.value = i % 2 ? 0.31 : 0.43;
                burst.connect(level).connect(bus);
                schedule(burst, beginning + offset, 0.7);
            });
        }

        function note(
            midi: number,
            at: number,
            length: number,
            strength: number,
            type: OscillatorType = "sine",
        ): OscillatorNode {
            const oscillator = audio.createOscillator();
            const envelope = audio.createGain();
            oscillator.type = type;
            oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
            envelope.gain.setValueAtTime(0.0001, at);
            envelope.gain.exponentialRampToValueAtTime(strength, at + 0.024);
            envelope.gain.exponentialRampToValueAtTime(0.0001, at + length);
            oscillator.connect(envelope).connect(bus);
            return schedule(oscillator, at, length + 0.03);
        }

        function finishAfter(finalNote: OscillatorNode | undefined): void {
            if (!finalNote) return;
            finalNote.addEventListener(
                "ended",
                () => {
                    window.setTimeout(() => {
                        if (soundtrack === session) stop();
                    }, 220);
                },
                { once: true },
            );
        }

        if (theme === "birthday") {
            const birthdayNotes: readonly [number, number][] = [
                [67, 0.5], [67, 0.5], [69, 1], [67, 1], [72, 1], [71, 2],
                [67, 0.5], [67, 0.5], [69, 1], [67, 1], [74, 1], [72, 2],
                [67, 0.5], [67, 0.5], [79, 1], [76, 1], [72, 1], [71, 1], [69, 1],
                [77, 0.5], [77, 0.5], [76, 1], [72, 1], [74, 1], [72, 2.5],
            ];
            const pulse = 0.51;
            const birthdayAt = beginning + 0.46;
            const harmony: readonly [number, number, number][] = [
                [48, 60, 64], [43, 59, 62], [43, 59, 62], [48, 60, 64],
                [48, 60, 67], [41, 57, 65], [48, 60, 64], [43, 59, 62],
            ];
            harmony.forEach(([bass, third, fifth], bar) => {
                const at = birthdayAt + (1 + bar * 3) * pulse;
                note(bass, at, 1.24, 0.09);
                note(third, at + pulse, 0.73, 0.037);
                note(fifth, at + 2 * pulse, 0.7, 0.037);
            });
            note(48, birthdayAt + 22 * pulse, 1.35, 0.086);
            let step = 0;
            let finalNote: OscillatorNode | undefined;
            for (const [midi, length] of birthdayNotes) {
                const at = birthdayAt + step * pulse;
                finalNote = note(midi, at, 0.2 + length * pulse * 0.82, 0.13, "triangle");
                note(midi + 12, at, 0.18, 0.025);
                step += length;
            }
            finishAfter(finalNote);
            return;
        }

        const melody: readonly (readonly [number, number][])[] = [
            [[72, 1], [76, 0.5], [79, 0.5], [81, 1], [79, 1]],
            [[76, 1], [74, 0.5], [72, 0.5], [74, 2]],
            [[72, 1], [76, 1], [81, 0.5], [84, 0.5], [83, 1]],
            [[79, 1], [77, 0.5], [76, 0.5], [74, 2]],
            [[76, 0.5], [79, 0.5], [84, 1], [86, 1], [84, 1]],
            [[81, 1], [79, 0.5], [76, 0.5], [77, 2]],
            [[74, 0.5], [76, 0.5], [79, 1], [81, 1], [83, 1]],
            [[84, 2], [79, 1], [84, 1]],
        ];
        const chords: readonly (readonly number[])[] = [
            [48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 69], [41, 57, 60, 65],
            [48, 60, 64, 67], [41, 57, 60, 65], [43, 59, 62, 67], [48, 60, 64, 67],
        ];
        const musicAt = beginning + (withIntro ? 2.51 : 0);
        let end: OscillatorNode | undefined;
        for (let bar = 0; bar < melody.length; bar++) {
            const at = musicAt + bar * 4 * beat;
            let step = 0;
            melody[bar].forEach(([midi, length]) => {
                const hit = at + step * beat;
                const tail = 0.48 + length * beat * 0.65;
                end = note(midi, hit, tail, 0.142, "triangle");
                note(midi + 12, hit, 0.24 + length * 0.08, 0.035);
                step += length;
            });
            chords[bar].forEach((midi, s) => note(midi, at + s * beat, 1.05, s ? 0.044 : 0.105));
        }
        finishAfter(end);
    }

    return {
        get playing() {
            return !!soundtrack;
        },
        play,
        stop,
    };
}
