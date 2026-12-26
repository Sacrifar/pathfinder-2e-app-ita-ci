/**
 * Fortuna e sfortuna sugli attacchi con incantesimo e con impulso (lotto «fortuna incantesimi»).
 *
 * Regola di gioco: «attack roll» è ogni tiro per colpire: Colpi, attacchi con incantesimo e attacchi con impulso (Foundry: i domini dell'attacco con
 * incantesimo contengono `attack` e `attack-roll`, spellcasting-entry/document.ts). Gli effetti di fortuna/sfortuna con selettore generico
 * (Sure Strike, True Target, Ill Omen...) valgono quindi anche per loro; `strike-attack-roll` (Felicitous Riposte) resta dei soli Colpi.
 * Qui: la parte dei dati (le spunte e le regole automatiche che la finestra dell'incantesimo e quella dell'impulso ricevono).
 * Il tiro vero, con i dadi, è in GlobalDiceDisplay.fortunaIncantesimi.dom.test.tsx.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectByName } from '../data/effectLibrary';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';
import { listOptionalRollModifiers, modifierAppliesToRoll, staticDegreeRulesFor, type OptionalRollModifier } from './situationalEffects';
import { clearArmedModifiers, filterOptionalModifiers } from './optionalRollStore';
import { generalPanelModifiers } from './weaponOptionalModifiers';

const withEffect = (name: string, pick?: Record<string, string>): Character => {
    const def = getEffectByName(name)!;
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10,
        activeEffects: [createActiveEffect(def, `inst-${name}`, { rank: defaultEffectRank(def), choices: { ...defaultEffectChoices(def), ...(pick ?? {}) } })],
    } as Character);
};
const felicitous = (): Character => {
    const f = getFeats().find(x => x.id === 'felicitous-riposte')!;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, level: 20, feats: [{ featId: f.rawId || f.id, level: f.level ?? 1, source: 'class', slotType: 'class' }] } as Character);
};
const twiceTicks = (c: Character): OptionalRollModifier[] => listOptionalRollModifiers(c).filter(m => m.rollTwice);
const ATTACK_ROLLS = ['spell-attack', 'impulse-attack'];

afterEach(() => clearArmedModifiers());

describe('Sure Strike: la spunta «tira due volte» arriva anche agli attacchi con incantesimo e con impulso', () => {
    it('una spunta «migliore» con selettore dei Colpi, dell\'incantesimo e dell\'impulso', () => {
        const [m, ...rest] = twiceTicks(withEffect('Sure Strike'));
        expect(rest).toHaveLength(0);
        expect(m.rollTwice).toBe('higher');
        expect([...m.selectors].sort()).toEqual(['attack', 'impulse-attack', 'spell-attack']);
        expect(m.endsEffect).toBe('inst-Sure Strike');
    });
    it('la finestra dell\'incantesimo (filtro `spell-attack`) e quella dell\'impulso (`impulse-attack`) la ricevono', () => {
        const c = withEffect('Sure Strike');
        expect(filterOptionalModifiers(listOptionalRollModifiers(c), ['spell-attack']).some(m => m.rollTwice === 'higher')).toBe(true);
        expect(filterOptionalModifiers(listOptionalRollModifiers(c), ['impulse-attack']).some(m => m.rollTwice === 'higher')).toBe(true);
    });
    it('i Colpi la ricevono come prima (mischia e distanza)', () => {
        const [m] = twiceTicks(withEffect('Sure Strike'));
        expect(modifierAppliesToRoll(m, ['attack'])).toBe(true);
        expect(modifierAppliesToRoll(m, ['ranged-attack'])).toBe(true);
    });
    it('non arriva ai tiri che non sono attacchi (salvezze, abilità, Percezione)', () => {
        const [m] = twiceTicks(withEffect('Sure Strike'));
        for (const s of ['will', 'reflex', 'fortitude', 'skill-athletics', 'perception', 'initiative']) expect(modifierAppliesToRoll(m, [s]), s).toBe(false);
    });
    it.each(['Sure Strike', 'True Target', 'Fortunate Blow', 'Guiding Words', 'Discomfiting Whispers'])('%s (solo attacchi): non è nel pannello generale «prossimo tiro», sta sulle finestre degli attacchi (nessun duplicato)', name => {
        const c = withEffect(name);
        expect(twiceTicks(c).length, `${name}: ha la spunta`).toBeGreaterThan(0);
        expect(generalPanelModifiers(listOptionalRollModifiers(c)).some(m => m.rollTwice)).toBe(false);
    });
});

describe('Ill Omen «Critical Failure»: sfortuna automatica su ogni attacco, anche con incantesimo e con impulso', () => {
    const c = () => withEffect('Ill Omen', { illOmen: 'critical-failure' });
    it.each(['attack', 'ranged-attack', ...ATTACK_ROLLS])('%s: la regola automatica «peggiore» c\'è', sel => {
        expect(staticDegreeRulesFor(c(), sel).filter(r => r.rollTwice).map(r => ({ label: r.label, keep: r.rollTwice }))).toEqual([{ label: 'Ill Omen', keep: 'lower' }]);
    });
    it('non c\'è sui tiri che non sono attacchi di questo effetto (salvezza sulla Volontà, Percezione)', () => {
        expect(staticDegreeRulesFor(c(), 'will').filter(r => r.rollTwice)).toEqual([]);
        expect(staticDegreeRulesFor(c(), 'perception').filter(r => r.rollTwice)).toEqual([]);
    });
    it('è automatica: nessuna spunta da armare', () => {
        expect(twiceTicks(c())).toEqual([]);
    });
});

describe('Ill Omen «Failure» (il primo attacco): una spunta sugli attacchi con incantesimo e con impulso', () => {
    it('spunta «peggiore» che si spegne dopo quel tiro', () => {
        const [m] = twiceTicks(withEffect('Ill Omen', { illOmen: 'failure' }));
        expect(m.rollTwice).toBe('lower');
        for (const s of ['attack', ...ATTACK_ROLLS]) expect(modifierAppliesToRoll(m, [s]), s).toBe(true);
        expect(m.endsEffect).toBe('inst-Ill Omen');
    });
});

describe('le 10 voci con selettore d\'attacco: acceso l\'effetto, l\'attacco con incantesimo e quello con impulso tirano due volte', () => {
    const TEN: Array<[string, Record<string, string> | undefined]> = [
        ['Sure Strike', undefined], ['True Target', undefined], ['Fortunate Blow', undefined], ['Guiding Words', undefined], ['Inspired Stratagem', undefined],
        ['Roll the Bones of Fate (Good)', undefined], ['Guide the Timeline', { 'guide-the-timeline': 'fortune' }], ['Wish for Luck', undefined],
        ['Ill Omen', { illOmen: 'critical-failure' }], ['Ill Omen', { illOmen: 'failure' }], ['Discomfiting Whispers', undefined],
    ];
    it.each(TEN.map(([n, p]) => [`${n}${p ? ` ${Object.values(p)[0]}` : ''}`, n, p] as const))('%s', (_label, name, pick) => {
        const c = withEffect(name, pick);
        for (const sel of ATTACK_ROLLS) {
            const tick = twiceTicks(c).some(m => modifierAppliesToRoll(m, [sel]));
            const auto = staticDegreeRulesFor(c, sel).some(r => r.rollTwice);
            expect(tick || auto, `${name} su ${sel}`).toBe(true);
        }
    });
});

describe('negativi: quello che NON deve cambiare', () => {
    it('Felicitous Riposte (`strike-attack-roll`) resta dei soli Colpi: né incantesimi né impulsi', () => {
        const [m] = twiceTicks(felicitous());
        expect(m.selectors).toEqual(['strike-attack']);
        for (const s of ATTACK_ROLLS) expect(modifierAppliesToRoll(m, [s]), s).toBe(false);
        expect(filterOptionalModifiers(listOptionalRollModifiers(felicitous()), ['spell-attack']).some(x => x.rollTwice)).toBe(false);
    });
    it('un modificatore col selettore `attack` (non di fortuna) non entra negli attacchi con incantesimo né con impulso (selectorMatches intatto)', () => {
        for (const s of ATTACK_ROLLS) expect(modifierAppliesToRoll({ selectors: ['attack'] }, [s]), s).toBe(false);
        for (const s of ATTACK_ROLLS) expect(modifierAppliesToRoll({ selectors: ['strike-attack'] }, [s]), s).toBe(false);
    });
    it('un effetto di fortuna sulle salvezze (Bit of Luck) non arriva agli attacchi con incantesimo né con impulso', () => {
        const c = withEffect('Bit of Luck');
        for (const s of ATTACK_ROLLS) expect(twiceTicks(c).some(m => modifierAppliesToRoll(m, [s])), s).toBe(false);
    });
    it('un personaggio senza effetti non ha né spunte né regole di fortuna sugli attacchi', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10 } as Character);
        expect(twiceTicks(c)).toEqual([]);
        for (const s of ATTACK_ROLLS) expect(staticDegreeRulesFor(c, s).filter(r => r.rollTwice)).toEqual([]);
    });
});
