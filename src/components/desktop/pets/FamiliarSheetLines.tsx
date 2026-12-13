/** Le righe della carta del famiglio che vengono dalle sue abilità: Velocità, sensi, abilità, resistenze, immunità */
import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import type { Character, FamiliarData } from '../../../types/character';
import { computeFamiliarEffects, type FamiliarSense, type FamiliarSpeed } from '../../../utils/familiarEffects';
import { formatDistance } from '../../../utils/formatDistance';
import { Icon } from '../../common/Icon';
import { familiarChoiceLabel, familiarImmunityLabel, familiarResistanceLabel, familiarSkillLabel } from './familiarLabels';
import '../../../styles/familiar-abilities.css';

const formatSigned = (value: number) => (value >= 0 ? `+${value}` : `${value}`);

export const FamiliarSheetLines: React.FC<{ data: FamiliarData; master: Character }> = ({ data, master }) => {
    const { t, language } = useLanguage();
    const effects = computeFamiliarEffects(data, master);

    const speeds = (Object.entries(effects.speeds) as Array<[FamiliarSpeed, number]>).map(([type, feet]) =>
        type === 'land' ? formatDistance(feet, language) : `${t(`pets.familiar.speed.${type}`)} ${formatDistance(feet, language)}`);

    const sense = ({ id, acuity, range }: FamiliarSense) => {
        const detail = [acuity && t(`pets.familiar.acuity.${acuity}`), range && formatDistance(range, language)].filter(Boolean).join(', ');
        return detail ? `${t(`pets.familiar.sense.${id}`)} (${detail})` : t(`pets.familiar.sense.${id}`);
    };

    return (
        <>
            <div><Icon name="run" /> {t('pets.speed')}: {speeds.join(', ')}</div>
            {/* La visione crepuscolare c'è sempre (Player Core p. 259) */}
            <div>
                <Icon name="eye" /> {t('pets.familiar.senses')}: {[t('pets.familiar.sense.lowLight'), ...effects.senses.map(sense)].join(', ')}
            </div>
            {effects.skills.map(({ skill, modifier }) => (
                <div key={skill}><Icon name="target" /> {familiarSkillLabel(skill, language)}: {formatSigned(modifier)}</div>
            ))}
            {effects.resistances.length > 0 && (
                <div><Icon name="shield" /> {t('pets.familiar.resistances')}: {effects.resistances.map(r => familiarResistanceLabel(r, language, t)).join(', ')}</div>
            )}
            {effects.immunities.length > 0 && (
                <div><Icon name="shield" /> {t('pets.familiar.immunities')}: {effects.immunities.map(i => familiarImmunityLabel(i, language, t)).join(', ')}</div>
            )}
            {effects.damageAvoidance && (
                <div><Icon name="shield" /> {t('pets.familiar.damageAvoidance')}: {familiarChoiceLabel('save', effects.damageAvoidance, language, t)}</div>
            )}
        </>
    );
};

/** Le abilità salvate che non esistono nelle regole: restano visibili finché il giocatore non toglie l'avviso */
export const FamiliarUnrecognized: React.FC<{ data: FamiliarData; onRemove: () => void }> = ({ data, onRemove }) => {
    const { t, language } = useLanguage();
    const unrecognized = data.unrecognizedAbilities ?? [];
    if (unrecognized.length === 0) return null;
    const names = unrecognized.map(a => (language === 'it' ? a.nameIt || a.name : a.name)).join(', ');
    return (
        <p className="familiar-unrecognized" role="alert">
            {t('pets.familiar.unrecognized').replace('{names}', names)}
            <button type="button" className="btn-icon" onClick={onRemove}>{t('pets.familiar.unrecognized.remove')}</button>
        </p>
    );
};
