import React from 'react';
import { CustomDraftInput } from './CustomDraftInput';
import { useLanguage } from '../../hooks/useLanguage';
import { distanceNumber, inputToFeet } from '../../utils/formatDistance';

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

    const signed = (min ?? 0) < 0;
    const numeric = language === 'en' && !onWord && !signed;
    return <CustomDraftInput key={language} aria-label={ariaLabel}
        type={numeric ? 'number' : 'text'} inputMode={onWord || signed ? 'text' : 'decimal'}
        min={numeric ? min : undefined} max={numeric ? max : undefined}
        value={feet === undefined ? (wordValue ?? '') : distanceNumber(feet, language)}
        onChange={event => {
            const raw = event.target.value;
            if (onWord?.(raw)) return;
            const n = inputToFeet(raw.replace(',', '.'), language);
            onFeetChange(n === undefined ? undefined : clamp(n));
        }} />;
};
