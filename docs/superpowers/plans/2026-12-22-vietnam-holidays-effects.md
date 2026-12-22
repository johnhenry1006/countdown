# Hiệu ứng ngày lễ Việt Nam Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm 11 chủ đề hiệu ứng chúc mừng cho các ngày lễ chính thức và ngày lễ văn hóa phổ biến tại Việt Nam (tổng 14 hiệu ứng), kèm engine Canvas đa chế độ, biểu tượng inline SVG, giai điệu Web Audio, tự động tính/điền ngày gần nhất (gồm cả lịch Âm UTC+7) và giao diện chọn dịp phân nhóm.

**Architecture:** `src/lib/vietnam-holidays.ts` cài đặt thuật toán lịch Âm Việt Nam (Hồ Ngọc Đức, UTC+7) và hàm tìm mốc lễ gần nhất; `src/lib/celebration/themes.ts` là nguồn chân lý duy nhất cho metadata, bảng màu và cấu hình lớp hạt/âm thanh của 14 dịp; `particles.ts` chạy đa lớp Canvas 2D và `soundtrack.ts` tổng hợp Web Audio theo bảng khai báo; `CelebrationEmblem.tsx` + `CelebrationDialog.tsx` + `celebration.css` hiển thị toàn màn hình; `CustomSelect.tsx`, `EventCountdownContext.tsx`, `EventPage.tsx`, `EffectsPreviewPage.tsx` tích hợp phân nhóm và tự điền ngày.

**Tech Stack:** React 19, TypeScript 5.8 (`tsc --noEmit`), Vite 6, Vitest 3, Testing Library, Canvas 2D, Web Audio API, CSS thuần (không thêm dependency ngoài).

**Spec:** `docs/superpowers/specs/2026-12-22-vietnam-holidays-effects-design.md`

## Global Constraints

- Không thêm dependency mới vào `package.json`; không thêm file âm thanh hay ảnh raster mới.
- Giữ nguyên tuyệt đối DOM IDs và hành vi tương thích với `tests/celebration-smoke.mjs`: `#celebration`, `#particles`, `#emblem`, `#greeting`, `#wish`, `#return`, `#sound-and-effects`, `#toggle-fireworks`, `#toggle-sound`, `#eventType`, `#eventDate`, `#eventDisplayName`, `#emblem .mark` (cho `newyear`), `.birthday-cake` + `.candle-flame` (cho `birthday`), `.anniversary-ribbons` (cho `anniversary`).
- `OCCASION_LABELS.newyear` giữ nguyên là `"Năm mới"`; dropdown có thể hiển thị `"Năm mới · Tết Dương lịch"`.
- Tôn trọng `prefers-reduced-motion: reduce`: không chạy canvas animation, không chạy CSS animation/transition, disable `#toggle-fireworks`.
- `npm run typecheck`, `npm test`, `npm run build` và `npm run test:smoke` đều phải pass trước khi hoàn tất.

## Review Focus

- **Biên giao thừa cuối tháng 12:** Khi `now` là cuối tháng 12 (vd. 22/12/2026), `getNextHolidayDate("tet", now)` phải trả về Tết Nguyên Đán năm sau (`2027-02-06`) chứ không phải Tết năm cũ đã qua (`2026-02-17`).
- **Đúng ngày lễ đã qua 00:00:** Khi `now` là `2026-09-02T00:01:00`, `getNextHolidayDate("nationalday", now)` phải trả về `2027-09-02T00:00:00` (strictly `> now`), không bị kẹt ở ngày đã qua.
- **Đổi dịp không ghi đè ngày của dịp cá nhân:** Đổi `eventType` sang `birthday`, `anniversary` hoặc `generic` phải giữ nguyên `draft.date`; đổi sang 12 ngày lễ có lịch phải cập nhật `draft.date` và xóa `formError`.
- **Điều hướng bàn phím `CustomSelect` có nhóm:** `ArrowDown`, `ArrowUp`, `Home`, `End`, `Enter` phải bỏ qua tiêu đề nhóm (`.custom-select__group-label`) và chỉ chọn các option hợp lệ; `<select id="eventType">` ẩn vẫn nhận giá trị trực tiếp qua `value` + `change`.
- **Dọn tài nguyên khi chuyển nhanh theme:** Mở/đổi theme liên tiếp hoặc đóng `#celebration` phải hủy `requestAnimationFrame` và dừng Web Audio của phiên cũ, không để chạy chồng hai vòng vẽ hay hai bản nhạc.

