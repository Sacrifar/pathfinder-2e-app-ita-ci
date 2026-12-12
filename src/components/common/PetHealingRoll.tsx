/**
 * Button of the healing abilities of a companion card with dice of their own (utils/petHealing.ts).
 */
import { useLanguage } from '../../hooks/useLanguage';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { getPetHealing } from '../../utils/petHealing';
import { renderRollLabel, type RollLabelPart } from '../../utils/rollLabel';
import '../../styles/pet-damage-rolls.css';

interface Props {
    abilities: ReadonlyArray<{ id: string }>;
    level: number;
    attacker?: { name: string; nameIt?: string };
}

export function PetHealingRoll({ abilities, level, attacker }: Props) {
    const { t, language } = useLanguage();
    const { rollDice } = useDiceRoller();
    const healing = getPetHealing(abilities, level);
    if (!healing) return null;
    const lang = language === 'it' ? 'it' : 'en';
    const { name, formula, detail } = healing;
    const roll = () => {
        const who = attacker?.name.trim() ? [{ en: attacker.name, it: attacker.nameIt || attacker.name }, { s: ' - ' }] : [];
        const labelParts: RollLabelPart[] = [...who, name, { s: ': ' }, { k: 'itemAct.healing' }];
        rollDice(formula, renderRollLabel(labelParts, t, language), { labelParts, element: 'vitality' });
    };
    return (
        <div className="pet-area-damage pet-healing">
            <div className="pet-area-damage-row pet-healing-row" role="group" aria-label={name[lang]}>
                <div className="pet-area-damage-name">{name[lang]}</div>
                <div>{detail[lang]}</div>
                <div className="pet-area-damage-buttons">
                    <button type="button" className="pet-damage-roll" onClick={roll}>{t('itemAct.healing')} ({formula})</button>
                </div>
            </div>
        </div>
    );
}
