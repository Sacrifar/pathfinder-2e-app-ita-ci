import type { Character } from '../../types/character';
import { useLanguage } from '../../hooks/useLanguage';
import { getInitiativeSkills, getInitiativeSkillName, getSelectedInitiativeSkill, hasBattlePlanner, INITIATIVE_SOURCES_WITHOUT_REQUIREMENTS } from '../../utils/initiativeSkill';

const labelStyle = { display: 'grid', gap: 4, minWidth: 0 } as const;
const selectStyle = { width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box' } as const;

export function InitiativeSkillSelector({ character, onCharacterUpdate }: { character: Character; onCharacterUpdate: (character: Character) => void }) {
    const { t, language } = useLanguage();
    const selected = getSelectedInitiativeSkill(character);
    const options = getInitiativeSkills(character);
    const source = options.find(o => o.id === selected)?.source;
    return <div style={{ display: 'grid', gap: 6, minWidth: 0, fontSize: '0.85rem', marginBlock: 8 }}>
        <label style={labelStyle}>{t('initiative.context')} <select className="initiative-select" style={selectStyle} value={character.initiativeContext || 'standard'} onChange={e => onCharacterUpdate({ ...character, initiativeContext: e.target.value as Character['initiativeContext'], initiativeRequirementsMet: false })}>
            <option value="standard">{t('initiative.standard')}</option>
            <option value="duel">{t('initiative.duel')}</option>
            <option value="gm">{t('initiative.gmAllowed')}</option>
        </select></label>
        {options.length > 1 && <label style={labelStyle}>{t('initiative.skill')} <select className="initiative-select" style={selectStyle} value={selected} onChange={e => onCharacterUpdate({ ...character, initiativeSkill: e.target.value, initiativeRequirementsMet: false })}>
            {options.map(option => <option key={option.id} value={option.id}>{getInitiativeSkillName(option.id, language)}</option>)}
        </select></label>}
        {selected !== 'perception' && !INITIATIVE_SOURCES_WITHOUT_REQUIREMENTS.has(source ?? '') && <label className="initiative-requirement"><input type="checkbox" checked={character.initiativeRequirementsMet === true} onChange={e => onCharacterUpdate({ ...character, initiativeRequirementsMet: e.target.checked })} /> {t(source || 'initiative.source.gm')}</label>}
        {selected === 'warfare-lore' && hasBattlePlanner(character) && <><label><input type="checkbox" checked={character.initiativeUseBattlePlan === true} onChange={e => onCharacterUpdate({ ...character, initiativeUseBattlePlan: e.target.checked, initiativeRequirementsMet: false })} /> {t('initiative.useBattlePlan')}</label>{character.initiativeUseBattlePlan && <label>{t('initiative.preparedTotal')} <input type="number" step={1} value={character.initiativePreparedTotal ?? ''} onChange={e => onCharacterUpdate({ ...character, initiativePreparedTotal: Number.isFinite(e.target.valueAsNumber) ? e.target.valueAsNumber : undefined })} /></label>}</>}
    </div>;
}
