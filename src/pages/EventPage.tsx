import { useRef, type FormEvent } from "react";
import { CustomSelect, type SelectOption } from "../components/CustomSelect";
import { DateTimePicker } from "../components/DateTimePicker";
import { DigitDisplay } from "../components/DigitDisplay";
import { FxPanel } from "../components/FxPanel";
import { useEventCountdown } from "../contexts/EventCountdownContext";
import {
    CELEBRATION_THEMES,
    CELEBRATION_THEME_ORDER,
    OCCASION_GROUPS,
    type EventOccasion,
} from "../lib/celebration/themes";
import { splitSeconds } from "../lib/time";

const GROUP_LABEL_BY_ID = Object.fromEntries(
    OCCASION_GROUPS.map((g) => [g.id, g.label]),
);

const EVENT_OCCASION_OPTIONS: readonly SelectOption<EventOccasion>[] = [
    ...CELEBRATION_THEME_ORDER.map((id) => {
        const theme = CELEBRATION_THEMES[id];
        return {
            value: id as EventOccasion,
            label: theme.dropdownLabel,
            group: GROUP_LABEL_BY_ID[theme.group],
        };
    }),
    {
        value: "generic",
        label: "Sự kiện khác · Chỉ báo hết giờ",
        group: GROUP_LABEL_BY_ID.personal,
    },
];

export function EventPage() {
    const {
        eventSeconds,
        eventEnding,
        eventTitle,
        eventStatus,
        setupOpen,
        setSetupOpen,
        draft,
        setDraftField,
        formError,
        applyEvent,
        previewEvent,
    } = useEventCountdown();

    const formRef = useRef<HTMLFormElement | null>(null);
    const toggleRef = useRef<HTMLElement | null>(null);
    const previewBtnRef = useRef<HTMLButtonElement | null>(null);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const applied = applyEvent();
        if (applied && formRef.current?.contains(document.activeElement)) {
            toggleRef.current?.focus();
        }
    };

    return (
        <section id="event" className="page">
            <div className="intro">
                <span className="eyebrow">⌛ &nbsp; ĐẾM NGƯỢC SỰ KIỆN</span>
                <h1>
                    Khoảnh khắc <em>đặc biệt</em>
                </h1>
                <p>Chọn ngày giờ và cùng chờ đón sự kiện của bạn.</p>
            </div>
            <details
                id="eventSetup"
                className="event-setup"
                open={setupOpen}
                onToggle={(e) => setSetupOpen(e.currentTarget.open)}
            >
                <summary ref={toggleRef} className="btn" id="eventSetupToggle">
                    Thiết lập sự kiện
                </summary>
                <form ref={formRef} id="eventForm" className="event-form" onSubmit={handleSubmit}>
                    <label>
                        Tên sự kiện
                        <input
                            id="eventName"
                            maxLength={80}
                            required
                            value={draft.name}
                            onChange={(e) => setDraftField("name", e.target.value)}
                        />
                    </label>
                    <div className="field">
                        <span id="eventDateLabel" className="field-label">
                            Ngày giờ (theo thiết bị)
                        </span>
                        <DateTimePicker
                            id="eventDate"
                            ariaLabelledBy="eventDateLabel"
                            value={draft.date}
                            onChange={(val) => setDraftField("date", val)}
                        />
                    </div>
                    <div className="field">
                        <span id="eventTypeLabel" className="field-label">
                            Dịp
                        </span>
                        <CustomSelect
                            id="eventType"
                            ariaLabelledBy="eventTypeLabel"
                            value={draft.type}
                            options={EVENT_OCCASION_OPTIONS}
                            onChange={(val) => setDraftField("type", val)}
                        />
                    </div>
                    <label id="eventDisplayNameField" hidden={draft.type !== "anniversary"}>
                        Tên hiển thị (không bắt buộc)
                        <input
                            id="eventDisplayName"
                            maxLength={80}
                            placeholder="Ví dụ: Linh và An"
                            value={draft.displayName}
                            onChange={(e) => setDraftField("displayName", e.target.value)}
                        />
                    </label>
                    <p id="eventFormError" role="alert" hidden={!formError}>
                        {formError}
                    </p>
                    <div className="event-actions">
                        <button
                            ref={previewBtnRef}
                            className="btn"
                            id="eventPreview"
                            type="button"
                            hidden={draft.type === "generic"}
                            onClick={() => previewEvent(previewBtnRef.current)}
                        >
                            Xem thử hiệu ứng
                        </button>
                        <button className="btn primary" type="submit">
                            Áp dụng
                        </button>
                    </div>
                </form>
            </details>
            <h2 className="clock-caption" id="eventTitle">
                {eventTitle}
            </h2>
            <FxPanel ending={eventEnding} endingSecond={eventSeconds}>
                <DigitDisplay id="eventDigits" values={splitSeconds(eventSeconds, true)} showDays />
            </FxPanel>
            <p className="clock-status" id="eventStatus" role="status">
                {eventStatus}
            </p>
        </section>
    );
}
