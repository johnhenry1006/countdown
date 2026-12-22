import { Link } from "react-router-dom";
import { DigitDisplay } from "../components/DigitDisplay";
import { FxPanel } from "../components/FxPanel";
import { useEventCountdown } from "../contexts/EventCountdownContext";
import { splitSeconds } from "../lib/time";

export function HomePage() {
    const { homeSeconds, homeEnding, setSetupOpen } = useEventCountdown();

    return (
        <section id="home" className="page">
            <div className="hero">
                <div>
                    <span className="eyebrow">◴ &nbsp; LÀM CHỦ THỜI GIAN</span>
                    <h1>
                        Mỗi khoảnh khắc
                        <br />
                        đều <em>đáng giá.</em>
                    </h1>
                    <p>
                        Đếm ngược đến sự kiện đặc biệt, xem giờ hiện tại và theo dõi thời gian của
                        bạn đến từng giây.
                    </p>
                </div>
                <div className="art" aria-hidden="true">
                    <svg viewBox="0 0 300 300">
                        <defs>
                            <linearGradient id="metal" x2="1" y2="1">
                                <stop stopColor="#ffb7b7" />
                                <stop offset=".4" stopColor="#a40917" />
                                <stop offset="1" stopColor="#31070b" />
                            </linearGradient>
                        </defs>
                        <g transform="rotate(12 150 150)">
                            <path
                                d="M85 38 Q85 100 150 150 Q215 200 215 262 L85 262 Q85 200 150 150 Q215 100 215 38Z"
                                fill="#211012"
                                stroke="url(#metal)"
                                strokeWidth="7"
                            />
                            <path
                                d="M98 75 Q150 90 202 75 Q190 120 150 146 Q110 120 98 75M100 251 Q150 180 200 251Z"
                                fill="#e31626"
                            />
                            <path
                                d="M150 150V220"
                                stroke="#ff3347"
                                strokeWidth="3"
                                strokeDasharray="3 5"
                            />
                            <rect x="66" y="24" width="168" height="18" rx="9" fill="url(#metal)" />
                            <rect
                                x="66"
                                y="258"
                                width="168"
                                height="18"
                                rx="9"
                                fill="url(#metal)"
                            />
                        </g>
                    </svg>
                </div>
            </div>
            <h2 className="clock-caption">Sự kiện tiếp theo · Năm mới</h2>
            <FxPanel className="home-panel" ending={homeEnding} endingSecond={homeSeconds}>
                <DigitDisplay id="homeDigits" values={splitSeconds(homeSeconds, true)} showDays />
            </FxPanel>
            <div className="clock-link">
                <Link
                    id="eventSetupLink"
                    to="/event"
                    className="sub-link"
                    onClick={(e) => {
                        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
                            return;
                        }
                        setSetupOpen(true);
                    }}
                >
                    Tạo sự kiện của bạn →
                </Link>
            </div>
        </section>
    );
}
