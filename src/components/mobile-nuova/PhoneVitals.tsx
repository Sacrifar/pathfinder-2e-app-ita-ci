import { useState, useSyncExternalStore, type ComponentProps } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { buildCheckRollDegree, staticCheckDegreeRules } from '../../utils/checkRollDegree';
import { formatDistance } from '../../utils/formatDistance';
import { getOracleMagicalHealingPenalty } from '../../utils/oracleCurseEffects';
import { applyArmedModifiers, getArmedModifiers, subscribeArmedModifiers, sumArmedModifiers } from '../../utils/optionalRollStore';
import { calculateSavingThrow } from '../../utils/pf2e-math';
import { buildSaveRollDegree } from '../../utils/saveRollDegree';
import { Icon } from '../common/Icon';
import { HPManageModal } from '../desktop/HPManageModal';
import { MobileMaxHP } from '../mobile/MobileSheetControls';
import type { MobileCharacterSheet } from '../mobile/MobileCharacterSheet';
import type { OptionalRollModifier } from '../../utils/situationalEffects';

export type VitalsProps = Pick<ComponentProps<typeof MobileCharacterSheet>, 'character' | 'ac' | 'defenseBonuses' | 'perception' | 'onCharacterUpdate'> & {
    onHPChange: ComponentProps<typeof HPManageModal>['onHPChange'];
    acModifiers: OptionalRollModifier[];
};

const checks = ['fortitude', 'reflex', 'will', 'perception'] as const;

export function PhoneVitals({ character, ac, perception, onHPChange, acModifiers, defenseBonuses, onCharacterUpdate, onArmorClass }: VitalsProps & { onArmorClass: () => void }) {
    const { t, language } = useLanguage();
    const { rollDice } = useDiceRoller();
    const [manage, setManage] = useState(false);
    useSyncExternalStore(subscribeArmedModifiers, getArmedModifiers, getArmedModifiers);
    const { hitPoints: hp } = character;
    const armorClass = ac + (acModifiers.length ? sumArmedModifiers('ac', defenseBonuses) : 0);
    const signed = new Intl.NumberFormat(language, { signDisplay: 'always', useGrouping: false });

    function roll(check: typeof checks[number], value: number) {
        const armed = applyArmedModifiers(check, value, defenseBonuses);
        const formula = `1d20${signed.format(armed.modifier)}`;
        const suffix = armed.labelSuffix;
        if (check === 'perception') {
            rollDice(formula, t('dice.perceptionCheck') + suffix, {
                labelParts: [{ k: 'dice.perceptionCheck' }, { s: suffix }],
                degreeRoll: buildCheckRollDegree(armed.used, 'dc', staticCheckDegreeRules(character, check)),
            });
        } else {
            rollDice(formula, `${t('dice.saveRoll')}: ${t(`saves.${check}`)}${suffix}`, {
                labelParts: [{ k: 'dice.saveRoll' }, { s: ': ' }, { k: `saves.${check}` }, { s: suffix }],
                saveRoll: buildSaveRollDegree(character, check, armed.used),
            });
        }
    }

    return <>
        <div className="phone-vitals" role="group" aria-label={t('mobileSheet.vitals')}>
            <button type="button" className="phone-hp" aria-haspopup="dialog" onClick={() => setManage(true)}>
                <Icon name="heart" size={18} />
                <span>{t('stats.hpShort')}</span>
                <strong>{hp.current}/{hp.max}</strong>
                {!!hp.temporary && <span>(+{hp.temporary})</span>}
                {character.generalStats?.negativeHealing && <span>{t('hp.negativeHealing')}</span>}
                <progress aria-hidden="true" max={hp.max || 1} value={hp.current} />
            </button>
            <button type="button" className="phone-ac" onClick={onArmorClass} title={t('phone.status')}
                aria-label={`${t('stats.acShort')} ${armorClass} · ${t('phone.status')}`}>
                <span><Icon name="shield" /> {t('stats.acShort')}</span>
                <strong>{armorClass}</strong>
            </button>
            <div><span>{t('stats.speed')}</span><strong>{formatDistance(character.speed.land, language)}</strong></div>
        </div>
        <div className="phone-fold">
            <div className="phone-checks">
                {checks.map(check => {
                    const value = check === 'perception' ? perception : calculateSavingThrow(character, check);
                    const label = t(check === 'perception' ? 'stats.perception' : `saves.${check}`);
                    return <button type="button" key={check} onClick={() => roll(check, value)}
                        aria-label={`${t('dice.roll')} ${label} ${signed.format(value)}`}>
                        <span>{label}</span>
                        <strong><Icon name="dice-d20" size={15} />{signed.format(value)}</strong>
                    </button>;
                })}
            </div>
        </div>
        {manage && <HPManageModal showLiveSummary hp={hp} temporaryHP={hp.temporary ?? 0}
            extra={<MobileMaxHP character={character} onCharacterUpdate={onCharacterUpdate} />}
            magicalHealingPenalty={getOracleMagicalHealingPenalty(character)}
            onHPChange={onHPChange} onClose={() => setManage(false)} />}
    </>;
}
