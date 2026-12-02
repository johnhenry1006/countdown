'use strict';
window.Countdown.celebration = (() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const DIALOG = `<dialog id="celebration" aria-labelledby="greeting">
        <canvas id="particles" aria-hidden="true"></canvas>
        <div class="stage">
            <div class="message">
                <div class="eyebrow" id="occasion"></div>
                <div id="emblem" aria-hidden="true"></div>
                <h2 id="greeting"></h2>
                <p id="wish"></p>
                <button
                    class="action return"
                    id="return"
                    type="button"
                    autofocus
                >
                    ← Quay lại đồng hồ
                </button>
                <div class="sound-and-effects" id="sound-and-effects" hidden>
                    <button class="action" id="toggle-fireworks" type="button" aria-pressed="true">Pháo hoa · Bật</button>
                    <button class="action" id="toggle-sound" type="button" aria-pressed="false">Âm thanh · Tắt</button>
                </div>
            </div>
        </div>
    </dialog>`;
    const themes = {
        newyear: {
            label: "Năm mới",
            title: "Chúc mừng năm mới!",
            wish: "Một năm mới, thêm thật nhiều khoảnh khắc đáng nhớ.",
            emblem: `<div class="mark"></div>`,
            palettes: [
                ["#ff7d36", "#ffc453", "#ff5d3f"],
                ["#2ecbff", "#57e1ff", "#ffad43"],
                ["#dcf351", "#a0e837", "#30d4ff"],
                ["#2edaff", "#ff4eaf", "#7f98ff"],
                ["#ffe98a", "#ffaa4e", "#ff7770"],
            ],
        },
        birthday: {
            label: "Sinh nhật",
            title: "Chúc mừng sinh nhật",
            emblem: `<div class="birthday-cake"><img src="assets/images/birthday-cake.webp" width="596" height="690" alt=""><span class="candle-flame"></span></div>`,
            colors: ["#ff89b9", "#fff0bb", "#ad95ff", "#ff7596"],
        },
        anniversary: {
            label: "Ngày kỷ niệm",
            title: "Mừng ngày kỷ niệm",
            wish: "Thêm một dấu mốc đẹp để nhớ về.",
            emblem: `<img class="anniversary-ribbons" src="assets/images/anniversary-ribbons.webp" width="800" height="279" alt="">`,
            colors: ["#ff87aa", "#ffc0ab", "#ed79bb"],
        },
    };

    function create({
        audioInterface, audioAllowed = () => true,
        volume = () => 1, showControls = true, onClose,
    } = {}) {
        const template = document.createElement("template");
        template.innerHTML = DIALOG;
        const dialog = template.content.firstElementChild;
        document.body.append(dialog);
        const $ = id => dialog.querySelector("#" + id);
        const canvas = $("particles");
        const graphics = window.Countdown.createParticles(canvas, () => dialog.open && !motion.matches);
        const fireworksToggle = $("toggle-fireworks");
        const soundToggle = $("toggle-sound");
        let audio, previousFocus, sessionId = 0;
        const soundtrack = window.Countdown.createSoundtrack({context: () => audio, volume, onChange: updateSoundButton});
        let fireworksWanted = true;
        const soundWanted = {newyear: true, birthday: true};
        $("return").onclick = () => dialog.close();
        dialog.addEventListener("close", () => {
            if (dialog.open) return;
            cancelEffects();
            onClose?.();
            if (previousFocus?.isConnected && previousFocus !== document.body) previousFocus.focus();
        });
        function cancelEffects() {
            ++sessionId;
            graphics.stop();
            stopSound();
        }

        motion.addEventListener("change", () => {
            if (dialog.dataset.theme === "newyear" && dialog.open) {
                syncFireworks();
            } else if (motion.matches) graphics.stop();
        });
        fireworksToggle.addEventListener("click", () => {
            fireworksWanted = !fireworksWanted;
            syncFireworks();
        });
        soundToggle.addEventListener("click", async () => {
            const theme = dialog.dataset.theme;
            if (soundtrack.playing) {
                soundWanted[theme] = false;
                stopSound();
                return;
            }
            soundWanted[theme] = true;
            const token = sessionId;
            if (audioAllowed() && await unlockSound() && token === sessionId && dialog.open && dialog.dataset.theme === theme && !soundtrack.playing) {
                soundtrack.play(theme);
            }
        });
        function syncFireworks() {
            const active = fireworksWanted && !motion.matches && graphics.available;
            fireworksToggle.disabled = motion.matches || !graphics.available;
            fireworksToggle.setAttribute("aria-pressed", active);
            fireworksToggle.textContent = motion.matches ? "Pháo hoa · Giảm chuyển động"
                : active ? "Pháo hoa · Bật" : "Pháo hoa · Tắt";
            graphics.stop();
            if (active) graphics.startFireworks(themes.newyear.palettes);
        }
        function open(chosen, {trigger = document.activeElement, year, displayName = ""} = {}) {
            if (!Object.hasOwn(themes, chosen)) return false;
            if (dialog.open) {
                cancelEffects();
            }
            if (!dialog.contains(trigger)) previousFocus = trigger;
            const theme = themes[chosen];
            dialog.dataset.theme = chosen;
            $("occasion").textContent = theme.label;
            $("occasion").hidden = chosen === "birthday";
            $("emblem").innerHTML = theme.emblem;
            if (chosen === "newyear") {
                $("emblem").firstElementChild.textContent = year ?? new Date().getFullYear() + 1;
            }
            $("greeting").textContent = chosen === "anniversary" && displayName ? displayName : theme.title;
            $("wish").textContent = theme.wish ?? "";
            $("wish").hidden = !theme.wish;
            const hasSound = Object.hasOwn(soundWanted, chosen);
            $("sound-and-effects").hidden = !showControls || !hasSound;
            fireworksToggle.hidden = chosen !== "newyear";
            if (!dialog.open) dialog.showModal();
            else $("return").focus();
            if (chosen === "newyear") syncFireworks();
            else if (!motion.matches && graphics.available) graphics.startHighlights(chosen, theme.colors);
            if (hasSound) {
                updateSoundButton();
                const token = ++sessionId;
                if (soundWanted[chosen] && audioAllowed()) {
                    unlockSound().then(ready => {
                        if (ready && token === sessionId && dialog.open && soundWanted[chosen] && audioAllowed() && !soundtrack.playing) {
                            soundtrack.play(chosen, chosen === "newyear");
                        }
                    });
                }
            }
            return true;
        }
        async function unlockSound() {
            try {
                if (audioInterface) {
                    if (!await audioInterface.unlock()) return false;
                    audio = audioInterface.context();
                } else {
                    const Audio = window.AudioContext || window.webkitAudioContext;
                    if (!Audio) return false;
                    audio ??= new Audio();
                    if (audio.state !== "running") await audio.resume();
                }
                return audio?.state === "running";
            } catch {
                return false;
            }
        }
        function updateSoundButton() {
            soundToggle.disabled = !audioAllowed();
            soundToggle.setAttribute("aria-pressed", soundtrack.playing);
            soundToggle.textContent = soundToggle.disabled ? "Âm thanh · Tắt trong Cài đặt" : soundtrack.playing ? "Âm thanh · Bật" : "Âm thanh · Tắt";
        }
        function stopSound() {
            soundtrack.stop();
        }
        return {open, unlock: unlockSound, stopSound, isOpen: () => dialog.open};
    }

    function bindInteractions({panels, buttons}) {
        for (const panel of document.querySelectorAll(panels)) {
            panel.addEventListener("pointermove", event => {
                if (event.pointerType !== "mouse" || motion.matches) return;
                const box = panel.getBoundingClientRect();
                panel.style.setProperty("--x", event.clientX - box.left + "px");
                panel.style.setProperty("--y", event.clientY - box.top + "px");
                panel.style.setProperty("--glow", "1");
            });
            panel.addEventListener("pointerleave", () => panel.style.setProperty("--glow", "0"));
        }
        document.addEventListener("click", event => {
            const button = event.target.closest(buttons);
            if (!button || motion.matches || button.disabled) return;
            button.classList.add("fx-click");
            const box = button.getBoundingClientRect(), ripple = document.createElement("span");
            ripple.className = "fx-ripple";
            ripple.style.left = (event.detail ? event.clientX - box.left : box.width / 2) + "px";
            ripple.style.top = (event.detail ? event.clientY - box.top : box.height / 2) + "px";
            ripple.addEventListener("animationend", () => ripple.remove(), {once: true});
            button.append(ripple);
            setTimeout(() => ripple.remove(), 520);
        }, true);
    }

    return {create, bindInteractions, reducedMotion: () => motion.matches};
})();
