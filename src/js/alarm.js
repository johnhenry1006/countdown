"use strict";
(function (app) {
    app.createAlarm = () => {
        let audio;
        async function unlockAudio() {
            try {
                const Audio = window.AudioContext || window.webkitAudioContext;
                if (!Audio) throw Error("unsupported");
                audio ||= new Audio();
                await audio.resume();
                return audio.state === "running";
            } catch {
                return false;
            }
        }
        let activeAlarm = [];
        function stopAlarm() {
            for (const o of activeAlarm) {
                try {
                    o.stop();
                } catch {}
            }
            activeAlarm = [];
        }
        function ring({enabled, volume}) {
            stopAlarm();
            if (
                !enabled ||
                !audio ||
                audio.state !== "running" ||
                volume === 0
            )
                return;
            const t = audio.currentTime + 0.02;
            for (let i = 0; i < 24; i++) {
                const o = audio.createOscillator(),
                    g = audio.createGain(),
                    a = t + i * (10 / 24);
                o.type = "triangle";
                o.frequency.value = i % 2 ? 1320 : 880;
                g.gain.setValueAtTime(0.0001, a);
                g.gain.exponentialRampToValueAtTime(
                    Math.max(0.0002, volume * 0.98),
                    a + 0.015,
                );
                g.gain.setValueAtTime(Math.max(0.0002, volume * 0.98), a + 0.25);
                g.gain.exponentialRampToValueAtTime(0.0001, a + 0.36);
                o.connect(g);
                g.connect(audio.destination);
                o.start(a);
                o.stop(i === 23 ? t + 10 : a + 0.4);
                activeAlarm.push(o);
                o.onended = () => {
                    activeAlarm = activeAlarm.filter((n) => n !== o);
                };
            }
        }
        return {unlock: unlockAudio, stop: stopAlarm, ring, context: () => audio};
    };
})(window.Countdown);
