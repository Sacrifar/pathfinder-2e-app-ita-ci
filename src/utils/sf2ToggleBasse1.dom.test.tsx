// @vitest-environment happy-dom
/**
 * sf2 toggle basse 1: il percorso VERO della finestra dadi di un'arma (DiceRollerProvider.openDiceBoxWithWeapon + finishCastModifiers):
 *  - una spunta armata e non consumata (Forceful armata durante un Follow-Up, Colpo mancato, finestra chiusa) non resta armata di nascosto
 *    quando la stessa arma si riapre senza quella spunta nell'elenco mostrato;
 *  - la riapertura della finestra (senza chiuderla) azzera il registro «armato una volta» del Backswing.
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
import { setSituationToggle } from './situationalToggles';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { autoArmOnAttack } from './weaponTraitTicks';
import { applyArmedToFormula, clearArmedModifiers, finishCastModifiers, getArmedForScope, markAutoArmed, setArmedModifier, wasAutoArmed } from './optionalRollStore';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' };
};
const build = (featNames: string[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Barbarian')!, level: 8, feats: featNames.map(featEntry) } as Character);
const longsword = getWeapons().find(w => w.name === 'Longsword')!;
const SCOPE = `test:${longsword.id}`;
const modsOf = (c: Character) => getWeaponOptionalModifiers(c, longsword, { strikingRune: 'striking' } as never, undefined, SCOPE);
const dataOf = (c: Character): WeaponRollData => ({ scopeKey: SCOPE, optionalModifiers: modsOf(c) } as unknown as WeaponRollData);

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

const open = (c: Character) => act(async () => { api.openDiceBoxWithWeapon(dataOf(c)); });
const armedIds = () => getArmedForScope(SCOPE).map(m => m.id.split('|')[1]);

describe('finestra dadi dell\'arma (apertura vera)', () => {
    const base = build([]);
    const followUp = setSituationToggle(build(['Follow-Up Assault']), 'follow-up-assault', true);
    const withFollowUp = recalculateCharacter(followUp);

    it('una spunta armata e non consumata, fuori dall\'elenco della nuova finestra, si disarma all\'apertura: niente +1/+2 di nascosto', async () => {
        await open(withFollowUp);
        const forceful = dataOf(withFollowUp).optionalModifiers!.find(m => m.id.includes('trait-forceful-2'))!;
        setArmedModifier(forceful, true); // armata a mano durante il Follow-Up; il Colpo manca, i danni non si tirano
        act(() => { finishCastModifiers(); }); // finestra chiusa: la spunta non e' consumata ne' castBound
        expect(armedIds()).toEqual(['trait-forceful-2']);
        // il Colpo successivo con la stessa arma, senza Follow-Up: l'elenco mostrato non ha piu' la spunta
        await open(base);
        expect(armedIds()).toEqual([]);
        const dmg = applyArmedToFormula('damage', '2d8+4', [], SCOPE, false);
        expect(dmg.formula).toBe('2d8+4');
        expect(dmg.labelSuffix).toBe('');
    });

    it('le spunte armate che SONO nell\'elenco della nuova finestra restano armate', async () => {
        await open(withFollowUp);
        const forceful = dataOf(withFollowUp).optionalModifiers!.find(m => m.id.includes('trait-forceful-2'))!;
        setArmedModifier(forceful, true);
        await open(withFollowUp);
        expect(armedIds()).toEqual(['trait-forceful-2']);
    });

    it('le spunte armate di un\'altra arma o senza ambito non si toccano', async () => {
        await open(withFollowUp);
        const other = { ...dataOf(withFollowUp).optionalModifiers![0], id: 'weapon:test:altra|trait-forceful-2' };
        // una spunta senza ambito, come quelle del pannello situazionale (id senza prefisso `weapon:`)
        const unscoped = { ...other, id: 'situational:rage-damage', name: 'Rage' };
        setArmedModifier(other, true);
        setArmedModifier(unscoped, true);
        await open(base);
        expect(getArmedForScope('test:altra').map(m => m.id)).toContain(other.id);
        expect(getArmedForScope(SCOPE).map(m => m.id)).toEqual([unscoped.id]); // visibile da questa arma, ancora armata
        expect(getArmedForScope(undefined).map(m => m.id)).toEqual([unscoped.id]);
    });

    it('riaprire la finestra della stessa arma SENZA chiuderla azzera il registro «armato una volta» del Backswing (passa dal vero openDiceBoxWithWeapon)', async () => {
        await open(withFollowUp);
        const mods = dataOf(withFollowUp).optionalModifiers!;
        for (const t of autoArmOnAttack(mods, wasAutoArmed)) { setArmedModifier(t, true); markAutoArmed(t.id); }
        const backswing = mods.find(m => m.id.includes('trait-backswing'))!;
        expect(wasAutoArmed(backswing.id)).toBe(true);
        setArmedModifier(backswing, false); // il giocatore la toglie
        expect(autoArmOnAttack(mods, wasAutoArmed)).toEqual([]);
        await open(withFollowUp); // riapertura della stessa arma
        expect(wasAutoArmed(backswing.id)).toBe(false);
        expect(autoArmOnAttack(mods, wasAutoArmed).map(t => t.id)).toEqual([backswing.id]);
    });
});
