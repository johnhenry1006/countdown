"use strict";
(function (app) {
    const $ = app.byId;
    app.createSettings = () => {
        let alarmEnabled = true, alarmVolume = 1, celebrationAudioEnabled = true;
        // Storage can be unavailable in private contexts.
        try {
            const s = JSON.parse(localStorage.getItem("countdown.settings") || "null");
            if (s) {
                if ([...$("zone").options].some((o) => o.value === s.zone))
                    $("zone").value = s.zone;
                if (typeof s.alarmEnabled === "boolean") alarmEnabled = s.alarmEnabled;
                if (typeof s.alarmVolume === "number" && Number.isFinite(s.alarmVolume))
                    alarmVolume = Math.max(0, Math.min(1, s.alarmVolume));
                if (typeof s.celebrationAudioEnabled === "boolean") celebrationAudioEnabled = s.celebrationAudioEnabled;
            }
        } catch {}
        function saveSettings() {
            try {
                localStorage.setItem(
                    "countdown.settings",
                    JSON.stringify({
                        zone: $("zone").value,
                        alarmEnabled,
                        alarmVolume,
                        celebrationAudioEnabled,
                    }),
                );
            } catch {}
        }

        function bind({alarm, celebration, ring, refresh}) {
            function syncVolume() {
                document.querySelectorAll(".alarm-volume").forEach((el) => {
                    el.value = Math.round(alarmVolume * 100);
                    el.closest("label").querySelector("output").textContent =
                        el.value + "%";
                });
            }
            document.querySelectorAll(".alarm-volume").forEach((el) =>
                el.addEventListener("input", () => {
                    alarmVolume = Number(el.value) / 100;
                    alarm.stop();
                    celebration.stopSound();
                    syncVolume();
                }),
            );
            syncVolume();
            function syncSound() {
                document.querySelectorAll(".sound-toggle").forEach((b) => {
                    b.setAttribute("aria-pressed", String(alarmEnabled));
                    b.textContent = alarmEnabled ? "♪ Âm thanh: Bật" : "♪ Âm thanh: Tắt";
                });
            }
            document.querySelectorAll(".sound-toggle").forEach(
                (b) =>
                    (b.onclick = () => {
                        alarmEnabled = !alarmEnabled;
                        if (!alarmEnabled) {
                            alarm.stop();
                            celebration.stopSound();
                        }
                        syncSound();
                        if (alarmEnabled) alarm.unlock();
                    }),
            );
            document.querySelectorAll(".sound-test").forEach(
                (b) =>
                    (b.onclick = async () => {
                        if (!alarmEnabled) {
                            alarmEnabled = true;
                            syncSound();
                        }
                        if (await alarm.unlock()) ring();
                        else b.textContent = "Không thể phát âm thanh";
                    }),
            );
            syncSound();
            function syncCelebrationSettings() {
                const sound = $("settingsCelebrationSound");
                sound.setAttribute("aria-pressed", String(celebrationAudioEnabled));
                sound.textContent = "Âm thanh: " + (celebrationAudioEnabled ? "Bật" : "Tắt");
            }
            $("settingsCelebrationSound").onclick = () => {
                celebrationAudioEnabled = !celebrationAudioEnabled;
                if (!celebrationAudioEnabled) celebration.stopSound();
                else if (alarmEnabled && alarmVolume > 0) alarm.unlock();
                syncCelebrationSettings();
            };
            syncCelebrationSettings();
            $("stopSound").onclick = () => {
                alarm.stop();
                celebration.stopSound();
            };
            $("settings").addEventListener("click", saveSettings);
            $("settings").addEventListener("input", saveSettings);
            $("zone").onchange = () => {
                saveSettings();
                refresh();
            };
        }

        return {
            bind,
            get alarmEnabled() { return alarmEnabled; },
            get alarmVolume() { return alarmVolume; },
            get celebrationAudioEnabled() { return celebrationAudioEnabled; },
            get zone() { return $("zone").value; },
        };
    };
})(window.Countdown);
