"use strict";
(function (app) {
    const {byId: $, renderDigits} = app;
    app.renderClock = (now, zone) => {
        const parts = new Intl.DateTimeFormat("en-GB", {
            timeZone: zone,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hourCycle: "h23",
        }).formatToParts(now);
        renderDigits(
            "clockDigits",
            ["hour", "minute", "second"].map((k) =>
                Number(parts.find((p) => p.type === k).value),
            ),
        );
        $("dateText").textContent = new Intl.DateTimeFormat("vi-VN", {
            timeZone: zone,
            dateStyle: "full",
        }).format(now);
    };
})(window.Countdown);
