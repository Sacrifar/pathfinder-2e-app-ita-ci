import React from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import type { MutagenAction, MutagenControl } from '../../utils/mutagenActions';

interface Props {
    controls: MutagenControl[];
    /** Senza, i controlli sono disattivati (carta in sola lettura) */
    onAction?: (action: MutagenAction, checked?: boolean) => void;
}

/** Spunte e pulsanti di un mutageno acceso (carta dell'effetto, modale dell'Alchimista) */
export const MutagenControls: React.FC<Props> = ({ controls, onAction }) => {
    const { t } = useLanguage();
    const text = (control: MutagenControl) => Object.entries(control.params ?? {}).reduce((s, [name, value]) => s.replace(`{${name}}`, String(value)), t(control.labelKey));
    return (
        <>
            {controls.map(control => control.kind === 'check' ? (
                <label key={control.action} className="effect-source" data-testid={`mutagen-${control.action}`}>
                    <input type="checkbox" checked={!!control.checked} disabled={control.disabled || !onAction} onChange={e => onAction?.(control.action, e.target.checked)} />{' '}
                    {text(control)}
                </label>
            ) : (
                <button key={control.action} type="button" className="effect-ally-renew-btn" data-testid={`mutagen-${control.action}`} disabled={control.disabled || !onAction} onClick={() => onAction?.(control.action)}>
                    {text(control)}
                </button>
            ))}
        </>
    );
};
