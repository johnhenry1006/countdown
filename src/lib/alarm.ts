export interface AlarmEngine {
    unlock: () => Promise<boolean>;
    stop: () => void;
    ring: (opts: { enabled: boolean; volume: number }) => void;
    context: () => AudioContext | undefined;
}

type AudioContextConstructor = typeof AudioContext;

function getAudioContextConstructor(): AudioContextConstructor | undefined {
    if (typeof window === "undefined") return undefined;
    return (
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext
    );
}

export function createAlarmEngine(): AlarmEngine {
    let audio: AudioContext | undefined;
    let activeAlarm: OscillatorNode[] = [];

    async function unlock(): Promise<boolean> {
        try {
            const Ctor = getAudioContextConstructor();
            if (!Ctor) throw new Error("unsupported");
            audio ||= new Ctor();
            await audio.resume();
            return audio.state === "running";
        } catch {
            return false;
        }
    }

    function stop(): void {
        for (const osc of activeAlarm) {
            try {
                osc.stop();
            } catch {
                // Ignore already stopped oscillators.
            }
        }
        activeAlarm = [];
    }

    function ring({ enabled, volume }: { enabled: boolean; volume: number }): void {
        stop();
        if (!enabled || !audio || audio.state !== "running" || volume === 0) {
            return;
        }
        const t = audio.currentTime + 0.02;
        for (let i = 0; i < 24; i++) {
            const osc = audio.createOscillator();
            const gain = audio.createGain();
            const startAt = t + i * (10 / 24);
            osc.type = "triangle";
            osc.frequency.value = i % 2 ? 1320 : 880;
            gain.gain.setValueAtTime(0.0001, startAt);
            gain.gain.exponentialRampToValueAtTime(
                Math.max(0.0002, volume * 0.98),
                startAt + 0.015,
            );
            gain.gain.setValueAtTime(Math.max(0.0002, volume * 0.98), startAt + 0.25);
            gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.36);
            osc.connect(gain);
            gain.connect(audio.destination);
            osc.start(startAt);
            osc.stop(i === 23 ? t + 10 : startAt + 0.4);
            activeAlarm.push(osc);
            osc.onended = () => {
                activeAlarm = activeAlarm.filter((node) => node !== osc);
            };
        }
    }

    return {
        unlock,
        stop,
        ring,
        context: () => audio,
    };
}
