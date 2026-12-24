/**
 * Hands in a battle form. Player Core: «Unless otherwise noted, the battle form prevents you from casting spells, speaking, and using most
 * manipulate actions that require hands»: a form has hands only where its own text says so.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getBattleForms } from '../data/battleForms';
import { computeBattleFormView } from './battleFormView';

/** «You have hands in this battle form» (Fey Form: «Unless you choose elananx or unicorn»); Spirit Guide Form keeps Foundry's hybrid, its text is silent */
const WITH_HANDS = new Set([
    'Angel Form', 'Cosmic Form', 'Daemon Form', 'Demon Form', 'Devil Form', 'Dragon Form', 'Elemental Form', 'Fey Form', 'Sacred Form', 'Spirit Guide Form',
]);

describe('forme di battaglia: le mani come dice il testo di ogni forma', () => {
    it('tutte le forme e tutte le varianti', () => {
        const character = { ...createEmptyCharacter(), level: 20 } as Character;
        const wrong: string[] = [];
        for (const def of getBattleForms()) {
            const choice = def.choices[0];
            for (const option of choice ? choice.options.map(o => o.key) : [undefined]) {
                const view = computeBattleFormView(character, {
                    formId: def.id, rank: 10, source: 'spell', ...(choice && option ? { choices: { [choice.flag]: option } } : {}),
                })!;
                const expected = WITH_HANDS.has(def.family) && !(def.family === 'Fey Form' && (option === 'elananx' || option === 'unicorn'));
                // A morph (Devouring Dark Form's tentacle) is not a battle form: its warning does not speak of hands
                if (!view.flags.morph && view.flags.hasHands !== expected) wrong.push(`${def.name} ${option ?? ''}: ${view.flags.hasHands}`);
            }
        }
        expect(wrong).toEqual([]);
    });
});
