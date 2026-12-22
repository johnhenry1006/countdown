# CountDown

Ứng dụng đồng hồ, bấm giờ và đếm ngược trực tuyến viết bằng **React + Vite + TypeScript**, xuất tĩnh hoàn toàn (không cần backend).

## Phát triển & Kiểm thử

Yêu cầu Node.js 22+:

```bash
npm install
npm run dev        # Chạy dev server tại http://localhost:5173
npm run typecheck  # Kiểm tra kiểu TypeScript
npm test           # Chạy unit & integration test (Vitest)
npm run build      # Kiểm tra kiểu và build bản production ra dist/
npm run test:smoke # Chạy kiểm thử E2E bằng headless Chrome trên dist/
```

Với `npm run test:smoke`, nếu Chrome nằm ở đường dẫn khác hãy đặt `CHROME_BIN`, hoặc trỏ tới server riêng qua `COUNTDOWN_BASE_URL` (có dấu `/` ở cuối).

## Triển khai lên HawkHost (Static Hosting)

1. Chạy `npm run build` để tạo thư mục `dist/`.
2. Upload toàn bộ nội dung bên trong `dist/` (bao gồm cả file ẩn `.htaccess`) lên `public_html/` trên HawkHost.
3. File `public/.htaccess` tự động được copy sang `dist/.htaccess` để rewrite mọi đường dẫn sạch (`/clock`, `/timer`, `/event`, `/settings`, `/effects-preview` và các route mở rộng sau này) về `/index.html` khi truy cập trực tiếp hoặc bấm F5.

## Cấu trúc mã nguồn

- `index.html` — Điểm vào Vite, giữ nguyên meta OG/Twitter và favicon (`/assets/icons/favicon.svg`).
- `public/.htaccess` — Cấu hình SPA fallback cho LiteSpeed/Apache (HawkHost).
- `public/assets/` — Tài nguyên tĩnh công khai (`favicon.svg`, `og-image.jpg`, `birthday-cake.webp`, `anniversary-ribbons.webp`).
- `src/lib/` — Các module TypeScript thuần không phụ thuộc React:
  - `time.ts` — Xử lý thời gian, định dạng đồng hồ/ngày Việt Nam, tách giây.
  - `settings-storage.ts` — Đọc/ghi `localStorage` (`countdown.settings`).
  - `wallpaper-storage.ts` — Đọc/ghi hình nền trên `IndexedDB` (`countdown.wallpaper`).
  - `alarm.ts` — Chuông tổng hợp Web Audio 10 giây (24 nhịp 880/1320 Hz).
  - `celebration/` — Chủ đề chúc mừng, hoạt ảnh Canvas (`particles.ts`) và nhạc nền Web Audio (`soundtrack.ts`).
- `src/contexts/` — State dùng chung cấp ứng dụng (`Settings`, `Wallpaper`, `AudioCelebration`, `Timer`, `EventCountdown`) giúp chuyển route không mất trạng thái đang chạy.
- `src/hooks/` — `useTicker`, `useReducedMotion`, `useInteractions` (glow panel & button ripple).
- `src/components/` — `Layout`, `DigitDisplay`, `FxPanel`, `CelebrationDialog`.
- `src/pages/` — 6 trang chức năng: `/` (`HomePage`), `/clock` (`ClockPage`), `/timer` (`TimerPage`), `/event` (`EventPage`), `/settings` (`SettingsPage`), `/effects-preview` (`EffectsPreviewPage`).
- `src/styles/` — Bộ stylesheet giữ nguyên thiết kế V1–V14, cô lập shell chính với `/effects-preview`.
- `tests/celebration-smoke.mjs` — Kiểm thử tích hợp Chrome CDP cho bản build `dist/`.

## Tính năng chính

- **URL sạch & tương thích ngược:** Hỗ trợ `/`, `/clock`, `/timer`, `/event`, `/settings`, `/effects-preview`; tự động chuyển hướng hash cũ (`/#clock` → `/clock`) và `/effects-preview.html` → `/effects-preview`.
- **Xem giờ:** Múi giờ mặc định Việt Nam (GMT+7), hỗ trợ đổi múi giờ trong Cài đặt.
- **Đếm giờ:** Bấm giờ và đếm ngược, giữ nguyên trạng thái khi chuyển giữa các trang.
- **Đếm ngược sự kiện & Màn chúc mừng:** Hỗ trợ Năm mới, Sinh nhật, Ngày kỷ niệm và Sự kiện khác (chỉ báo chuông). Pháo hoa, confetti và nhạc nền Web Audio tôn trọng cài đặt âm thanh và `prefers-reduced-motion`.
- **Hình nền tùy chỉnh:** Chọn ảnh JPG/PNG/WebP và chỉnh độ tối ngay trên trình duyệt (lưu trong IndexedDB, không tải lên máy chủ).