---

### Task 1: Vietnamese Lunar & Solar Holiday Date Engine

**Files:**
- Create: `src/lib/vietnam-holidays.ts`
- Test: `src/lib/__tests__/vietnam-holidays.test.ts`

**Interfaces:**
- Consumes: `EventOccasion` từ `src/lib/celebration/themes.ts` (hoặc nhận `string` / `HolidayId` độc lập để tránh phụ thuộc vòng tròn; khuyến nghị export `CalendarHolidayId` từ `vietnam-holidays.ts`).
- Produces:
  - `export function convertLunar2Solar(lunarDay: number, lunarMonth: number, lunarYear: number, lunarLeap?: number, timeZone?: number): [number, number, number]`
  - `export function getNextHolidayDate(occasion: string, now?: Date): Date | null`
  - `export function getCanChiYear(year: number): string`

- [ ] **Step 1: Write failing tests in `src/lib/__tests__/vietnam-holidays.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { convertLunar2Solar, getCanChiYear, getNextHolidayDate } from "../vietnam-holidays";

describe("convertLunar2Solar (Vietnam UTC+7)", () => {
    it("matches official Vietnamese Tet dates 2025-2030", () => {
        expect(convertLunar2Solar(1, 1, 2025)).toEqual([29, 1, 2025]);
        expect(convertLunar2Solar(1, 1, 2026)).toEqual([17, 2, 2026]);
        expect(convertLunar2Solar(1, 1, 2027)).toEqual([6, 2, 2027]);
        expect(convertLunar2Solar(1, 1, 2028)).toEqual([26, 1, 2028]);
        expect(convertLunar2Solar(1, 1, 2029)).toEqual([13, 2, 2029]);
        expect(convertLunar2Solar(1, 1, 2030)).toEqual([3, 2, 2030]);
    });

    it("matches Hung Kings (10/3 AL) and Mid-Autumn (15/8 AL) dates", () => {
        expect(convertLunar2Solar(10, 3, 2026)).toEqual([26, 4, 2026]);
        expect(convertLunar2Solar(10, 3, 2027)).toEqual([16, 4, 2027]);
        expect(convertLunar2Solar(15, 8, 2026)).toEqual([25, 9, 2026]);
        expect(convertLunar2Solar(15, 8, 2027)).toEqual([15, 9, 2027]);
    });
});

describe("getNextHolidayDate", () => {
    it("returns null for non-calendar occasions", () => {
        const now = new Date(2026, 5, 10, 12, 0, 0);
        expect(getNextHolidayDate("birthday", now)).toBeNull();
        expect(getNextHolidayDate("anniversary", now)).toBeNull();
        expect(getNextHolidayDate("generic", now)).toBeNull();
    });

    it("rolls over to next year when holiday midnight already passed", () => {
        const passed = new Date(2026, 8, 2, 0, 1, 0); // 2026-09-02 00:01
        const next = getNextHolidayDate("nationalday", passed);
        expect(next).toEqual(new Date(2027, 8, 2, 0, 0, 0, 0));
    });

    it("finds upcoming Tet in late December", () => {
        const lateDec = new Date(2026, 11, 22, 22, 0, 0);
        expect(getNextHolidayDate("tet", lateDec)).toEqual(new Date(2027, 1, 6, 0, 0, 0, 0));
    });

    it("finds upcoming Mid-Autumn in the same year before the date", () => {
        const july = new Date(2026, 6, 1, 10, 0, 0);
        expect(getNextHolidayDate("midautumn", july)).toEqual(new Date(2026, 8, 25, 0, 0, 0, 0));
    });
});

describe("getCanChiYear", () => {
    it("returns correct Can Chi labels", () => {
        expect(getCanChiYear(2025)).toBe("Ất Tỵ");
        expect(getCanChiYear(2026)).toBe("Bính Ngọ");
        expect(getCanChiYear(2027)).toBe("Đinh Mùi");
    });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/__tests__/vietnam-holidays.test.ts`
