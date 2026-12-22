# Refactor CountDown sang React + Vite (TypeScript) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chuyển toàn bộ ứng dụng CountDown từ HTML/CSS/JS thuần sang React + Vite + TypeScript có đường dẫn sạch (`/clock`, `/timer`, `/event`, `/settings`, `/effects-preview`), hỗ trợ deploy tĩnh lên HawkHost bằng `.htaccess`, và giữ nguyên 100% tính năng, giao diện, dữ liệu người dùng.

**Architecture:** Ứng dụng SPA dùng `BrowserRouter` (`react-router-dom`). Toàn bộ engine trình duyệt (Web Audio alarm/soundtrack, Canvas particles, IndexedDB wallpaper, time/settings helpers) được tách thành module TypeScript thuần trong `src/lib/`. State dùng chung (`Settings`, `Wallpaper`, `AudioCelebration`, `Timer`, `EventCountdown`) nằm ở React Context cấp ứng dụng để chuyển route không bị reset bộ đếm hay `AudioContext`. CSS hiện tại được bảo toàn trong `src/styles/` và cô lập giữa shell chính (`data-app-shell="main"`) và trang thử hiệu ứng (`data-app-shell="preview"`).

**Tech Stack:** React 19, TypeScript 5, Vite 6, React Router 7, Vitest + Testing Library (`jsdom`), Node.js 22+ & Chrome CDP smoke test.

**Spec:** [docs/superpowers/specs/2026-12-22-react-vite-refactor-design.md](../specs/2026-12-22-react-vite-refactor-design.md)

## Global Constraints

- **Backup trước tiên:** Phải tạo git branch `backup/vanilla-pre-refactor` và tag `backup-vanilla-2026-12-22` tại commit gốc `0c76cf0` trước khi chỉnh sửa bất kỳ file source nào.
- **Hosting HawkHost:** Build tĩnh ra `dist/`, kèm `public/.htaccess` rewrite SPA về `/index.html`.
- **Không backend:** Toàn bộ dữ liệu giữ trên trình duyệt; giữ nguyên key `localStorage` (`countdown.settings`) và IndexedDB (`countdown.wallpaper`, store `appearance`, key `wallpaper`).
- **Đường dẫn asset công khai:** Giữ nguyên `/assets/images/og-image.jpg`, `/assets/icons/favicon.svg`, `/assets/images/birthday-cake.webp`, `/assets/images/anniversary-ribbons.webp` thông qua `public/assets/...`.
- **Tương thích ngược URL:** Redirect `/#clock`, `/#timer`, `/#event`, `/#settings` → `/clock`, `/timer`, `/event`, `/settings`; `/#home` → `/`; `/effects-preview.html` → `/effects-preview`.
- **Giữ nguyên giao diện & thông số V1–V14:** Không đổi sang Tailwind; giữ nguyên DOM IDs quan trọng (`homeDigits`, `clockDigits`, `timerDigits`, `eventDigits`, `celebration`, `wallpaperFile`, v.v.) để tương thích CSS và smoke test.

## Review Focus

