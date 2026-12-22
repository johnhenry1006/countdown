# Thiết kế Refactor CountDown sang React + Vite (TypeScript)

**Ngày:** 2026-12-22  
**Phạm vi:** Dự án (chuyển đổi toàn bộ frontend từ HTML/CSS/JS thuần sang React + Vite + TypeScript)

---

## 1. Mục đích và lý do (Intent & Why)

CountDown hiện là một ứng dụng web tĩnh thuần HTML/CSS/JS (~3.800 dòng) tổ chức bằng các module IIFE gắn vào `window.Countdown`, định tuyến bằng URL hash (`#home`, `#clock`, `#timer`, `#event`, `#settings`), không có build step.

Người dùng muốn **mở rộng thêm các tính năng frontend mới** cho CountDown trong tương lai (hiện tại **chưa cần backend**), đồng thời hỗ trợ **đường dẫn URL sạch dạng `/aa`, `/vv`, `/nn`** và tiếp tục triển khai tĩnh lên **HawkHost** (shared hosting LiteSpeed/Apache).

Mục tiêu của đợt refactor này là dựng nền tảng kiến trúc hiện đại, rõ ràng, có kiểu dữ liệu (TypeScript) và tách biệt tốt giữa UI và engine trình duyệt, trong khi giữ nguyên 100% tính năng, trải nghiệm và giao diện đã hoàn thiện của bản hiện tại.

---

## 2. Mục tiêu, Phi mục tiêu và Phản mục tiêu

### Mục tiêu (Goals)
- Chuyển toàn bộ ứng dụng sang **React + Vite + TypeScript** với client-side routing (`react-router-dom`) hỗ trợ URL sạch dạng `/...`.
- Bảo toàn 100% tính năng và hành vi hiện tại:
  - 5 màn hình chính: Trang chủ (`/`), Xem giờ (`/clock`), Đếm giờ (`/timer`), Đếm ngược sự kiện (`/event`), Cài đặt (`/settings`).
  - Trang xem thử hiệu ứng (`/effects-preview`).
  - Engine Web Audio: chuông báo 10 giây (24 nhịp 880/1320 Hz), nhạc chúc mừng Năm mới & Sinh nhật, tôn trọng cài đặt bật/tắt và âm lượng.
  - Engine Canvas: pháo hoa Năm mới, confetti Sinh nhật, hạt sáng Ngày kỷ niệm, tôn trọng `prefers-reduced-motion`.
  - Lưu cài đặt vào `localStorage` (`countdown.settings`) và lưu hình nền + độ tối vào `IndexedDB` (`countdown.wallpaper`), giữ nguyên cấu trúc key để không mất dữ liệu người dùng cũ.
  - Hiệu ứng tương tác chuột trên panel (`.fx-panel` glow `--x`, `--y`, `--glow`) và ripple khi bấm nút (`.fx-ripple`).
- Bảo toàn giao diện, bố cục desktop/mobile và các thông số responsive đã kiểm chứng ở V1–V14.
- Sẵn sàng triển khai lên **HawkHost**: build ra thư mục tĩnh `dist/` kèm `public/.htaccess` cấu hình SPA fallback để truy cập trực tiếp hoặc F5 tại mọi route `/...` đều hoạt động.
- Cập nhật hệ thống kiểm thử: unit test (Vitest) cho logic thuần và smoke test Chrome (`tests/celebration-smoke.mjs`) chạy trên bản build mới.

### Phi mục tiêu (Non-goals)
- Không thêm backend, database máy chủ, hay API.
- Không thêm tính năng người dùng mới trong đợt refactor này (chỉ dựng nền để các đợt sau thêm tính năng dễ dàng).
- Không thiết kế lại giao diện hoặc chuyển sang Tailwind CSS / UI kit khác.

