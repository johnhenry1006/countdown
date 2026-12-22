# Custom Dropdown & Calendar Fields Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the native `<select>` and `<input type="datetime-local">` popups with custom dark-crimson Vietnamese React components (`CustomSelect` and `DateTimePicker`) across `EventPage` and `SettingsPage`.

**Architecture:** Build two zero-dependency controlled React components (`CustomSelect` and `DateTimePicker`) with dedicated styling in `src/styles/controls.css`. Each component renders a visually hidden (`sr-only`) native `<select>` or `<input>` carrying the existing DOM `id` (`#eventType`, `#eventDate`, `#zone`) synchronized with React state so form semantics and existing Vitest/smoke tests continue working unchanged.

**Tech Stack:** React 19, TypeScript 5.8, Vite 6, Vitest + Testing Library, plain CSS.

**Spec:** `docs/superpowers/specs/2026-12-22-custom-dropdown-calendar-design.md`

## Global Constraints

- Zero new npm dependencies.
- Dark-crimson visual tokens: `#160f12` surface, `#785058` default border, `#f04453` active/focus border, `#f21c32` / `#ff3347`–`#bd0718` crimson accents, `--button-height` height alignment.
- Vietnamese UI copy: `Tháng 1`–`Tháng 12`, weekdays starting Monday (`T2`, `T3`, `T4`, `T5`, `T6`, `T7`, `CN`), 24-hour time (`Giờ`, `Phút`), `Hôm nay`, `Xong`.
- Preserve native DOM `id` contracts: `#eventType` (`HTMLSelectElement`), `#eventDate` (`HTMLInputElement`), `#zone` (`HTMLSelectElement`) must accept programmatic native value updates + `change` events.
- Respect `prefers-reduced-motion: reduce`.

## Review Focus

1. Empty or malformed `value` in `DateTimePicker` (`""` or `"invalid"`): trigger shows `"Chọn ngày và giờ"`, popover opens on current month without `NaN`, and selecting a day or `"Hôm nay"` emits valid `YYYY-MM-DDTHH:mm`.
2. Month length & leap-year boundaries (e.g. Jan 31 navigating to Feb, Feb 2028 leap year vs Feb 2027): month navigation never skips a month and renders exact days in month.
3. Programmatic native `change` event on `#eventType`, `#eventDate`, `#zone` updates controlled state and visible trigger text.
4. Internal popover buttons (`type="button"`) never accidentally submit the enclosing `<form>` when clicked.
5. `Escape` key closes the open popover and restores focus to its trigger button without propagating unexpectedly.

---

### Task 1: `CustomSelect` Component & Unit Tests

**Files:**
- Create: `src/components/CustomSelect.tsx`
- Create: `src/components/__tests__/CustomSelect.test.tsx`

**Interfaces:**
- Consumes: none
- Produces:
  - `export interface SelectOption<T extends string = string> { value: T; label: string; }`
  - `export interface CustomSelectProps<T extends string = string> { id: string; value: T; options: readonly SelectOption<T>[]; onChange: (value: T) => void; ariaLabel?: string; className?: string; }`
  - `export function CustomSelect<T extends string = string>(props: CustomSelectProps<T>): JSX.Element`

- [ ] **Step 1: Write the failing tests in `src/components/__tests__/CustomSelect.test.tsx`**

```tsx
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
        const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
        render(
            <form onSubmit={onSubmit}>
                <CustomSelect id="eventType" value="newyear" options={OPTIONS} onChange={() => {}} />
            </form>,
        );
        fireEvent.click(screen.getByRole("button", { name: /Năm mới/i }));
        fireEvent.click(screen.getByRole("option", { name: "Sinh nhật" }));
        expect(onSubmit).not.toHaveBeenCalled();
    });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/__tests__/CustomSelect.test.tsx`
Expected: FAIL because `../CustomSelect` does not exist.

- [ ] **Step 3: Implement `CustomSelect` in `src/components/CustomSelect.tsx`**

