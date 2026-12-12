/**
 * Le azioni dei controlli di un mutageno (utils/mutagenActions.ts), col tiro di dado quando l'azione ne chiede uno: la cura di
 * Rivitalizzante, l'acido di Rigurgita (i PF e i danni li applica il giocatore) e il TS su Tempra ritirato dalla Scoperta di Campo,
 * col modificatore di prima (si ripete il tiro fatto). Poi il mutageno finisce.
 */
import { useDiceRoller } from './useDiceRoller';
import { useLanguage } from './useLanguage';
import type { Character } from '../types/character';
import { applyMutagenAction, mutagenControls, type MutagenAction } from '../utils/mutagenActions';
import { calculateSavingThrow } from '../utils/pf2e-math';
import { applyArmedModifiers } from '../utils/optionalRollStore';
import { buildSaveRollDegree } from '../utils/saveRollDegree';

export function useMutagenAction(character: Character, onCharacterUpdate: (character: Character) => void) {
    const { rollDice } = useDiceRoller();
    const { t } = useLanguage();
    return (key: string, action: MutagenAction, checked?: boolean) => {
        const control = mutagenControls(character, key).find(c => c.action === action);
        if (control && action === 'revivify') {
            rollDice(`${control.params?.n}d6`, t('effects.mutagenRevivifyRoll'), { labelParts: [{ k: 'effects.mutagenRevivifyRoll' }] });
        }
        if (control && action === 'regurgitate') {
            const dc = ` ${control.params?.dc}`;
            rollDice(`${control.params?.n}d6 acid`, `${t('effects.mutagenRegurgitateRoll')}${dc}`, { element: 'acid', labelParts: [{ k: 'effects.mutagenRegurgitateRoll' }, { s: dc }] });
        }
        // Cono del Mutageno Energetico: i dadi della fascia scelta, del tipo a cui è accordato
        if (control && action.startsWith('cone-')) {
            const dc = ` ${control.params?.dc}`;
            const type = String(control.params?.type);
            rollDice(`${control.params?.n}d6 ${type}`, `${t('effects.mutagenConeRoll')}${dc}`, { element: type, labelParts: [{ k: 'effects.mutagenConeRoll' }, { s: dc }] });
        }
        // Bere il Mutageno Ardente: 2d4 da fuoco persistenti su di sé
        if (control && action === 'blazing' && checked) {
            rollDice('2d4 persistent fire', t('effects.mutagenBlazingRoll'), { element: 'fire', labelParts: [{ k: 'effects.mutagenBlazingRoll' }] });
        }
        if (control && action === 'discovery') {
            const armed = applyArmedModifiers('fortitude', calculateSavingThrow(character, 'fortitude'), character.buffs);
            rollDice(`1d20${armed.modifier >= 0 ? '+' : ''}${armed.modifier}`, `${t('dice.saveRoll')}: ${t('stats.fortitude')}${armed.labelSuffix}`, {
                labelParts: [{ k: 'dice.saveRoll' }, { s: ': ' }, { k: 'stats.fortitude' }, { s: armed.labelSuffix }],
                saveRoll: buildSaveRollDegree(character, 'fortitude', armed.used),
            });
        }
        onCharacterUpdate(applyMutagenAction(character, key, action, checked));
    };
}
