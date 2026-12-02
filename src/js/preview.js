"use strict";
(function (app) {
    const $ = id => document.getElementById(id);
    const clock = $("clock"), start = $("start"), now = $("now");
    const scenarios = {newyear: "Năm mới", birthday: "Sinh nhật", anniversary: "Ngày kỷ niệm"};
    let selected = "newyear", timeout, pendingEnd;
    const celebration = app.celebration.create({onClose: reset});
    app.celebration.bindInteractions({panels: "#clock", buttons: ".action"});
    function setSecond(value) {
        clock.dataset.second = value;
        $("seconds").textContent = String(value).padStart(2, "0");
    }
    function reset() {
        clearTimeout(timeout);
        clearTimeout(pendingEnd);
        clock.classList.remove("ticking");
        start.disabled = false;
        setSecond(3);
        $("status").textContent = "";
    }
    function show(trigger) {
        clearTimeout(timeout);
        clearTimeout(pendingEnd);
        celebration.open(selected, {trigger});
    }
    $("presets").addEventListener("click", event => {
        const button = event.target.closest("button[data-theme]");
        if (!button) return;
        reset();
        selected = button.dataset.theme;
        $("scenario").textContent = scenarios[selected];
        for (const option of $("presets").querySelectorAll("button")) {
            option.setAttribute("aria-pressed", String(option === button));
        }
    });
    start.addEventListener("click", () => {
        if (selected !== "anniversary") celebration.unlock();
        const end = performance.now() + 3000;
        start.disabled = true;
        clock.classList.add("ticking");
        $("status").textContent = "Bắt đầu đếm ngược 3 giây.";
        function update() {
            const left = Math.max(0, end - performance.now());
            setSecond(Math.ceil(left / 1000));
            if (left > 0) timeout = setTimeout(update, Math.min(left + 8, 65));
            else pendingEnd = setTimeout(() => show(start), app.celebration.reducedMotion() ? 0 : 320);
        }
        update();
    });
    now.addEventListener("click", () => {
        if (selected !== "anniversary") celebration.unlock();
        show(now);
    });
})(window.Countdown);
