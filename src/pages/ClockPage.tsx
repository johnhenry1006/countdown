import { DigitDisplay } from "../components/DigitDisplay";
import { FxPanel } from "../components/FxPanel";
import { useSettings } from "../contexts/SettingsContext";
import { useTicker } from "../hooks/useTicker";
import { formatClockParts, formatDateVi } from "../lib/time";

export function ClockPage() {
    const { settings } = useSettings();
    const nowMs = useTicker(150);
    const now = new Date(nowMs);
    const parts = formatClockParts(now, settings.zone);
    const dateText = formatDateVi(now, settings.zone);

    return (
        <section id="clock" className="page">
            <div className="intro">
                <span className="eyebrow">◴ &nbsp; XEM GIỜ HIỆN TẠI</span>
                <h1>
                    Giờ <em>hiện tại</em>
                </h1>
                <p>Cập nhật thời gian theo múi giờ bạn chọn.</p>
            </div>
            <div className="clock-meta">
                <span id="dateText">{dateText}</span>
            </div>
            <FxPanel>
                <DigitDisplay id="clockDigits" values={parts} />
            </FxPanel>
            <div className="features">
                <article>
                    <i>◷</i>
                    <div>
                        <strong>Thời gian thực</strong>
                        <small>Cập nhật mỗi giây</small>
                    </div>
                </article>
                <article>
                    <i>◎</i>
                    <div>
                        <strong>Đồng hồ thế giới</strong>
                        <small>Chọn múi giờ linh hoạt</small>
                    </div>
                </article>
                <article>
                    <i>▣</i>
                    <div>
                        <strong>Định dạng 24 giờ</strong>
                        <small>Rõ ràng, dễ đọc</small>
                    </div>
                </article>
            </div>
        </section>
    );
}
