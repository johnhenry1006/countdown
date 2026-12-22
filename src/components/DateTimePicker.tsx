import {
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
    type FocusEvent,
    type KeyboardEvent as ReactKeyboardEvent,
} from "react";

export interface DateTimePickerProps {
    id: string;
    value: string;
    onChange: (value: string) => void;
    required?: boolean;
    ariaLabel?: string;
    ariaLabelledBy?: string;
}

interface LocalDateTimeParts {
    year: number;
    month: number; // 0-indexed (0..11)
    day: number; // 1..31
    hour: number; // 0..23
    minute: number; // 0..59
}

interface CalendarCell {
    year: number;
    month: number;
    day: number;
    outside: boolean;
}

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

const pad2 = (n: number) => String(n).padStart(2, "0");

function parseLocalDateTime(value: string): LocalDateTimeParts | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value.trim());
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    if (month < 0 || month > 11 || day < 1 || day > 31 || hour > 23 || minute > 59) {
        return null;
    }
    const probe = new Date(year, month, day, hour, minute);
    if (
        probe.getFullYear() !== year ||
        probe.getMonth() !== month ||
        probe.getDate() !== day
    ) {
        return null;
    }
    return { year, month, day, hour, minute };
}

function formatLocalDateTime(parts: LocalDateTimeParts): string {
    return `${parts.year}-${pad2(parts.month + 1)}-${pad2(parts.day)}T${pad2(parts.hour)}:${pad2(parts.minute)}`;
}

function formatDisplayDateTime(parts: LocalDateTimeParts): string {
    return `${pad2(parts.day)}/${pad2(parts.month + 1)}/${parts.year} · ${pad2(parts.hour)}:${pad2(parts.minute)}`;
}

function buildMonthGrid(year: number, month: number): CalendarCell[] {
    const firstOfMonth = new Date(year, month, 1);
    const leadingDays = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthYear = month === 0 ? year - 1 : year;
    const prevMonth = month === 0 ? 11 : month - 1;
    const daysInPrevMonth = new Date(prevMonthYear, prevMonth + 1, 0).getDate();
    const nextMonthYear = month === 11 ? year + 1 : year;
    const nextMonth = month === 11 ? 0 : month + 1;

    const cells: CalendarCell[] = [];

    for (let i = leadingDays - 1; i >= 0; i--) {
        cells.push({
            year: prevMonthYear,
            month: prevMonth,
            day: daysInPrevMonth - i,
            outside: true,
        });
    }

    for (let day = 1; day <= daysInMonth; day++) {
        cells.push({ year, month, day, outside: false });
    }

    const totalCells = Math.ceil((leadingDays + daysInMonth) / 7) * 7;
    let nextDay = 1;
    while (cells.length < totalCells) {
        cells.push({
            year: nextMonthYear,
            month: nextMonth,
            day: nextDay++,
            outside: true,
        });
    }

    return cells;
}

