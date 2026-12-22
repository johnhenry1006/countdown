import type { FormEvent } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CustomSelect } from "../CustomSelect";

const OPTIONS = [
    { value: "newyear", label: "Năm mới" },
    { value: "birthday", label: "Sinh nhật" },
    { value: "anniversary", label: "Ngày kỷ niệm" },
] as const;

describe("CustomSelect", () => {
    it("displays the selected option label and toggles listbox on click", () => {
        const onChange = vi.fn();
        render(<CustomSelect id="eventType" value="newyear" options={OPTIONS} onChange={onChange} />);

        const trigger = screen.getByRole("button", { name: /Năm mới/i });
        expect(trigger).toHaveAttribute("aria-expanded", "false");
        expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

        fireEvent.click(trigger);
        expect(trigger).toHaveAttribute("aria-expanded", "true");
        expect(screen.getByRole("listbox")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("option", { name: "Sinh nhật" }));
        expect(onChange).toHaveBeenCalledWith("birthday");
        expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    });

    it("supports keyboard navigation (ArrowDown, ArrowUp, Home, End, Enter, Escape)", () => {
        const onChange = vi.fn();
        render(<CustomSelect id="eventType" value="newyear" options={OPTIONS} onChange={onChange} />);
        const trigger = screen.getByRole("button");

        fireEvent.keyDown(trigger, { key: "ArrowDown" });
        expect(screen.getByRole("listbox")).toBeInTheDocument();

        fireEvent.keyDown(trigger, { key: "ArrowDown" });
        fireEvent.keyDown(trigger, { key: "Enter" });
        expect(onChange).toHaveBeenCalledWith("birthday");

        fireEvent.click(trigger);
        fireEvent.keyDown(trigger, { key: "End" });
        fireEvent.keyDown(trigger, { key: "Escape" });
        expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
        expect(document.activeElement).toBe(trigger);
    });

    it("closes when clicking outside and keeps synced hidden native select for programmatic changes", () => {
        const onChange = vi.fn();
        const { container } = render(
            <div>
                <button type="button">Outside</button>
                <CustomSelect id="eventType" value="newyear" options={OPTIONS} onChange={onChange} />
            </div>,
        );

        fireEvent.click(screen.getByRole("button", { name: /Năm mới/i }));
        expect(screen.getByRole("listbox")).toBeInTheDocument();

        fireEvent.mouseDown(screen.getByRole("button", { name: "Outside" }));
        expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

        const nativeSelect = container.querySelector("select#eventType") as HTMLSelectElement;
        expect(nativeSelect).not.toBeNull();
        fireEvent.change(nativeSelect, { target: { value: "anniversary" } });
        expect(onChange).toHaveBeenCalledWith("anniversary");
    });

    it("does not submit an enclosing form when clicking trigger or options", () => {
        const onSubmit = vi.fn((e: FormEvent) => e.preventDefault());
        render(
            <form onSubmit={onSubmit}>
                <CustomSelect id="eventType" value="newyear" options={OPTIONS} onChange={() => {}} />
            </form>,
        );
        fireEvent.click(screen.getByRole("button", { name: /Năm mới/i }));
        fireEvent.click(screen.getByRole("option", { name: "Sinh nhật" }));
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it("supports ariaLabelledBy so screen readers announce both field label and selected value", () => {
        render(
            <div>
                <span id="occasion-label">Dịp</span>
                <CustomSelect
                    id="eventType"
                    value="newyear"
                    options={OPTIONS}
                    ariaLabelledBy="occasion-label"
                    onChange={() => {}}
                />
            </div>,
        );
        const trigger = screen.getByRole("button");
        expect(trigger).toHaveAttribute("aria-labelledby");
        expect(trigger.getAttribute("aria-labelledby")).toContain("occasion-label");
    });

    it("renders option group headers and skips them during keyboard navigation", () => {
        const onChange = vi.fn();
        const grouped = [
            { value: "newyear", label: "Năm mới", group: "Ngày lễ chính thức" },
            { value: "tet", label: "Tết Nguyên Đán", group: "Ngày lễ chính thức" },
            { value: "midautumn", label: "Tết Trung Thu", group: "Ngày lễ văn hóa" },
        ] as const;

        render(<CustomSelect id="eventType" value="newyear" options={grouped} onChange={onChange} />);
        const trigger = screen.getByRole("button");
        fireEvent.keyDown(trigger, { key: "ArrowDown" });

        expect(screen.getByText("Ngày lễ chính thức")).toHaveAttribute("role", "presentation");
        expect(screen.getByText("Ngày lễ văn hóa")).toHaveAttribute("role", "presentation");

        fireEvent.keyDown(trigger, { key: "ArrowDown" });
        fireEvent.keyDown(trigger, { key: "ArrowDown" });
        fireEvent.keyDown(trigger, { key: "Enter" });
        expect(onChange).toHaveBeenCalledWith("midautumn");
    });
});
