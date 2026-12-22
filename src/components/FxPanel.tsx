import { useRef, type ReactNode } from "react";
import { usePanelGlow } from "../hooks/useInteractions";

export interface FxPanelProps {
    className?: string;
    ending?: boolean;
    endingSecond?: number;
    children: ReactNode;
}

export function FxPanel({
    className = "",
    ending = false,
    endingSecond,
    children,
}: FxPanelProps) {
    const panelRef = useRef<HTMLDivElement | null>(null);
    usePanelGlow(panelRef);

    const classes = ["panel", "fx-panel", className, ending ? "is-ending" : ""]
        .filter(Boolean)
        .join(" ");

    return (
        <div
            ref={panelRef}
            className={classes}
            data-second={ending && endingSecond !== undefined ? String(endingSecond) : undefined}
        >
            {children}
        </div>
    );
}
