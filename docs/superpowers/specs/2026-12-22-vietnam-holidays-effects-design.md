# Thiết kế: Hiệu ứng chúc mừng cho tất cả các ngày lễ ở Việt Nam

**Ngày:** 2026-12-22  
**Trạng thái:** Đang chờ duyệt  

---

## 1. Mục đích & Lý do (Intent & Why)

Ứng dụng CountDown hiện mới chỉ có 3 chủ đề hiệu ứng chúc mừng (`newyear`, `birthday`, `anniversary`). Người dùng muốn mở rộng hệ thống hiệu ứng để bao phủ đầy đủ các ngày lễ chính thức và ngày lễ văn hóa phổ biến tại Việt Nam, giúp người dùng có thể:

1. Chọn nhanh bất kỳ ngày lễ Việt Nam nào ở trang `/event`, tự động điền đúng mốc ngày gần nhất sắp tới (bao gồm cả các ngày lễ Âm lịch như Tết Nguyên Đán, Giỗ Tổ Hùng Vương, Trung Thu) và nhận hiệu ứng chúc mừng đặc trưng khi đếm ngược về 0.
2. Trải nghiệm và thử nghiệm toàn bộ các hiệu ứng (hình ảnh, hoạt ảnh canvas, âm thanh Web Audio) trong trang `/effects-preview`.

---

## 2. Mục tiêu, Phi mục tiêu & Anti-goals

### Mục tiêu (Goals)
- Bổ sung **11 chủ đề ngày lễ Việt Nam mới**, nâng tổng số hiệu ứng chúc mừng lên **14** (11 mới + `newyear`, `birthday`, `anniversary` sẵn có), kèm tùy chọn `generic`.
- Mỗi ngày lễ có bản sắc thị giác và âm thanh rõ rệt: bảng màu nền riêng, biểu tượng trung tâm riêng, chế độ hạt canvas phù hợp (pháo hoa, cánh hoa rơi, đèn lồng bay, bong bóng, tuyết rơi, ánh sáng trống đồng, confetti...) và giai điệu Web Audio đặc trưng.
- Khi chọn một ngày lễ trong `/event`, tự động điền ngày giờ mốc `00:00` gần nhất sắp tới (theo giờ thiết bị), hỗ trợ chính xác cả lịch Dương và lịch Âm Việt Nam (múi giờ UTC+7).
- Tổ chức danh sách dịp theo nhóm rõ ràng ở cả dropdown `/event` và lưới chọn ở `/effects-preview`.
- Bảo toàn 100% hành vi, DOM IDs và trải nghiệm hiện có của 3 chủ đề cũ (`newyear`, `birthday`, `anniversary`) và bộ test smoke hiện hành.

### Phi mục tiêu (Non-goals)
- Không thêm thư viện lịch Âm hay thư viện animation bên ngoài (`package.json` giữ nguyên dependencies).
- Không tải file âm thanh MP3/OGG hay sinh hàng loạt file ảnh raster mới (trừ 2 ảnh WebP sẵn có của `birthday` và `anniversary`).
- Không thay đổi đồng hồ mặc định trên trang chủ `/` (vẫn đếm ngược đến Năm mới).
- Không thêm các ngày tưởng niệm mang tính trang nghiêm/buồn (như 27/7) trong đợt này.

### Anti-goals (Điều tránh tuyệt đối)
- Hiệu ứng các ngày lễ mới trông giống hệt nhau, chỉ đổi mỗi chữ tiêu đề.
- Dropdown `/event` thành danh sách dài lê thê khó tìm hoặc không cuộn/điều hướng bàn phím được.
- Sai ngày Âm lịch cho Tết Nguyên Đán, Giỗ Tổ 10/3 ÂL hoặc Trung Thu 15/8 ÂL.
- Bỏ qua `prefers-reduced-motion: reduce` hoặc để canvas/audio rò rỉ tài nguyên sau khi đóng dialog.

---

## 3. Ràng buộc kỹ thuật (Constraints)

