import React from 'react';
import { useLanguage } from '../../../hooks/useLanguage';
import { useDiceRoller } from '../../../hooks/useDiceRoller';
import type { WandRoll } from '../../../utils/namedWands';
import { localizeSpellDamage } from '../../../utils/spellText';
import { nameLabelParts, type RollLabelPart } from '../../../utils/rollLabel';

interface Props {
    /** English name of the wand and its Italian one (when different): the GM log reads it in each viewer's language */
    wandName: string;
    wandNameIt?: string;
    rolls: WandRoll[];
    /** Action of its own (Chromatic Armor Burst): a lead label with the rules summary, the log label says «wand: action: damage» */
    action?: { name: string; nameIt: string };
}

/**
 * The damage written in the Effect of a named wand (lotto I3): a button that rolls it (the player decides when the text applies). A fixed value (Wand of Slaughter: 14 void) has no dice:
 * it is shown as a label, there is nothing to roll. The text is localized («1d6 fuoco persistente»), the log label has bilingual `{en, it}` parts.
 */
export const WandRollButtons: React.FC<Props> = ({ wandName, wandNameIt, rolls, action }) => {
    const { t, language } = useLanguage();
    const { rollDice } = useDiceRoller();
    return (
        <span className="wand-own-rolls" data-testid={action ? 'wand-action-rolls' : 'wand-own-rolls'} title={action ? t('wand.burstHint') : t('wand.ownRollsHint')}>
            {action
                ? <span className="description-text" data-testid="wand-action-name">{language === 'it' && action.nameIt ? action.nameIt : action.name}: </span>
                // The damage the wand's Effect adds under a condition of its text (an image destroyed, a worn object…): said on the row, never a bare «5 tagliente» next to Lancia
                : <span className="description-text" data-testid="wand-own-caption">{t('wand.ownRollsCaption')} </span>}
            {rolls.map((r, i) => {
                const en = `${r.formula}${r.persistent ? ' persistent' : ''} ${r.type}`;
                const label = localizeSpellDamage(en, language);
                return /d/i.test(r.formula) ? (
                    <button key={i} type="button" className="weapon-action-btn damage-btn" data-testid="wand-own-roll"
                        onClick={e => {
                            e.stopPropagation();
                            const labelParts: RollLabelPart[] = [...nameLabelParts(wandName, wandNameIt, language === 'it' && wandNameIt ? wandNameIt : wandName), { s: ': ' }, ...(action ? [{ en: action.name, it: action.nameIt }, { s: ': ' }] : []), { en, it: localizeSpellDamage(en, 'it') }];
                            // The formula carries the type («1d6 persistent fire», as the spells' persistent rolls) and `element` marks it as damage: the GM log detail says «1d6 fuoco persistente [2]»
                            rollDice(en, `${language === 'it' && wandNameIt ? wandNameIt : wandName}: ${action ? `${language === 'it' && action.nameIt ? action.nameIt : action.name}: ` : ''}${label}`, { labelParts, element: r.type });
                        }}>
                        {label}
                    </button>
                ) : <span key={i} className="description-text" data-testid="wand-own-fixed">{label}</span>;
            })}
        </span>
    );
};
