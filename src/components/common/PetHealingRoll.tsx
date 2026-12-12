/**
 * Healing abilities of a companion card with dice of their own. Today only the unicorn's Invigorating Nobility (advanced maneuver, so it is among
 * the stats' abilities only once the unicorn is nimble or savage): «restores 2d8 + your level Hit Points».
 */
import { useLanguage } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { renderRollLabel, type RollLabelPart } from '../../utils/rollLabel';
import '../../styles/pet-damage-rolls.css';

const UNICORN_HEAL = 'ac-unicorn-invigorating-nobility';
const NAME = { en: 'Invigorating Nobility', it: 'Nobiltà Rinvigorente' };
const DETAIL = {
    en: 'Adjacent creature; then immune for 10 minutes. If it is prone, it can Stand as a free action.',
    it: 'Creatura adiacente; poi immune per 10 minuti. Se è Prona può Rialzarsi come azione gratuita.',
};

interface Props {
    abilities: ReadonlyArray<{ id: string }>;
    level: number;
    attacker?: { name: string; nameIt?: string };
}

export function PetHealingRoll({ abilities, level, attacker }: Props) {
    const { t, language } = useLanguage();
    const { rollDice } = useDiceRoller();
    if (!abilities.some(ability => ability.id === UNICORN_HEAL)) return null;
    const lang = language === 'it' ? 'it' : 'en';
    const formula = `2d8+${level}`;
    const roll = () => {
        const who = attacker?.name.trim() ? [{ en: attacker.name, it: attacker.nameIt || attacker.name }, { s: ' - ' }] : [];
        const labelParts: RollLabelPart[] = [...who, NAME, { s: ': ' }, { k: 'itemAct.healing' }];
        rollDice(formula, renderRollLabel(labelParts, t, language), { labelParts, element: 'vitality' });
    };
    return (
        <div className="pet-area-damage pet-healing">
            <div className="pet-area-damage-row pet-healing-row" role="group" aria-label={NAME[lang]}>
                <div className="pet-area-damage-name">{NAME[lang]}</div>
                <div>{DETAIL[lang]}</div>
                <div className="pet-area-damage-buttons">
                    <button type="button" className="pet-damage-roll" onClick={roll}>{t('itemAct.healing')} ({formula})</button>
                </div>
            </div>
        </div>
    );
}
