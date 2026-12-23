import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { distanceNumber, inputToFeet, normalizeDistanceOnBlur } from '../../utils/formatDistance';

interface Props {
    /** Valore SALVATO, sempre in piedi (undefined = campo vuoto) */
    feet: number | undefined;
    /** Riceve il nuovo valore in piedi (undefined se il campo è vuoto o non numerico) */
    onFeetChange: (feet: number | undefined) => void;
    ariaLabel: string;
    /** Limiti in piedi */
    min?: number;
    max?: number;
    /** Parola ammessa al posto di un numero (es. «land»): se `onWord` la riconosce (true) il testo non viene convertito */
    onWord?: (word: string) => boolean;
    /** Valore mostrato quando il valore salvato non è un numero (es. «land») */
    wordValue?: string;
}

/**
 * Campo di inserimento distanza. In inglese è un input numerico in piedi (come prima);
 * in italiano mostra e accetta metri (virgola o punto, passo 1,5) ma il valore salvato resta in piedi:
 * m → ft arrotondato al multiplo di 5 ft più vicino all'ingresso, ft → m in visualizzazione.
 */
export const DistanceInput: React.FC<Props> = ({ feet, onFeetChange, ariaLabel, min, max, onWord, wordValue }) => {
    const { language } = useLanguage();
    const clamp = (n: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));

    if (language !== 'it') {
        return (
            <input
                type={onWord ? 'text' : 'number'} aria-label={ariaLabel} min={min} max={max}
                value={feet === undefined ? (wordValue ?? '') : String(feet)}
                onChange={e => {
                    if (onWord && onWord(e.target.value)) return;
                    const n = inputToFeet(e.target.value, 'en');
                    onFeetChange(n === undefined ? undefined : clamp(n));
                }}
            />
        );
    }
    return <ItDistanceInput feet={feet} onFeetChange={onFeetChange} ariaLabel={ariaLabel} clamp={clamp} min={min} max={max} onWord={onWord} wordValue={wordValue} />;
};

const ItDistanceInput: React.FC<{
    feet: number | undefined; onFeetChange: (f: number | undefined) => void; ariaLabel: string;
    clamp: (n: number) => number; min?: number; max?: number; onWord?: (w: string) => boolean; wordValue?: string;
}> = ({ feet, onFeetChange, ariaLabel, clamp, min, max, onWord, wordValue }) => {
    const shown = feet === undefined ? (wordValue ?? '') : distanceNumber(feet, 'it');
    const [draft, setDraft] = useState(shown);
    // Il testo digitato (es. «1,») resta finché il valore salvato corrisponde; si riallinea se cambia da fuori.
    useEffect(() => {
        const fromDraft = inputToFeet(draft, 'it');
        // testo non numerico («», «-», «land»): resta se il valore salvato è vuoto/0/la parola; altrimenti viene da fuori
        const inSync = fromDraft !== undefined ? fromDraft === feet : (feet === undefined || feet === 0 || draft === wordValue);
        if (!inSync) setDraft(shown);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [feet, wordValue]);
    return (
        <input
            type="text" inputMode="decimal" aria-label={ariaLabel} value={draft}
            onChange={e => {
                const raw = e.target.value;
                setDraft(raw);
                if (onWord && onWord(raw)) return;
                const n = inputToFeet(raw, 'it');
                onFeetChange(n === undefined ? undefined : clamp(n));
            }}
            onBlur={() => {
                const r = normalizeDistanceOnBlur(draft, feet, { min, max, isWord: s => wordValue !== undefined && wordValue !== '' && s === wordValue });
                if (r.draft !== draft) setDraft(r.draft);
                if (r.feet !== feet) onFeetChange(r.feet);
            }}
        />
    );
};
