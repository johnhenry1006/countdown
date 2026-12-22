import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export interface SelectOption<T extends string = string> {
    value: T;
    label: string;
    group?: string;
}

export interface CustomSelectProps<T extends string = string> {
    id: string;
    value: T;
    options: readonly SelectOption<T>[];
    onChange: (value: T) => void;
    ariaLabel?: string;
    ariaLabelledBy?: string;
    className?: string;
}

export function CustomSelect<T extends string = string>({
    id,
    value,
    options,
    onChange,
    ariaLabel,
    ariaLabelledBy,
    className,
}: CustomSelectProps<T>) {
    const [open, setOpen] = useState(false);
    const selectedIndex = Math.max(
        0,
        options.findIndex((opt) => opt.value === value),
    );
    const [activeIndex, setActiveIndex] = useState(selectedIndex);

    const rootRef = useRef<HTMLDivElement | null>(null);
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const listboxId = useId();
    const valueId = useId();

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (event: MouseEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", onPointerDown);
        return () => document.removeEventListener("mousedown", onPointerDown);
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const activeEl = rootRef.current?.querySelector<HTMLElement>(
            `#${CSS.escape(`${listboxId}-opt-${activeIndex}`)}`,
        );
        activeEl?.scrollIntoView?.({ block: "nearest" });
    }, [open, activeIndex, listboxId]);

    const openMenu = () => {
        setActiveIndex(selectedIndex);
        setOpen(true);
    };

    const closeMenu = (restoreFocus = false) => {
        setOpen(false);
        if (restoreFocus) {
            triggerRef.current?.focus();
        }
    };

    const selectOption = (nextValue: T) => {
        if (nextValue !== value) {
            onChange(nextValue);
        }
        closeMenu(true);
    };

    const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        if (options.length === 0) return;

        switch (event.key) {
            case "ArrowDown": {
                event.preventDefault();
                if (!open) {
                    openMenu();
                } else {
                    setActiveIndex((idx) => (idx + 1) % options.length);
                }
                break;
            }
            case "ArrowUp": {
                event.preventDefault();
                if (!open) {
                    openMenu();
                } else {
                    setActiveIndex((idx) => (idx - 1 + options.length) % options.length);
                }
                break;
            }
            case "Home": {
                if (!open) return;
                event.preventDefault();
                setActiveIndex(0);
                break;
            }
            case "End": {
                if (!open) return;
                event.preventDefault();
                setActiveIndex(options.length - 1);
                break;
            }
            case "Enter":
            case " ": {
                event.preventDefault();
                if (!open) {
                    openMenu();
                } else {
                    const target = options[activeIndex];
                    if (target) {
                        selectOption(target.value);
                    }
                }
                break;
            }
            case "Escape": {
                if (!open) return;
                event.preventDefault();
                event.stopPropagation();
                closeMenu(true);
                break;
            }
            case "Tab": {
                if (open) {
                    setOpen(false);
                }
                break;
            }
        }
    };

    const selectedOption = options[selectedIndex];
    const activeOptionId = open ? `${listboxId}-opt-${activeIndex}` : undefined;

    return (
        <div
            ref={rootRef}
            className={`custom-select${open ? " is-open" : ""}${className ? ` ${className}` : ""}`}
        >
            <button
                ref={triggerRef}
                type="button"
                className="custom-select__trigger"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={open ? listboxId : undefined}
                aria-activedescendant={activeOptionId}
                aria-label={ariaLabel}
                aria-labelledby={ariaLabelledBy ? `${ariaLabelledBy} ${valueId}` : undefined}
                onClick={() => (open ? closeMenu(false) : openMenu())}
                onKeyDown={handleTriggerKeyDown}
            >
                <span id={valueId} className="custom-select__label">{selectedOption?.label ?? ""}</span>
                <span className="custom-select__chevron" aria-hidden="true" />
            </button>

            <select
                id={id}
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                value={value}
                onChange={(e) => onChange(e.target.value as T)}
            >
                {options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                        {opt.label}
                    </option>
                ))}
            </select>

            {open && (
                <ul id={listboxId} role="listbox" className="custom-select__menu">
                    {options.map((opt, idx) => {
                        const isSelected = opt.value === value;
                        const isActive = idx === activeIndex;
                        const prevGroup = idx > 0 ? options[idx - 1].group : undefined;
                        const showGroupHeader = Boolean(opt.group && opt.group !== prevGroup);
                        return (
                            <Fragment key={opt.value}>
                                {showGroupHeader && (
                                    <li
                                        role="presentation"
                                        className="custom-select__group-label"
                                    >
                                        {opt.group}
                                    </li>
                                )}
                                <li
                                    id={`${listboxId}-opt-${idx}`}
                                    role="option"
                                    aria-selected={isSelected}
                                    className={`custom-select__option${isSelected ? " is-selected" : ""}${isActive ? " is-active" : ""}`}
                                    onMouseEnter={() => setActiveIndex(idx)}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => selectOption(opt.value)}
                                >
                                    <span className="custom-select__check" aria-hidden="true">
                                        {isSelected ? "✓" : ""}
                                    </span>
                                    <span className="custom-select__option-text">{opt.label}</span>
                                </li>
                            </Fragment>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
