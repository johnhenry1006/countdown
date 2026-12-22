export type CelebrationThemeId = "newyear" | "birthday" | "anniversary";
export type EventOccasion = CelebrationThemeId | "generic";

export const OCCASION_LABELS: Record<EventOccasion, string> = {
    newyear: "Năm mới",
    birthday: "Sinh nhật",
    anniversary: "Ngày kỷ niệm",
    generic: "Sự kiện",
};

export interface CelebrationThemeConfig {
    id: CelebrationThemeId;
    label: string;
    title: string;
    wish?: string;
    hasSound: boolean;
    palettes?: readonly (readonly [string, string, string])[];
    colors?: readonly string[];
}

export const CELEBRATION_THEMES: Record<CelebrationThemeId, CelebrationThemeConfig> = {
    newyear: {
        id: "newyear",
        label: "Năm mới",
        title: "Chúc mừng năm mới!",
        wish: "Một năm mới, thêm thật nhiều khoảnh khắc đáng nhớ.",
        hasSound: true,
        palettes: [
            ["#ff7d36", "#ffc453", "#ff5d3f"],
            ["#2ecbff", "#57e1ff", "#ffad43"],
            ["#dcf351", "#a0e837", "#30d4ff"],
            ["#2edaff", "#ff4eaf", "#7f98ff"],
            ["#ffe98a", "#ffaa4e", "#ff7770"],
        ],
    },
    birthday: {
        id: "birthday",
        label: "Sinh nhật",
        title: "Chúc mừng sinh nhật",
        hasSound: true,
        colors: ["#ff89b9", "#fff0bb", "#ad95ff", "#ff7596"],
    },
    anniversary: {
        id: "anniversary",
        label: "Ngày kỷ niệm",
        title: "Mừng ngày kỷ niệm",
        wish: "Thêm một dấu mốc đẹp để nhớ về.",
        hasSound: false,
        colors: ["#ff87aa", "#ffc0ab", "#ed79bb"],
    },
};

export const CELEBRATION_IMAGES = {
    birthdayCake: "/assets/images/birthday-cake.webp",
    anniversaryRibbons: "/assets/images/anniversary-ribbons.webp",
} as const;