export function DateTimePicker({
    id,
    value,
    onChange,
    ariaLabel,
    ariaLabelledBy,
}: DateTimePickerProps) {
    const parsed = useMemo(() => parseLocalDateTime(value), [value]);
    const nowRef = new Date();
    const initialYear = parsed?.year ?? nowRef.getFullYear();
    const initialMonth = parsed?.month ?? nowRef.getMonth();

    const [open, setOpen] = useState(false);
    const [viewYear, setViewYear] = useState(initialYear);
    const [viewMonth, setViewMonth] = useState(initialMonth);
    const [yearPickerOpen, setYearPickerOpen] = useState(false);
    const [timeExpanded, setTimeExpanded] = useState(false);
    const [yearRangeStart, setYearRangeStart] = useState(() => initialYear - 4);

    const rootRef = useRef<HTMLDivElement | null>(null);
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const hourColRef = useRef<HTMLDivElement | null>(null);
    const minuteColRef = useRef<HTMLDivElement | null>(null);
    const dialogId = useId();
    const valueId = useId();

    useEffect(() => {
        if (!open) return;

        const onPointerDown = (event: MouseEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) {
                setOpen(false);
                setYearPickerOpen(false);
            }
        };

        document.addEventListener("mousedown", onPointerDown);
        return () => {
            document.removeEventListener("mousedown", onPointerDown);
        };
    }, [open]);

    const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
        if (!open) return;
        if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
            setYearPickerOpen(false);
            triggerRef.current?.focus();
        }
    };

    const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
        if (!open) return;
        const nextFocus = event.relatedTarget as Node | null;
        if (nextFocus && !event.currentTarget.contains(nextFocus)) {
            setOpen(false);
            setYearPickerOpen(false);
        }
    };

    useEffect(() => {
        if (!open) return;
        const centerSelected = (container: HTMLDivElement | null) => {
            if (!container) return;
            const selected = container.querySelector<HTMLElement>(".is-selected");
            if (!selected) return;
            container.scrollTop = Math.max(
                0,
                selected.offsetTop - container.clientHeight / 2 + selected.clientHeight / 2,
            );
        };
        centerSelected(hourColRef.current);
        centerSelected(minuteColRef.current);
    }, [open, timeExpanded]);

    const openPopover = () => {
        const anchor = parsed ?? (() => {
            const now = new Date();
            return {
                year: now.getFullYear(),
                month: now.getMonth(),
                day: now.getDate(),
                hour: now.getHours(),
                minute: now.getMinutes(),
            };
        })();
        setViewYear(anchor.year);
        setViewMonth(anchor.month);
        setYearRangeStart(anchor.year - 4);
        setYearPickerOpen(false);
        setTimeExpanded(false);
        setOpen(true);
    };

    const closePopover = (restoreFocus = false) => {
        setOpen(false);
        setYearPickerOpen(false);
        setTimeExpanded(false);
        if (restoreFocus) {
            triggerRef.current?.focus();
        }
    };

    const goPrevMonth = () => {
        if (viewMonth === 0) {
            setViewYear((y) => y - 1);
            setViewMonth(11);
        } else {
            setViewMonth((m) => m - 1);
        }
    };

    const goNextMonth = () => {
        if (viewMonth === 11) {
            setViewYear((y) => y + 1);
            setViewMonth(0);
        } else {
            setViewMonth((m) => m + 1);
        }
    };

    const getBaseParts = (): LocalDateTimeParts => {
        if (parsed) return parsed;
        const now = new Date();
        return {
            year: now.getFullYear(),
            month: now.getMonth(),
            day: now.getDate(),
            hour: now.getHours(),
            minute: now.getMinutes(),
        };
    };

    const handleSelectDay = (cell: CalendarCell) => {
        const base = getBaseParts();
        setViewYear(cell.year);
        setViewMonth(cell.month);
        onChange(
            formatLocalDateTime({
                year: cell.year,
                month: cell.month,
                day: cell.day,
                hour: base.hour,
                minute: base.minute,
            }),
        );
    };

    const handleSelectHour = (hour: number) => {
        const base = getBaseParts();
        onChange(formatLocalDateTime({ ...base, hour }));
    };

    const handleSelectMinute = (minute: number) => {
        const base = getBaseParts();
        onChange(formatLocalDateTime({ ...base, minute }));
    };

    const stepHour = (delta: number) => {
        const base = getBaseParts();
        const hour = (base.hour + delta + 24) % 24;
        onChange(formatLocalDateTime({ ...base, hour }));
    };

    const stepMinute = (delta: number) => {
        const base = getBaseParts();
        const minute = (base.minute + delta + 60) % 60;
        onChange(formatLocalDateTime({ ...base, minute }));
    };

    const handleToday = () => {
        const now = new Date();
        const next: LocalDateTimeParts = {
            year: now.getFullYear(),
            month: now.getMonth(),
            day: now.getDate(),
            hour: parsed ? parsed.hour : now.getHours(),
            minute: parsed ? parsed.minute : now.getMinutes(),
        };
        setViewYear(next.year);
        setViewMonth(next.month);
        setYearPickerOpen(false);
        onChange(formatLocalDateTime(next));
    };

    const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
    const today = new Date();
    const todayYear = today.getFullYear();
    const todayMonth = today.getMonth();
    const todayDay = today.getDate();

    const years = Array.from({ length: 12 }, (_, i) => yearRangeStart + i);

    return (
        <div
            ref={rootRef}
            className={`dt-picker${open ? " is-open" : ""}`}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
        >
            <button
                ref={triggerRef}
                type="button"
                className="dt-picker__trigger"
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-controls={open ? dialogId : undefined}
                aria-label={ariaLabel}
                aria-labelledby={ariaLabelledBy ? `${ariaLabelledBy} ${valueId}` : undefined}
                onClick={() => (open ? closePopover(false) : openPopover())}
            >
                <span id={valueId} className={`dt-picker__value${parsed ? "" : " is-placeholder"}`}>
                    {parsed ? formatDisplayDateTime(parsed) : "Chọn ngày và giờ"}
                </span>
                <svg
                    className="dt-picker__icon"
                    viewBox="0 0 20 20"
                    fill="none"
                    aria-hidden="true"
                >
                    <rect
                        x="2.5"
                        y="4"
                        width="15"
                        height="13.5"
                        rx="2.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                    />
                    <path
                        d="M2.5 8.25h15M6.25 2.25v3M13.75 2.25v3"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                    />
                </svg>
            </button>

            <input
                id={id}
                type="text"
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />

            {open && (
                <div
                    id={dialogId}
                    role="dialog"
                    aria-label="Chọn ngày và giờ"
                    className="dt-picker__popover"
                >
                    <div className="dt-picker__body">
                        <div className="dt-picker__calendar">
                            <div className="dt-picker__header">
                                <button
                                    type="button"
                                    className="dt-picker__nav"
                                    aria-label={yearPickerOpen ? "12 năm trước" : "Tháng trước"}
                                    onClick={() =>
                                        yearPickerOpen
                                            ? setYearRangeStart((y) => y - 12)
                                            : goPrevMonth()
                                    }
                                >
                                    ‹
                                </button>
                                <button
                                    type="button"
                                    className="dt-picker__title"
                                    aria-expanded={yearPickerOpen}
                                    onClick={() => {
                                        if (!yearPickerOpen) {
                                            setYearRangeStart(viewYear - 4);
                                        }
                                        setYearPickerOpen((v) => !v);
                                    }}
                                >
                                    <span>{`Tháng ${viewMonth + 1} ${viewYear}`}</span>
                                    <span className="dt-picker__title-caret" aria-hidden="true" />
                                </button>
                                <button
                                    type="button"
                                    className="dt-picker__nav"
                                    aria-label={yearPickerOpen ? "12 năm sau" : "Tháng sau"}
                                    onClick={() =>
                                        yearPickerOpen
                                            ? setYearRangeStart((y) => y + 12)
                                            : goNextMonth()
                                    }
                                >
                                    ›
                                </button>
                            </div>

                            {yearPickerOpen ? (
                                <div className="dt-picker__years" role="grid" aria-label="Chọn năm">
                                    {years.map((yr) => (
                                        <button
                                            key={yr}
                                            type="button"
                                            className={`dt-picker__year${yr === viewYear ? " is-selected" : ""}`}
                                            onClick={() => {
                                                setViewYear(yr);
                                                setYearPickerOpen(false);
                                            }}
                                        >
                                            {yr}
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <>
                                    <div className="dt-picker__weekdays" aria-hidden="true">
                                        {WEEKDAYS.map((day) => (
                                            <span key={day}>{day}</span>
                                        ))}
                                    </div>
                                    <div className="dt-picker__grid">
                                        {cells.map((cell) => {
                                            const isSelected =
                                                parsed !== null &&
                                                parsed.year === cell.year &&
                                                parsed.month === cell.month &&
                                                parsed.day === cell.day;
                                            const isToday =
                                                todayYear === cell.year &&
                                                todayMonth === cell.month &&
                                                todayDay === cell.day;
                                            const label = `${pad2(cell.day)}/${pad2(cell.month + 1)}/${cell.year}`;
                                            return (
                                                <button
                                                    key={`${cell.year}-${cell.month}-${cell.day}`}
                                                    type="button"
                                                    aria-label={label}
                                                    aria-pressed={isSelected}
                                                    className={`dt-picker__day${cell.outside ? " is-outside" : ""}${isToday ? " is-today" : ""}${isSelected ? " is-selected" : ""}`}
                                                    onClick={() => handleSelectDay(cell)}
                                                >
                                                    {cell.day}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="dt-picker__time-bar" aria-label="Điều chỉnh giờ phút">
                            <span className="dt-picker__time-bar-label">Giờ</span>
                            <div className="dt-picker__steppers">
                                <div className="dt-picker__stepper">
                                    <button
                                        type="button"
                                        className="dt-picker__step-btn"
                                        aria-label="Giảm giờ"
                                        onClick={() => stepHour(-1)}
                                    >
                                        −
                                    </button>
                                    <button
                                        type="button"
                                        className="dt-picker__step-val"
                                        aria-expanded={timeExpanded}
                                        aria-label="Chọn danh sách giờ"
                                        onClick={() => setTimeExpanded((v) => !v)}
                                    >
                                        {pad2(parsed?.hour ?? today.getHours())}
                                    </button>
                                    <button
                                        type="button"
                                        className="dt-picker__step-btn"
                                        aria-label="Tăng giờ"
                                        onClick={() => stepHour(1)}
                                    >
                                        +
                                    </button>
                                </div>
                                <span className="dt-picker__colon" aria-hidden="true">
                                    :
                                </span>
                                <div className="dt-picker__stepper">
                                    <button
                                        type="button"
                                        className="dt-picker__step-btn"
                                        aria-label="Giảm phút"
                                        onClick={() => stepMinute(-1)}
                                    >
                                        −
                                    </button>
                                    <button
                                        type="button"
                                        className="dt-picker__step-val"
                                        aria-expanded={timeExpanded}
                                        aria-label="Chọn danh sách phút"
                                        onClick={() => setTimeExpanded((v) => !v)}
                                    >
                                        {pad2(parsed?.minute ?? today.getMinutes())}
                                    </button>
                                    <button
                                        type="button"
                                        className="dt-picker__step-btn"
                                        aria-label="Tăng phút"
                                        onClick={() => stepMinute(1)}
                                    >
                                        +
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div
                            className={`dt-picker__time${timeExpanded ? " is-expanded" : ""}`}
                            aria-label="Chọn giờ và phút"
                        >
                            <div className="dt-picker__time-group">
                                <span className="dt-picker__time-heading">Giờ</span>
                                <div ref={hourColRef} className="dt-picker__time-col">
                                    {HOURS.map((hour) => {
                                        const isSelected = parsed?.hour === hour;
                                        return (
                                            <button
                                                key={hour}
                                                type="button"
                                                aria-label={`${pad2(hour)} giờ`}
                                                aria-pressed={isSelected}
                                                className={`dt-picker__time-item${isSelected ? " is-selected" : ""}`}
                                                onClick={() => handleSelectHour(hour)}
                                            >
                                                {pad2(hour)}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                            <div className="dt-picker__time-group">
                                <span className="dt-picker__time-heading">Phút</span>
                                <div ref={minuteColRef} className="dt-picker__time-col">
                                    {MINUTES.map((minute) => {
                                        const isSelected = parsed?.minute === minute;
                                        return (
                                            <button
                                                key={minute}
                                                type="button"
                                                aria-label={`${pad2(minute)} phút`}
                                                aria-pressed={isSelected}
                                                className={`dt-picker__time-item${isSelected ? " is-selected" : ""}`}
                                                onClick={() => handleSelectMinute(minute)}
                                            >
                                                {pad2(minute)}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="dt-picker__footer">
                        <button
                            type="button"
                            className="dt-picker__action"
                            onClick={handleToday}
                        >
                            Hôm nay
                        </button>
                        <button
                            type="button"
                            className="dt-picker__action is-primary"
                            onClick={() => closePopover(true)}
                        >
                            Xong
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