### Phản mục tiêu (Anti-goals)
- Không làm vỡ trạng thái liên tục khi chuyển route: timer đang chạy hoặc `AudioContext` đã unlock không bị reset khi người dùng chuyển giữa `/timer`, `/clock`, `/settings`, v.v.
- Không làm xung đột CSS giữa trang chính và trang `/effects-preview`.
- Không làm hỏng các đường dẫn cũ: URL hash cũ (`/#clock`, `/#timer`, `/#event`, `/#settings`) và `/effects-preview.html` phải tự động chuyển hướng sang route sạch tương ứng.
- Không thay đổi đường dẫn công khai của ảnh chia sẻ `/assets/images/og-image.jpg` và favicon `/assets/icons/favicon.svg`.

---

## 3. Ràng buộc (Constraints)

- **Hosting:** HawkHost (LiteSpeed/Apache hỗ trợ `.htaccess`), triển khai bằng cách upload thư mục `dist/` lên `public_html`.
- **Không backend:** Toàn bộ dữ liệu lưu ở trình duyệt (`localStorage`, `IndexedDB`). Đồng hồ và timer dùng giờ thiết bị.
- **Trình duyệt & kiểm thử:** Tiếp tục hỗ trợ kiểm thử tự động bằng Node.js 22+ và headless Chrome qua CDP.
- **Dữ liệu cũ của người dùng:** Giữ nguyên key `localStorage` (`countdown.settings`) và IndexedDB (`countdown.wallpaper`, object store `appearance`, key `wallpaper`).

---

## 4. Các phương án đã cân nhắc (Approaches)

| Phương án | Điểm mạnh | Đánh đổi |
|---|---|---|
| **1. React + Vite (TypeScript)** *(Đã chọn)* | Khớp 100% với bản chất app tương tác real-time trên trình duyệt (150ms ticker, Web Audio, Canvas, IndexedDB). Chuyển route giữ nguyên state timer và `AudioContext`. Build nhanh, gọn, hỗ trợ URL `/...` trên HawkHost qua `.htaccess`. | Không có SSR mặc định cho SEO nhiều trang nội dung; nếu sau này cần backend thật sự cần tách API riêng. |
| **2. Next.js (`output: 'export'`)** | Mỗi route cố định build ra file HTML riêng, mở đường sẵn nếu cần backend/SSR trong tương lai gần. | Hầu hết component vẫn phải `"use client"`, dễ dính hydration mismatch với thời gian thực và `localStorage`, cấu hình và build nặng hơn khi chưa dùng server. |
| **3. Astro + React Islands** | Xuất HTML tĩnh siêu nhẹ, mạnh về SEO nhiều trang nội dung. | Mô hình multi-page/islands khiến việc chia sẻ state liên tục giữa các tab (timer đang chạy, `AudioContext`, cài đặt tức thì) phức tạp hơn nhiều. |

**Lựa chọn của người dùng:** Phương án 1 (**React + Vite + TypeScript**) cho triển khai tĩnh trên HawkHost.

---

## 5. Kiến trúc hệ thống (Architecture Decisions)

### 5.1. Định tuyến (Routing) — *Đề xuất đã chốt*
Dùng `BrowserRouter` (`react-router-dom`) với các route:
- `/` — Trang chủ (Hero + đếm ngược Năm mới mặc định + link sang `/event` có mở sẵn form thiết lập)
- `/clock` — Xem giờ hiện tại theo múi giờ
- `/timer` — Bấm giờ (stopwatch) & Đếm ngược (countdown)
- `/event` — Đếm ngược sự kiện tùy chỉnh
- `/settings` — Cài đặt (Hình nền, Múi giờ, Âm thanh thông báo, Hiệu ứng chúc mừng)
- `/effects-preview` — Xưởng hiệu ứng độc lập (tách layout riêng khỏi shell chính)
- **Tương thích ngược & Fallback:**
  - Nếu truy cập `/` kèm hash `#clock`, `#timer`, `#event`, `#settings` → tự động `navigate` (replace) sang `/clock`, `/timer`, `/event`, `/settings`; `#home` → `/`.
  - `/effects-preview.html` → redirect sang `/effects-preview`.
  - Mọi route không khớp (`*`) → chuyển về `/` (dễ mở rộng thêm các route mới như `/aa`, `/vv`, `/nn` sau này chỉ bằng cách khai báo thêm `<Route>`).

