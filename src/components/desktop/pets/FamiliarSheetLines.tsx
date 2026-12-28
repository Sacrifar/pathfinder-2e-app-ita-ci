/** Le righe della carta del famiglio che vengono dalle sue abilità: Velocità, sensi, abilità, resistenze, immunità */
import { formatMessage } from '../../../utils/formatMessage';
import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import type { Character, FamiliarData } from '../../../types/character';
import { computeFamiliarEffects, type FamiliarSense, type FamiliarSpeed } from '../../../utils/familiarEffects';
import { formatDistance } from '../../../utils/formatDistance';
import type { MinionNumbers } from '../../../utils/minionModifiers';
import { familiarSkillsView } from '../../../utils/minionView';
import { Icon } from '../../common/Icon';
import { familiarChoiceLabel, familiarDefenseTexts, familiarSkillLabel } from './familiarLabels';
import { noDefenses } from '../../../utils/minionDefenses';
import '../../../styles/familiar-abilities.css';

const formatSigned = (value: number) => (value >= 0 ? `+${value}` : `${value}`);

/** `numbers`: the effects and conditions on the familiar (utils/minionModifiers.ts), counted in its skills and defenses */
export const FamiliarSheetLines: React.FC<{ data: FamiliarData; master: Character; numbers?: MinionNumbers }> = ({ data, master, numbers }) => {
    const { t, language } = useLanguage();
    const effects = computeFamiliarEffects(data, master);
    const { resistances, weaknesses, immunities } = familiarDefenseTexts(effects, numbers?.defenses ?? noDefenses(), language, t);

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
            {familiarSkillsView(effects.skills, numbers).map(({ skill, modifier }) => (
                <div key={skill}><Icon name="target" /> {familiarSkillLabel(skill, language)}: {formatSigned(modifier)}</div>
            ))}
            {resistances.length > 0 && (
                <div><Icon name="shield" /> {t('pets.familiar.resistances')}: {resistances.join(', ')}</div>
            )}
            {weaknesses.length > 0 && (
                <div><Icon name="shield" /> {t('defense.weakness')}: {weaknesses.join(', ')}</div>
            )}
            {immunities.length > 0 && (
                <div><Icon name="shield" /> {t('pets.familiar.immunities')}: {immunities.join(', ')}</div>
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
            {formatMessage(t('pets.familiar.unrecognized'), { names })}
            <button type="button" className="btn-icon" onClick={onRemove}>{t('pets.familiar.unrecognized.remove')}</button>
        </p>
    );
};