Expected: FAIL because `../vietnam-holidays` does not exist yet.

- [ ] **Step 3: Implement `src/lib/vietnam-holidays.ts`**

Cài đặt thuật toán Hồ Ngọc Đức chuẩn múi giờ Việt Nam (`timeZone = 7`), bảng ngày lễ Dương lịch (`newyear` 1/1, `reunification` 30/4, `laborday` 1/5, `nationalday` 2/9, `womensday` 8/3, `childrensday` 1/6, `vnwomensday` 20/10, `teachersday` 20/11, `christmas` 25/12) và Âm lịch (`tet` 1/1, `hungkings` 10/3, `midautumn` 15/8), hàm `getNextHolidayDate` duyệt `[y-1, y, y+1]` cho ngày Âm lịch và `[y, y+1]` cho ngày Dương lịch để chọn mốc `00:00:00` đầu tiên có `+candidate > +now`, cùng `getCanChiYear`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/__tests__/vietnam-holidays.test.ts`
Expected: PASS (all assertions pass).

---

### Task 2: Celebration Themes Registry

**Files:**
- Modify: `src/lib/celebration/themes.ts`

**Interfaces:**
- Consumes: none.
- Produces:
  - `export type CelebrationThemeId = "newyear" | "tet" | "hungkings" | "reunification" | "laborday" | "nationalday" | "womensday" | "childrensday" | "midautumn" | "vnwomensday" | "teachersday" | "christmas" | "birthday" | "anniversary";`
  - `export type EventOccasion = CelebrationThemeId | "generic";`
  - `export type OccasionGroup = "official" | "cultural" | "personal";`
  - `export type ParticleLayerConfig = ...` (đúng union type trong spec mục 5.3)
  - `export interface CelebrationThemeConfig` (gồm `id`, `group`, `label`, `dropdownLabel`, `title`, `wish?`, `previewIcon`, `previewDesc`, `hasSound`, `hasFireworks`, `hasFireworksIntro?`, `particles: readonly ParticleLayerConfig[]`)
  - `export const OCCASION_GROUPS: readonly { id: OccasionGroup; label: string }[]`
  - `export const CELEBRATION_THEME_ORDER: readonly CelebrationThemeId[]`
  - `export const CELEBRATION_THEMES: Record<CelebrationThemeId, CelebrationThemeConfig>`
  - `export const OCCASION_LABELS: Record<EventOccasion, string>` (giữ `OCCASION_LABELS.newyear = "Năm mới"`)
  - `export const CELEBRATION_IMAGES` (giữ nguyên)

- [ ] **Step 1: Update `src/lib/celebration/themes.ts` with all 14 themes, group definitions, and typed `ParticleLayerConfig`**

Giữ nguyên nội dung `title`, `wish`, `palettes`/`colors` của `newyear`, `birthday`, `anniversary` và bổ sung đầy đủ cấu hình cho 11 ngày lễ Việt Nam theo bảng mục 5.1 của spec.

- [ ] **Step 2: Verify typecheck**

Run: `npm run typecheck`
Expected: Chỉ còn các lỗi type ở file tiêu thụ chưa cập nhật (`EffectsPreviewPage.tsx`, `CelebrationDialog.tsx`, `particles.ts`, `soundtrack.ts`) — hoặc fix ngay ở Task 3–5.

---

### Task 3: Multi-Mode Canvas Particle Engine & Declarative Soundtrack Engine

**Files:**
- Modify: `src/lib/celebration/particles.ts`
- Modify: `src/lib/celebration/soundtrack.ts`
- Test: `src/lib/__tests__/celebration-engines.test.ts`

**Interfaces:**
- Consumes: `CelebrationThemeId`, `ParticleLayerConfig`, `CELEBRATION_THEMES` từ `src/lib/celebration/themes.ts`.
- Produces:
  - `ParticlesEngine`: `{ available: boolean; stop: () => void; start: (layers: readonly ParticleLayerConfig[]) => void }`
  - `SoundtrackEngine`: `{ readonly playing: boolean; play: (theme: CelebrationThemeId, withIntro?: boolean) => void; stop: () => void }`

- [ ] **Step 1: Write unit tests in `src/lib/__tests__/celebration-engines.test.ts`**

Kiểm tra:
- Mọi theme trong `CELEBRATION_THEME_ORDER` đều có ít nhất 1 `ParticleLayerConfig` hợp lệ và gọi `particles.start(theme.particles)` rồi `particles.stop()` không ném lỗi (dùng canvas context mock), đồng thời `stop()` gọi `cancelAnimationFrame`.
- Mọi theme có `hasSound: true` (13 theme) đều phát được qua `soundtrack.play(id, theme.hasFireworksIntro)` và dừng sạch bằng `soundtrack.stop()` (dùng `AudioContext` mock), không phát âm thanh khi `theme === "anniversary"`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/__tests__/celebration-engines.test.ts`
Expected: FAIL because `particles.start` does not exist yet.