### 5.2. Cấu hình triển khai HawkHost (`public/.htaccess`)
Đặt sẵn `public/.htaccess` (Vite tự copy vào `dist/.htaccess` khi build):
```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```
Đặt các static asset công khai (`favicon.svg`, `og-image.jpg`, `birthday-cake.webp`, `anniversary-ribbons.webp`) trong `public/assets/...` để giữ nguyên đường dẫn `/assets/...` trên cả môi trường dev và production.

### 5.3. Phân lớp mã nguồn & Tách Engine thuần
Tổ chức theo cấu trúc rõ ràng, sẵn sàng thêm feature mới:
- `src/lib/` — Các module TypeScript thuần, **không phụ thuộc React** (dễ unit test và tái sử dụng):
  - `time.ts`: `pad`, `splitSeconds`, `formatClockParts`, `formatDateVi`, `toLocalDateTimeInput`, `getNextNewYear`.
  - `alarm.ts`: Web Audio oscillator engine (unlock, ring 10s / 24 nhịp, stop, expose `AudioContext`).
  - `wallpaper-storage.ts`: Lớp truy cập IndexedDB (`countdown.wallpaper` / `appearance` / `wallpaper`).
  - `celebration/particles.ts`: Canvas engine (pháo hoa Năm mới, confetti Sinh nhật, hạt sáng Kỷ niệm).
  - `celebration/soundtrack.ts`: Web Audio nhạc nền Năm mới & Sinh nhật.
  - `celebration/themes.ts`: Cấu hình các chủ đề chúc mừng (`newyear`, `birthday`, `anniversary`).
- `src/contexts/` — State dùng chung ở cấp ứng dụng (không mất khi đổi route):
  - `SettingsContext.tsx`: `zone`, `alarmEnabled`, `alarmVolume`, `celebrationAudioEnabled` + đồng bộ `localStorage` (`countdown.settings`).
  - `WallpaperContext.tsx`: Quản lý ảnh nền (Blob + ObjectURL), độ tối (`0..90`, mặc định `68`), trạng thái lưu, cập nhật `document.body.classList.toggle("has-wallpaper")` và CSS vars `--wallpaper-image`, `--wallpaper-shade`.
  - `AudioCelebrationContext.tsx`: Sở hữu instance `alarm`, điều phối `CelebrationDialog` toàn cục (cho app chính với `showControls={false}`), mở khóa audio ở lần click đầu tiên, cung cấp `ring`, `stopAllAudio`, `openCelebration`, `unlockAudio`.
  - `TimerContext.tsx`: Giữ trạng thái đồng hồ bấm giờ / đếm ngược (`mode`, `running`, `acc`, `started`, `total`, `finished`, `durationInputs`, `status`) ở cấp App để chuyển tab sang `/clock` hay `/settings` rồi quay lại `/timer` vẫn chạy tiếp liên tục.
  - `EventCountdownContext.tsx`: Giữ trạng thái sự kiện đang đếm ngược (`appliedEvent`, `eventArmed`, `builtInNewYearReached`, form draft state) để sự kiện đã áp dụng vẫn kích hoạt chúc mừng hoặc chuông báo đúng thời điểm dù người dùng đang ở tab khác.
- `src/hooks/`:
  - `useTicker.ts`: Nhịp cập nhật `150ms` dùng chung cho đồng hồ, timer và event countdown.
  - `useReducedMotion.ts`: Theo dõi `prefers-reduced-motion: reduce`.
  - `useButtonRipple.ts` & `usePanelGlow.ts`: Hiệu ứng tương tác chuột trên `.fx-panel` và ripple trên nút (tôn trọng reduced motion).
