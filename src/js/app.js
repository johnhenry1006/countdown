"use strict";
(function (app) {
    app.bindNavigation();
    app.bindWallpaper();
    const settings = app.createSettings();
    const alarm = app.createAlarm();
    const ring = () => alarm.ring({enabled: settings.alarmEnabled, volume: settings.alarmVolume});
    const celebration = app.celebration.create({
        audioInterface: alarm,
        audioAllowed: () => settings.celebrationAudioEnabled && settings.alarmEnabled && settings.alarmVolume > 0,
        volume: () => settings.alarmVolume,
        showControls: false,
    });

    for (const panel of document.querySelectorAll(".page .panel:not(.settings-panel)")) {
        panel.classList.add("fx-panel");
    }
    app.celebration.bindInteractions({
        panels: ".fx-panel",
        buttons: ".btn, .tabs button, #celebration button",
    });
    document.addEventListener("click", () => {
        if (settings.alarmEnabled && settings.alarmVolume > 0) alarm.unlock();
    }, {once: true});

    function refresh() {
        const now = new Date();
        app.renderClock(now, settings.zone);
        events.tick(now);
        timer.tick();
    }

    const alarmActions = {stopAlarm: alarm.stop, unlockAudio: alarm.unlock, ring};
    const events = app.createEventCountdown({...alarmActions, settings, celebration, refresh});
    const timer = app.createTimer({...alarmActions, refresh});
    settings.bind({alarm, celebration, ring, refresh});
    refresh();
    setInterval(refresh, 150);
})(window.Countdown);