- [ ] **Step 3: Refactor `src/lib/celebration/particles.ts` to support multi-layer `start(layers)`**

Cài đặt bộ 8 renderer độc lập gọn gàng trong `particles.ts` chạy chung một vòng `requestAnimationFrame` + DPR resize:
- `fireworks` (giữ thuật toán rocket + spark glint hiện tại, hỗ trợ `density: "festive"`)
- `petals` (cánh hoa mai 5 cánh / hoa hồng / hoa sen / lá vàng rơi lượn sin + xoay nhẹ)
- `lanterns` (đèn lồng & đèn ông sao ánh vàng cam bay lên dịu nhẹ)
- `balloons` (bong bóng tròn có dây uốn nhẹ & ngôi sao nhỏ bay lên)
- `snow` (tuyết rơi 2 lớp xa/gần có dao động ngang)
- `embers` (hạt ánh sáng vàng đồng bay chậm trang nghiêm, lấp lánh nhẹ)
- `confetti` (giữ hành vi `birthday`)
- `bokeh` (giữ hành vi `anniversary`)

- [ ] **Step 4: Refactor `src/lib/celebration/soundtrack.ts` to declarative track table for all 13 themes with sound**

Giữ nguyên chính xác giai điệu `newyear` và `birthday`; bổ sung 11 giai điệu đặc trưng (ngũ cung xuân cho `tet`, ngũ cung trầm cho `hungkings`, hành khúc cho `reunification` & `nationalday`, tươi vui cho `laborday`, ballad nhẹ cho `womensday` / `vnwomensday` / `teachersday`, vui tươi quãng cao cho `childrensday`, rước đèn cho `midautumn`, Jingle Bells motif cho `christmas`).

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run src/lib/__tests__/celebration-engines.test.ts`
Expected: PASS.

---

### Task 4: Celebration Emblems, Dialog & Theme Styles

**Files:**
- Create: `src/components/CelebrationEmblem.tsx`
- Modify: `src/components/CelebrationDialog.tsx`
- Modify: `src/styles/celebration.css`

**Interfaces:**
- Consumes: `CelebrationThemeId`, `CELEBRATION_THEMES`, `CELEBRATION_IMAGES` từ `themes.ts`; `getCanChiYear` từ `vietnam-holidays.ts`; `createParticlesEngine` từ `particles.ts`; `createSoundtrackEngine` từ `soundtrack.ts`.
- Produces:
  - `export function CelebrationEmblem({ theme, year }: { theme: CelebrationThemeId; year: number }): JSX.Element`
  - `CelebrationDialog` (giữ nguyên props contract hiện có).

- [ ] **Step 1: Create `src/components/CelebrationEmblem.tsx`**

- Giữ nguyên markup cho `newyear` (`<div className="mark">{year}</div>`), `birthday` (`.birthday-cake` + `<img>` + `.candle-flame`), `anniversary` (`.anniversary-ribbons`).
- Tạo inline SVG sắc nét, thẩm mỹ cao cho 11 ngày lễ mới (`tet` kèm năm + `getCanChiYear(year)`, `hungkings` trống đồng 12 tia, `reunification` sao vàng `30 · 04`, `laborday` bình minh & vòng tròn `01 · 05`, `nationalday` sao vàng đại lễ `02 · 09`, `womensday` hoa hồng, `childrensday` chùm bóng bay & sao, `midautumn` trăng rằm & đèn ông sao, `vnwomensday` hoa sen, `teachersday` trang sách mở & hoa, `christmas` bông tuyết / cây thông vàng).

- [ ] **Step 2: Update `src/components/CelebrationDialog.tsx`**

- Dùng `<CelebrationEmblem theme={chosen} year={displayYear} />`.
- Thay `soundWantedRef` thành `Partial<Record<CelebrationThemeId, boolean>>` (mặc định `true`).
- Thay `syncFireworks` để chạy `particles.start(theme.particles)` với lọc bỏ layer `fireworks` nếu `fireworksWantedRef.current === false` (cho phép tắt riêng pháo hoa trên `tet` mà vẫn giữ hoa rơi, hoặc tắt toàn bộ pháo hoa trên `newyear`, `reunification`, `nationalday`).
- `#toggle-fireworks` hiển thị khi `theme.hasFireworks` (`hidden={!theme.hasFireworks}`), vẫn giữ đúng hành vi `disabled={fireworksDisabled}` và `aria-pressed={fireworksActive}`.
- `#toggle-sound` hoạt động cho mọi theme có `theme.hasSound` (`soundtrack.play(chosen, !!theme.hasFireworksIntro)`).

