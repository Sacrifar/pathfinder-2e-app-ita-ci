import { useDraftNumber } from '../../hooks/useDraftNumber';

interface Props {
    label: string;
    value: number;
    min: number;
    decreaseLabel: string;
    increaseLabel: string;
    onChange: (value: number) => void;
}

/** The mobile number field (− value +) for a number that must be saved only when it is finished: the base maximum HP */
export function MobileDraftNumberField({ label, value, min, decreaseLabel, increaseLabel, onChange }: Props) {
    const field = useDraftNumber(value, onChange, { min });
    const step = (delta: number) => {
        field.discard();
        onChange(value + delta);
    };
    return <div className="mobile-number-field">
        <span>{label}</span><span className="mobile-number-controls">
            <button type="button" aria-label={`${decreaseLabel}: ${label}`} disabled={value <= min} onClick={() => step(-1)}>−</button>
            <input aria-label={label} type="number" inputMode="numeric" min={min} {...field.inputProps} />
            <button type="button" aria-label={`${increaseLabel}: ${label}`} onClick={() => step(1)}>+</button>
        </span>
    </div>;
}
