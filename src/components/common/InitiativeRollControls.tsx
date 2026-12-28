import { useState } from 'react';
import type { Character } from '../../types/character';
import type { InitiativeSkillValue } from '../../utils/initiativeSkill';
import { useInitiativeRoll } from '../../hooks/useInitiativeRoll';
import { useLanguage } from '../../hooks/useLanguage';
import { InitiativeSkillSelector } from './InitiativeSkillSelector';

/** Mobile controls also work without a connected session; addRoll shares physical dice when connected. */
export function InitiativeRollControls({ character, perception, skills, onCharacterUpdate }: {
    character: Character; perception: number; skills: InitiativeSkillValue[]; onCharacterUpdate: (character: Character) => void;
}) {
    const { t } = useLanguage();
    const initiative = useInitiativeRoll(character, perception, skills, onCharacterUpdate);
    const [physical, setPhysical] = useState(false);
    const [die, setDie] = useState('');
    const d20 = Number(die);
    const validDie = Number.isInteger(d20) && d20 >= 1 && d20 <= 20;
    return <div>
        <InitiativeSkillSelector character={character} onCharacterUpdate={onCharacterUpdate} />
        <button type="button" className="mobile-wide-button" disabled={!initiative.canRoll} onClick={initiative.roll}>
            {initiative.label} {initiative.displayValue}
        </button>
        <button type="button" className="mobile-wide-button" disabled={!initiative.canRoll || initiative.fixed} onClick={() => { setPhysical(!physical); setDie(''); }}>{t('gm.enterManualInitiative')}</button>
        {physical && <form onSubmit={e => {
            e.preventDefault();
            if (!validDie || !initiative.canRoll || initiative.fixed) return;
            initiative.record(d20 + initiative.modifier, d20);
            setPhysical(false);
            setDie('');
        }}>
            <label>{t('gm.physicalD20')} <input type="number" min={1} max={20} step={1} value={die} onChange={e => setDie(e.target.value)} /></label>
            <p>{t('gm.initiativeTotal')}: {validDie ? d20 + initiative.modifier : '—'}</p>
            <button type="submit" className="mobile-wide-button" disabled={!validDie || !initiative.canRoll || initiative.fixed}>{t('gm.submitInitiative')}</button>
        </form>}
    </div>;
}