- `src/components/`:
  - `Layout.tsx`: Header, Navigation (5 link dùng `NavLink`), Main, `GeneralFeatures` (ẩn ở `/clock` và `/settings`), Footer.
  - `DigitDisplay.tsx`: Component hiển thị cụm ô số (`Ngày`, `Giờ`, `Phút`, `Giây` hoặc `Giờ`, `Phút`, `Giây`), tự đặt `--digit-count` khi độ dài chuỗi số thay đổi để không xuống dòng với số lớn (`999`, `12345`).
  - `CelebrationDialog.tsx`: Component `<dialog id="celebration">` dùng chung cho cả app chính (`showControls={false}`) và `/effects-preview` (`showControls={true}`), gắn Canvas particles và Soundtrack, khôi phục focus về phần tử kích hoạt khi đóng.
- `src/pages/`:
  - `HomePage.tsx`
  - `ClockPage.tsx`
  - `TimerPage.tsx`
  - `EventPage.tsx`
  - `SettingsPage.tsx`
  - `EffectsPreviewPage.tsx`

### 5.4. Chiến lược CSS (Chống xung đột giữa App chính và Effects Preview)
- Giữ nguyên bộ CSS hiện tại, di chuyển vào `src/styles/`:
  - `base.css`, `responsive.css`, `clock.css`, `settings.css`, `pages.css`, `celebration.css`, `preview.css`.
- **Xử lý cô lập style cho `/effects-preview`:**
  - Hiện tại `base.css` và `preview.css` cùng định nghĩa style trực tiếp trên `body`, `header`, `main`, `footer`, `.hero`, `.digits`.
  - Trong React SPA, gắn class `data-app-shell="main"` lên `document.body` khi ở app chính và `data-app-shell="preview"` khi ở `/effects-preview` (hoặc scope các selector chung của `preview.css` dưới `.preview-shell` và chỉ áp dụng lớp nền body phù hợp).
  - Đảm bảo màn chúc mừng (`celebration.css`) luôn hoạt động đồng nhất ở cả hai shell và **không** bị dính hình nền tùy chọn (`body.has-wallpaper::before`) khi mở dialog.

---

## 6. Chiến lược kiểm thử (Testing)

- **Unit tests (Vitest):** Kiểm tra các module thuần trong `src/lib/` (`splitSeconds`, `pad`, `getNextNewYear`, `toLocalDateTimeInput`, đọc/ghi settings an toàn khi `localStorage` bị chặn hoặc dữ liệu hỏng).
- **End-to-end Smoke Test (Chrome CDP):**
  - Cập nhật `tests/celebration-smoke.mjs` để chạy trên bản build Vite (tự khởi chạy HTTP static server từ `dist/` hoặc dùng `COUNTDOWN_BASE_URL` có hỗ trợ SPA fallback) thay vì `file://`.
  - Kiểm tra đầy đủ các kịch bản hiện có với URL sạch (`/clock`, `/timer`, `/event`, `/settings`, `/effects-preview`) cùng redirect hash cũ (`/#clock` → `/clock`), đo kích thước đồng hồ desktop/mobile, form sự kiện, chúc mừng, timer, hình nền IndexedDB, reduced motion và không có lỗi runtime.
- **Typecheck & Build check:** `tsc --noEmit` và `vite build` phải pass không lỗi.

---

## 7. Những phần để ngỏ cho bước lập kế hoạch & triển khai (Left to the Builder)

- Cách tổ chức chi tiết bên trong từng file component và custom hook.
- Cấu hình cụ thể của `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`.
- Quyết định giữ hay xoá các file cũ (`src/js/*`, `src/css/*`, `effects-preview.html`) sau khi migration hoàn tất và toàn bộ test đã pass (mặc định: dọn sạch mã cũ để repo không bị trùng lặp hai phiên bản).
- Cập nhật `README.md` với hướng dẫn phát triển (`npm run dev`), build (`npm run build`), test (`npm test`, `npm run test:smoke`) và upload `dist/` lên HawkHost.
