// @vitest-environment happy-dom
/**
 * I tiri dei controlli di un mutageno: cura di Rivitalizzante, acido di Rigurgita, 2d4 del Mutageno Ardente e TS su Tempra ritirato
 * dalla Scoperta di Campo.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getEffectByName } from '../data/effectLibrary';
import { loadContentTranslations } from '../data/i18n';
import { LanguageProvider } from './useLanguage';
import { useMutagenAction } from './useMutagenAction';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { createActiveEffect, defaultEffectChoices } from '../utils/effectInstances';
import { activateDrunkEffect } from '../utils/mutagenDrink';
import type { MutagenAction } from '../utils/mutagenActions';
import { calculateSavingThrow } from '../utils/pf2e-math';

const rollDice = vi.hoisted(() => vi.fn());
vi.mock('./useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeAll(async () => {
    await loadContentTranslations();
});
beforeEach(() => {
    rollDice.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
});

const mutagenist = (): Character => {
    const feats: CharacterFeat[] = ['revivifying-mutagen', 'regurgitate-mutagen', 'blazing-mutagen']
        .map(slug => ({ featId: getFeats().find(f => f.id === slug)!.id, level: 8, source: 'class', slotType: 'class' }));
    const c = recalculateCharacter({
        ...createEmptyCharacter(),
        classId: classes.find(x => x.name === 'Alchemist')!.id,
        classSpecializationId: 'tvdb1jkjl2bRZjSp',
        ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        level: 9,
        feats,
    } as Character);
    const def = getEffectByName('Juggernaut Mutagen (Lesser)')!;
    return recalculateCharacter(activateDrunkEffect(c, createActiveEffect(def, 'jug', { choices: defaultEffectChoices(def) })));
};

/** Runs the action as the card does and returns the sheet handed to the parent */
async function run(c: Character, action: MutagenAction, checked?: boolean): Promise<Character> {
    let trigger: (() => void) | undefined;
    const update = vi.fn<(next: Character) => void>();
    const Probe = () => {
        const act1 = useMutagenAction(c, update);
        trigger = () => act1('jug', action, checked);
        return null;
    };
    await act(async () => { root.render(<LanguageProvider><Probe /></LanguageProvider>); });
    await act(async () => { trigger!(); });
    return update.mock.calls[0][0];
}

describe('useMutagenAction', () => {
    it.each([
        ['revivify', undefined, '4d6', 'effects.mutagenRevivifyRoll'],
        ['regurgitate', undefined, '4d6 acid', 'effects.mutagenRegurgitateRoll'],
        ['blazing', true, '2d4 persistent fire', 'effects.mutagenBlazingRoll'],
    ] as const)('%s tira i suoi dadi', async (action, checked, formula, key) => {
        await run(mutagenist(), action, checked);
        expect(rollDice).toHaveBeenCalledTimes(1);
        expect(rollDice.mock.calls[0][0]).toBe(formula);
        expect(rollDice.mock.calls[0][2].labelParts[0]).toEqual({ k: key });
    });

    it('togliere la spunta Ardente non tira', async () => {
        await run({ ...mutagenist(), mutagenBlazing: ['jug'] }, 'blazing', false);
        expect(rollDice).not.toHaveBeenCalled();
    });

    it('Scoperta di Campo: ritira il TS su Tempra col modificatore di prima e chiude il mutageno', async () => {
        const c = mutagenist();
        const modifier = calculateSavingThrow(c, 'fortitude');
        const next = await run(c, 'discovery');
        expect(rollDice.mock.calls[0][0]).toBe(`1d20+${modifier}`);
        expect(next.activeEffects?.some(e => e.id === 'jug')).toBeFalsy();
    });
});