- **Stack:** React 19, TypeScript 5.8 (`tsc --noEmit` strict), Vite 6, Vitest 3, CSS thuần.
- **Tương thích ngược smoke test (`tests/celebration-smoke.mjs`):**
  - Giữ nguyên các ID: `#celebration`, `#particles`, `#emblem`, `#greeting`, `#wish`, `#return`, `#sound-and-effects`, `#toggle-fireworks`, `#toggle-sound`, `#eventType`, `#eventDate`, `#eventDisplayName`.
  - `#celebration[data-theme="newyear"]` vẫn hiển thị `#emblem .mark` chứa năm, có nút `#toggle-fireworks` và `#toggle-sound` khi `showControls` bật.
  - Khi sự kiện thật đếm về 0 (`showControls={false}`), `#sound-and-effects` vẫn ẩn (`hidden`).
  - `prefers-reduced-motion: reduce` phải vô hiệu hóa canvas animation, CSS animation/transition và disable nút bật hiệu ứng.
- **Tài nguyên nhẹ & offline:** Toàn bộ hiệu ứng mới vẽ bằng Canvas 2D + inline SVG + Web Audio API.

---

## 4. Các hướng tiếp cận đã cân nhắc (Approaches)

### Cách A — Engine hiệu ứng thuần code (Canvas đa chế độ + Inline SVG + Web Audio khai báo + Lịch Âm thuật toán) *(Đã chọn)*
- **Mô tả:** Mở rộng `particles.ts` thành bộ 7 chế độ hạt (hỗ trợ kết hợp nhiều lớp, ví dụ Tết = pháo hoa + hoa rơi), vẽ biểu tượng trung tâm bằng inline SVG cho 11 dịp mới, cấu trúc lại `soundtrack.ts` thành bảng giai điệu khai báo, và viết thuật toán tính lịch Âm Việt Nam (UTC+7) gọn nhẹ không cần dependency.
- **Ưu điểm:** Mỗi ngày lễ có chuyển động đặc trưng (tuyết rơi, đèn lồng bay, cánh hoa rơi, pháo hoa, bong bóng...), sắc nét mọi độ phân giải, bundle nhẹ, hoạt động offline, tính đúng lịch Âm cho mọi năm.
- **Đánh đổi:** Cần đầu tư kỹ hơn cho code Canvas, SVG và phối âm Web Audio.

### Cách B — Tái sử dụng 2 chế độ Canvas cũ + sinh 11 ảnh WebP + bảng tra lịch Âm cứng
- **Mô tả:** Chỉ đổi màu các hạt hiện có, tạo 11 ảnh WebP mới cho biểu tượng và dùng bảng lookup ngày Âm lịch 2025–2040.
- **Đánh đổi:** Hiệu ứng chuyển động bị lặp, tăng dung lượng ảnh tĩnh, bảng tra sẽ hết hạn.

**Lý do chọn Cách A:** Trọng tâm của yêu cầu là *hiệu ứng đặc trưng cho từng ngày lễ*; Cách A mang lại trải nghiệm sống động hơn hẳn và đồng nhất với kiến trúc gọn nhẹ của dự án.

---

## 5. Thiết kế chi tiết

### 5.1. Danh sách 14 chủ đề chúc mừng & Phân nhóm

Định nghĩa trong `src/lib/celebration/themes.ts`:

```ts
export type CelebrationThemeId =
    | "newyear"
    | "tet"
    | "hungkings"
    | "reunification"
    | "laborday"
    | "nationalday"
    | "womensday"
    | "childrensday"
    | "midautumn"
    | "vnwomensday"
    | "teachersday"
    | "christmas"
    | "birthday"
    | "anniversary";

export type EventOccasion = CelebrationThemeId | "generic";
export type OccasionGroup = "official" | "cultural" | "personal";
```

