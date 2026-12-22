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

interface TrackDefinition {
    beat: number;
    beatsPerBar: number;
    wave: OscillatorType;
    shimmer: number;
    melody: readonly (readonly [number, number][])[];
    chords: readonly (readonly number[])[];
}

const TRACKS: Partial<Record<CelebrationThemeId, TrackDefinition>> = {
    newyear: {
        beat: 0.43,
        beatsPerBar: 4,
        wave: "triangle",
        shimmer: 0.035,
        melody: [
            [[72, 1], [76, 0.5], [79, 0.5], [81, 1], [79, 1]],
            [[76, 1], [74, 0.5], [72, 0.5], [74, 2]],
            [[72, 1], [76, 1], [81, 0.5], [84, 0.5], [83, 1]],
            [[79, 1], [77, 0.5], [76, 0.5], [74, 2]],
            [[76, 0.5], [79, 0.5], [84, 1], [86, 1], [84, 1]],
            [[81, 1], [79, 0.5], [76, 0.5], [77, 2]],
            [[74, 0.5], [76, 0.5], [79, 1], [81, 1], [83, 1]],
            [[84, 2], [79, 1], [84, 1]],
        ],
        chords: [
            [48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 69], [41, 57, 60, 65],
            [48, 60, 64, 67], [41, 57, 60, 65], [43, 59, 62, 67], [48, 60, 64, 67],
        ],
    },
    tet: {
        // Pentatonic joyful spring melody (C D E G A)
        beat: 0.39,
        beatsPerBar: 4,
        wave: "triangle",
        shimmer: 0.04,
        melody: [
            [[72, 0.5], [74, 0.5], [76, 1], [79, 1], [81, 1]],
            [[84, 1.5], [81, 0.5], [79, 2]],
            [[76, 0.5], [79, 0.5], [81, 1], [79, 1], [76, 1]],
            [[74, 1.5], [72, 0.5], [74, 2]],
            [[79, 0.5], [81, 0.5], [84, 1], [86, 1], [84, 1]],
            [[81, 1], [79, 1], [76, 2]],
            [[74, 0.5], [76, 0.5], [79, 1], [81, 1], [79, 1]],
            [[84, 2.5], [79, 0.5], [84, 1]],
        ],
        chords: [
            [48, 60, 67, 72], [45, 57, 64, 69], [48, 60, 64, 67], [43, 55, 62, 67],
            [48, 60, 67, 72], [45, 57, 64, 69], [43, 55, 62, 67], [48, 60, 64, 72],
        ],
    },
    hungkings: {
        // Solemn, resonant Vietnamese pentatonic (D minor / F major pentatonic)
        beat: 0.58,
        beatsPerBar: 4,
        wave: "sine",
        shimmer: 0.02,
        melody: [
            [[62, 1.5], [65, 0.5], [69, 2]],
            [[72, 1], [69, 1], [67, 2]],
            [[65, 1.5], [67, 0.5], [69, 1], [74, 1]],
            [[72, 2], [69, 2]],
            [[74, 1.5], [72, 0.5], [69, 1], [65, 1]],
            [[67, 1.5], [65, 0.5], [62, 2]],
        ],
        chords: [
            [38, 50, 57], [41, 53, 60], [43, 55, 62], [45, 57, 64], [38, 50, 57], [38, 50, 57],
        ],
    },
    reunification: {
        // Triumphant heroic march in G major
        beat: 0.37,
        beatsPerBar: 4,
        wave: "triangle",
        shimmer: 0.036,
        melody: [
            [[67, 1], [71, 0.5], [74, 0.5], [79, 1.5], [76, 0.5]],
            [[74, 1], [71, 1], [74, 2]],
            [[76, 1], [79, 0.5], [81, 0.5], [83, 1.5], [81, 0.5]],
            [[79, 1], [76, 1], [74, 2]],
            [[79, 1], [81, 0.5], [83, 0.5], [86, 2]],
            [[83, 1], [81, 1], [79, 2]],
        ],
        chords: [
            [43, 55, 59, 62], [43, 55, 59, 62], [48, 60, 64, 67], [50, 62, 66, 69],
            [43, 55, 59, 62], [43, 55, 59, 67],
        ],
    },
    laborday: {
        // Bright, upbeat celebratory motif in F major
        beat: 0.36,
        beatsPerBar: 4,
        wave: "triangle",
        shimmer: 0.032,
        melody: [
            [[65, 0.5], [69, 0.5], [72, 1], [77, 1], [76, 1]],
            [[74, 1], [72, 0.5], [69, 0.5], [72, 2]],
            [[70, 0.5], [74, 0.5], [77, 1], [79, 1], [77, 1]],
            [[76, 1], [74, 1], [72, 2]],
            [[72, 0.5], [74, 0.5], [77, 1], [81, 1], [79, 1]],
            [[77, 2], [72, 1], [77, 1]],
        ],
        chords: [
            [41, 53, 57, 60], [41, 53, 57, 60], [46, 58, 62, 65], [48, 60, 64, 67],
            [46, 58, 62, 65], [41, 53, 57, 65],
        ],
    },
    nationalday: {
        // Grand, proud anthem-style fanfare in C major
        beat: 0.42,
        beatsPerBar: 4,
        wave: "triangle",
        shimmer: 0.04,
        melody: [
            [[67, 1], [72, 1.5], [74, 0.5], [76, 1]],
            [[79, 2], [76, 1], [79, 1]],
            [[81, 1.5], [79, 0.5], [76, 1], [74, 1]],
            [[72, 2], [67, 2]],
            [[76, 1], [79, 1], [84, 1.5], [83, 0.5]],
            [[81, 1], [79, 1], [84, 2]],
        ],
        chords: [
            [48, 60, 64, 67], [48, 60, 64, 67], [41, 57, 60, 65], [43, 55, 59, 62],
            [45, 57, 60, 64], [48, 60, 64, 72],
        ],
    },
    womensday: {
        // Gentle warm waltz in F major (3/4 feel)
        beat: 0.46,
        beatsPerBar: 3,
        wave: "sine",
        shimmer: 0.025,
        melody: [
            [[72, 1], [77, 1], [76, 1]],
            [[74, 2], [72, 1]],
            [[69, 1], [72, 1], [74, 1]],
            [[72, 3]],
            [[74, 1], [77, 1], [81, 1]],
            [[79, 2], [76, 1]],
            [[74, 1], [76, 1], [79, 1]],
            [[77, 3]],
        ],
        chords: [
            [41, 57, 60], [46, 58, 62], [45, 57, 60], [41, 57, 60],
            [46, 58, 62], [48, 60, 64], [48, 58, 64], [41, 57, 65],
        ],
    },
    childrensday: {
        // Playful bright xylophone-like melody
        beat: 0.34,
        beatsPerBar: 4,
        wave: "triangle",
        shimmer: 0.045,
        melody: [
            [[72, 0.5], [76, 0.5], [79, 0.5], [84, 0.5], [81, 1], [79, 1]],
            [[77, 0.5], [76, 0.5], [74, 1], [72, 2]],
            [[74, 0.5], [77, 0.5], [81, 0.5], [79, 0.5], [76, 1], [79, 1]],
            [[84, 1], [83, 0.5], [81, 0.5], [79, 2]],
            [[84, 0.5], [81, 0.5], [79, 0.5], [76, 0.5], [77, 1], [79, 1]],
            [[84, 2], [79, 1], [84, 1]],
        ],
        chords: [
            [48, 64, 67], [43, 59, 62], [41, 57, 60], [48, 64, 67], [41, 57, 65], [48, 64, 72],
        ],
    },
    midautumn: {
        // Playful pentatonic lantern procession rhythm
        beat: 0.37,
        beatsPerBar: 4,
        wave: "triangle",
        shimmer: 0.036,
        melody: [
            [[79, 0.5], [79, 0.5], [81, 1], [79, 0.5], [76, 0.5], [74, 1]],
            [[72, 0.5], [74, 0.5], [76, 1], [79, 2]],
            [[81, 0.5], [84, 0.5], [81, 1], [79, 0.5], [76, 0.5], [74, 1]],
            [[76, 1], [74, 1], [72, 2]],
            [[79, 0.5], [81, 0.5], [84, 1], [81, 1], [79, 1]],
            [[76, 0.5], [79, 0.5], [84, 1], [84, 2]],
        ],
        chords: [
            [48, 60, 67], [45, 57, 64], [43, 55, 62], [48, 60, 64], [45, 57, 64], [48, 60, 67],
        ],
    },
    vnwomensday: {
        // Graceful lyrical lotus ballad in G major
        beat: 0.48,
        beatsPerBar: 4,
        wave: "sine",
        shimmer: 0.026,
        melody: [
            [[74, 1], [76, 1], [79, 1.5], [76, 0.5]],
            [[74, 1], [71, 1], [67, 2]],
            [[69, 1], [71, 1], [74, 1], [76, 1]],
            [[74, 4]],
            [[79, 1], [81, 1], [83, 1.5], [79, 0.5]],
            [[76, 1], [74, 1], [79, 2]],
        ],
        chords: [
            [43, 59, 62], [40, 55, 59], [45, 57, 60], [50, 62, 66], [48, 60, 64], [43, 59, 67],
        ],
    },
    teachersday: {
        // Warm, grateful ballad in C major
        beat: 0.5,
        beatsPerBar: 4,
        wave: "sine",
        shimmer: 0.024,
        melody: [
            [[64, 1], [67, 1], [72, 1.5], [71, 0.5]],
            [[69, 1.5], [67, 0.5], [64, 2]],
            [[65, 1], [69, 1], [72, 1], [74, 1]],
            [[71, 2], [67, 2]],
            [[72, 1], [76, 1], [79, 1.5], [76, 0.5]],
            [[74, 1], [71, 1], [72, 2]],
        ],
        chords: [
            [48, 60, 64], [45, 57, 60], [41, 57, 60], [43, 59, 62], [48, 60, 67], [48, 60, 64],
        ],
    },
    christmas: {
        // Classic Jingle Bells cheerful chorus in C major
        beat: 0.35,
        beatsPerBar: 4,
        wave: "triangle",
        shimmer: 0.042,
        melody: [
            [[76, 1], [76, 1], [76, 2]],
            [[76, 1], [76, 1], [76, 2]],
            [[76, 1], [79, 1], [72, 1.5], [74, 0.5]],
            [[76, 4]],
            [[77, 1], [77, 1], [77, 1.5], [77, 0.5]],
            [[77, 1], [76, 1], [76, 1], [76, 1]],
            [[79, 1], [79, 1], [77, 1], [74, 1]],
            [[72, 4]],
        ],
        chords: [
            [48, 60, 64, 67], [48, 60, 64, 67], [48, 60, 64, 67], [48, 60, 64, 67],
            [41, 57, 60, 65], [48, 60, 64, 67], [43, 59, 62, 67], [48, 60, 64, 72],
        ],
    },
};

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
        if (theme === "anniversary") return;
        const audioCtx = context();
        if (!audioCtx) return;
        if (theme !== "birthday" && !TRACKS[theme]) return;

        const audio: AudioContext = audioCtx;
        const bus = audio.createGain();
        bus.gain.value = 0.43 * volume();
        bus.connect(audio.destination);
        const session: SoundtrackSession = { bus, sources: new Set() };
        soundtrack = session;
        onChange();

        const beginning = audio.currentTime + 0.045;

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

        const track = TRACKS[theme];
        if (!track) return;

        const musicAt = beginning + (withIntro ? 2.51 : 0);
        let end: OscillatorNode | undefined;
        for (let bar = 0; bar < track.melody.length; bar++) {
            const at = musicAt + bar * track.beatsPerBar * track.beat;
            let step = 0;
            track.melody[bar].forEach(([midi, length]) => {
                const hit = at + step * track.beat;
                const tail = 0.42 + length * track.beat * 0.68;
                end = note(midi, hit, tail, 0.14, track.wave);
                note(midi + 12, hit, 0.22 + length * 0.08, track.shimmer);
                step += length;
            });
            const chord = track.chords[bar];
            if (chord) {
                chord.forEach((midi, s) =>
                    note(midi, at + s * track.beat, 1.05, s ? 0.044 : 0.105),
                );
            }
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
