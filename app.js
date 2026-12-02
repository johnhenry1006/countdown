"use strict";
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, "0");
function split(s, days = false) {
    s = Math.max(0, Math.floor(s));
    return days
        ? [
              Math.floor(s / 86400),
              Math.floor(s / 3600) % 24,
              Math.floor(s / 60) % 60,
              s % 60,
          ]
        : [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60];
}
function digits(id, values, days = false) {
    const el = $(id),
        labels = days
            ? ["Ngày", "Giờ", "Phút", "Giây"]
            : ["Giờ", "Phút", "Giây"];
    if (!el.children.length) {
        values.forEach((v, i) => {
            if (i) {
                const sep = document.createElement("span");
                sep.className = "colon";
                sep.textContent = ":";
                sep.setAttribute("aria-hidden", "true");
                el.append(sep);
            }
            const cell = document.createElement("div");
            cell.className = "digit";
            const num = document.createElement("strong");
            const label = document.createElement("small");
            label.textContent = labels[i];
            cell.append(num, label);
            el.append(cell);
        });
    }
    el.querySelectorAll("strong").forEach(
        (n, i) => (n.textContent = pad(values[i])),
    );
}
function route() {
    let id = location.hash.slice(1);
    if (!["home", "clock", "timer", "event", "settings"].includes(id))
        id = "home";
    document.querySelectorAll(".page").forEach((p) => (p.hidden = p.id !== id));
    document.querySelectorAll("nav a").forEach((a) => {
        const yes = a.hash === "#" + id;
        a.classList.toggle("active", yes);
        if (yes) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
    });
    $("generalFeatures").hidden = ["clock", "settings"].includes(id);
}
window.addEventListener("hashchange", route);
route();
let audio,
    eventArmed = false,
    alarmEnabled = true,
    alarmVolume = 1;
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
function ring() {
    stopAlarm();
    if (
        !alarmEnabled ||
        !audio ||
        audio.state !== "running" ||
        alarmVolume === 0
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
            Math.max(0.0002, alarmVolume * 0.98),
            a + 0.015,
        );
        g.gain.setValueAtTime(Math.max(0.0002, alarmVolume * 0.98), a + 0.25);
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
        stopAlarm();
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
            if (!alarmEnabled) stopAlarm();
            syncSound();
            if (alarmEnabled) unlockAudio();
        }),
);
document.querySelectorAll(".sound-test").forEach(
    (b) =>
        (b.onclick = async () => {
            if (!alarmEnabled) {
                alarmEnabled = true;
                syncSound();
            }
            if (await unlockAudio()) ring();
            else b.textContent = "Không thể phát âm thanh";
        }),
);
syncSound();
const newYear = new Date(new Date().getFullYear() + 1, 0, 1);
let eventTarget = +newYear;
const localValue = (d) =>
    new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
$("eventDate").value = localValue(newYear);
$("eventForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const t = +new Date($("eventDate").value);
    if (!Number.isFinite(t) || t <= Date.now()) {
        $("eventStatus").textContent =
            "Vui lòng chọn thời điểm trong tương lai.";
        return;
    }
    eventTarget = t;
    eventArmed = true;
    unlockAudio();
    $("eventTitle").textContent = $("eventName").value.trim() || "Sự kiện";
    tick();
});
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
    tick();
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
            tick();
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
    tick();
};
$("pause").onclick = () => {
    if (!running) return;
    acc = elapsed();
    running = false;
    $("timerStatus").textContent = "Đã tạm dừng";
    controls();
    tick();
};
function tick() {
    const now = new Date(),
        zone = $("zone").value;
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: zone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
    }).formatToParts(now);
    digits(
        "clockDigits",
        ["hour", "minute", "second"].map((k) =>
            Number(parts.find((p) => p.type === k).value),
        ),
    );
    $("dateText").textContent = new Intl.DateTimeFormat("vi-VN", {
        timeZone: zone,
        dateStyle: "full",
    }).format(now);
    digits(
        "homeDigits",
        split(Math.ceil((+newYear - +now) / 1000), true),
        true,
    );
    digits(
        "eventDigits",
        split(Math.ceil((eventTarget - +now) / 1000), true),
        true,
    );
    if (eventArmed && eventTarget <= +now) {
        eventArmed = false;
        ring();
    }
    $("eventStatus").textContent = eventTarget <= +now ? "Sự kiện đã đến!" : "";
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
// Preferences persist locally; storage may be unavailable in private contexts.
function saveSettings() {
    try {
        localStorage.setItem(
            "countdown.settings",
            JSON.stringify({
                zone: $("zone").value,
                alarmEnabled,
                alarmVolume,
            }),
        );
    } catch {}
}
try {
    const s = JSON.parse(localStorage.getItem("countdown.settings") || "null");
    if (s) {
        if ([...$("zone").options].some((o) => o.value === s.zone))
            $("zone").value = s.zone;
        if (typeof s.alarmEnabled === "boolean") alarmEnabled = s.alarmEnabled;
        if (typeof s.alarmVolume === "number" && Number.isFinite(s.alarmVolume))
            alarmVolume = Math.max(0, Math.min(1, s.alarmVolume));
    }
} catch {}
syncSound();
syncVolume();
$("stopSound").onclick = stopAlarm;
$("settings").addEventListener("click", saveSettings);
$("settings").addEventListener("input", saveSettings);
$("zone").onchange = () => {
    saveSettings();
    tick();
};
controls();
tick();
setInterval(tick, 150);