| Nhóm | ID | Tên hiển thị (`label`) | Mốc ngày | Hiệu ứng Canvas | Biểu tượng (`#emblem`) | Âm thanh (`soundtrack`) |
|---|---|---|---|---|---|---|
| **Ngày lễ chính thức** | `newyear` | Tết Dương lịch · Năm mới *(giữ `Năm mới` trong `OCCASION_LABELS`? Xem ghi chú dưới)* | 1/1 DL | Pháo hoa đa sắc | Chữ năm `.mark` (giữ nguyên) | Nhạc Năm mới + pháo hoa (giữ nguyên) |
| **Ngày lễ chính thức** | `tet` | Tết Nguyên Đán | 1/1 ÂL | Pháo hoa đỏ-vàng + cánh hoa mai & hoa đào rơi | Cành hoa mai/đào + năm & Can Chi (vd. `2027 · Đinh Mùi`) | Nhạc xuân ngũ cung vui tươi + tiếng pháo |
| **Ngày lễ chính thức** | `hungkings` | Giỗ Tổ Hùng Vương | 10/3 ÂL | Hạt ánh sáng vàng đồng bay chậm + vầng sáng ấm (`embers`) | Họa tiết mặt trống đồng Đông Sơn ánh vàng quay chậm | Giai điệu ngũ cung trang nghiêm trầm ấm |
| **Ngày lễ chính thức** | `reunification` | Giải phóng miền Nam (30/4) | 30/4 DL | Pháo hoa đỏ-vàng + sao vàng lấp lánh | Ngôi sao vàng rực sáng + mốc `30 · 04` | Giai điệu hào hùng nhịp hành khúc + pháo hoa |
| **Ngày lễ chính thức** | `laborday` | Quốc tế Lao động (1/5) | 1/5 DL | Confetti nhiều màu ấm + tia sáng nổi (`confetti`) | Biểu tượng mặt trời & bánh răng/bông lúa cách điệu + `01 · 05` | Nhịp điệu tươi vui, năng động |
| **Ngày lễ chính thức** | `nationalday` | Quốc khánh (2/9) | 2/9 DL | Pháo hoa đại lễ đỏ-vàng-trắng rực rỡ | Cờ đỏ sao vàng / ngôi sao đại lễ tỏa hào quang + `02 · 09` | Giai điệu trang trọng, tự hào + pháo hoa |
| **Ngày lễ văn hóa** | `womensday` | Quốc tế Phụ nữ (8/3) | 8/3 DL | Cánh hoa hồng & ánh kim bay lượn (`petals`) | Bông hoa hồng nở nhẹ với vòng sáng pastel | Giai điệu dịu dàng, ấm áp |
| **Ngày lễ văn hóa** | `childrensday` | Quốc tế Thiếu nhi (1/6) | 1/6 DL | Bong bóng nhiều màu & ngôi sao bay lên (`balloons`) | Chùm bóng bay & ngôi sao lấp lánh | Giai điệu hồn nhiên, vui nhộn |
| **Ngày lễ văn hóa** | `midautumn` | Tết Trung Thu | 15/8 ÂL | Đèn lồng & đèn ông sao bay lên + sao đêm (`lanterns`) | Trăng rằm vàng lớn + đèn ông sao đung đưa | Giai điệu rước đèn Trung Thu (ngũ cung) |
| **Ngày lễ văn hóa** | `vnwomensday` | Phụ nữ Việt Nam (20/10) | 20/10 DL | Cánh hoa sen hồng phớt & ánh vàng nhẹ (`petals`) | Bông hoa sen Việt Nam tỏa sáng dịu | Giai điệu nhẹ nhàng, thanh tao |
| **Ngày lễ văn hóa** | `teachersday` | Nhà giáo Việt Nam (20/11) | 20/11 DL | Cánh hoa & hạt ánh sáng vàng tri ân (`petals`) | Quyển sách mở + bông hoa & ánh đèn ấm | Giai điệu sâu lắng, tri ân |
| **Ngày lễ văn hóa** | `christmas` | Giáng sinh (25/12) | 25/12 DL | Tuyết rơi nhiều lớp (xa/gần) + ánh sao lấp lánh (`snow`) | Cây thông / bông tuyết vàng kim lấp lánh | Giai điệu Giáng sinh vui tươi |
| **Dịp cá nhân** | `birthday` | Sinh nhật | Tự chọn | Confetti (giữ nguyên) | Bánh kem WebP + ngọn nến (giữ nguyên) | Happy Birthday (giữ nguyên) |
| **Dịp cá nhân** | `anniversary` | Ngày kỷ niệm | Tự chọn | Bokeh/chấm sáng (giữ nguyên) | Ruy-băng WebP (giữ nguyên) | Không có âm thanh (giữ nguyên) |
| **Dịp cá nhân** | `generic` | Sự kiện khác · Chỉ báo hết giờ | Tự chọn | Không có dialog | — | Chuông báo thức |

