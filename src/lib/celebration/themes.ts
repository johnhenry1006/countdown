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

export interface OccasionGroupMeta {
    id: OccasionGroup;
    label: string;
}

export const OCCASION_GROUPS: readonly OccasionGroupMeta[] = [
    { id: "official", label: "Ngày lễ chính thức" },
    { id: "cultural", label: "Ngày lễ văn hóa & kỷ niệm" },
    { id: "personal", label: "Dịp cá nhân" },
];

export type ParticleLayerConfig =
    | {
          mode: "fireworks";
          palettes: readonly (readonly [string, string, string])[];
          density?: "normal" | "festive";
      }
    | {
          mode: "petals";
          colors: readonly string[];
          shape: "blossom" | "rose" | "lotus" | "leaf";
          count?: number;
      }
    | {
          mode: "lanterns";
          colors: readonly string[];
          count?: number;
      }
    | {
          mode: "balloons";
          colors: readonly string[];
          count?: number;
      }
    | {
          mode: "snow";
          colors: readonly string[];
          count?: number;
      }
    | {
          mode: "embers";
          colors: readonly string[];
          count?: number;
      }
    | {
          mode: "confetti";
          colors: readonly string[];
      }
    | {
          mode: "bokeh";
          colors: readonly string[];
      };

export interface CelebrationThemeConfig {
    id: CelebrationThemeId;
    group: OccasionGroup;
    label: string;
    dropdownLabel: string;
    title: string;
    wish?: string;
    previewIcon: string;
    previewDesc: string;
    hasSound: boolean;
    hasFireworks: boolean;
    hasFireworksIntro?: boolean;
    particles: readonly ParticleLayerConfig[];
}

export const CELEBRATION_THEME_ORDER: readonly CelebrationThemeId[] = [
    "newyear",
    "tet",
    "hungkings",
    "reunification",
    "laborday",
    "nationalday",
    "womensday",
    "childrensday",
    "midautumn",
    "vnwomensday",
    "teachersday",
    "christmas",
    "birthday",
    "anniversary",
];

