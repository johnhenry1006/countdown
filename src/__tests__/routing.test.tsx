import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { AppShell } from "../App";

function renderAt(initialEntry: string) {
    return render(
        <MemoryRouter initialEntries={[initialEntry]}>
            <AppShell />
        </MemoryRouter>,
    );
}

describe("Routing, state persistence, and shell switching", () => {
    beforeEach(() => {
        localStorage.clear();
        delete document.body.dataset.appShell;
    });

    it("renders /clock with live clock digits and dateText", () => {
        const { container } = renderAt("/clock");
        expect(container.querySelector("#clockDigits")).toBeInTheDocument();
        expect(container.querySelector("#dateText")).toBeInTheDocument();
        expect(document.body.dataset.appShell).toBe("main");
    });

    it("redirects legacy hash /#clock to /clock", () => {
        const { container } = renderAt("/#clock");
        expect(container.querySelector("#clockDigits")).toBeInTheDocument();
        expect(container.querySelector("#dateText")).toBeInTheDocument();
    });

    it("redirects /effects-preview.html to /effects-preview", () => {
        const { container } = renderAt("/effects-preview.html");
        expect(container.querySelector("#presets")).toBeInTheDocument();
        expect(document.body.dataset.appShell).toBe("preview");
    });

    it("falls back unknown paths to / (Home)", () => {
        const { container } = renderAt("/khong-ton-tai");
        expect(container.querySelector("#homeDigits")).toBeInTheDocument();
        expect(container.querySelector("#eventSetupLink")).toBeInTheDocument();
    });

    it("preserves running timer state when navigating to /clock and back to /timer", () => {
        const { container } = renderAt("/timer");
        const startBtn = container.querySelector<HTMLButtonElement>("#start")!;
        fireEvent.click(startBtn);
        expect(container.querySelector("#timerStatus")).toHaveTextContent("Đang chạy");

        fireEvent.click(screen.getByRole("link", { name: "Xem giờ" }));
        expect(container.querySelector("#clockDigits")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("link", { name: "Đếm giờ" }));
        expect(container.querySelector("#timerStatus")).toHaveTextContent("Đang chạy");
        expect(container.querySelector<HTMLButtonElement>("#pause")).not.toBeDisabled();
    });

    it("switches document.body.dataset.appShell cleanly between main and preview", () => {
        renderAt("/effects-preview");
        expect(document.body.dataset.appShell).toBe("preview");

        fireEvent.click(screen.getByRole("link", { name: /Trang chính/ }));
        expect(document.body.dataset.appShell).toBe("main");
    });
});