- [ ] **Step 3: Update `src/styles/celebration.css`**

- Thêm biến `--accent`, `--wash`, màu chữ/nút và animation SVG nhẹ (như xoay chậm trống đồng, đung đưa đèn lồng, lấp lánh sao) cho 11 `[data-theme="..."]` mới.
- Đảm bảo quy tắc `@media (prefers-reduced-motion: reduce)` hiện có tắt toàn bộ animation/transition của các emblem mới.

- [ ] **Step 4: Run typecheck**

Run: `npm run typecheck`
Expected: Không còn lỗi ở `CelebrationDialog.tsx` và `CelebrationEmblem.tsx`.

---

### Task 5: Grouped CustomSelect, Auto-fill Event Countdown & Effects Preview Studio

**Files:**
- Modify: `src/components/CustomSelect.tsx`
- Modify: `src/styles/controls.css`
- Modify: `src/contexts/EventCountdownContext.tsx`
- Modify: `src/pages/EventPage.tsx`
- Modify: `src/pages/EffectsPreviewPage.tsx`
- Modify: `src/styles/preview.css`
- Test: `src/components/__tests__/CustomSelect.test.tsx`
- Test: `src/contexts/__tests__/contexts.test.tsx`

**Interfaces:**
- Consumes: `OCCASION_GROUPS`, `CELEBRATION_THEME_ORDER`, `CELEBRATION_THEMES`, `OCCASION_LABELS`, `EventOccasion` từ `themes.ts`; `getNextHolidayDate` từ `vietnam-holidays.ts`.
- Produces:
  - `SelectOption<T>` mở rộng thêm `group?: string`.

- [ ] **Step 1: Add failing tests for grouped `CustomSelect` and auto-fill holiday dates**

