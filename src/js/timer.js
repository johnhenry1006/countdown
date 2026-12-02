"use strict";
(function (app) {
    const {byId: $, renderDigits: digits, splitSeconds: split} = app;
    app.createTimer = ({stopAlarm, unlockAudio, ring, refresh}) => {
        let mode = "up",
            running = false,
            acc = 0,
            started = 0,
            total = 300,
            finished = false;
        const elapsed = () => acc + (running ? (Date.now() - started) / 1000 : 0);
        function readDuration() {
            const inputs = ["hours", "minutes", "seconds"].map($);
            if (inputs.some((i) => !i.validity.valid || i.value === "")) return null;
            return +inputs[0].value * 3600 + +inputs[1].value * 60 + +inputs[2].value;
        }
        function controls() {
            $("start").disabled = running;
            $("pause").disabled = !running;
            document
                .querySelectorAll(".duration input")
                .forEach((i) => (i.disabled = running || (acc > 0 && !finished)));
            $("up").setAttribute("aria-pressed", mode === "up");
            $("down").setAttribute("aria-pressed", mode === "down");
            $("duration").hidden = mode === "up";
        }
        function reset() {
            stopAlarm();
            running = false;
            acc = 0;
            finished = false;
            total = readDuration() ?? 0;
            $("timerStatus").textContent = "Sẵn sàng";
            controls();
            refresh();
        }
        $("up").onclick = () => {
            mode = "up";
            reset();
        };
        $("down").onclick = () => {
            mode = "down";
            reset();
        };
        $("reset").onclick = reset;
        document.querySelectorAll(".duration input").forEach((i) =>
            i.addEventListener("input", () => {
                if (!running && acc === 0) {
                    total = readDuration() ?? 0;
                    refresh();
                }
            }),
        );
        $("start").onclick = () => {
            if (running) return;
            if (finished) {
                acc = 0;
                finished = false;
            }
            if (mode === "down" && acc === 0) {
                const d = readDuration();
                if (!d) {
                    $("timerStatus").textContent = "Nhập thời lượng hợp lệ lớn hơn 0.";
                    return;
                }
                total = d;
            }
            unlockAudio();
            started = Date.now();
            running = true;
            $("timerStatus").textContent = "Đang chạy";
            controls();
            refresh();
        };
        $("pause").onclick = () => {
            if (!running) return;
            acc = elapsed();
            running = false;
            $("timerStatus").textContent = "Đã tạm dừng";
            controls();
            refresh();
        };

        function tick() {
            let s = elapsed();
            if (mode === "down") {
                s = Math.max(0, Math.ceil(total - s));
                if (running && s === 0) {
                    running = false;
                    acc = total;
                    finished = true;
                    ring();
                    $("timerStatus").textContent = "Hết giờ!";
                    controls();
                }
            }
            digits("timerDigits", split(s));
        }

        controls();
        return {tick};
    };
})(window.Countdown);
