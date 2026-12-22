import { CELEBRATION_IMAGES, type CelebrationThemeId } from "../lib/celebration/themes";
import { getCanChiYear } from "../lib/vietnam-holidays";

export interface CelebrationEmblemProps {
    theme: CelebrationThemeId;
    year: number;
}

export function CelebrationEmblem({ theme, year }: CelebrationEmblemProps) {
    switch (theme) {
        case "newyear":
            return <div className="mark">{year}</div>;

        case "birthday":
            return (
                <div className="birthday-cake">
                    <img
                        src={CELEBRATION_IMAGES.birthdayCake}
                        width={596}
                        height={690}
                        alt=""
                    />
                    <span className="candle-flame" />
                </div>
            );

        case "anniversary":
            return (
                <img
                    className="anniversary-ribbons"
                    src={CELEBRATION_IMAGES.anniversaryRibbons}
                    width={800}
                    height={279}
                    alt=""
                />
            );

        case "tet":
            return (
                <div className="holiday-emblem holiday-emblem--tet">
                    <svg className="holiday-svg" viewBox="0 0 220 140" fill="none">
                        <defs>
                            <linearGradient id="tetGold" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="#fff4b8" />
                                <stop offset="55%" stopColor="#ffd166" />
                                <stop offset="100%" stopColor="#e58e26" />
                            </linearGradient>
                            <radialGradient id="tetGlow" cx="50%" cy="50%" r="50%">
                                <stop offset="0%" stopColor="#ffcf56" stopOpacity="0.45" />
                                <stop offset="100%" stopColor="#ffcf56" stopOpacity="0" />
                            </radialGradient>
                        </defs>
                        <circle cx="110" cy="70" r="62" fill="url(#tetGlow)" />
                        {/* Apricot blossom (left) */}
                        <g transform="translate(46 66)">
                            {[0, 72, 144, 216, 288].map((deg) => (
                                <ellipse
                                    key={deg}
                                    cx="0"
                                    cy="-13"
                                    rx="7"
                                    ry="11"
                                    fill="#ffd84d"
                                    transform={`rotate(${deg})`}
                                />
                            ))}
                            <circle r="5" fill="#d95d1e" />
                        </g>
                        {/* Peach blossom (right) */}
                        <g transform="translate(174 66)">
                            {[0, 72, 144, 216, 288].map((deg) => (
                                <ellipse
                                    key={deg}
                                    cx="0"
                                    cy="-13"
                                    rx="7"
                                    ry="11"
                                    fill="#ff8fb8"
                                    transform={`rotate(${deg})`}
                                />
                            ))}
                            <circle r="5" fill="#fff0a6" />
                        </g>
                        {/* Central ornamental ring */}
                        <circle cx="110" cy="70" r="46" stroke="url(#tetGold)" strokeWidth="2.5" />
                        <circle
                            cx="110"
                            cy="70"
                            r="39"
                            stroke="#ffd87a"
                            strokeOpacity="0.55"
                            strokeWidth="1.2"
                            strokeDasharray="4 4"
                        />
                        <text
                            x="110"
                            y="68"
                            textAnchor="middle"
                            fill="url(#tetGold)"
                            fontFamily="Georgia, serif"
                            fontSize="28"
                            fontWeight="700"
                        >
                            {year}
                        </text>
                        <text
                            x="110"
                            y="90"
                            textAnchor="middle"
                            fill="#ffe7b3"
                            fontFamily="system-ui, sans-serif"
                            fontSize="11.5"
                            fontWeight="700"
                            letterSpacing="1.6"
                        >
                            {getCanChiYear(year).toUpperCase()}
                        </text>
                    </svg>
                </div>
            );

        case "hungkings":
            return (
                <div className="holiday-emblem holiday-emblem--hungkings">
                    <svg className="holiday-svg holiday-spin-slow" viewBox="0 0 180 180" fill="none">
                        <defs>
                            <radialGradient id="drumGold" cx="50%" cy="50%" r="50%">
                                <stop offset="0%" stopColor="#fff0b8" />
                                <stop offset="55%" stopColor="#d99a3e" />
                                <stop offset="100%" stopColor="#7a4a16" />
                            </radialGradient>
                        </defs>
                        <circle cx="90" cy="90" r="80" stroke="#e4ae52" strokeWidth="2.5" strokeOpacity="0.9" />
                        <circle
                            cx="90"
                            cy="90"
                            r="68"
                            stroke="#f6cf7f"
                            strokeWidth="1.5"
                            strokeDasharray="6 5"
                            strokeOpacity="0.7"
                        />
                        <circle cx="90" cy="90" r="52" stroke="#d99a3e" strokeWidth="2" strokeOpacity="0.85" />
                        {/* 12-ray Dong Son sun */}
                        {Array.from({ length: 12 }, (_, idx) => (
                            <polygon
                                key={idx}
                                points="90,26 96,74 84,74"
                                fill="url(#drumGold)"
                                transform={`rotate(${idx * 30} 90 90)`}
                            />
                        ))}
                        <circle cx="90" cy="90" r="21" fill="url(#drumGold)" stroke="#fff3c4" strokeWidth="1.5" />
                    </svg>
                    <div className="holiday-badge">10 · 03 ÂM LỊCH</div>
                </div>
            );

        case "reunification":
            return (
                <div className="holiday-emblem holiday-emblem--star">
                    <svg className="holiday-svg holiday-pulse" viewBox="0 0 180 150" fill="none">
                        <defs>
                            <linearGradient id="star304" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="#fff6b8" />
                                <stop offset="50%" stopColor="#ffd700" />
                                <stop offset="100%" stopColor="#f39c12" />
                            </linearGradient>
                            <radialGradient id="halo304" cx="50%" cy="50%" r="50%">
                                <stop offset="0%" stopColor="#ff4747" stopOpacity="0.55" />
                                <stop offset="100%" stopColor="#ff4747" stopOpacity="0" />
                            </radialGradient>
                        </defs>
                        <circle cx="90" cy="75" r="68" fill="url(#halo304)" />
                        <polygon
                            points="90,16 105,58 150,58 113,84 127,128 90,101 53,128 67,84 30,58 75,58"
                            fill="url(#star304)"
                            stroke="#fff5c0"
                            strokeWidth="1.5"
                        />
                    </svg>
                    <div className="holiday-badge">30 · 04</div>
                </div>
            );

        case "laborday":
            return (
                <div className="holiday-emblem holiday-emblem--laborday">
                    <svg className="holiday-svg" viewBox="0 0 180 150" fill="none">
                        <defs>
                            <linearGradient id="laborSun" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#fff3b0" />
                                <stop offset="100%" stopColor="#ff884d" />
                            </linearGradient>
                        </defs>
                        {Array.from({ length: 12 }, (_, idx) => (
                            <line
                                key={idx}
                                x1="90"
                                y1="22"
                                x2="90"
                                y2="38"
                                stroke="#ffd166"
                                strokeWidth="3.5"
                                strokeLinecap="round"
                                transform={`rotate(${idx * 30} 90 78)`}
                            />
                        ))}
                        <circle cx="90" cy="78" r="34" fill="url(#laborSun)" />
                        <circle cx="90" cy="78" r="22" stroke="#fff6d6" strokeWidth="2.5" strokeDasharray="7 5" />
                    </svg>
                    <div className="holiday-badge">01 · 05</div>
                </div>
            );

        case "nationalday":
            return (
                <div className="holiday-emblem holiday-emblem--star">
                    <svg className="holiday-svg holiday-pulse" viewBox="0 0 200 155" fill="none">
                        <defs>
                            <linearGradient id="vnStar" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="#fff7bf" />
                                <stop offset="50%" stopColor="#ffda1a" />
                                <stop offset="100%" stopColor="#e69d00" />
                            </linearGradient>
                            <radialGradient id="vnHalo" cx="50%" cy="50%" r="50%">
                                <stop offset="0%" stopColor="#e6192e" stopOpacity="0.65" />
                                <stop offset="100%" stopColor="#e6192e" stopOpacity="0" />
                            </radialGradient>
                        </defs>
                        <circle cx="100" cy="78" r="72" fill="url(#vnHalo)" />
                        <circle cx="100" cy="78" r="56" stroke="#ffd84d" strokeOpacity="0.5" strokeWidth="1.5" />
                        <polygon
                            points="100,20 115,61 158,61 123,87 136,130 100,104 64,130 77,87 42,61 85,61"
                            fill="url(#vnStar)"
                            stroke="#fff6cc"
                            strokeWidth="1.5"
                        />
                    </svg>
                    <div className="holiday-badge">02 · 09</div>
                </div>
            );

        case "womensday":
            return (
                <div className="holiday-emblem holiday-emblem--floral">
                    <svg className="holiday-svg holiday-float" viewBox="0 0 180 155" fill="none">
                        <defs>
                            <radialGradient id="roseGrad" cx="50%" cy="45%" r="55%">
                                <stop offset="0%" stopColor="#ffd6e7" />
                                <stop offset="55%" stopColor="#ff6fa5" />
                                <stop offset="100%" stopColor="#b8235a" />
                            </radialGradient>
                        </defs>
                        {/* Outer petals */}
                        {[0, 60, 120, 180, 240, 300].map((deg) => (
                            <ellipse
                                key={deg}
                                cx="90"
                                cy="50"
                                rx="20"
                                ry="30"
                                fill="url(#roseGrad)"
                                fillOpacity="0.88"
                                transform={`rotate(${deg} 90 78)`}
                            />
                        ))}
                        {/* Inner swirl petals */}
                        {[30, 102, 174, 246, 318].map((deg) => (
                            <ellipse
                                key={deg}
                                cx="90"
                                cy="63"
                                rx="12"
                                ry="18"
                                fill="#ffb3d1"
                                fillOpacity="0.92"
                                transform={`rotate(${deg} 90 78)`}
                            />
                        ))}
                        <circle cx="90" cy="78" r="10" fill="#ffe8f1" />
                    </svg>
                    <div className="holiday-badge">08 · 03</div>
                </div>
            );

        case "childrensday":
            return (
                <div className="holiday-emblem holiday-emblem--balloons">
                    <svg className="holiday-svg holiday-float" viewBox="0 0 190 160" fill="none">
                        {/* Left balloon */}
                        <ellipse cx="58" cy="70" rx="22" ry="28" fill="#4cc9f0" />
                        <ellipse cx="50" cy="60" rx="5" ry="10" fill="#fff" fillOpacity="0.45" transform="rotate(-18 50 60)" />
                        <path d="M58 98 Q52 120 62 142" stroke="#d7f3ff" strokeWidth="1.5" />
                        {/* Right balloon */}
                        <ellipse cx="132" cy="70" rx="22" ry="28" fill="#ffd166" />
                        <ellipse cx="124" cy="60" rx="5" ry="10" fill="#fff" fillOpacity="0.45" transform="rotate(-18 124 60)" />
                        <path d="M132 98 Q138 120 128 142" stroke="#fff0c2" strokeWidth="1.5" />
                        {/* Center balloon */}
                        <ellipse cx="95" cy="54" rx="26" ry="33" fill="#ff6b8b" />
                        <ellipse cx="86" cy="43" rx="6" ry="12" fill="#fff" fillOpacity="0.45" transform="rotate(-18 86 43)" />
                        <path d="M95 87 Q99 116 93 146" stroke="#ffd8e2" strokeWidth="1.6" />
                        {/* Twinkling stars */}
                        <polygon points="28,36 31,43 38,44 33,49 34,56 28,52 22,56 23,49 18,44 25,43" fill="#ffe66d" />
                        <polygon points="162,34 165,41 172,42 167,47 168,54 162,50 156,54 157,47 152,42 159,41" fill="#72efdd" />
                    </svg>
                    <div className="holiday-badge">01 · 06</div>
                </div>
            );

        case "midautumn":
            return (
                <div className="holiday-emblem holiday-emblem--midautumn">
                    <svg className="holiday-svg" viewBox="0 0 200 160" fill="none">
                        <defs>
                            <radialGradient id="fullMoon" cx="42%" cy="38%" r="60%">
                                <stop offset="0%" stopColor="#fffce0" />
                                <stop offset="65%" stopColor="#ffd970" />
                                <stop offset="100%" stopColor="#e69d28" />
                            </radialGradient>
                            <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
                                <stop offset="0%" stopColor="#ffd970" stopOpacity="0.42" />
                                <stop offset="100%" stopColor="#ffd970" stopOpacity="0" />
                            </radialGradient>
                        </defs>
                        <circle cx="100" cy="76" r="72" fill="url(#moonHalo)" />
                        <circle cx="100" cy="76" r="46" fill="url(#fullMoon)" />
                        <circle cx="85" cy="64" r="9" fill="#e8ab38" fillOpacity="0.32" />
                        <circle cx="116" cy="88" r="12" fill="#e8ab38" fillOpacity="0.24" />
                        {/* Swaying star lantern */}
                        <g className="holiday-sway" transform="translate(148 92)">
                            <line x1="0" y1="-26" x2="0" y2="-16" stroke="#ffd97d" strokeWidth="1.5" />
                            <polygon
                                points="0,-16 5,-4 18,-4 7,4 11,16 0,9 -11,16 -7,4 -18,-4 -5,-4"
                                fill="#ff5a3c"
                                stroke="#ffe38a"
                                strokeWidth="1.5"
                            />
                            <line x1="0" y1="16" x2="0" y2="30" stroke="#ffd166" strokeWidth="1.5" />
                        </g>
                    </svg>
                    <div className="holiday-badge">RẰM THÁNG TÁM</div>
                </div>
            );

        case "vnwomensday":
            return (
                <div className="holiday-emblem holiday-emblem--floral">
                    <svg className="holiday-svg holiday-float" viewBox="0 0 200 150" fill="none">
                        <defs>
                            <linearGradient id="lotusPetal" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#ffe3ee" />
                                <stop offset="60%" stopColor="#ff85b3" />
                                <stop offset="100%" stopColor="#b82962" />
                            </linearGradient>
                        </defs>
                        {/* Back lotus petals */}
                        {[-48, -24, 24, 48].map((deg) => (
                            <path
                                key={deg}
                                d="M100 116 C78 88 80 46 100 26 C120 46 122 88 100 116Z"
                                fill="url(#lotusPetal)"
                                fillOpacity="0.72"
                                transform={`rotate(${deg} 100 116)`}
                            />
                        ))}
                        {/* Center lotus petal */}
                        <path
                            d="M100 118 C74 86 76 38 100 18 C124 38 126 86 100 118Z"
                            fill="url(#lotusPetal)"
                            stroke="#ffe8f1"
                            strokeWidth="1.2"
                        />
                        <ellipse cx="100" cy="116" rx="46" ry="7" fill="#ffd97d" fillOpacity="0.45" />
                    </svg>
                    <div className="holiday-badge">20 · 10</div>
                </div>
            );

        case "teachersday":
            return (
                <div className="holiday-emblem holiday-emblem--teachers">
                    <svg className="holiday-svg" viewBox="0 0 200 150" fill="none">
                        <defs>
                            <linearGradient id="bookGlow" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#fff3bd" />
                                <stop offset="100%" stopColor="#f09d42" />
                            </linearGradient>
                        </defs>
                        {/* Warm rays */}
                        {[-35, -18, 0, 18, 35].map((deg) => (
                            <line
                                key={deg}
                                x1="100"
                                y1="54"
                                x2="100"
                                y2="24"
                                stroke="#ffd97d"
                                strokeOpacity="0.75"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                transform={`rotate(${deg} 100 78)`}
                            />
                        ))}
                        {/* Open book */}
                        <path
                            d="M100 116 C82 104 54 102 36 108 L36 62 C56 56 82 60 100 72 C118 60 144 56 164 62 L164 108 C146 102 118 104 100 116Z"
                            fill="#3b1d28"
                            stroke="url(#bookGlow)"
                            strokeWidth="2.5"
                        />
                        <line x1="100" y1="72" x2="100" y2="116" stroke="#ffd97d" strokeWidth="2" />
                        <path d="M52 76 C66 74 78 76 88 81" stroke="#ffe5a3" strokeOpacity="0.65" strokeWidth="1.6" />
                        <path d="M52 89 C66 87 78 89 88 94" stroke="#ffe5a3" strokeOpacity="0.65" strokeWidth="1.6" />
                        <path d="M148 76 C134 74 122 76 112 81" stroke="#ffe5a3" strokeOpacity="0.65" strokeWidth="1.6" />
                        <path d="M148 89 C134 87 122 89 112 94" stroke="#ffe5a3" strokeOpacity="0.65" strokeWidth="1.6" />
                    </svg>
                    <div className="holiday-badge">20 · 11</div>
                </div>
            );

        case "christmas":
            return (
                <div className="holiday-emblem holiday-emblem--christmas">
                    <img
                        className="christmas-scene"
                        src={CELEBRATION_IMAGES.christmasScene}
                        width={685}
                        height={819}
                        alt=""
                    />
                    <div className="holiday-badge">25 · 12</div>
                </div>
            );
    }
}
