import React from 'react';

/**
 * La casella di una carta di runa (opzioni di arma, armatura e scudo). La `label` e' l'area di tocco: sul telefono e' di 44 px
 * (mobile-character-sheet.css), su desktop non ha un riquadro suo (`display: contents`). La carta intera ha gia' il suo clic,
 * quindi la label ferma il proprio: toccare la casella o la sua area cambia la runa una volta sola.
 */
export const RuneCardCheck: React.FC<{ checked: boolean; disabled: boolean; onChange: () => void }> = ({ checked, disabled, onChange }) => (
    <label className="rune-card-check" onClick={e => e.stopPropagation()}>
        <input type="checkbox" checked={checked} onChange={onChange} disabled={disabled} />
    </label>
);
