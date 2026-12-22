# Custom Dropdown & Calendar Fields Design

**Date:** 2026-12-22  
**Scope:** Small UI upgrade — replace native `<select>` and `<input type="datetime-local">` popups with custom dark-crimson React components.

## Intent & Why

The event setup form (`EventPage.tsx`) and timezone selector (`SettingsPage.tsx`) currently rely on browser-native `<select>` and `<input type="datetime-local">` controls. Their system popups render with mismatched grey/black backgrounds, OS-default light-blue selection highlights, and English 12-hour AM/PM calendar UI, breaking the visual cohesion and Vietnamese experience of CountDown.

## Goals, Non-Goals, Anti-Goals

- **Goals:**
  - Unify dropdowns (`#eventType`, `#zone`) and the date-time picker (`#eventDate`) with the app's dark-crimson aesthetic (`#160f12` surface, `#785058`/`#f04453` borders, `#f21c32` accents).
  - Provide a Vietnamese calendar (Tháng 1–12, T2–CN) and 24-hour `HH:mm` time selection.
  - Maintain full keyboard accessibility, click-outside dismissal, and clean mobile responsiveness.
  - Preserve existing DOM contracts (`#eventType`, `#eventDate`, `#zone`) so Vitest unit tests and `tests/celebration-smoke.mjs` continue working without regressions.
- **Non-Goals:**
  - Date range selection, recurring events, or timezone conversion inside the event date picker (event date stays device-local).
  - Adding third-party UI or date libraries.
- **Anti-Goals:**
  - Popovers getting clipped by parent containers or overflowing off-screen on mobile (`390px` width).
  - Breaking form submission, validation (`Vui lòng chọn thời điểm trong tương lai.`), or automated test value setters.

## Constraints

- Zero new npm dependencies (React 19 + TypeScript + plain CSS).
- Existing tests (`src/__tests__/review-fixes.test.tsx`, `tests/celebration-smoke.mjs`) locate `#eventType` (`HTMLSelectElement`) and `#eventDate` (`HTMLInputElement`) and programmatically dispatch `input`/`change` events using native property descriptors. Both components will keep a visually hidden (`sr-only`, `tabIndex={-1}`, `aria-hidden="true"`) native `<select>` / `<input>` synchronized with the controlled value and `onChange` handler so native form semantics and automated tests remain intact.
- Respect `prefers-reduced-motion: reduce`.

## Approaches

1. **Custom lightweight React components (`CustomSelect` + `DateTimePicker`) — Chosen**
   - Build two focused components in `src/components/` with dedicated styles in `src/styles/controls.css`.
   - Trade-off: We own calendar date math and keyboard navigation, in exchange for 0 new dependencies, exact Vietnamese copy, 24h time UX, and 100% visual consistency.
2. **Headless UI / Date-picker libraries (`react-day-picker`, `@floating-ui/react`) — Rejected**
   - Adds multiple dependencies to a minimal codebase while still requiring custom time-picker UI and full CSS restyling.

## Component Design

### 1. `CustomSelect` (`src/components/CustomSelect.tsx`)
- **Used in:** `EventPage.tsx` (`id="eventType"`) and `SettingsPage.tsx` (`id="zone"`).
- **Trigger:** Styled button matching existing input height (`--button-height`), dark surface `#160f12`, border `#785058`, crimson focus/open border `#f04453`, subtle crimson focus ring, and a smooth rotating chevron (`▾`).
- **Popover (`role="listbox"`):** Floating dark panel (`#191014` with subtle crimson border `#8f3b49` and elevation shadow). Options (`role="option"`, `aria-selected`) highlight on hover (`#2b141a`) and show a crimson tint + check icon (`✓`) when selected.
- **Interactions:** Click trigger to toggle; `ArrowDown`/`ArrowUp` to move active option; `Home`/`End` to jump; `Enter`/`Space` to select; `Escape` or outside click to close and restore focus to trigger.

### 2. `DateTimePicker` (`src/components/DateTimePicker.tsx`)
- **Used in:** `EventPage.tsx` (`id="eventDate"`), taking and emitting the existing `YYYY-MM-DDTHH:mm` local string format.
- **Trigger:** Button displaying formatted Vietnamese date-time (`DD/MM/YYYY · HH:mm`, e.g. `01/01/2027 · 00:00`) with a crisp inline SVG calendar icon.
- **Popover (`role="dialog"`):** Two-column layout on desktop, stacked cleanly on narrow viewports (`<= 520px`):
  - **Left (Calendar):**
    - Header with previous/next month buttons and clickable Month/Year display (allowing quick year stepping or year selection).
    - Weekday row starting Monday (`T2`, `T3`, `T4`, `T5`, `T6`, `T7`, `CN`).
    - 6-row day grid: muted outside-month days, subtle crimson outline on today, solid crimson gradient (`#ff3347` → `#bd0718`) on selected day.
  - **Right (24h Time Picker):**
    - Two compact scrollable columns: **Giờ** (`00`–`23`) and **Phút** (`00`–`59`), with active item highlighted in crimson and auto-scrolled into view when opened.
  - **Footer:** Quick **"Hôm nay"** button (sets date to today while preserving selected time, or current time if empty) and primary **"Xong"** button to close.
- **Interactions:** Selecting any day/hour/minute updates the draft value immediately; `Escape` or outside click closes the popover.

### 3. Styling (`src/styles/controls.css`)
- Imported in `src/styles/main.css`.
- Uses existing dark-crimson palette and `--button-height` token; aligns input/select/date trigger heights cleanly in `.event-form` and `.settings-panel .clock-zone`.
- Popover alignment automatically keeps the panel within viewport bounds (right-aligned or centered on small screens).

## Left to the Builder

- Exact scroll-centering math for the 24h time columns.
- Exact micro-transition timings (disabled under `prefers-reduced-motion`).
- Unit tests in `src/components/__tests__/` covering keyboard navigation, selection, Vietnamese formatting, and native-synced `#eventType`/`#eventDate` events.