export const CELEBRATION_THEMES: Record<CelebrationThemeId, CelebrationThemeConfig> = {
    newyear: {
        id: "newyear",
        group: "official",
        label: "Năm mới",
        dropdownLabel: "Năm mới · Tết Dương lịch (1/1)",
        title: "Chúc mừng năm mới!",
        wish: "Một năm mới, thêm thật nhiều khoảnh khắc đáng nhớ.",
        previewIcon: "✦",
        previewDesc: "Pháo hoa đỏ và vàng kim",
        hasSound: true,
        hasFireworks: true,
        hasFireworksIntro: true,
        particles: [
            {
                mode: "fireworks",
                palettes: [
                    ["#ff7d36", "#ffc453", "#ff5d3f"],
                    ["#2ecbff", "#57e1ff", "#ffad43"],
                    ["#dcf351", "#a0e837", "#30d4ff"],
                    ["#2edaff", "#ff4eaf", "#7f98ff"],
                    ["#ffe98a", "#ffaa4e", "#ff7770"],
                ],
            },
        ],
    },
    tet: {
        id: "tet",
        group: "official",
        label: "Tết Nguyên Đán",
        dropdownLabel: "Tết Nguyên Đán (1/1 ÂL)",
        title: "Chúc Mừng Năm Mới · An Khang Thịnh Vượng!",
        wish: "Vạn sự như ý, sum vầy đầm ấm, tài lộc ngập tràn suốt năm mới.",
        previewIcon: "✿",
        previewDesc: "Pháo hoa đỏ vàng & hoa mai đào",
        hasSound: true,
        hasFireworks: true,
        hasFireworksIntro: true,
        particles: [
            {
                mode: "fireworks",
                density: "festive",
                palettes: [
                    ["#ff3d3d", "#ffd84d", "#ff8d3f"],
                    ["#ffcb47", "#fff199", "#ff5656"],
                    ["#ff7aa8", "#ffd166", "#ff4b5c"],
                    ["#ffe066", "#ff9e2c", "#ff3b3b"],
                ],
            },
            {
                mode: "petals",
                shape: "blossom",
                colors: ["#ffd84d", "#ffea85", "#ff9ec4", "#ff75a7"],
                count: 42,
            },
        ],
    },
    hungkings: {
        id: "hungkings",
        group: "official",
        label: "Giỗ Tổ Hùng Vương",
        dropdownLabel: "Giỗ Tổ Hùng Vương (10/3 ÂL)",
        title: "Hướng Về Nguồn Cội · Giỗ Tổ Hùng Vương",
        wish: "Dù ai đi ngược về xuôi, nhớ ngày Giỗ Tổ mùng mười tháng ba.",
        previewIcon: "☀",
        previewDesc: "Trống đồng ánh vàng & hạt sáng ấm",
        hasSound: true,
        hasFireworks: false,
        particles: [
            {
                mode: "embers",
                colors: ["#ffd97d", "#f0b44c", "#ffeab3", "#d68c32"],
                count: 58,
            },
        ],
    },
    reunification: {
        id: "reunification",
        group: "official",
        label: "Giải phóng miền Nam",
        dropdownLabel: "Giải phóng miền Nam (30/4)",
        title: "Chào Mừng Ngày Thống Nhất 30/4!",
        wish: "Tự hào non sông thu về một mối, rạng rỡ tương lai Việt Nam.",
        previewIcon: "★",
        previewDesc: "Pháo hoa chiến thắng & sao vàng",
        hasSound: true,
        hasFireworks: true,
        hasFireworksIntro: true,
        particles: [
            {
                mode: "fireworks",
                density: "festive",
                palettes: [
                    ["#ff3131", "#ffd700", "#ff6b4a"],
                    ["#ffe36e", "#ff4040", "#fff4b8"],
                    ["#ff5544", "#ffbd33", "#ff8c52"],
                ],
            },
        ],
    },
    laborday: {
        id: "laborday",
        group: "official",
        label: "Quốc tế Lao động",
        dropdownLabel: "Quốc tế Lao động (1/5)",
        title: "Chúc Mừng Ngày Quốc Tế Lao Động 1/5!",
        wish: "Tôn vinh giá trị lao động, chúc bạn luôn tràn đầy năng lượng và niềm vui.",
        previewIcon: "❖",
        previewDesc: "Pháo giấy sắc màu & ánh bình minh",
        hasSound: true,
        hasFireworks: false,
        particles: [
            {
                mode: "confetti",
                colors: ["#ff6b57", "#ffd15c", "#4fd1ff", "#7ee081", "#ff9e5e"],
            },
            {
                mode: "embers",
                colors: ["#ffe29a", "#ffae52", "#ffffff"],
                count: 26,
            },
        ],
    },
    nationalday: {
        id: "nationalday",
        group: "official",
        label: "Quốc khánh 2/9",
        dropdownLabel: "Quốc khánh Việt Nam (2/9)",
        title: "Chúc Mừng Quốc Khánh 2/9!",
        wish: "Tự hào lá cờ đỏ sao vàng, mừng đất nước hòa bình và phát triển.",
        previewIcon: "✪",
        previewDesc: "Pháo hoa đại lễ đỏ thẫm & vàng kim",
        hasSound: true,
        hasFireworks: true,
        hasFireworksIntro: true,
        particles: [
            {
                mode: "fireworks",
                density: "festive",
                palettes: [
                    ["#e6192e", "#ffe047", "#ff6659"],
                    ["#ffd700", "#fff3a6", "#ff3b47"],
                    ["#ff5252", "#ffca3a", "#ffffff"],
                ],
            },
            {
                mode: "embers",
                colors: ["#ffe47a", "#ffb732", "#ff7272"],
                count: 24,
            },
        ],
    },
    womensday: {
        id: "womensday",
        group: "cultural",
        label: "Quốc tế Phụ nữ",
        dropdownLabel: "Quốc tế Phụ nữ (8/3)",
        title: "Chúc Mừng Ngày Quốc Tế Phụ Nữ 8/3!",
        wish: "Chúc một nửa thế giới luôn rạng rỡ, bình an và hạnh phúc trọn vẹn.",
        previewIcon: "❀",
        previewDesc: "Cánh hoa hồng bay nhẹ & ánh pastel",
        hasSound: true,
        hasFireworks: false,
        particles: [
            {
                mode: "petals",
                shape: "rose",
                colors: ["#ff77a9", "#ff9ec4", "#ff5286", "#ffd0e2"],
                count: 52,
            },
        ],
    },
    childrensday: {
        id: "childrensday",
        group: "cultural",
        label: "Quốc tế Thiếu nhi",
        dropdownLabel: "Quốc tế Thiếu nhi (1/6)",
        title: "Chúc Mừng Ngày Quốc Tế Thiếu Nhi 1/6!",
        wish: "Chúc các em nhỏ luôn vui khỏe, hồn nhiên và ngập tràn tiếng cười.",
        previewIcon: "🎈",
        previewDesc: "Bong bóng nhiều màu & sao lấp lánh",
        hasSound: true,
        hasFireworks: false,
        particles: [
            {
                mode: "balloons",
                colors: ["#ff6b8b", "#ffd166", "#4cc9f0", "#72efdd", "#b388ff", "#ff9f5a"],
                count: 28,
            },
        ],
    },
    midautumn: {
        id: "midautumn",
        group: "cultural",
        label: "Tết Trung Thu",
        dropdownLabel: "Tết Trung Thu (15/8 ÂL)",
        title: "Chúc Mừng Tết Trung Thu Đoàn Viên!",
        wish: "Trăng rằm soi sáng, đèn lồng lung linh, gia đình sum họp bình an.",
        previewIcon: "☾",
        previewDesc: "Trăng rằm & đèn lồng bay trong đêm",
        hasSound: true,
        hasFireworks: false,
        particles: [
            {
                mode: "lanterns",
                colors: ["#ff9f38", "#ffd166", "#ff6747", "#ffe99e"],
                count: 24,
            },
            {
                mode: "embers",
                colors: ["#fff3c4", "#ffd97d"],
                count: 24,
            },
        ],
    },
    vnwomensday: {
        id: "vnwomensday",
        group: "cultural",
        label: "Phụ nữ Việt Nam",
        dropdownLabel: "Phụ nữ Việt Nam (20/10)",
        title: "Chúc Mừng Ngày Phụ Nữ Việt Nam 20/10!",
        wish: "Gửi ngàn đóa sen thắm chúc phái đẹp Việt Nam mãi duyên dáng và tỏa sáng.",
        previewIcon: "✾",
        previewDesc: "Cánh hoa sen hồng phớt & ánh kim",
        hasSound: true,
        hasFireworks: false,
        particles: [
            {
                mode: "petals",
                shape: "lotus",
                colors: ["#ff97bd", "#ffc4d9", "#ffe0eb", "#ffdb89"],
                count: 48,
            },
        ],
    },
    teachersday: {
        id: "teachersday",
        group: "cultural",
        label: "Nhà giáo Việt Nam",
        dropdownLabel: "Nhà giáo Việt Nam (20/11)",
        title: "Chúc Mừng Ngày Nhà Giáo Việt Nam 20/11!",
        wish: "Tri ân những người lái đò thầm lặng đã gieo mầm tri thức và yêu thương.",
        previewIcon: "❦",
        previewDesc: "Cánh hoa tri ân & ánh sáng vàng ấm",
        hasSound: true,
        hasFireworks: false,
        particles: [
            {
                mode: "petals",
                shape: "leaf",
                colors: ["#ffc86b", "#ff9666", "#ffe3a3", "#ff756b"],
                count: 42,
            },
            {
                mode: "embers",
                colors: ["#ffeab0", "#ffc971"],
                count: 22,
            },
        ],
    },
    christmas: {
        id: "christmas",
        group: "cultural",
        label: "Giáng sinh",
        dropdownLabel: "Lễ Giáng sinh (25/12)",
        title: "Chúc Mừng Giáng Sinh An Lành!",
        wish: "Một mùa Giáng sinh ấm áp, bình an và thật nhiều điều kỳ diệu.",
        previewIcon: "🎄",
        previewDesc: "Cây thông, ông già Noel & tuyết rơi",
        hasSound: true,
        hasFireworks: false,
        particles: [
            {
                mode: "snow",
                colors: ["#ffffff", "#dff4ff", "#ffe9a8"],
                count: 78,
            },
        ],
    },
    birthday: {
        id: "birthday",
        group: "personal",
        label: "Sinh nhật",
        dropdownLabel: "Sinh nhật",
        title: "Chúc mừng sinh nhật",
        previewIcon: "✧",
        previewDesc: "Ánh nến và confetti",
        hasSound: true,
        hasFireworks: false,
        particles: [
            {
                mode: "confetti",
                colors: ["#ff89b9", "#fff0bb", "#ad95ff", "#ff7596"],
            },
        ],
    },
    anniversary: {
        id: "anniversary",
        group: "personal",
        label: "Ngày kỷ niệm",
        dropdownLabel: "Ngày kỷ niệm",
        title: "Mừng ngày kỷ niệm",
        wish: "Thêm một dấu mốc đẹp để nhớ về.",
        previewIcon: "∞",
        previewDesc: "Hai dải sáng gặp nhau",
        hasSound: false,
        hasFireworks: false,
        particles: [
            {
                mode: "bokeh",
                colors: ["#ff87aa", "#ffc0ab", "#ed79bb"],
            },
        ],
    },
};

export const OCCASION_LABELS: Record<EventOccasion, string> = {
    newyear: "Năm mới",
    tet: "Tết Nguyên Đán",
    hungkings: "Giỗ Tổ Hùng Vương",
    reunification: "Giải phóng miền Nam",
    laborday: "Quốc tế Lao động",
    nationalday: "Quốc khánh 2/9",
    womensday: "Quốc tế Phụ nữ",
    childrensday: "Quốc tế Thiếu nhi",
    midautumn: "Tết Trung Thu",
    vnwomensday: "Phụ nữ Việt Nam",
    teachersday: "Nhà giáo Việt Nam",
    christmas: "Giáng sinh",
    birthday: "Sinh nhật",
    anniversary: "Ngày kỷ niệm",
    generic: "Sự kiện",
};

export const CELEBRATION_IMAGES = {
    birthdayCake: "/assets/images/birthday-cake.webp",
    anniversaryRibbons: "/assets/images/anniversary-ribbons.webp",
    christmasScene: "/assets/images/christmas-scene.webp",
} as const;
