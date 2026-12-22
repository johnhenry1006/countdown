import type { FormEvent } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DateTimePicker } from "../DateTimePicker";

describe("DateTimePicker", () => {
    it("formats valid local datetime in Vietnamese DD/MM/YYYY · HH:mm and falls back when empty", () => {
        const { rerender } = render(
            <DateTimePicker id="eventDate" value="2027-01-01T00:00" onChange={() => {}} />,
        );
        expect(screen.getByRole("button")).toHaveTextContent("01/01/2027 · 00:00");

        rerender(<DateTimePicker id="eventDate" value="" onChange={() => {}} />);
        expect(screen.getByRole("button")).toHaveTextContent("Chọn ngày và giờ");

        rerender(<DateTimePicker id="eventDate" value="invalid-date" onChange={() => {}} />);
        expect(screen.getByRole("button")).toHaveTextContent("Chọn ngày và giờ");
    });

    it("opens Vietnamese Monday-first calendar, navigates months safely, and updates day/hour/minute", () => {
        const onChange = vi.fn();
        render(<DateTimePicker id="eventDate" value="2027-01-31T08:15" onChange={onChange} />);

        fireEvent.click(screen.getByRole("button"));
        expect(screen.getByRole("dialog")).toBeInTheDocument();
        expect(screen.getByText("Tháng 1 2027")).toBeInTheDocument();
        expect(screen.getByText("T2")).toBeInTheDocument();
        expect(screen.getByText("CN")).toBeInTheDocument();

        // Next month from Jan 31 must land on Feb 2027 (not March)
        fireEvent.click(screen.getByRole("button", { name: "Tháng sau" }));
        expect(screen.getByText("Tháng 2 2027")).toBeInTheDocument();

        // Pick day 14 -> preserves 08:15
        fireEvent.click(screen.getByRole("button", { name: "14/02/2027" }));
        expect(onChange).toHaveBeenLastCalledWith("2027-02-14T08:15");

        // Pick 24h hour 23 and minute 45
        fireEvent.click(screen.getByRole("button", { name: "23 giờ" }));
        expect(onChange).toHaveBeenLastCalledWith("2027-01-31T23:15");

        fireEvent.click(screen.getByRole("button", { name: "45 phút" }));
        expect(onChange).toHaveBeenLastCalledWith("2027-01-31T08:45");
    });

    it("handles leap year February 2028 correctly and allows quick year switching", () => {
        const onChange = vi.fn();
        render(<DateTimePicker id="eventDate" value="2028-02-10T10:00" onChange={onChange} />);

        fireEvent.click(screen.getByRole("button"));
        expect(screen.getByText("Tháng 2 2028")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "29/02/2028" })).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "29/02/2028" }));
        expect(onChange).toHaveBeenCalledWith("2028-02-29T10:00");

        // Switch year via month/year header toggle
        fireEvent.click(screen.getByRole("button", { name: /Tháng 2 2028/i }));
        fireEvent.click(screen.getByRole("button", { name: "2030" }));
        expect(screen.getByText("Tháng 2 2030")).toBeInTheDocument();
    });

    it("supports Today quick button, Done close button, Escape restore focus, and no accidental form submit", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-12-22T14:30:00"));
        const onChange = vi.fn();
        const onSubmit = vi.fn((e: FormEvent) => e.preventDefault());

        render(
            <form onSubmit={onSubmit}>
                <DateTimePicker id="eventDate" value="" onChange={onChange} />
            </form>,
        );

        const trigger = screen.getByRole("button", { name: /Chọn ngày và giờ/i });
        fireEvent.click(trigger);
        fireEvent.click(screen.getByRole("button", { name: "Hôm nay" }));
        expect(onChange).toHaveBeenCalledWith("2026-12-22T14:30");

        fireEvent.click(screen.getByRole("button", { name: "Xong" }));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

        fireEvent.click(trigger);
        fireEvent.keyDown(trigger, { key: "Escape" });
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(document.activeElement).toBe(trigger);
        expect(onSubmit).not.toHaveBeenCalled();

        vi.useRealTimers();
    });

    it("keeps synced hidden native input#eventDate for programmatic changes", () => {
        const onChange = vi.fn();
        const { container } = render(
            <DateTimePicker id="eventDate" value="2027-01-01T00:00" onChange={onChange} required />,
        );
        const nativeInput = container.querySelector("input#eventDate") as HTMLInputElement;
        expect(nativeInput).not.toBeNull();
        expect(nativeInput.required).toBe(false);
        fireEvent.change(nativeInput, { target: { value: "2028-02-29T19:05" } });
        expect(onChange).toHaveBeenCalledWith("2028-02-29T19:05");
    });

    it("closes on Escape inside picker without stealing focus when Escape is pressed outside, and closes on blur outside", () => {
        render(
            <div>
                <span id="date-label">Ngày giờ</span>
                <DateTimePicker
                    id="eventDate"
                    value="2027-01-01T00:00"
                    ariaLabelledBy="date-label"
                    onChange={() => {}}
                />
                <button type="button">Other control</button>
            </div>,
        );

        const trigger = screen.getByRole("button", { name: /01\/01\/2027/i });
        expect(trigger.getAttribute("aria-labelledby")).toContain("date-label");

        fireEvent.click(trigger);
        expect(screen.getByRole("dialog")).toBeInTheDocument();

        // Escape pressed on an outside element must not steal focus back to trigger
        const outsideBtn = screen.getByRole("button", { name: "Other control" });
        outsideBtn.focus();
        fireEvent.keyDown(outsideBtn, { key: "Escape" });
        expect(document.activeElement).toBe(outsideBtn);

        // Blur out from picker to outside button -> closes popover
        expect(screen.getByRole("dialog")).toBeInTheDocument();
        fireEvent.blur(trigger, { relatedTarget: outsideBtn });
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("supports compact time stepper controls with wrap-around and omits empty trailing calendar week", () => {
        const onChange = vi.fn();
        render(<DateTimePicker id="eventDate" value="2027-01-01T00:00" onChange={onChange} />);

        fireEvent.click(screen.getByRole("button"));

        // Jan 2027 fits in 5 weeks (4 leading + 31 days = 35), so no trailing Feb 1..7 row
        expect(screen.queryByRole("button", { name: "01/02/2027" })).not.toBeInTheDocument();

        // Decrementing 00 hour wraps to 23; incrementing 00 minute goes to 01
        fireEvent.click(screen.getByRole("button", { name: "Giảm giờ" }));
        expect(onChange).toHaveBeenLastCalledWith("2027-01-01T23:00");

        fireEvent.click(screen.getByRole("button", { name: "Tăng giờ" }));
        expect(onChange).toHaveBeenLastCalledWith("2027-01-01T01:00");

        fireEvent.click(screen.getByRole("button", { name: "Giảm phút" }));
        expect(onChange).toHaveBeenLastCalledWith("2027-01-01T00:59");

        fireEvent.click(screen.getByRole("button", { name: "Tăng phút" }));
        expect(onChange).toHaveBeenLastCalledWith("2027-01-01T00:01");
    });
});
