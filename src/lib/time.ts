export function pad(n: number): string {
    return String(n).padStart(2, "0");
}

export function splitSeconds(seconds: number, withDays = false): number[] {
    const s = Math.max(0, Math.floor(seconds));
    return withDays
        ? [
              Math.floor(s / 86400),
              Math.floor(s / 3600) % 24,
              Math.floor(s / 60) % 60,
              s % 60,
          ]
        : [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60];
}

export function formatClockParts(now: Date, timeZone: string): [number, number, number] {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
    }).formatToParts(now);

    const get = (type: "hour" | "minute" | "second") =>
        Number(parts.find((p) => p.type === type)?.value ?? 0);

    return [get("hour"), get("minute"), get("second")];
}

export function formatDateVi(now: Date, timeZone: string): string {
    return new Intl.DateTimeFormat("vi-VN", {
        timeZone,
        dateStyle: "full",
    }).format(now);
}

export function toLocalDateTimeInput(date: Date): string {
    return new Date(+date - date.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
}

export function getNextNewYear(now: Date = new Date()): Date {
    return new Date(now.getFullYear() + 1, 0, 1);
}
