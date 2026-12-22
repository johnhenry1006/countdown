import { Fragment, type CSSProperties } from "react";
import { pad } from "../lib/time";

export interface DigitDisplayProps {
    id: string;
    values: number[];
    showDays?: boolean;
}

const LABELS_WITH_DAYS = ["Ngày", "Giờ", "Phút", "Giây"] as const;
const LABELS_HMS = ["Giờ", "Phút", "Giây"] as const;

export function DigitDisplay({ id, values, showDays = false }: DigitDisplayProps) {
    const labels = showDays ? LABELS_WITH_DAYS : LABELS_HMS;

    return (
        <div className="digits digits--labels-below" id={id}>
            {values.map((rawValue, index) => {
                const formatted = pad(rawValue);
                const digitStyle = {
                    "--digit-count": formatted.length,
                } as CSSProperties;

                return (
                    <Fragment key={labels[index] ?? index}>
                        {index > 0 && (
                            <span className="colon" aria-hidden="true">
                                :
                            </span>
                        )}
                        <div className="digit">
                            <strong style={digitStyle}>{formatted}</strong>
                            <small>{labels[index]}</small>
                        </div>
                    </Fragment>
                );
            })}
        </div>
    );
}