1. **Corrupt hoặc bị chặn `localStorage` (`countdown.settings`):** JSON lỗi, `alarmVolume` ngoài `[0, 1]` hoặc `NaN`, múi giờ không hợp lệ, hoặc `localStorage` ném lỗi `SecurityError` phải fallback an toàn về giá trị mặc định (`Asia/Ho_Chi_Minh`, `alarmEnabled: true`, `alarmVolume: 1`, `celebrationAudioEnabled: true`). → *Pinned in Task 2 (`settings-storage.test.ts`).*
2. **Timer & Event bị reset khi chuyển route:** Đang chạy timer trên `/timer`, chuyển sang `/clock` hoặc `/settings` rồi quay lại `/timer` phải giữ nguyên trạng thái đang chạy và thời gian đã trôi qua. → *Pinned in Task 5 (`routing.test.tsx`).*
3. **Chỉnh sửa form sự kiện chưa bấm Áp dụng làm lệch sự kiện đang đếm:** Sau khi áp dụng sự kiện `birthday`, nếu đổi dropdown form sang `anniversary` mà không submit, khi hết giờ vẫn phải mở màn chúc mừng `birthday`. → *Pinned in Task 3 (`contexts.test.tsx`) & Task 6 (`celebration-smoke.mjs`).*
4. **Giá trị số nhiều chữ số tràn ô (`999` giờ, `12345` ngày):** `DigitDisplay` phải cập nhật CSS custom property `--digit-count` đúng theo độ dài chuỗi số để giữ trên 1 dòng. → *Pinned in Task 4 (`DigitDisplay.test.tsx`) & Task 6 (`celebration-smoke.mjs`).*
5. **Xung đột CSS giữa app chính và `/effects-preview`:** Chuyển qua lại giữa `/` và `/effects-preview` phải cập nhật `document.body.dataset.appShell` (`"main"` ↔ `"preview"`) và không để style trang này tràn sang trang kia. → *Pinned in Task 5 (`routing.test.tsx`) & Task 6 (`celebration-smoke.mjs`).*

---

### Task 1: Backup phiên bản vanilla & Khởi tạo dự án React + Vite + TypeScript

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `public/.htaccess`, `src/main.tsx`, `src/App.tsx`, `src/vite-env.d.ts`
- Copy: `assets/**` → `public/assets/**`
- Modify: `index.html`, `.gitignore`

**Interfaces:**
- Produces: Môi trường build/test React + Vite + TypeScript + Vitest chạy được (`npm run dev`, `npm run build`, `npm run typecheck`, `npm test`), bản backup git tại `backup/vanilla-pre-refactor` và `backup-vanilla-2026-12-22`.

- [ ] **Step 1: Tạo backup git từ commit gốc `0c76cf0`**

```bash
git branch backup/vanilla-pre-refactor 0c76cf0
git tag backup-vanilla-2026-12-22 0c76cf0
```

Run: `git branch --list "backup/*" && git tag --list "backup-*"`
Expected: Hiển thị `backup/vanilla-pre-refactor` và `backup-vanilla-2026-12-22`.

- [ ] **Step 2: Khởi tạo `package.json`, `.gitignore`, cấu hình TypeScript, Vite và Vitest**

Tạo `package.json` với scripts:
- `"dev": "vite"`
- `"build": "tsc --noEmit && vite build"`
- `"preview": "vite preview"`
- `"typecheck": "tsc --noEmit"`
- `"test": "vitest run"`
- `"test:smoke": "node tests/celebration-smoke.mjs"`