Implement `CustomSelect<T extends string = string>` with:
- Root wrapper `.custom-select` (adds `.is-open` when open) and `ref` for click-outside (`mousedown` listener on `document`).
- Visually hidden native `<select id={id} className="sr-only" tabIndex={-1} aria-hidden="true" value={value} onChange={(e) => onChange(e.target.value as T)}>` rendering `<option>`s.
- Visible `<button type="button" className="custom-select__trigger" aria-haspopup="listbox" aria-expanded={open} aria-controls={listboxId} aria-label={ariaLabel}>` with `.custom-select__label` and `.custom-select__chevron`.
- Floating `<ul id={listboxId} role="listbox" className="custom-select__menu">` rendered when `open`, with `<li role="option" aria-selected={opt.value === value}>` items showing a check icon for the selected option and `.is-active` for the keyboard-highlighted index.
- Keyboard handling on trigger: `ArrowDown`/`ArrowUp` opens or moves active index, `Home`/`End` jumps to first/last, `Enter`/`Space` selects active option (or opens if closed), `Escape` closes and focuses trigger, `Tab` closes.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/__tests__/CustomSelect.test.tsx`
Expected: PASS (4 tests passing).

- [ ] **Step 5: Commit**

```bash
git add src/components/CustomSelect.tsx src/components/__tests__/CustomSelect.test.tsx
git commit -m "feat: add CustomSelect component with keyboard navigation and native sync"
```

---

### Task 2: `DateTimePicker` Component & Unit Tests

**Files:**
- Create: `src/components/DateTimePicker.tsx`
- Create: `src/components/__tests__/DateTimePicker.test.tsx`

**Interfaces:**
- Consumes: none
- Produces:
  - `export interface DateTimePickerProps { id: string; value: string; onChange: (value: string) => void; required?: boolean; ariaLabel?: string; }`
  - `export function DateTimePicker(props: DateTimePickerProps): JSX.Element`

- [ ] **Step 1: Write the failing tests in `src/components/__tests__/DateTimePicker.test.tsx`**

```tsx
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

    it("supports Today quick button, Done close button, Escape restore focus, and no accidental form submit", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-12-22T14:30:00"));
        const onChange = vi.fn();
        const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());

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
        fireEvent.keyDown(document, { key: "Escape" });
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
        fireEvent.change(nativeInput, { target: { value: "2028-02-29T19:05" } });
        expect(onChange).toHaveBeenCalledWith("2028-02-29T19:05");
    });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/__tests__/DateTimePicker.test.tsx`
Expected: FAIL because `../DateTimePicker` does not exist.

- [ ] **Step 3: Implement `DateTimePicker` in `src/components/DateTimePicker.tsx`**

Implement `DateTimePicker` with:
- Pure helpers: `parseLocalDateTime(value: string)` returning `{ year, month, day, hour, minute } | null` (validating exact calendar date), `formatLocalDateTime(parts)` returning `YYYY-MM-DDTHH:mm`, `formatDisplayDateTime(parts)` returning `DD/MM/YYYY · HH:mm`, and `buildMonthGrid(year, month)` returning 42 cells starting Monday (`(firstWeekday + 6) % 7` leading days).
- Visually hidden native `<input id={id} type="text" className="sr-only" tabIndex={-1} aria-hidden="true" required={required} value={value} onChange={(e) => onChange(e.target.value)} />`.
- Visible trigger `<button type="button" className="dt-picker__trigger" aria-haspopup="dialog" aria-expanded={open}>` showing formatted date-time (or `"Chọn ngày và giờ"`) and inline SVG calendar icon.
- Popover `<div role="dialog" aria-label="Chọn ngày và giờ" className="dt-picker__popover">` containing:
  - Calendar column: header with `<button type="button" aria-label="Tháng trước">`, clickable month/year title (`Tháng ${viewMonth + 1} ${viewYear}`) toggling a compact year-stepper / year-grid picker, and `<button type="button" aria-label="Tháng sau">`; weekday header `T2`..`CN`; 42 day buttons (`type="button"`, `aria-label="${dd}/${mm}/${yyyy}"`, `.is-outside`, `.is-today`, `.is-selected`).
  - Time column: two scrollable lists for **Giờ** (`00`..`23`, `aria-label="${hh} giờ"`) and **Phút** (`00`..`59`, `aria-label="${mm} phút"`), scrolling the selected item into view when opened.
  - Footer: `"Hôm nay"` button (sets date to today, keeping existing selected hour/minute or current hour/minute if value was empty) and `"Xong"` primary button (closes popover and focuses trigger).
- Close on outside `mousedown` or `Escape` key (restoring focus to trigger).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/__tests__/DateTimePicker.test.tsx`
Expected: PASS (4 tests passing).

