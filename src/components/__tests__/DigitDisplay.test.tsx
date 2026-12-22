import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DigitDisplay } from "../DigitDisplay";

describe("DigitDisplay", () => {
    it("renders 3 cells (Giờ, Phút, Giây) when showDays is false", () => {
        const { container } = render(
            <DigitDisplay id="clockDigits" values={[9, 5, 3]} showDays={false} />,
        );
        const root = container.querySelector("#clockDigits");
        expect(root).toHaveClass("digits", "digits--labels-below");
        const labels = [...container.querySelectorAll(".digit small")].map(
            (el) => el.textContent,
        );
        expect(labels).toEqual(["Giờ", "Phút", "Giây"]);
        const values = [...container.querySelectorAll(".digit strong")].map(
            (el) => el.textContent,
        );
        expect(values).toEqual(["09", "05", "03"]);
        expect(container.querySelectorAll(".colon")).toHaveLength(2);
    });

    it("renders 4 cells (Ngày, Giờ, Phút, Giây) when showDays is true", () => {
        const { container } = render(
            <DigitDisplay id="homeDigits" values={[12, 3, 4, 5]} showDays />,
        );
        const labels = [...container.querySelectorAll(".digit small")].map(
            (el) => el.textContent,
        );
        expect(labels).toEqual(["Ngày", "Giờ", "Phút", "Giây"]);
        expect(container.querySelectorAll(".colon")).toHaveLength(3);
    });

    it("sets --digit-count dynamically for long values like 12345 days and 999 hours", () => {
        const { container: c1 } = render(
            <DigitDisplay id="eventDigits" values={[12345, 23, 59, 59]} showDays />,
        );
        const firstDay = c1.querySelector<HTMLElement>("#eventDigits .digit strong")!;
        expect(firstDay.textContent).toBe("12345");
        expect(firstDay.style.getPropertyValue("--digit-count")).toBe("5");

        const { container: c2 } = render(
            <DigitDisplay id="timerDigits" values={[999, 59, 59]} />,
        );
        const firstHour = c2.querySelector<HTMLElement>("#timerDigits .digit strong")!;
        expect(firstHour.textContent).toBe("999");
        expect(firstHour.style.getPropertyValue("--digit-count")).toBe("3");
    });
});