> **Lưu ý tương thích tên:** `OCCASION_LABELS.newyear` giữ là `"Năm mới"` (tên mặc định ở `/event` và smoke test), còn nhãn trong dropdown và preview có thể hiển thị rõ là `"Năm mới (Tết Dương lịch)"` hoặc `"Năm mới"`. Để đơn giản và nhất quán 100% với logic `prev.name === OCCASION_LABELS[prev.type]`, giữ `OCCASION_LABELS.newyear = "Năm mới"` và trong dropdown dùng `"Năm mới · Tết Dương lịch"` (chỉ là `SelectOption.label`, không ảnh hưởng `OCCASION_LABELS`).

Mỗi `CelebrationThemeConfig` trong `themes.ts` sẽ là nguồn chân lý duy nhất (single source of truth) cho:
- `id`, `group`, `label`, `dropdownLabel`, `title`, `wish`, `previewIcon`, `previewDesc`
- `hasSound: boolean`, `hasFireworksIntro?: boolean`
- `particles`: cấu hình lớp hiệu ứng canvas (`modes`: mảng các layer descriptor, ví dụ `[{ mode: "fireworks", palettes }, { mode: "petals", colors, shape: "blossom" }]`)

### 5.2. Lịch Âm Việt Nam & Tự động điền ngày (`src/lib/vietnam-holidays.ts`)

- Cài đặt thuật toán chuyển đổi Âm lịch Việt Nam sang Dương lịch (chuẩn Hồ Ngọc Đức, múi giờ UTC+7):
  - `jdFromDate(dd, mm, yy)` và `jdToDate(jd)`
  - `getNewMoonDay(k, timeZone)` (tính sóc chuẩn theo thiên văn học Jean Meeus)
  - `getSunLongitude(jdn, timeZone)` (kinh độ Mặt Trời cho trung khí / tháng nhuận)
  - `getLunarMonth11(yy, timeZone)` và `getLeapMonthOffset(a11, timeZone)`
  - `convertLunar2Solar(lunarDay, lunarMonth, lunarYear, lunarLeap, timeZone = 7): [day, month, year]`
- Hàm công khai chính:
  - `getNextHolidayDate(occasion: EventOccasion, now: Date = new Date()): Date | null`
    - Trả về `null` cho `birthday`, `anniversary`, `generic`.
    - Với ngày lễ Dương lịch (`newyear`: 1/1, `reunification`: 30/4, `laborday`: 1/5, `nationalday`: 2/9, `womensday`: 8/3, `childrensday`: 1/6, `vnwomensday`: 20/10, `teachersday`: 20/11, `christmas`: 25/12): tạo `new Date(year, month - 1, day, 0, 0, 0, 0)` cho năm hiện tại; nếu mốc đó `<= now`, chuyển sang `year + 1`.
    - Với ngày lễ Âm lịch (`tet`: 1/1 ÂL, `hungkings`: 10/3 ÂL, `midautumn`: 15/8 ÂL): quy đổi cho `lunarYear = now.getFullYear() - 1`, `now.getFullYear()`, `now.getFullYear() + 1` (lấy ngày Dương lịch đầu tiên có `00:00:00` local time strictly `> now`). Cách duyệt 3 năm âm lịch xử lý an toàn mọi biên chuyển giao tháng 12–tháng 2 (ví dụ ngày 22/12/2026 sẽ tìm đúng Tết Nguyên Đán Đinh Mùi vào 06/02/2027).
  - `getCanChiYear(year: number): string` — tính Can Chi (vd. `2026 -> "Bính Ngọ"`, `2027 -> "Đinh Mùi"`) để hiển thị tinh tế trên biểu tượng Tết Nguyên Đán.