- Trong `src/components/__tests__/CustomSelect.test.tsx`: thêm test render các option có `group`, kiểm tra tiêu đề nhóm hiển thị với `role="presentation"`, và `ArrowDown`/`Enter` bỏ qua tiêu đề nhóm để chọn đúng option.
- Trong `src/contexts/__tests__/contexts.test.tsx`: thêm test kiểm tra `setDraftField("type", "tet")` tự điền `draft.date` thành ngày Tết sắp tới (`00:00`) và đổi `draft.name` sang `"Tết Nguyên Đán"`, trong khi `setDraftField("type", "birthday")` giữ nguyên `draft.date`.

- [ ] **Step 2: Run new tests to verify they fail**

Run: `npx vitest run src/components/__tests__/CustomSelect.test.tsx src/contexts/__tests__/contexts.test.tsx`
Expected: FAIL on the new assertions.

- [ ] **Step 3: Update `src/components/CustomSelect.tsx` and `src/styles/controls.css`**

- Thêm `group?: string` vào `SelectOption<T>`.
- Trong menu `ul[role="listbox"]`, chèn `<li role="presentation" className="custom-select__group-label">{opt.group}</li>` khi `opt.group` thay đổi so với mục trước đó; các mục thật giữ nguyên chỉ số `idx` trong mảng `options` nên toàn bộ logic `activeIndex` và bàn phím không bị lệch.
- Tự động cuộn mục active vào vùng nhìn thấy (`scrollIntoView({ block: "nearest" })`) khi mở hoặc bấm mũi tên.
- Style `.custom-select__group-label` gọn đẹp, rõ ràng trong `controls.css`.

- [ ] **Step 4: Update `src/contexts/EventCountdownContext.tsx` and `src/pages/EventPage.tsx`**

- Trong `EventCountdownContext.tsx`: trong `setDraftField("type", nextType)`, gọi `getNextHolidayDate(nextType)`: nếu khác `null`, cập nhật `next.date = toLocalDateTimeInput(nextHoliday)` và `setFormError("")`.
- Trong `EventPage.tsx`: dựng `EVENT_OCCASION_OPTIONS` từ `OCCASION_GROUPS`, `CELEBRATION_THEME_ORDER`, `CELEBRATION_THEMES` (kèm mục `generic` ở nhóm `"Dịp cá nhân"`).

- [ ] **Step 5: Update `src/pages/EffectsPreviewPage.tsx` and `src/styles/preview.css`**

- Render các preset theo 3 nhóm (`OCCASION_GROUPS`), lấy `label`, `previewIcon`, `previewDesc` từ `CELEBRATION_THEMES`.
- Khi bấm `Xem ngay` hoặc hoàn tất đếm ngược 3 giây, truyền `year` từ `getNextHolidayDate(theme)?.getFullYear()` (fallback `new Date().getFullYear() + 1`) để màn `tet` và `newyear` hiện đúng năm sắp tới.
- Thêm style `.preset-group`, `.preset-group-title` trong `preview.css` để 14 thẻ gọn gàng cả desktop lẫn mobile.

- [ ] **Step 6: Run unit tests to verify they pass**

Run: `npx vitest run`
Expected: PASS (toàn bộ unit test cũ và mới đều xanh).

---

### Task 6: Full Verification (Typecheck, Unit Tests, Build & Chrome Smoke Test)

**Files:**
- Verify only (no new feature code unless fixing a discovered issue).

- [ ] **Step 1: Run typecheck, unit tests, and production build**

Run: `npm run typecheck && npm test && npm run build`
Expected: Exit code 0, zero TypeScript errors, all Vitest suites green, Vite production bundle built cleanly in `dist/`.

- [ ] **Step 2: Run headless Chrome smoke test**

Run: `npm run test:smoke`
Expected: Exit code 0, prints `Chrome: clean URLs, SPA reload, wallpaper, clocks, events, settings, mobile, reduced motion, and demo.` with `errors: []`.
