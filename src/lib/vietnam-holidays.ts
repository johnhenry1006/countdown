const PI = Math.PI;
const VN_TIME_ZONE = 7;

function intPart(value: number): number {
    return Math.floor(value);
}

export function jdFromDate(dd: number, mm: number, yy: number): number {
    const a = intPart((14 - mm) / 12);
    const y = yy + 4800 - a;
    const m = mm + 12 * a - 3;
    let jd =
        dd +
        intPart((153 * m + 2) / 5) +
        365 * y +
        intPart(y / 4) -
        intPart(y / 100) +
        intPart(y / 400) -
        32045;
    if (jd < 2299161) {
        jd = dd + intPart((153 * m + 2) / 5) + 365 * y + intPart(y / 4) - 32083;
    }
    return jd;
}

export function jdToDate(jd: number): [number, number, number] {
    let a: number;
    let b: number;
    let c: number;
    if (jd > 2299160) {
        a = jd + 32044;
        b = intPart((4 * a + 3) / 146097);
        c = a - intPart((b * 146097) / 4);
    } else {
        b = 0;
        c = jd + 32082;
    }
    const d = intPart((4 * c + 3) / 1461);
    const e = c - intPart((1461 * d) / 4);
    const m = intPart((5 * e + 2) / 153);
    const day = e - intPart((153 * m + 2) / 5) + 1;
    const month = m + 3 - 12 * intPart(m / 10);
    const year = b * 100 + d - 4800 + intPart(m / 10);
    return [day, month, year];
}

function getNewMoonDay(k: number, timeZone: number): number {
    const T = k / 1236.85;
    const T2 = T * T;
    const T3 = T2 * T;
    const dr = PI / 180;
    let jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    let c1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
    c1 -= 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
    c1 -= 0.0004 * Math.sin(dr * 3 * Mpr);
    c1 += 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
    c1 -= 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
    c1 -= 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
    c1 += 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
    let deltaT: number;
    if (T < -11) {
        deltaT = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
    } else {
        deltaT = -0.000278 + 0.000265 * T + 0.000262 * T2;
    }
    const jdNew = jd1 + c1 - deltaT;
    return intPart(jdNew + 0.5 + timeZone / 24);
}

function getSunLongitude(jdn: number, timeZone: number): number {
    const T = (jdn - 2451545.5 - timeZone / 24) / 36525;
    const T2 = T * T;
    const dr = PI / 180;
    const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    let dl = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
    dl += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
    let L = (L0 + dl) * dr;
    L -= PI * 2 * intPart(L / (PI * 2));
    return intPart((L / PI) * 6);
}

function getLunarMonth11(yy: number, timeZone: number): number {
    const off = jdFromDate(31, 12, yy) - 2415021;
    const k = intPart(off / 29.530588853);
    let nm = getNewMoonDay(k, timeZone);
    const sunLong = getSunLongitude(nm, timeZone);
    if (sunLong >= 9) {
        nm = getNewMoonDay(k - 1, timeZone);
    }
    return nm;
}

function getLeapMonthOffset(a11: number, timeZone: number): number {
    const k = intPart((a11 - 2415021.076998695) / 29.530588853 + 0.5);
    let last = 0;
    let i = 1;
    let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
    do {
        last = arc;
        i++;
        arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
    } while (arc !== last && i < 14);
    return i - 1;
}

export function convertLunar2Solar(
    lunarDay: number,
    lunarMonth: number,
    lunarYear: number,
    lunarLeap = 0,
    timeZone = VN_TIME_ZONE,
): [number, number, number] {
    let a11: number;
    let b11: number;
    if (lunarMonth < 11) {
        a11 = getLunarMonth11(lunarYear - 1, timeZone);
        b11 = getLunarMonth11(lunarYear, timeZone);
    } else {
        a11 = getLunarMonth11(lunarYear, timeZone);
        b11 = getLunarMonth11(lunarYear + 1, timeZone);
    }
    const k = intPart(0.5 + (a11 - 2415021.076998695) / 29.530588853);
    let off = lunarMonth - 11;
    if (off < 0) {
        off += 12;
    }
    if (b11 - a11 > 365) {
        const leapOff = getLeapMonthOffset(a11, timeZone);
        let leapMonth = leapOff - 2;
        if (leapMonth < 0) {
            leapMonth += 12;
        }
        if (lunarLeap !== 0 && lunarMonth !== leapMonth) {
            return [0, 0, 0];
        }
        if (lunarLeap !== 0 || off >= leapOff) {
            off += 1;
        }
    }
    const monthStart = getNewMoonDay(k + off, timeZone);
    return jdToDate(monthStart + lunarDay - 1);
}

const CAN = ["Canh", "Tân", "Nhâm", "Quý", "Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ"] as const;
const CHI = [
    "Thân",
    "Dậu",
    "Tuất",
    "Hợi",
    "Tý",
    "Sửu",
    "Dần",
    "Mão",
    "Thìn",
    "Tỵ",
    "Ngọ",
    "Mùi",
] as const;

export function getCanChiYear(year: number): string {
    const can = CAN[((year % 10) + 10) % 10];
    const chi = CHI[((year % 12) + 12) % 12];
    return `${can} ${chi}`;
}

type HolidayDateRule =
    | { calendar: "solar"; month: number; day: number }
    | { calendar: "lunar"; month: number; day: number };

const HOLIDAY_RULES: Readonly<Record<string, HolidayDateRule>> = {
    newyear: { calendar: "solar", month: 1, day: 1 },
    tet: { calendar: "lunar", month: 1, day: 1 },
    hungkings: { calendar: "lunar", month: 3, day: 10 },
    reunification: { calendar: "solar", month: 4, day: 30 },
    laborday: { calendar: "solar", month: 5, day: 1 },
    nationalday: { calendar: "solar", month: 9, day: 2 },
    womensday: { calendar: "solar", month: 3, day: 8 },
    childrensday: { calendar: "solar", month: 6, day: 1 },
    midautumn: { calendar: "lunar", month: 8, day: 15 },
    vnwomensday: { calendar: "solar", month: 10, day: 20 },
    teachersday: { calendar: "solar", month: 11, day: 20 },
    christmas: { calendar: "solar", month: 12, day: 25 },
};

export function getNextHolidayDate(occasion: string, now: Date = new Date()): Date | null {
    const rule = HOLIDAY_RULES[occasion];
    if (!rule) return null;

    const currentYear = now.getFullYear();

    if (rule.calendar === "solar") {
        const candidate = new Date(currentYear, rule.month - 1, rule.day, 0, 0, 0, 0);
        if (+candidate > +now) {
            return candidate;
        }
        return new Date(currentYear + 1, rule.month - 1, rule.day, 0, 0, 0, 0);
    }

    for (let lunarYear = currentYear - 1; lunarYear <= currentYear + 2; lunarYear++) {
        const [solarDay, solarMonth, solarYear] = convertLunar2Solar(
            rule.day,
            rule.month,
            lunarYear,
            0,
            VN_TIME_ZONE,
        );
        if (!solarYear) continue;
        const candidate = new Date(solarYear, solarMonth - 1, solarDay, 0, 0, 0, 0);
        if (+candidate > +now) {
            return candidate;
        }
    }

    return null;
}