**Hành vi tự điền trong `EventCountdownContext.tsx`:**
- Trong `setDraftField("type", nextType)`:
  - Nếu `prev.name === OCCASION_LABELS[prev.type]`, cập nhật `next.name = OCCASION_LABELS[nextType]` (hành vi cũ).
  - Gọi `const nextHoliday = getNextHolidayDate(nextType)`: nếu khác `null`, tự động cập nhật `next.date = toLocalDateTimeInput(nextHoliday)` và xóa `formError`.
  - Nếu là `birthday`, `anniversary`, `generic`, giữ nguyên `prev.date` để không phá ngày người dùng đang nhập.

### 5.3. Engine hiệu ứng Canvas đa chế độ (`src/lib/celebration/particles.ts`)

Thay vì chỉ có `startFireworks` và `startHighlights`, mở rộng `ParticlesEngine` với một API thống nhất `start(layers: readonly ParticleLayerConfig[])` (đồng thời giữ hoặc ánh xạ sạch cho các chế độ):

```ts
export type ParticleLayerConfig =
    | { mode: "fireworks"; palettes: readonly (readonly string[])[]; density?: "normal" | "festive" }
    | { mode: "petals"; colors: readonly string[]; shape: "blossom" | "rose" | "lotus" | "leaf"; count?: number }
    | { mode: "lanterns"; colors: readonly string[]; count?: number }
    | { mode: "balloons"; colors: readonly string[]; count?: number }
    | { mode: "snow"; colors: readonly string[]; count?: number }
    | { mode: "embers"; colors: readonly string[]; count?: number }
    | { mode: "confetti"; colors: readonly string[] }
    | { mode: "bokeh"; colors: readonly string[] };
```

- **Chạy nhiều lớp đồng thời:** Một vòng `requestAnimationFrame` duy nhất cập nhật và vẽ tuần tự tất cả layer trong `layers` (ví dụ `tet` chạy đồng thời `fireworks` + `petals` hoa mai/đào rơi).
- **Vòng đời:**
  - `fireworks`, `petals`, `lanterns`, `balloons`, `snow`, `embers`: lặp liên tục mượt mà miễn dialog đang mở (`canDraw()` trả `true`), tôn trọng giới hạn hạt hợp lý trên màn hình hẹp (`w < 600`) để giữ 60fps.
  - `confetti` và `bokeh`: giữ đúng hành vi hiện tại của `birthday` và `anniversary`.
- **An toàn tài nguyên:** `stop()` hủy `requestAnimationFrame` và xóa canvas. Khi `prefers-reduced-motion: reduce`, không khởi chạy loop.

### 5.4. Engine âm thanh Web Audio khai báo (`src/lib/celebration/soundtrack.ts`)

