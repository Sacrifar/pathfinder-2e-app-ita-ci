// @vitest-environment happy-dom
/**
 * Fortuna e sfortuna sull'attacco con incantesimo, dal pannello vero: la riga di un incantesimo con tiro per colpire (Ray of Frost) apre la finestra dei
 * dadi con la spunta di Sure Strike (selettore `spell-attack`) e con la sfortuna automatica di Ill Omen «Critical Failure» (`degreeStatics`); un
 * incantesimo con tiro salvezza (Fireball) non ne riceve; senza effetti nulla.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getEffectByName } from '../../data/effectLibrary';
import { getSpells } from '../../data/pf2e-loader';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from '../../utils/effectInstances';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { createEmptyCharacter, type Character } from '../../types/character';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const sorcerer = (effect?: { name: string; pick?: Record<string, string> }): Character => {
    const base = createEmptyCharacter();
    const def = effect ? getEffectByName(effect.name)! : undefined;
    return recalculateCharacter({
        ...base, id: 'pg-fortuna-incantesimi', level: 5, classId: getClassIdByName('Sorcerer')!,
        spellcasting: {
            ...base.spellcasting!, spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', tradition: 'arcane',
            spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: 2, used: 0 } },
            knownSpells: [spellId('Ray of Frost'), spellId('Fireball')],
        },
        activeEffects: def ? [createActiveEffect(def, `inst-${def.name}`, { rank: defaultEffectRank(def), choices: { ...defaultEffectChoices(def), ...(effect?.pick ?? {}) } })] : [],
    } as Character);
};

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const openSpell = async (c: Character, name: string) => {
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><SpellsPanel character={c} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>); });
    const row = Array.from(container.querySelectorAll('.spell-row')).find(r => (r.textContent ?? '').includes(name) && r.querySelector('.spell-row-actions')) as HTMLElement | undefined;
    expect(row, `${name}: riga dell'incantesimo nel pannello`).toBeTruthy();
    await act(async () => { (row!.querySelector('.spell-row-actions') as HTMLElement).click(); });
    return api.pendingSpellData!;
};
const twice = (d: { optionalModifiers?: Array<{ rollTwice?: string }> }) => (d.optionalModifiers ?? []).filter(m => m.rollTwice);

describe('SpellsPanel: la finestra dell\'incantesimo riceve la fortuna', () => {
    it('Sure Strike acceso, incantesimo con tiro per colpire: la spunta «tira due volte» sull\'attacco con incantesimo', async () => {
        const data = await openSpell(sorcerer({ name: 'Sure Strike' }), 'Ray of Frost');
        expect(data.requiresAttackRoll).toBe(true);
        expect(twice(data).map(m => m.rollTwice)).toEqual(['higher']);
        expect(data.degreeStatics ?? []).toEqual([]);
    });
    it('Ill Omen «Critical Failure» acceso: la sfortuna arriva da sola (degreeStatics), nessuna spunta', async () => {
        const data = await openSpell(sorcerer({ name: 'Ill Omen', pick: { illOmen: 'critical-failure' } }), 'Ray of Frost');
        expect(twice(data)).toEqual([]);
        expect((data.degreeStatics ?? []).map(r => ({ label: r.label, keep: r.rollTwice }))).toEqual([{ label: 'Ill Omen', keep: 'lower' }]);
    });
    it('incantesimo con tiro salvezza (Fireball): nessuna regola di fortuna sull\'attacco, anche con gli effetti accesi', async () => {
        const data = await openSpell(sorcerer({ name: 'Ill Omen', pick: { illOmen: 'critical-failure' } }), 'Fireball');
        expect(data.requiresAttackRoll).toBeFalsy();
        expect(data.degreeStatics ?? []).toEqual([]);
    });
    it('senza effetti: nessuna fortuna né spunta', async () => {
        const data = await openSpell(sorcerer(), 'Ray of Frost');
        expect(twice(data)).toEqual([]);
        expect(data.degreeStatics ?? []).toEqual([]);
    });
});
