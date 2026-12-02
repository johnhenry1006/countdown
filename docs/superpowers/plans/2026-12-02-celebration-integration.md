# Celebration integration

**Goal** — Run the approved fullscreen celebrations on the actual CountDown event clock.

**Architecture** — Share the dialog, visuals, and soundtrack between the homepage and the standalone demo. The existing app retains ownership of countdowns, routing, and sound settings.

- [x] Confirm the approved prototype and production countdown boundaries.
- [x] Add a Chrome smoke test for actual event completion, preview, safe optional text, and ordinary timer behavior. Observe the failure before integration.
- [x] Extract the approved effects and connect the real event countdown, built-in New Year, and mouse interactions.
- [x] Verify desktop and mobile, audio settings, reduced motion, single firing, and no celebration for an ordinary timer.
