"use strict";
(function (app) {
    const {byId: $, renderDigits: digits, splitSeconds: split} = app;
    app.createEventCountdown = ({settings, stopAlarm, ring, unlockAudio, celebration, refresh}) => {
        const newYear = new Date(new Date().getFullYear() + 1, 0, 1);
        const occasionLabels = {
            newyear: "Năm mới", birthday: "Sinh nhật", anniversary: "Ngày kỷ niệm", generic: "Sự kiện",
        };
        let eventArmed = false;
        let appliedEvent = {target: +newYear, type: "newyear", displayName: ""},
            draftType = "newyear",
            builtInNewYearReached = false,
            pendingCelebration;
        const eventPanel = $("eventDigits").closest(".panel");
        const homePanel = $("homeDigits").closest(".panel");
        const localValue = (d) =>
            new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        $("eventDate").value = localValue(newYear);
        $("eventSetupLink").addEventListener("click", (e) => {
            if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            $("eventSetup").open = true;
        });
        $("eventDate").addEventListener("input", () => {
            $("eventFormError").hidden = true;
        });
        function syncEventForm() {
            const type = $("eventType").value;
            if ($("eventName").value === occasionLabels[draftType]) {
                $("eventName").value = occasionLabels[type];
            }
            draftType = type;
            $("eventDisplayNameField").hidden = type !== "anniversary";
            $("eventPreview").hidden = type === "generic";
        }
        $("eventType").addEventListener("change", syncEventForm);
        syncEventForm();
        function readEventDraft() {
            const type = $("eventType").value;
            return {
                target: +new Date($("eventDate").value),
                type,
                displayName: type === "anniversary" ? $("eventDisplayName").value.trim() : "",
            };
        }
        function showCelebration(event, trigger, preview = false) {
            if (!preview) stopAlarm();
            const year = Number.isFinite(event.target) ? new Date(event.target).getFullYear() : undefined;
            celebration.open(event.type, {trigger, year, displayName: event.displayName});
        }
        $("eventPreview").onclick = () => {
            const event = readEventDraft();
            if (event.type === "generic") return;
            if (settings.alarmEnabled && settings.alarmVolume > 0) celebration.unlock();
            showCelebration(event, $("eventPreview"), true);
        };
        $("eventForm").addEventListener("submit", (e) => {
            e.preventDefault();
            const event = readEventDraft();
            if (!Number.isFinite(event.target) || event.target <= Date.now()) {
                $("eventFormError").textContent =
                    "Vui lòng chọn thời điểm trong tương lai.";
                $("eventFormError").hidden = false;
                return;
            }
            clearTimeout(pendingCelebration);
            appliedEvent = event;
            eventArmed = true;
            unlockAudio();
            $("eventTitle").textContent = $("eventName").value.trim() || "Sự kiện";
            $("eventStatus").textContent = "";
            $("eventFormError").hidden = true;
            if ($("eventForm").contains(document.activeElement)) $("eventSetupToggle").focus();
            $("eventSetup").open = false;
            refresh();
        });
        function markEnding(panel, seconds, enabled) {
            const ending = enabled && seconds >= 0 && seconds <= 3;
            panel.classList.toggle("is-ending", ending);
            if (ending && panel.dataset.second !== String(seconds)) panel.dataset.second = seconds;
        }
        function atZero(event, trigger) {
            clearTimeout(pendingCelebration);
            pendingCelebration = setTimeout(
                () => showCelebration(event, trigger),
                app.celebration.reducedMotion() ? 0 : 320,
            );
        }

        function tick(now) {
            const homeSeconds = Math.ceil((+newYear - +now) / 1000);
            const eventSeconds = Math.ceil((appliedEvent.target - +now) / 1000);
            digits("homeDigits", split(homeSeconds, true), true);
            digits("eventDigits", split(eventSeconds, true), true);
            markEnding(homePanel, homeSeconds, !builtInNewYearReached);
            markEnding(eventPanel, eventSeconds, (eventArmed && appliedEvent.type !== "generic") ||
                (!builtInNewYearReached && appliedEvent.target === +newYear));
            const appliedReached = eventArmed && appliedEvent.target <= +now;
            if (appliedReached) {
                eventArmed = false;
                $("eventStatus").textContent = "Sự kiện đã đến!";
                if (appliedEvent.type === "generic") ring();
                else atZero(appliedEvent, document.activeElement);
            }
            if (!builtInNewYearReached && +newYear <= +now) {
                builtInNewYearReached = true;
                const builtInPage = !$("home").hidden ||
                    (!$("event").hidden && !eventArmed && appliedEvent.target === +newYear);
                if (builtInPage && !appliedReached) {
                    if (appliedEvent.target === +newYear) $("eventStatus").textContent = "Sự kiện đã đến!";
                    atZero({target: +newYear, type: "newyear"}, document.activeElement);
                }
            }
        }

        return {tick};
    };
})(window.Countdown);