- Chuyển các giai điệu sang bảng cấu hình theo `CelebrationThemeId`:
  - Giữ nguyên y hệt nốt, hợp âm và tiếng nổ pháo hoa của `newyear` và `birthday`.
  - Thêm giai điệu riêng cho 11 ngày lễ mới (thời lượng ~10–15 giây mỗi bản, sử dụng `triangle` / `sine` kết hợp hòa âm mềm mại, âm lượng cân bằng `0.43 * volume()`):
    - `tet`: giai điệu ngũ cung mùa xuân rộn ràng + tiếng pháo intro (`withIntro = true`).
    - `hungkings`: giai điệu ngũ cung chậm, sâu lắng (âm sắc `sine` ấm, quãng trầm vang như chuông/trống đồng).
    - `reunification` & `nationalday`: giai điệu nhịp hành khúc hào hùng, sáng rõ + tiếng pháo hoa intro.
    - `laborday`: giai điệu trưởng tươi vui, nhịp nhanh nhẹ.
    - `womensday`, `vnwomensday`, `teachersday`: giai điệu waltz/ballad nhẹ nhàng, du dương (mỗi dịp một câu nhạc khác nhau).
    - `childrensday`: giai điệu vui tươi, nảy nhịp ở quãng cao.
    - `midautumn`: giai điệu ngũ cung rước đèn vui nhộn.
    - `christmas`: giai điệu Giáng sinh kinh điển (Jingle Bells motif gọn).
- Trong `CelebrationDialog.tsx`:
  - `soundWantedRef` mở rộng thành `Partial<Record<CelebrationThemeId, boolean>>` (mặc định `true` cho mọi theme có `hasSound: true`).
  - Nút `#toggle-fireworks`: hiển thị cho mọi theme có layer `fireworks` (giữ nguyên nhãn `"Pháo hoa · Bật/Tắt"`), hoặc đổi thành nút bật/tắt hiệu ứng khi đang ở chế độ preview (`showControls`). Cụ thể: để giữ 100% tương thích smoke test, giữ nguyên `#toggle-fireworks` hiển thị cho các theme có pháo hoa (`newyear`, `tet`, `reunification`, `nationalday`), và với các theme lễ mới không có pháo hoa vẫn có `#toggle-sound` trong `#sound-and-effects`.

### 5.5. Biểu tượng & Giao diện Dialog (`CelebrationEmblem.tsx` + `celebration.css`)

- Tách phần render `#emblem` ra component `src/components/CelebrationEmblem.tsx` để `CelebrationDialog.tsx` gọn gàng.
- Giữ nguyên tuyệt đối markup cho `newyear` (`.mark`), `birthday` (`.birthday-cake` + `.candle-flame`), `anniversary` (`.anniversary-ribbons`).
- Thiết kế inline SVG thẩm mỹ cao (kích thước linh hoạt `clamp(...)`, `aria-hidden="true"`, đổ bóng và animation CSS nhẹ, tắt hoàn toàn khi `prefers-reduced-motion: reduce`) cho 11 ngày lễ mới:
  - `tet`: cụm hoa mai vàng & hoa đào hồng + số năm + tên Can Chi (`2027 · Đinh Mùi`).
  - `hungkings`: họa tiết mặt trống đồng Đông Sơn ánh vàng đồng với vòng sao 12 cánh xoay chậm.
  - `reunification`: ngôi sao vàng 5 cánh tỏa hào quang + huy hiệu `30 · 04`.
  - `laborday`: biểu tượng bình minh & vòng nguyệt quế/bánh răng + `01 · 05`.
  - `nationalday`: ngôi sao vàng lớn trên nền hào quang đỏ thẫm + `02 · 09`.
  - `womensday`: bông hoa hồng cách điệu nở nhẹ với ánh sáng hồng vàng.
  - `childrensday`: chùm 3 bong bóng pastel & ngôi sao nhấp nháy.
  - `midautumn`: mặt trăng rằm vàng ấm + bóng đèn ông sao đung đưa.
  - `vnwomensday`: đóa hoa sen Việt Nam nhiều lớp cánh tỏa sáng.
  - `teachersday`: trang sách mở + bông hoa & ánh sáng ấm áp.
  - `christmas`: bông tuyết / cây thông vàng kim lấp lánh trên nền xanh đêm.
- Mỗi theme có khối CSS `#celebration[data-theme="..."]` định nghĩa `--accent`, `--wash`, màu chữ tiêu đề và màu nút điều khiển phù hợp độ tương phản (WCAG AA).

