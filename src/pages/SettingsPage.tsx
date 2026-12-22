import { useEffect, useRef, useState } from "react";
import { CustomSelect, type SelectOption } from "../components/CustomSelect";
import { useAudioCelebration } from "../contexts/AudioCelebrationContext";
import { useSettings } from "../contexts/SettingsContext";
import { useWallpaper } from "../contexts/WallpaperContext";
import type { TimeZoneId } from "../lib/settings-storage";

const TIME_ZONE_OPTIONS: readonly SelectOption<TimeZoneId>[] = [
    { value: "Asia/Ho_Chi_Minh", label: "Việt Nam (GMT+7)" },
    { value: "Asia/Tokyo", label: "Tokyo" },
    { value: "Europe/London", label: "London" },
    { value: "America/New_York", label: "New York" },
    { value: "UTC", label: "UTC" },
];

export function SettingsPage() {
    const {
        settings,
        setZone,
        setAlarmEnabled,
        toggleAlarmEnabled,
        setAlarmVolume,
        toggleCelebrationAudio,
    } = useSettings();
    const { ring, stopAllAudio, unlockAudio } = useAudioCelebration();
    const { hasWallpaper, shade, status, pickFile, setShade, commitShade, resetWallpaper } =
        useWallpaper();

    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const pickBtnRef = useRef<HTMLButtonElement | null>(null);
    const resetBtnRef = useRef<HTMLButtonElement | null>(null);
    const shadeInputRef = useRef<HTMLInputElement | null>(null);
    const [soundTestLabel, setSoundTestLabel] = useState("Nghe thử (10s)");

    useEffect(() => {
        const el = shadeInputRef.current;
        if (!el) return;
        const onNativeChange = () => commitShade();
        el.addEventListener("change", onNativeChange);
        return () => el.removeEventListener("change", onNativeChange);
    }, [commitShade]);

    const handleSoundToggle = () => {
        const nextEnabled = !settings.alarmEnabled;
        toggleAlarmEnabled();
        if (nextEnabled) {
            void unlockAudio();
        }
    };

    const handleSoundTest = async () => {
        if (!settings.alarmEnabled) {
            setAlarmEnabled(true);
        }
        if (await unlockAudio()) {
            setSoundTestLabel("Nghe thử (10s)");
            ring({ enabled: true });
        } else {
            setSoundTestLabel("Không thể phát âm thanh");
        }
    };

    const handleCelebrationSoundToggle = () => {
        const nextEnabled = !settings.celebrationAudioEnabled;
        toggleCelebrationAudio();
        if (nextEnabled && settings.alarmEnabled && settings.alarmVolume > 0) {
            void unlockAudio();
        }
    };

    const handleResetWallpaper = () => {
        if (document.activeElement === resetBtnRef.current) {
            pickBtnRef.current?.focus();
        }
        resetWallpaper();
    };

    const volumePercent = Math.round(settings.alarmVolume * 100);

    return (
        <section id="settings" className="page">
            <div className="intro">
                <span className="eyebrow">⚙ &nbsp; TÙY CHỈNH</span>
                <h1>
                    Cài <em>đặt</em>
                </h1>
                <p>Cá nhân hóa đồng hồ theo cách của bạn.</p>
            </div>
            <div className="panel settings-panel">
                <section className="setting-group">
                    <h2>Hình nền</h2>
                    <p>Dùng một ảnh cho tất cả các tab. Ảnh chỉ lưu trên trình duyệt này.</p>
                    <div className="wallpaper-actions">
                        <input
                            ref={fileInputRef}
                            id="wallpaperFile"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            hidden
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = "";
                                if (file) {
                                    void pickFile(file);
                                }
                            }}
                        />
                        <button
                            ref={pickBtnRef}
                            type="button"
                            className="btn primary"
                            id="wallpaperPick"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            Chọn ảnh từ máy
                        </button>
                        <button
                            ref={resetBtnRef}
                            type="button"
                            className="btn"
                            id="wallpaperReset"
                            disabled={!hasWallpaper}
                            onClick={handleResetWallpaper}
                        >
                            Khôi phục mặc định
                        </button>
                    </div>
                    <label className="volume-setting wallpaper-shade" htmlFor="wallpaperShade">
                        Độ tối
                        <input
                            ref={shadeInputRef}
                            id="wallpaperShade"
                            type="range"
                            min={0}
                            max={90}
                            value={shade}
                            disabled={!hasWallpaper}
                            onInput={(e) => setShade(Number(e.currentTarget.value))}
                            onChange={(e) => setShade(Number(e.currentTarget.value))}
                        />
                        <output id="wallpaperShadeValue" htmlFor="wallpaperShade">
                            {shade}%
                        </output>
                    </label>
                    <p id="wallpaperStatus" role="status">
                        {status}
                    </p>
                </section>
                <section className="setting-group">
                    <h2>◷ Múi giờ</h2>
                    <p>Áp dụng cho trang Xem giờ.</p>
                    <div className="clock-toolbar">
                        <div className="clock-zone">
                            <span id="zoneLabel">Múi giờ</span>
                            <CustomSelect
                                id="zone"
                                ariaLabelledBy="zoneLabel"
                                value={settings.zone}
                                options={TIME_ZONE_OPTIONS}
                                onChange={(val) => setZone(val)}
                            />
                        </div>
                    </div>
                </section>
                <section className="setting-group">
                    <h2>♪ Âm thanh thông báo</h2>
                    <p>Chuông báo khi hết giờ và nhạc chúc mừng khi đến thời điểm sự kiện.</p>
                    <div className="sound-settings">
                        <button
                            type="button"
                            className="btn sound-toggle"
                            aria-pressed={settings.alarmEnabled}
                            onClick={handleSoundToggle}
                        >
                            {settings.alarmEnabled ? "♪ Âm thanh: Bật" : "♪ Âm thanh: Tắt"}
                        </button>
                        <button
                            type="button"
                            className="btn sound-test"
                            onClick={() => void handleSoundTest()}
                        >
                            {soundTestLabel}
                        </button>
                        <button
                            type="button"
                            id="stopSound"
                            className="btn"
                            onClick={stopAllAudio}
                        >
                            Dừng chuông
                        </button>
                    </div>
                    <div className="volume-row">
                        <label className="volume-setting">
                            Âm lượng
                            <input
                                className="alarm-volume"
                                type="range"
                                min={0}
                                max={100}
                                value={volumePercent}
                                aria-label="Âm lượng chuông"
                                onChange={(e) => setAlarmVolume(Number(e.target.value) / 100)}
                            />
                            <output>{volumePercent}%</output>
                        </label>
                    </div>
                </section>
                <section className="setting-group">
                    <h2>✦ Hiệu ứng chúc mừng</h2>
                    <p>Âm thanh chúc mừng dùng chung mức âm lượng ở trên.</p>
                    <div className="celebration-settings">
                        <button
                            type="button"
                            className="btn"
                            id="settingsCelebrationSound"
                            aria-pressed={settings.celebrationAudioEnabled}
                            onClick={handleCelebrationSoundToggle}
                        >
                            {"Âm thanh: " + (settings.celebrationAudioEnabled ? "Bật" : "Tắt")}
                        </button>
                    </div>
                </section>
            </div>
        </section>
    );
}
