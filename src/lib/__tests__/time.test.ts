import { describe, expect, it } from "vitest";
import {
    formatClockParts,
    formatDateVi,
    getNextNewYear,
    pad,
    splitSeconds,
    toLocalDateTimeInput,
} from "../time";

describe("time helpers", () => {
    it("pads single-digit numbers and keeps multi-digit numbers intact", () => {
        expect(pad(0)).toBe("00");
        expect(pad(5)).toBe("05");
        expect(pad(12)).toBe("12");
        expect(pad(999)).toBe("999");
    });

    it("splits seconds into [h, m, s] and [d, h, m, s] clamping negative values", () => {
        expect(splitSeconds(-5)).toEqual([0, 0, 0]);
        expect(splitSeconds(3661)).toEqual([1, 1, 1]);
        expect(splitSeconds(90061, true)).toEqual([1, 1, 1, 1]);
        expect(splitSeconds(90061, false)).toEqual([25, 1, 1]);
    });

    it("computes the next New Year midnight", () => {
        const next = getNextNewYear(new Date(2026, 11, 22, 21, 0, 0));
        expect(next.getFullYear()).toBe(2027);
        expect(next.getMonth()).toBe(0);
        expect(next.getDate()).toBe(1);
        expect(next.getHours()).toBe(0);
        expect(next.getMinutes()).toBe(0);
        expect(next.getSeconds()).toBe(0);
    });

    it("formats local datetime-local input string", () => {
        expect(toLocalDateTimeInput(new Date(2027, 0, 1, 0, 0))).toBe("2027-01-01T00:00");
        expect(toLocalDateTimeInput(new Date(2027, 8, 9, 7, 5))).toBe("2027-09-09T07:05");
    });

    it("formats clock parts and Vietnamese date for a timezone", () => {
        const utcMidnight = new Date("2026-01-01T00:00:00Z");
        expect(formatClockParts(utcMidnight, "UTC")).toEqual([0, 0, 0]);
        expect(formatClockParts(utcMidnight, "Asia/Ho_Chi_Minh")).toEqual([7, 0, 0]);
        expect(formatDateVi(utcMidnight, "UTC")).toContain("2026");
    });
});
