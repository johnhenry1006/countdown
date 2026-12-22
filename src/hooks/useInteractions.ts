import { useEffect, type RefObject } from "react";
import { prefersReducedMotion } from "./useReducedMotion";

export function usePanelGlow(ref: RefObject<HTMLElement | null>): void {
    useEffect(() => {
        const panel = ref.current;
        if (!panel) return;

        const onPointerMove = (event: PointerEvent) => {
            if (event.pointerType !== "mouse" || prefersReducedMotion()) return;
            const box = panel.getBoundingClientRect();
            panel.style.setProperty("--x", `${event.clientX - box.left}px`);
            panel.style.setProperty("--y", `${event.clientY - box.top}px`);
            panel.style.setProperty("--glow", "1");
        };

        const onPointerLeave = () => {
            panel.style.setProperty("--glow", "0");
        };

        panel.addEventListener("pointermove", onPointerMove);
        panel.addEventListener("pointerleave", onPointerLeave);
        return () => {
            panel.removeEventListener("pointermove", onPointerMove);
            panel.removeEventListener("pointerleave", onPointerLeave);
        };
    }, [ref]);
}

export function useGlobalButtonRipple(selector: string): void {
    useEffect(() => {
        const onClick = (event: MouseEvent) => {
            const target = event.target as HTMLElement | null;
            const button = target?.closest<HTMLButtonElement>(selector);
            if (!button || prefersReducedMotion() || button.disabled) return;
            button.classList.add("fx-click");
            const box = button.getBoundingClientRect();
            const ripple = document.createElement("span");
            ripple.className = "fx-ripple";
            ripple.style.left = `${event.detail ? event.clientX - box.left : box.width / 2}px`;
            ripple.style.top = `${event.detail ? event.clientY - box.top : box.height / 2}px`;
            ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
            button.append(ripple);
            window.setTimeout(() => ripple.remove(), 520);
        };

        document.addEventListener("click", onClick, true);
        return () => document.removeEventListener("click", onClick, true);
    }, [selector]);
}
