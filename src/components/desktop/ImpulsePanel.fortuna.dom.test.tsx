// @vitest-environment happy-dom
/**
 * Fortuna e sfortuna sull'attacco con impulso, dal pannello vero: il pannello degli impulsi apre la finestra dei dadi con la spunta di Sure Strike
 * (selettore `impulse-attack`) e con la sfortuna automatica di Ill Omen «Critical Failure» (`degreeStatics`); senza effetti non porta nulla di fortuna.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { migrateCharacter } from '../../types/character';
import { getEffectByName } from '../../data/effectLibrary';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from '../../utils/effectInstances';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import type { Character } from '../../types';
import type { ImpulseRollData } from '../../types/dice';
import fixture from '../../utils/__fixtures__/char-kineticist-L5.json';
import { ImpulsePanel } from './ImpulsePanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

const withEffect = (name: string, pick?: Record<string, string>): Character => {
    const base = migrateCharacter(fixture as unknown as Character);
    const def = getEffectByName(name)!;
    return recalculateCharacter({ ...base, activeEffects: [createActiveEffect(def, `inst-${name}`, { rank: defaultEffectRank(def), choices: { ...defaultEffectChoices(def), ...(pick ?? {}) } })] } as Character);
};
const plain = (): Character => recalculateCharacter(migrateCharacter(fixture as unknown as Character));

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

const openBlast = async (c: Character) => {
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><ImpulsePanel character={c} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>); });
    const btn = container.querySelector('.blast-dice-btn.attack') as HTMLButtonElement;
    expect(btn, 'il pannello ha un pulsante d\'attacco dell\'Esplosione').toBeTruthy();
    await act(async () => { btn.click(); });
    return api.pendingImpulseData!;
};

/** Ogni pulsante d'attacco del pannello (Esplosione e impulsi d'attacco): i dati con cui apre la finestra */
const openAll = async (c: Character) => {
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><ImpulsePanel character={c} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>); });
    const seen: ImpulseRollData[] = [];
    const count = container.querySelectorAll('.blast-dice-btn.attack').length;
    for (let i = 0; i < count; i++) {
        const btn = container.querySelectorAll('.blast-dice-btn.attack')[i] as HTMLButtonElement;
        await act(async () => { btn.click(); });
        if (api.pendingImpulseData) seen.push(api.pendingImpulseData);
    }
    return seen;
};

describe('ImpulsePanel: la finestra dell\'Esplosione riceve la fortuna', () => {
    it('Sure Strike acceso: la spunta «tira due volte» sull\'attacco con impulso', async () => {
        const data = await openBlast(withEffect('Sure Strike'));
        const ticks = (data.optionalModifiers ?? []).filter(m => m.rollTwice);
        expect(ticks.map(m => m.rollTwice)).toEqual(['higher']);
        expect(ticks[0].selectors).toContain('impulse-attack');
        expect(data.degreeStatics ?? []).toEqual([]);
    });
    it('Ill Omen «Critical Failure» acceso: la sfortuna arriva da sola (degreeStatics), nessuna spunta', async () => {
        const data = await openBlast(withEffect('Ill Omen', { illOmen: 'critical-failure' }));
        expect((data.optionalModifiers ?? []).filter(m => m.rollTwice)).toEqual([]);
        expect((data.degreeStatics ?? []).map(r => ({ label: r.label, keep: r.rollTwice }))).toEqual([{ label: 'Ill Omen', keep: 'lower' }]);
    });
    it('ogni finestra con un tiro per colpire (Esplosione e impulsi col tratto «attack») riceve la fortuna; quelle di solo danno (tiro salvezza) no', async () => {
        const hasAttackRoll = (d: ImpulseRollData) => d.impulseType === 'blast' || d.impulseType === 'attack';
        // NB: i pulsanti delle card del pannello aprono l'Esplosione (`blast`) e gli impulsi a tiro salvezza (`damage`); gli impulsi col tratto «attack» si aprono dal
        // dettaglio dell'impulso (secondo punto d'apertura, stessa espressione del primo): non coperto da un test di pannello, dichiarato nel report
        const omen = await openAll(withEffect('Ill Omen', { illOmen: 'critical-failure' }));
        expect(omen.filter(d => d.impulseType === 'blast').length, 'almeno l\'Esplosione').toBeGreaterThan(0);
        for (const d of omen) expect((d.degreeStatics ?? []).map(r => r.rollTwice), d.impulseName).toEqual(hasAttackRoll(d) ? ['lower'] : []);
        const sure = await openAll(withEffect('Sure Strike'));
        for (const d of sure) expect((d.optionalModifiers ?? []).filter(m => m.rollTwice).map(m => m.rollTwice), d.impulseName).toEqual(hasAttackRoll(d) ? ['higher'] : []);
    });
    it('senza effetti: nessuna fortuna né spunta', async () => {
        const data = await openBlast(plain());
        expect((data.optionalModifiers ?? []).filter(m => m.rollTwice)).toEqual([]);
        expect(data.degreeStatics ?? []).toEqual([]);
    });
});
