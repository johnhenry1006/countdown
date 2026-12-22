import { describe, expect, it } from "vitest";
import { convertLunar2Solar, getCanChiYear, getNextHolidayDate } from "../vietnam-holidays";

describe("convertLunar2Solar (Vietnam UTC+7)", () => {
    it("matches official Vietnamese Tet dates 2025-2030", () => {
        expect(convertLunar2Solar(1, 1, 2025)).toEqual([29, 1, 2025]);
        expect(convertLunar2Solar(1, 1, 2026)).toEqual([17, 2, 2026]);
        expect(convertLunar2Solar(1, 1, 2027)).toEqual([6, 2, 2027]);
        expect(convertLunar2Solar(1, 1, 2028)).toEqual([26, 1, 2028]);
        expect(convertLunar2Solar(1, 1, 2029)).toEqual([13, 2, 2029]);
        // 2030 new moon falls on 2030-02-02 23:08 UTC+7 -> Vietnam Tet is 02/02/2030 (unlike China 03/02)
        expect(convertLunar2Solar(1, 1, 2030)).toEqual([2, 2, 2030]);
    });

    it("matches Hung Kings (10/3 AL) and Mid-Autumn (15/8 AL) dates", () => {
        expect(convertLunar2Solar(10, 3, 2026)).toEqual([26, 4, 2026]);
        expect(convertLunar2Solar(10, 3, 2027)).toEqual([16, 4, 2027]);
        expect(convertLunar2Solar(15, 8, 2026)).toEqual([25, 9, 2026]);
        expect(convertLunar2Solar(15, 8, 2027)).toEqual([15, 9, 2027]);
    });
});

describe("getNextHolidayDate", () => {
    it("returns null for non-calendar occasions", () => {
        const now = new Date(2026, 5, 10, 12, 0, 0);
        expect(getNextHolidayDate("birthday", now)).toBeNull();
        expect(getNextHolidayDate("anniversary", now)).toBeNull();
        expect(getNextHolidayDate("generic", now)).toBeNull();
    });

    it("rolls over to next year when holiday midnight already passed", () => {
        const passed = new Date(2026, 8, 2, 0, 1, 0);
        expect(getNextHolidayDate("nationalday", passed)).toEqual(new Date(2027, 8, 2, 0, 0, 0, 0));
    });

    it("finds upcoming Tet in late December", () => {
        const lateDec = new Date(2026, 11, 22, 22, 0, 0);
        expect(getNextHolidayDate("tet", lateDec)).toEqual(new Date(2027, 1, 6, 0, 0, 0, 0));
    });

    it("finds upcoming Mid-Autumn in the same year before the date", () => {
        const july = new Date(2026, 6, 1, 10, 0, 0);
        expect(getNextHolidayDate("midautumn", july)).toEqual(new Date(2026, 8, 25, 0, 0, 0, 0));
    });

    it("finds all solar holidays accurately", () => {
        const jan2 = new Date(2026, 0, 2, 9, 0, 0);
        expect(getNextHolidayDate("newyear", jan2)).toEqual(new Date(2027, 0, 1, 0, 0, 0, 0));
        expect(getNextHolidayDate("womensday", jan2)).toEqual(new Date(2026, 2, 8, 0, 0, 0, 0));
        expect(getNextHolidayDate("reunification", jan2)).toEqual(new Date(2026, 3, 30, 0, 0, 0, 0));
        expect(getNextHolidayDate("laborday", jan2)).toEqual(new Date(2026, 4, 1, 0, 0, 0, 0));
        expect(getNextHolidayDate("childrensday", jan2)).toEqual(new Date(2026, 5, 1, 0, 0, 0, 0));
        expect(getNextHolidayDate("vnwomensday", jan2)).toEqual(new Date(2026, 9, 20, 0, 0, 0, 0));
        expect(getNextHolidayDate("teachersday", jan2)).toEqual(new Date(2026, 10, 20, 0, 0, 0, 0));
        expect(getNextHolidayDate("christmas", jan2)).toEqual(new Date(2026, 11, 25, 0, 0, 0, 0));
    });
});

describe("getCanChiYear", () => {
    it("returns correct Can Chi labels", () => {
        expect(getCanChiYear(2025)).toBe("Ất Tỵ");
        expect(getCanChiYear(2026)).toBe("Bính Ngọ");
        expect(getCanChiYear(2027)).toBe("Đinh Mùi");
    });
});