### 5.6. Giao diện chọn dịp (`CustomSelect.tsx`, `EventPage.tsx`, `EffectsPreviewPage.tsx`)

- **`CustomSelect.tsx`:**
  - Mở rộng `SelectOption<T>` thêm trường tùy chọn `group?: string`.
  - Khi các option có `group`, render tiêu đề nhóm không thể chọn (`.custom-select__group-label`, `role="presentation"`), vẫn giữ chỉ số bàn phím (`ArrowUp`/`ArrowDown`/`Home`/`End`) duyệt mượt qua các option thật, tự động `scrollIntoView({ block: "nearest" })` cho option đang active, và giữ `<select className="sr-only">` đồng bộ hoàn toàn (dùng `<optgroup>` hoặc `<option>` phẳng để smoke test `setInputValue('eventType', ...)` hoạt động không đổi).
- **`EventPage.tsx`:**
  - `EVENT_OCCASION_OPTIONS` liệt kê đủ 15 mục chia 3 nhóm: **Ngày lễ chính thức**, **Ngày lễ văn hóa**, **Dịp cá nhân**.
- **`EffectsPreviewPage.tsx` & `preview.css`:**
  - Lấy metadata trực tiếp từ `CELEBRATION_THEMES` (tránh lặp danh sách ở 2 nơi).
  - Chia lưới nút chọn thành 3 nhóm có tiêu đề nhỏ gọn: **Ngày lễ chính thức (6)**, **Ngày lễ văn hóa (6)**, **Dịp cá nhân (2)**.
  - Cập nhật footer: `"Bản xem thử độc lập · Hầu hết các màn lễ hội đều có hiệu ứng và âm thanh riêng"`.
  - Khi bấm `Xem ngay` hoặc `Đếm ngược 3 giây` cho `tet`, truyền thêm năm của ngày Tết sắp tới (`getNextHolidayDate("tet")`) để hiển thị đúng năm & Can Chi.

---

## 6. Phần để lại cho người triển khai (Left to the Builder)

- Chi tiết tọa độ đường path SVG của từng biểu tượng trong `CelebrationEmblem.tsx`.
- Chi tiết thông số vật lý hạt (tốc độ rơi, biên độ lượn sóng, độ mờ) của 5 chế độ hạt mới trong `particles.ts`.
- Chi tiết từng nốt MIDI và hòa âm cụ thể cho 11 giai điệu mới trong `soundtrack.ts`.
- Tinh chỉnh khoảng cách responsive trên mobile cho lưới 14 preset ở `preview.css`.

---

## 7. Kế hoạch kiểm thử & Xác minh

1. **Unit test lịch Âm & ngày lễ (`src/lib/__tests__/vietnam-holidays.test.ts`):**
   - Kiểm tra đối chiếu chính xác ngày Dương lịch của Tết Nguyên Đán, Giỗ Tổ Hùng Vương (10/3 ÂL), Tết Trung Thu (15/8 ÂL) cho các năm 2025, 2026, 2027, 2028, 2029, 2030 (so với lịch chuẩn Việt Nam).
   - Kiểm tra `getNextHolidayDate` trước ngày lễ, đúng ngày lễ (sau 00:00 phải nhảy sang năm sau), và dịp cuối tháng 12.
   - Kiểm tra `getCanChiYear` cho các năm mẫu.
2. **Unit test UI (`src/components/__tests__/CustomSelect.test.tsx`, `EventPage`):**
   - Kiểm tra `CustomSelect` hiển thị nhóm đúng, điều hướng bàn phím bỏ qua tiêu đề nhóm.
   - Kiểm tra chọn ngày lễ Việt Nam ở `/event` tự động điền ngày gần nhất & tên sự kiện, còn chọn `anniversary`/`birthday` giữ nguyên ngày hiện tại.
3. **Kiểm thử toàn diện:**
   - `npm run typecheck`
   - `npm test`
   - `npm run build`
   - `npm run test:smoke` (xác minh không vỡ bất kỳ kịch bản trình duyệt thật nào).
