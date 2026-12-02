"use strict";
(function (app) {
    app.createSoundtrack = ({context, volume, onChange}) => {
        let soundtrack;

        function stopSound() {
            const audio = context();
            if (soundtrack) {
                const session = soundtrack;
                soundtrack = null;
                session.bus.gain.cancelScheduledValues(audio.currentTime);
                session.bus.gain.setTargetAtTime(0, audio.currentTime, .012);
                for (const source of session.sources) source.stop(audio.currentTime + .065);
                setTimeout(() => session.bus.disconnect(), 80);
            }
            onChange();
        }
        function playSound(theme, withIntro = false) {
            const audio = context();
            const bus = audio.createGain();
            bus.gain.value = .43 * volume();
            bus.connect(audio.destination);
            const session = soundtrack = {bus, sources: new Set()};
            onChange();
            const beginning = audio.currentTime + .045;
            const beat = .43;
            function play(source, at, duration) {
                session.sources.add(source);
                source.addEventListener("ended", () => session.sources.delete(source), {once: true});
                source.start(at);
                source.stop(at + duration);
                return source;
            }
            if (withIntro) {
                const boom = audio.createBuffer(1, Math.round(audio.sampleRate * .52), audio.sampleRate);
                const samples = boom.getChannelData(0);
                let soft = 0;
                for (let i = 0; i < samples.length; i++) {
                    const t = i / audio.sampleRate, noise = Math.random() * 2 - 1;
                    soft = .89 * soft + .11 * noise;
                    samples[i] = (soft * 1.36 + noise * .21) * Math.min(1, t * 250) * Math.exp(-9 * t);
                }
                [1.02, 1.28, 1.61, 1.94].forEach((offset, i) => {
                    const burst = audio.createBufferSource(), level = audio.createGain();
                    burst.buffer = boom;
                    burst.playbackRate.value = .84 + i * .12;
                    level.gain.value = i % 2 ? .31 : .43;
                    burst.connect(level).connect(bus);
                    play(burst, beginning + offset, .7);
                });
            }
            function note(midi, at, length, strength, type = "sine") {
                const oscillator = audio.createOscillator(), envelope = audio.createGain();
                oscillator.type = type;
                oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
                envelope.gain.setValueAtTime(.0001, at);
                envelope.gain.exponentialRampToValueAtTime(strength, at + .024);
                envelope.gain.exponentialRampToValueAtTime(.0001, at + length);
                oscillator.connect(envelope).connect(bus);
                return play(oscillator, at, length + .03);
            }
            function finishAfter(finalNote) {
                finalNote.addEventListener("ended", () => {
                    // Let the final accompaniment decay before releasing the bus.
                    setTimeout(() => { if (soundtrack === session) stopSound(); }, 220);
                }, {once: true});
            }
            if (theme === "birthday") {
                const birthdayNotes = [
                    [67,.5],[67,.5],[69,1],[67,1],[72,1],[71,2],
                    [67,.5],[67,.5],[69,1],[67,1],[74,1],[72,2],
                    [67,.5],[67,.5],[79,1],[76,1],[72,1],[71,1],[69,1],
                    [77,.5],[77,.5],[76,1],[72,1],[74,1],[72,2.5],
                ];
                const pulse = .51, birthdayAt = beginning + .46;
                const harmony = [[48,60,64],[43,59,62],[43,59,62],[48,60,64],
                    [48,60,67],[41,57,65],[48,60,64],[43,59,62]];
                harmony.forEach(([bass,third,fifth], bar) => {
                    const at = birthdayAt + (1 + bar * 3) * pulse;
                    note(bass, at, 1.24, .09);
                    note(third, at + pulse, .73, .037);
                    note(fifth, at + 2 * pulse, .7, .037);
                });
                note(48, birthdayAt + 22 * pulse, 1.35, .086);
                let step = 0, finalNote;
                for (const [midi, length] of birthdayNotes) {
                    const at = birthdayAt + step * pulse;
                    finalNote = note(midi, at, .20 + length * pulse * .82, .13, "triangle");
                    note(midi + 12, at, .18, .025);
                    step += length;
                }
                finishAfter(finalNote);
                return;
            }
            const melody = [
                [[72,1],[76,.5],[79,.5],[81,1],[79,1]], [[76,1],[74,.5],[72,.5],[74,2]],
                [[72,1],[76,1],[81,.5],[84,.5],[83,1]], [[79,1],[77,.5],[76,.5],[74,2]],
                [[76,.5],[79,.5],[84,1],[86,1],[84,1]], [[81,1],[79,.5],[76,.5],[77,2]],
                [[74,.5],[76,.5],[79,1],[81,1],[83,1]], [[84,2],[79,1],[84,1]],
            ];
            const chords = [[48,60,64,67],[43,59,62,67],[45,60,64,69],[41,57,60,65],
                [48,60,64,67],[41,57,60,65],[43,59,62,67],[48,60,64,67]];
            const musicAt = beginning + (withIntro ? 2.51 : 0);
            let end;
            for (let bar = 0; bar < melody.length; bar++) {
                const at = musicAt + bar * 4 * beat;
                let step = 0;
                melody[bar].forEach(([midi, length]) => {
                    const hit = at + step * beat, tail = .48 + length * beat * .65;
                    end = note(midi, hit, tail, .142, "triangle");
                    note(midi + 12, hit, .24 + length * .08, .035);
                    step += length;
                });
                chords[bar].forEach((midi, step) => note(midi, at + step * beat, 1.05, step ? .044 : .105));
            }
            finishAfter(end);
        }

        return {get playing() { return !!soundtrack; }, play: playSound, stop: stopSound};
    };
})(window.Countdown);
