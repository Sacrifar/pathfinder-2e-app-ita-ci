import { useState, type InputHTMLAttributes } from 'react';
import { parseMetersInput } from '../../utils/formatDistance';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value'> & {
    value: string | number;
};

/** Keep the exact keystrokes until blur. The form always has the parsed value,
 * including when Save is pressed without moving focus first. */
export function CustomDraftInput({ value, onChange, ...props }: Props) {
    const [draft, setDraft] = useState<string>();
    return <input {...props} value={draft ?? value}
        onChange={event => {
            setDraft(event.target.value);
            onChange?.(event);
        }}
        onBlur={() => setDraft(undefined)} />;
}

export function CustomNumberInput({ onValue, min, max, step, ...props }: Omit<Props, 'onChange'> & {
    onValue: (value: number | undefined) => void;
    min?: number;
    max?: number;
}) {
    // Decimal commas and a lone minus sign are invalid in a native number input.
    const signed = min === undefined || min < 0;
    const text = signed || step === 'any' || Number(step) % 1 > 0;
    return <CustomDraftInput {...props} type={text ? 'text' : 'number'} inputMode={signed ? 'text' : text ? 'decimal' : 'numeric'}
        min={min} max={max} step={step} onChange={event => {
            const n = parseMetersInput(event.target.value);
            onValue(n === undefined ? undefined : Math.max(min ?? -Infinity, Math.min(max ?? Infinity, n)));
        }} />;
}