- [ ] **Step 5: Commit**

```bash
git add src/components/DateTimePicker.tsx src/components/__tests__/DateTimePicker.test.tsx
git commit -m "feat: add Vietnamese 24h DateTimePicker component"
```

---

### Task 3: Dark-Crimson Styling (`controls.css`) & Integration in `EventPage` and `SettingsPage`

**Files:**
- Create: `src/styles/controls.css`
- Modify: `src/styles/main.css`
- Modify: `src/pages/EventPage.tsx:64-88`
- Modify: `src/pages/SettingsPage.tsx:144-157`

**Interfaces:**
- Consumes: `CustomSelect`, `SelectOption` from `../components/CustomSelect`; `DateTimePicker` from `../components/DateTimePicker`.
- Produces: Styled custom dropdown and calendar controls integrated into `/event` and `/settings`.

- [ ] **Step 1: Create `src/styles/controls.css` and import it in `src/styles/main.css`**

Create `src/styles/controls.css` with:
- `.sr-only` utility class (visually hidden while remaining interactive for programmatic DOM tests).
- `.custom-select`, `.custom-select__trigger`, `.custom-select__chevron`, `.custom-select__menu`, `.custom-select__option` matching dark-crimson tokens (`#160f12` surface, `#785058` border, `#f04453` active border, `#191014` popover surface, `#2b141a` hover, crimson tint + check icon for selected).
- `.dt-picker`, `.dt-picker__trigger`, `.dt-picker__popover`, `.dt-picker__calendar`, `.dt-picker__header`, `.dt-picker__weekdays`, `.dt-picker__grid`, `.dt-picker__day` (`.is-outside`, `.is-today`, `.is-selected` crimson gradient), `.dt-picker__years`, `.dt-picker__time`, `.dt-picker__time-col`, `.dt-picker__time-item`, `.dt-picker__footer`.
- Mobile responsive rules (`@media (max-width: 560px)`): stack calendar and time columns vertically and keep popover constrained within viewport width (`max-width: calc(100vw - 32px)`).
- `@media (prefers-reduced-motion: reduce)` disabling transitions.
- Add `@import "./controls.css";` to `src/styles/main.css`.

- [ ] **Step 2: Integrate `DateTimePicker` and `CustomSelect` into `src/pages/EventPage.tsx`**

Replace `<input type="datetime-local" id="eventDate" ... />` with `<DateTimePicker id="eventDate" required value={draft.date} onChange={(val) => setDraftField("date", val)} />` and replace `<select id="eventType" ...>` with `<CustomSelect id="eventType" value={draft.type} options={EVENT_OCCASION_OPTIONS} onChange={(val) => setDraftField("type", val)} />` using the exact existing 4 Vietnamese labels.

- [ ] **Step 3: Integrate `CustomSelect` into `src/pages/SettingsPage.tsx`**

Replace `<select id="zone" ...>` with `<CustomSelect id="zone" value={settings.zone} options={TIME_ZONE_OPTIONS} onChange={(val) => setZone(val)} />` using the exact existing 5 timezone labels.

- [ ] **Step 4: Run full verification suite**

Run: `npm run typecheck && npm test && npm run build`
Expected: TypeScript compiles cleanly, all Vitest test files pass (including `review-fixes.test.tsx`, `CustomSelect.test.tsx`, `DateTimePicker.test.tsx`), and Vite production build succeeds.

- [ ] **Step 5: Commit**

```bash
git add src/styles/controls.css src/styles/main.css src/pages/EventPage.tsx src/pages/SettingsPage.tsx
git commit -m "feat: integrate custom dark-crimson dropdown and calendar fields"
```