Cài đặt dependencies:
- Dependencies: `react`, `react-dom`, `react-router-dom`
- DevDependencies: `typescript`, `vite`, `@vitejs/plugin-react`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@types/react`, `@types/react-dom`

Tạo `tsconfig.json` (`strict: true`, `jsx: "react-jsx"`, `moduleResolution: "bundler"`, `noEmit: true`), `vite.config.ts`, `vitest.config.ts` (`environment: "jsdom"`), `src/vite-env.d.ts`, và thêm `node_modules/`, `dist/` vào `.gitignore`.

- [ ] **Step 3: Copy `assets/` sang `public/assets/`, tạo `public/.htaccess`, cập nhật `index.html` và entry tối thiểu**

- Copy toàn bộ `assets/` vào `public/assets/`.
- Tạo `public/.htaccess` đúng nội dung SPA fallback trong mục 5.2 của spec.
- Cập nhật `index.html`: giữ nguyên tất cả thẻ `<meta>` (OG, Twitter, theme-color, description), `<title>CountDown — Làm chủ thời gian</title>`, `<link rel="icon" href="/assets/icons/favicon.svg" ...>`, thay nội dung `<body>` bằng `<div id="root"></div><script type="module" src="/src/main.tsx"></script>`.
- Tạo `src/main.tsx` và `src/App.tsx` tối thiểu render `<div>CountDown</div>`.

- [ ] **Step 4: Xác minh typecheck và build**

Run: `npm run typecheck && npm run build && ls dist/.htaccess dist/assets/images/og-image.jpg`
Expected: PASS không lỗi, cả `dist/.htaccess` và `dist/assets/images/og-image.jpg` đều tồn tại.

- [ ] **Step 5: Commit**

```bash
git add .gitignore package.json package-lock.json tsconfig.json vite.config.ts vitest.config.ts index.html public src/main.tsx src/App.tsx src/vite-env.d.ts docs/superpowers/
git commit -m "chore: scaffold React + Vite + TypeScript with HawkHost .htaccess"
```

---

### Task 2: Chuyển đổi các module engine thuần sang `src/lib/`

**Files:**
- Create: `src/lib/time.ts`, `src/lib/settings-storage.ts`, `src/lib/wallpaper-storage.ts`, `src/lib/alarm.ts`, `src/lib/celebration/themes.ts`, `src/lib/celebration/particles.ts`, `src/lib/celebration/soundtrack.ts`
- Test: `src/lib/__tests__/time.test.ts`, `src/lib/__tests__/settings-storage.test.ts`

**Interfaces:**
- Produces:
  - `src/lib/time.ts`: `pad(n: number): string`, `splitSeconds(seconds: number, withDays?: boolean): number[]`, `formatClockParts(now: Date, timeZone: string): [number, number, number]`, `formatDateVi(now: Date, timeZone: string): string`, `toLocalDateTimeInput(date: Date): string`, `getNextNewYear(now?: Date): Date`
  - `src/lib/settings-storage.ts`: `VALID_ZONES: readonly string[]`, `DEFAULT_SETTINGS: AppSettings`, `loadSettings(): AppSettings`, `saveSettings(settings: AppSettings): void`
  - `src/lib/wallpaper-storage.ts`: `DEFAULT_WALLPAPER_SHADE = 68`, `ALLOWED_WALLPAPER_TYPES: ReadonlySet<string>`, `loadWallpaper(): Promise<WallpaperRecord | null>`, `saveWallpaper(record: WallpaperRecord | null): Promise<void>`
  - `src/lib/alarm.ts`: `createAlarmEngine(): AlarmEngine` (`unlock(): Promise<boolean>`, `stop(): void`, `ring(opts: { enabled: boolean; volume: number }): void`, `context(): AudioContext | undefined`)
  - `src/lib/celebration/themes.ts`: `CelebrationThemeId = "newyear" | "birthday" | "anniversary"`, `EventOccasion = CelebrationThemeId | "generic"`, `OCCASION_LABELS`, `CELEBRATION_THEMES`
  - `src/lib/celebration/particles.ts`: `createParticlesEngine(canvas: HTMLCanvasElement, canDraw: () => boolean): ParticlesEngine`
  - `src/lib/celebration/soundtrack.ts`: `createSoundtrackEngine(opts: { context: () => AudioContext | undefined; volume: () => number; onChange: () => void }): SoundtrackEngine`

- [ ] **Step 1: Viết unit test fail cho `time.ts` và `settings-storage.ts`**

Trong `src/lib/__tests__/time.test.ts`:
- `pad(5)` → `"05"`, `pad(12)` → `"12"`, `pad(999)` → `"999"`.
- `splitSeconds(-5)` → `[0, 0, 0]`, `splitSeconds(3661)` → `[1, 1, 1]`, `splitSeconds(90061, true)` → `[1, 1, 1, 1]`.
- `getNextNewYear(new Date(2026, 11, 22))` → `new Date(2027, 0, 1, 0, 0, 0, 0)`.
- `toLocalDateTimeInput(new Date(2027, 0, 1, 0, 0))` → `"2027-01-01T00:00"`.

Trong `src/lib/__tests__/settings-storage.test.ts` *(pin Review Focus #1)*:
- Trả về `DEFAULT_SETTINGS` khi `localStorage` trống.
- Đọc đúng giá trị hợp lệ từ key `"countdown.settings"`.
- Fallback an toàn khi JSON hỏng, `zone` không hợp lệ, `alarmVolume` là `NaN` / `-5` / `5` (clamp về `[0, 1]`).
- Không ném lỗi khi `localStorage.getItem` / `setItem` ném `Error("SecurityError")`.

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `npm test`
Expected: FAIL (chưa có file `time.ts`, `settings-storage.ts`).

- [ ] **Step 3: Triển khai các module trong `src/lib/`**

- Triển khai `src/lib/time.ts` và `src/lib/settings-storage.ts` (giữ nguyên key `"countdown.settings"` và danh sách 5 múi giờ: `Asia/Ho_Chi_Minh`, `Asia/Tokyo`, `Europe/London`, `America/New_York`, `UTC`).
- Port nguyên logic `src/js/wallpaper.js` (phần IndexedDB `"countdown.wallpaper"` / `"appearance"` / `"wallpaper"`) sang `src/lib/wallpaper-storage.ts`.
- Port nguyên logic `src/js/alarm.js` (24 nhịp 880/1320 Hz trong 10s) sang `src/lib/alarm.ts`.
- Port `themes`, `particles.js`, `soundtrack.js` sang `src/lib/celebration/` với đường dẫn ảnh tuyệt đối `/assets/images/birthday-cake.webp` và `/assets/images/anniversary-ribbons.webp`.

- [ ] **Step 4: Chạy test và typecheck**

Run: `npm test && npm run typecheck`
Expected: PASS tất cả test trong `src/lib/__tests__/` và không có lỗi TypeScript.

- [ ] **Step 5: Commit**

```bash
git add src/lib/
git commit -m "feat: migrate pure time, storage, alarm, and celebration engines to TypeScript"
```

---

### Task 3: Xây dựng Hooks & Contexts cấp ứng dụng (`src/hooks/`, `src/contexts/`)

**Files:**
- Create: `src/hooks/useTicker.ts`, `src/hooks/useReducedMotion.ts`, `src/hooks/useInteractions.ts`
- Create: `src/contexts/SettingsContext.tsx`, `src/contexts/WallpaperContext.tsx`, `src/contexts/AudioCelebrationContext.tsx`, `src/contexts/TimerContext.tsx`, `src/contexts/EventCountdownContext.tsx`
- Test: `src/contexts/__tests__/contexts.test.tsx`

**Interfaces:**
- Consumes: Tất cả module từ Task 2 (`src/lib/*`).
- Produces:
  - `useTicker(intervalMs?: number): number` (trả về `Date.now()` cập nhật mỗi 150ms)
  - `useReducedMotion(): boolean`
  - `usePanelGlow(ref: RefObject<HTMLElement | null>): void` và `useGlobalButtonRipple(selector: string): void`
  - `SettingsProvider` / `useSettings()`: `{ settings, setZone, toggleAlarmEnabled, setAlarmVolume, toggleCelebrationAudio }`
  - `WallpaperProvider` / `useWallpaper()`: `{ hasWallpaper, shade, status, pickFile, setShade, commitShade, resetWallpaper }`
  - `AudioCelebrationProvider` / `useAudioCelebration()`: `{ alarm, ring, stopAllAudio, unlockAudio, openCelebration, celebrationRequest, closeCelebration }`
  - `TimerProvider` / `useTimer()`: `{ mode, setMode, running, finished, durationInputs, setDurationInput, displaySeconds, status, inputsDisabled, start, pause, reset }`
  - `EventCountdownProvider` / `useEventCountdown()`: `{ newYearTarget, homeSeconds, homeEnding, eventSeconds, eventEnding, appliedEvent, eventTitle, eventStatus, setupOpen, setSetupOpen, draft, setDraftField, formError, applyEvent, previewEvent }`

- [ ] **Step 1: Viết test fail cho `TimerContext` và `EventCountdownContext`**

Trong `src/contexts/__tests__/contexts.test.tsx` *(pin Review Focus #3)*:
- Test `TimerContext`: chuyển `mode` giữa `"up"` và `"down"`, báo lỗi `"Nhập thời lượng hợp lệ lớn hơn 0."` khi đếm ngược với `0:0:0`, chạy `start()` → `status === "Đang chạy"`, `pause()` → `status === "Đã tạm dừng"`, `reset()` → `status === ""`.
- Test `EventCountdownContext`:
  - Submit ngày trong quá khứ đặt `formError = "Vui lòng chọn thời điểm trong tương lai."` và giữ `setupOpen = true`.
  - Submit ngày hợp lệ trong tương lai đặt `setupOpen = false`, `eventArmed = true`.
  - **Review Focus #3:** Sau khi arm sự kiện `birthday`, đổi `draft.type` sang `"anniversary"` mà không submit; khi thời gian vượt qua `appliedEvent.target`, callback `openCelebration` được gọi với `"birthday"` (không phải `"anniversary"`), và chỉ mở đúng 1 lần.
  - Khi arm sự kiện `generic` và đến giờ, gọi `ring()` thay vì `openCelebration()`, đặt `eventStatus = "Sự kiện đã đến!"`.

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `npm test`
Expected: FAIL (chưa có các context files).

- [ ] **Step 3: Triển khai các hooks và contexts**

- `SettingsContext`: Khởi tạo từ `loadSettings()`, lưu qua `saveSettings()` mỗi khi thay đổi; khi tắt `alarmEnabled` hoặc chỉnh `alarmVolume`, gọi `stopAllAudio()`.
- `WallpaperContext`: Load từ `loadWallpaper()` khi mount, quản lý `URL.createObjectURL` + `revokeObjectURL`, cập nhật `document.body.classList.toggle("has-wallpaper", hasWallpaper)`, `--wallpaper-image`, `--wallpaper-shade` (không áp dụng class khi đang ở shell preview nếu không muốn, nhưng vẫn giữ nguyên logic gốc: `celebration.css` đã tự che nền riêng). Validate định dạng JPG/PNG/WebP và `img.decode()` trước khi lưu, giữ nguyên các thông báo trạng thái tiếng Việt.
- `AudioCelebrationContext`: Khởi tạo 1 instance `createAlarmEngine()`, đăng ký listener click một lần để unlock audio khi `alarmEnabled && alarmVolume > 0`, quản lý state mở/đóng modal chúc mừng toàn cục.
- `TimerContext` & `EventCountdownContext`: Lắng nghe `useTicker(150)` để tick liên tục ở cấp ứng dụng; giữ nguyên logic `builtInNewYearReached` (chỉ mở chúc mừng Năm mới mặc định một lần khi đang ở `/` hoặc ở `/event` chưa arm sự kiện khác).

- [ ] **Step 4: Chạy test và typecheck**

Run: `npm test && npm run typecheck`
Expected: PASS tất cả unit tests và `tsc --noEmit`.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/ src/contexts/
git commit -m "feat: add application contexts and hooks for settings, wallpaper, timer, and events"
```

---

### Task 4: Hệ thống CSS cô lập shell & Shared Components (`DigitDisplay`, `CelebrationDialog`, `Layout`)

**Files:**
- Create: `src/styles/base.css`, `src/styles/responsive.css`, `src/styles/clock.css`, `src/styles/settings.css`, `src/styles/pages.css`, `src/styles/celebration.css`, `src/styles/preview.css`, `src/styles/main.css`
- Create: `src/components/DigitDisplay.tsx`, `src/components/CelebrationDialog.tsx`, `src/components/Layout.tsx`, `src/components/FxPanel.tsx`
- Test: `src/components/__tests__/DigitDisplay.test.tsx`

**Interfaces:**
- Consumes: `src/lib/time.ts`, `src/lib/celebration/*`, `src/hooks/*`, `src/contexts/*`.
- Produces:
  - `DigitDisplay`: props `{ id: string; values: number[]; showDays?: boolean }`
  - `FxPanel`: props `{ className?: string; ending?: boolean; endingSecond?: number; children: ReactNode }`
  - `CelebrationDialog`: props `{ request: CelebrationRequest | null; onClose: () => void; audioInterface?: AlarmEngine; audioAllowed: () => boolean; volume: () => number; showControls?: boolean }`
  - `Layout`: Shell chính (Header + 5 NavLink + Outlet + GeneralFeatures + Footer).

- [ ] **Step 1: Viết test fail cho `DigitDisplay`**

Trong `src/components/__tests__/DigitDisplay.test.tsx` *(pin Review Focus #4)*:
- Render 3 ô (`Giờ`, `Phút`, `Giây`) khi `showDays={false}` và 4 ô (`Ngày`, `Giờ`, `Phút`, `Giây`) khi `showDays={true}`.
- Với giá trị `[12345, 23, 59, 59]`, phần tử `<strong>` đầu tiên có `textContent === "12345"` và `style.getPropertyValue("--digit-count") === "5"`.
- Với giá trị `[999, 59, 59]`, phần tử `<strong>` đầu tiên có `--digit-count === "3"`.

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `npm test`
Expected: FAIL (`DigitDisplay` chưa tồn tại).

- [ ] **Step 3: Di chuyển & cô lập CSS vào `src/styles/`**

- Copy `src/css/base.css`, `responsive.css`, `clock.css`, `settings.css`, `pages.css`, `celebration.css`, `preview.css` vào `src/styles/`.
- Cô lập rule cấp `body` / `header` / `main` / `footer` giữa app chính và preview:
  - Scope các rule trang chính chung dễ trùng (`body`, `header`, `main`, `footer`, `.hero`, `.digits`) dưới `body[data-app-shell="main"]` (giữ nguyên độ ưu tiên và thông số kích thước, font-size, padding).
  - Scope toàn bộ `preview.css` dưới `body[data-app-shell="preview"]`.
  - Tạo `src/styles/main.css` import đúng thứ tự cascade: `base.css` → `responsive.css` → `clock.css` → `settings.css` → `pages.css` → `celebration.css` → `preview.css`.

- [ ] **Step 4: Triển khai `DigitDisplay`, `FxPanel`, `CelebrationDialog`, `Layout`**

- `DigitDisplay.tsx`: Render `.digits.digits--labels-below` với các `.digit` + `.colon`, đặt inline style `{ "--digit-count": value.length }` trên từng `<strong>`.
- `FxPanel.tsx`: Gắn `usePanelGlow`, thêm class `panel fx-panel` và `is-ending` + `data-second` khi `ending` là true.
- `CelebrationDialog.tsx`: Dùng `<dialog id="celebration" aria-labelledby="greeting">`, mở bằng `dialog.showModal()`, gắn `createParticlesEngine` và `createSoundtrackEngine`, hỗ trợ nút `toggle-fireworks` và `toggle-sound` khi `showControls={true}`, tự động đóng và khôi phục focus về `trigger` khi bấm `#return` hoặc nhấn `Escape`.
- `Layout.tsx`: Render `<header>` (brand logo `#homeLogo` dùng `<Link to="/">`, `<nav>` 5 `<NavLink>` tới `/`, `/clock`, `/timer`, `/event`, `/settings` với class `active` và `aria-current="page"`), `<main>` chứa `<Outlet />` + `#generalFeatures` (ẩn ở `/clock` và `/settings`), và `<footer>`.

- [ ] **Step 5: Chạy test và typecheck**

Run: `npm test && npm run typecheck`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/styles/ src/components/
git commit -m "feat: add scoped stylesheets and shared UI components"
```

---

### Task 5: Xây dựng 6 trang chức năng & kết nối Router hoàn chỉnh

**Files:**
- Create: `src/pages/HomePage.tsx`, `src/pages/ClockPage.tsx`, `src/pages/TimerPage.tsx`, `src/pages/EventPage.tsx`, `src/pages/SettingsPage.tsx`, `src/pages/EffectsPreviewPage.tsx`
- Modify: `src/App.tsx`, `src/main.tsx`
- Test: `src/__tests__/routing.test.tsx`

**Interfaces:**
- Consumes: `src/contexts/*`, `src/components/*`, `src/lib/*`.
- Produces: Ứng dụng SPA hoàn chỉnh với đầy đủ routes `/`, `/clock`, `/timer`, `/event`, `/settings`, `/effects-preview` và redirect tương thích ngược.

- [ ] **Step 1: Viết integration test fail cho Routing, Persistence khi chuyển route, và Shell switching**

Trong `src/__tests__/routing.test.tsx` *(pin Review Focus #2 & #5)*:
- Truy cập `/clock` render trang Xem giờ (`#clockDigits`, `#dateText`).
- Truy cập `/#clock` tự động redirect sang `/clock`.
- Truy cập `/effects-preview.html` tự động redirect sang `/effects-preview`.
- Truy cập `/khong-ton-tai` rơi về `/` (Trang chủ).
- **Review Focus #2:** Trên `/timer`, bấm `#start`, kiểm tra `#timerStatus` là `"Đang chạy"`, điều hướng sang `/clock`, rồi quay lại `/timer` → `#timerStatus` vẫn là `"Đang chạy"` và `#pause` vẫn enabled.
- **Review Focus #5:** Khi điều hướng từ `/` sang `/effects-preview`, `document.body.dataset.appShell` đổi từ `"main"` sang `"preview"`; quay lại `/` đổi về `"main"`.

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `npm test`
Expected: FAIL (chưa có các trang và router).

- [ ] **Step 3: Triển khai 6 trang chức năng**

- `HomePage.tsx`: Hero + SVG đồng hồ cát đỏ, heading `Sự kiện tiếp theo · Năm mới`, `FxPanel` + `DigitDisplay` (`id="homeDigits"`, `showDays`), link `#eventSetupLink` điều hướng sang `/event` và gọi `setSetupOpen(true)`.
- `ClockPage.tsx`: Intro, `.clock-meta` với `#dateText`, `FxPanel` + `DigitDisplay` (`id="clockDigits"`), 3 thẻ `.features` riêng của Xem giờ.
- `TimerPage.tsx`: Chế độ `#up` / `#down`, `FxPanel` chứa `#duration` (inputs `#hours`, `#minutes`, `#seconds`) và `DigitDisplay` (`id="timerDigits"`), `#timerStatus`, 3 nút `#reset`, `#start`, `#pause`.
- `EventPage.tsx`: `<details id="eventSetup">` với `#eventSetupToggle`, `#eventForm` (`#eventName`, `#eventDate`, `#eventType`, `#eventDisplayNameField`/`#eventDisplayName`, `#eventFormError`, `#eventPreview`, submit `Áp dụng`), `#eventTitle`, `FxPanel` + `DigitDisplay` (`id="eventDigits"`, `showDays`), `#eventStatus`.
- `SettingsPage.tsx`: 4 nhóm cài đặt (Hình nền với `#wallpaperFile`, `#wallpaperPick`, `#wallpaperReset`, `#wallpaperShade`, `#wallpaperShadeValue`, `#wallpaperStatus`; Múi giờ `#zone`; Âm thanh thông báo `.sound-toggle`, `.sound-test`, `#stopSound`, `.alarm-volume`; Hiệu ứng chúc mừng `#settingsCelebrationSound`).
- `EffectsPreviewPage.tsx`: Giao diện độc lập giống `effects-preview.html` (header với link `← Trang chính` về `/`, đồng hồ đếm thử 3 giây, 3 preset `newyear`/`birthday`/`anniversary`, gắn `CelebrationDialog` riêng với `showControls={true}`).

- [ ] **Step 4: Kết nối `src/App.tsx` và `src/main.tsx`**

- Import `src/styles/main.css` trong `src/main.tsx`.
- Trong `src/App.tsx`, bọc cây Provider (`SettingsProvider` → `WallpaperProvider` → `AudioCelebrationProvider` → `TimerProvider` → `EventCountdownProvider`) bên trong `BrowserRouter`, quản lý `document.body.dataset.appShell` và `document.title` theo route, gắn `HashRedirect`, `CelebrationDialog` toàn cục cho shell chính, và `useGlobalButtonRipple`.

- [ ] **Step 5: Chạy test, typecheck và build**

Run: `npm test && npm run typecheck && npm run build`
Expected: PASS tất cả unit/integration tests, typecheck và build thành công.

- [ ] **Step 6: Commit**

```bash
git add src/pages/ src/App.tsx src/main.tsx src/__tests__/
git commit -m "feat: implement all pages, clean URL routing, and legacy hash redirects"
```

---

### Task 6: Dọn mã vanilla cũ, cập nhật Smoke Test Chrome & `README.md`, xác minh toàn diện

**Files:**
- Delete: `src/js/**`, `src/css/**`, `effects-preview.html`, `assets/**` (đã chuyển sang `public/assets/**`)
- Modify: `tests/celebration-smoke.mjs`, `README.md`

**Interfaces:**
- Consumes: Bản build `dist/` từ Task 5.
- Produces: Repo sạch không còn mã trùng lặp, smoke test chạy được trên `dist/` với clean URLs + SPA fallback, `README.md` cập nhật hướng dẫn phát triển và deploy HawkHost.

- [ ] **Step 1: Xóa các file vanilla cũ đã được thay thế**

Xóa `src/js/`, `src/css/`, `effects-preview.html`, và thư mục `assets/` ở gốc (giữ nguyên `public/assets/`).

- [ ] **Step 2: Cập nhật `tests/celebration-smoke.mjs` cho SPA build (`dist/`)**

- Nếu không có `COUNTDOWN_BASE_URL`, tự khởi tạo một HTTP static server nội bộ (Node `node:http`) phục vụ `dist/` có SPA fallback giống `.htaccess` (nếu file không tồn tại → trả `dist/index.html`) trên cổng ngẫu nhiên `127.0.0.1:0`, tự đóng server trong `finally`.
- Chuyển các bước điều hướng sang URL sạch (`/clock`, `/timer`, `/event`, `/settings`, `/effects-preview`), đồng thời giữ bài test kiểm tra redirect hash cũ (`/#clock` → `/clock`) và logo trả về `/`.
- Giữ toàn bộ assertion về layout desktop/mobile (`1280x800`, `1903x955`, `390x844`), font size đồng hồ, labels below cards, form sự kiện, chúc mừng, timer, hình nền IndexedDB, reduced motion, và zero runtime errors. (Thay chỗ gọi `Countdown.renderDigits(...)` trực tiếp trong test long-digit bằng cách verify bằng unit test hoặc expose helper nhẹ nếu cần — ưu tiên giữ smoke test không phụ thuộc global nội bộ).

- [ ] **Step 3: Cập nhật `README.md`**

Cập nhật cấu trúc thư mục mới, lệnh `npm install`, `npm run dev`, `npm run build`, `npm test`, `npm run test:smoke`, và hướng dẫn upload thư mục `dist/` (bao gồm `.htaccess`) lên HawkHost `public_html/`.

- [ ] **Step 4: Chạy toàn bộ bộ kiểm tra xác minh**

Run: `npm run typecheck && npm test && npm run build`
Expected: PASS hoàn toàn không lỗi.
Run (nếu môi trường có Chrome/Chromium): `npm run test:smoke`
Expected: PASS với dòng log thành công và `errors = []`.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: remove legacy vanilla files, update smoke tests and README for React + Vite"
```
