// @vitest-environment happy-dom
/**
 * sf2 presa-residui, punto 4: una spunta armata dalla scheda con la presa a due mani e che porta dadi dell'arma (Vicious Swing d12) restava armata
 * con l'oggetto vecchio quando si cambiava presa e si riapriva la finestra: il tiro usava i dadi di prima. La finestra dell'arma (percorso vero,
 * DiceRollerProvider.openDiceBoxWithWeapon -> beginWeaponWindow) ora ricalcola le spunte armate di quell'arma con l'elenco appena costruito.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import type { WeaponRollData } from '../types/dice';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { DiceRollerProvider, useDiceRoller } from '../hooks/useDiceRoller';
import { recalculateCharacter } from './characterRecalculator';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { applyArmedToFormula, clearArmedModifiers, getArmedForScope, setArmedModifier } from './optionalRollStore';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' };
};
const fighter = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12, feats: [featEntry('Vicious Swing')] } as Character);
const bastard = getWeapons().find(w => w.name === 'Bastard Sword')!;
const SCOPE = `test:${bastard.id}`;
const modsAt = (hands: 1 | 2) => getWeaponOptionalModifiers(fighter, bastard, undefined, undefined, SCOPE, { hands });
const dataAt = (hands: 1 | 2): WeaponRollData => ({ scopeKey: SCOPE, optionalModifiers: modsAt(hands) } as unknown as WeaponRollData);
const vicious = (hands: 1 | 2) => modsAt(hands).find(m => m.id.endsWith('fighter:vicious-swing'))!;

let container: HTMLDivElement;
let root: Root;
let api: ReturnType<typeof useDiceRoller>;
const Probe = () => { api = useDiceRoller(); return null; };

beforeEach(async () => {
    clearArmedModifiers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<DiceRollerProvider><Probe /></DiceRollerProvider>); });
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
});

describe('spunta armata e cambio di presa', () => {
    it('le due prese portano dadi diversi (la prova ha senso)', () => {
        expect([vicious(2).dice, vicious(1).dice]).toEqual(['2d12', '2d8']);
    });
    it('armata a 2H, finestra riaperta a 1H: la spunta resta armata e porta i dadi della nuova presa', async () => {
        setArmedModifier(vicious(2), true);
        const data = dataAt(1);
        await act(async () => { api.openDiceBoxWithWeapon(data); });
        const armed = getArmedForScope(SCOPE).filter(m => m.id.endsWith('fighter:vicious-swing'));
        expect(armed).toHaveLength(1);
        expect(armed[0].dice).toBe('2d8');
        // l'oggetto armato e' quello mostrato dalla finestra, preso per intero (nessun confronto campo per campo: un MAP, un tipo cambiati valgono)
        expect(armed[0]).toBe(data.optionalModifiers!.find(m => m.id.endsWith('fighter:vicious-swing')));
        // e il tiro del danno la usa con quel dado
        const formula = applyArmedToFormula('damage', '1d8', [], SCOPE, false, undefined, false).formula;
        expect(formula).toContain('2d8');
        expect(formula).not.toContain('2d12');
    });
    it('armata a 1H, riaperta a 2H: dadi d12', async () => {
        setArmedModifier(vicious(1), true);
        await act(async () => { api.openDiceBoxWithWeapon(dataAt(2)); });
        expect(getArmedForScope(SCOPE).find(m => m.id.endsWith('fighter:vicious-swing'))!.dice).toBe('2d12');
    });
    it('stessa presa: la spunta armata resta (non si disarma) e le altre armi non cambiano', async () => {
        setArmedModifier(vicious(2), true);
        const other = { ...vicious(2), id: 'weapon:other|fighter:vicious-swing' };
        setArmedModifier(other, true);
        await act(async () => { api.openDiceBoxWithWeapon(dataAt(2)); });
        expect(getArmedForScope(SCOPE).some(m => m.id.endsWith('fighter:vicious-swing') && m.id.includes(bastard.id))).toBe(true);
        expect(getArmedForScope('other').map(m => m.id)).toEqual(['weapon:other|fighter:vicious-swing']);
    });
    it('una spunta senza ambito (come quelle del pannello situazionale, id senza prefisso `weapon:`) resta armata e identica alla riapertura', async () => {
        const unscoped = { ...vicious(2), id: 'situational:rage-damage', name: 'Rage' };
        setArmedModifier(unscoped, true);
        setArmedModifier(vicious(2), true);
        await act(async () => { api.openDiceBoxWithWeapon(dataAt(1)); });
        expect(getArmedForScope(undefined).map(m => m.id)).toEqual([unscoped.id]);
        expect(getArmedForScope(SCOPE).find(m => m.id === unscoped.id)).toBe(unscoped); // lo stesso oggetto: non toccata dal ricalcolo
        expect(getArmedForScope(SCOPE).find(m => m.id.endsWith('fighter:vicious-swing'))!.dice).toBe('2d8'); // l'altra, dell'arma, si aggiorna
    });
    it('una spunta armata che l\'elenco della finestra non mostra piu\' resta disarmata (comportamento di prima)', async () => {
        setArmedModifier(vicious(2), true);
        await act(async () => { api.openDiceBoxWithWeapon({ scopeKey: SCOPE, optionalModifiers: [] } as unknown as WeaponRollData); });
        expect(getArmedForScope(SCOPE)).toEqual([]);
    });
});
