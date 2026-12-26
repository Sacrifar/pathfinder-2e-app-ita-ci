import { afterEach, describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Buff, Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectiveToggles, setSituationToggle } from './situationalToggles';
import { listOptionalRollModifiers, selectorMatches } from './situationalEffects';
import { applyArmedModifiers, applyArmedToFormula, clearArmedModifiers, getArmedForScope, scopedModifierId, setArmedModifier, stackOptionalBonus } from './optionalRollStore';
import {
    acceptCurrentAnthemTicks, BARD_COMPOSITION_TOGGLE, getCourageousAnthemModifiers, getCourageousAnthemRollModifiers, getCourageousAnthemSaveModifiers,
    getCourageousAnthemScopedRollModifiers,
    hasBardCompositionCritSpec, isBardCompositionOn,
} from './bardComposition';

const bard = (level: number): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level });

describe('bardComposition', () => {
    it('Bard Weapon Expertise: la specializzazione critica richiede liv 11 e il toggle', () => {
        expect(hasBardCompositionCritSpec(bard(10))).toBe(false);
        expect(isBardCompositionOn(bard(11))).toBe(false);
        const on = setSituationToggle(bard(11), BARD_COMPOSITION_TOGGLE, true);
        expect(isBardCompositionOn(on)).toBe(true);
        expect(getEffectiveToggles(on).has(BARD_COMPOSITION_TOGGLE)).toBe(true);
        expect(isBardCompositionOn(setSituationToggle(on, BARD_COMPOSITION_TOGGLE, false))).toBe(false);
    });

    it('Courageous Anthem: +1 status opzionale a colpire e ai danni, solo per il Bardo', () => {
        const mods = getCourageousAnthemModifiers(bard(1));
        expect(mods.map(m => m.selectors[0]).sort()).toEqual(['attack', 'damage']);
        expect(mods.every(m => m.bonus === 1 && m.bonusType === 'status' && m.conditions.length > 0)).toBe(true);
        expect(getCourageousAnthemModifiers({ ...createEmptyCharacter(), level: 5 })).toEqual([]);
    });

    // B352. "While your allies are affected by your courageous anthem, their weapon Strikes and unarmed attacks deal an additional 1d6 sonic damage."
    // The Foundry effect gives the bard the same dice (origin = the bard): a separate tick on the Strike damage, armed together with the anthem's.
    describe('Voce Discordante (Discordant Voice)', () => {
        const withVoice = (level: number, slug = true): Character => ({
            ...bard(level),
            feats: [{ featId: slug ? 'discordant-voice' : '8JMOgtB3XG7o6ffW', level: 18, source: 'class', slotType: 'class' }],
        }) as Character;
        const dice = (c: Character) => getCourageousAnthemModifiers(c).filter(m => m.dice);
        afterEach(() => clearArmedModifiers());

        it('con il talento il Colpo offre 1d6 sonico (slug o _id), legato all\'Inno; senza talento nulla', () => {
            for (const slug of [true, false]) {
                expect(dice(withVoice(18, slug))).toEqual([expect.objectContaining({
                    dice: '1d6', diceType: 'sonic', bonus: 0, selectors: ['damage'], conditions: ['courageous-anthem'], source: 'Discordant Voice', sourceIt: 'Voce Discordante',
                })]);
            }
            expect(dice(bard(18))).toEqual([]);
            // il +1 di stato dell'Inno resta com'era
            expect(getCourageousAnthemModifiers(withVoice(18)).filter(m => !m.dice).map(m => m.selectors[0]).sort()).toEqual(['attack', 'damage']);
        });

        it('il talento sopra il livello del personaggio o un non Bardo non offrono il dado', () => {
            expect(dice(withVoice(17))).toEqual([]);
            expect(dice({ ...withVoice(18), classId: getClassIdByName('Fighter')! })).toEqual([]);
        });

        it('Eroismo (stato +1 all\'attacco) non toglie il dado; il dado non entra nei tiri di incantesimo, impulso o TS', () => {
            expect(dice(withBuffs(withVoice(18), buff('damage', 3)))).toHaveLength(1);
            expect(getCourageousAnthemRollModifiers(withVoice(18), 'spell').some(m => m.dice)).toBe(false);
            expect(getCourageousAnthemSaveModifiers(withVoice(18)).some(m => m.dice)).toBe(false);
        });

        it('solo spuntato: +1d6 ai danni del Colpo; spunta dell\'Inno da sola o niente spunte: nessun dado', () => {
            const offered = getCourageousAnthemModifiers(withVoice(18)).map(m => ({ ...m, id: scopedModifierId('k', m.id) }));
            const accept = acceptCurrentAnthemTicks(offered);
            expect(applyArmedToFormula('damage', '1d8+3', [], 'k', false, accept).formula).toBe('1d8+3');
            const plusOne = offered.find(m => !m.dice && m.selectors[0] === 'damage')!;
            setArmedModifier(plusOne, true);
            expect(applyArmedToFormula('damage', '1d8+3', [], 'k', false, accept).formula).toBe('1d8+3+1'); // the roll consumes the tick
            setArmedModifier(plusOne, true);
            setArmedModifier(offered.find(m => m.dice)!, true);
            expect(applyArmedToFormula('damage', '1d8+3', [], 'k', false, accept).formula).toMatch(/^1d8\+3(\+1d6\+1|\+1\+1d6)$/);
        });
    });

    it('nome italiano: Inno di Coraggio', () => {
        expect(getCourageousAnthemModifiers(bard(1)).every(m => m.sourceIt === 'Inno di Coraggio')).toBe(true);
    });
});

const buff = (selector: string, bonus: number, type: string = 'status') => ({ id: `${selector}-${bonus}`, name: 'x', selector, bonus, type }) as unknown as Buff;
const withBuffs = (c: Character, ...buffs: Buff[]): Character => ({ ...c, buffs });

describe('Inno di Coraggio del Bardo su incantesimi, impulsi e TS', () => {
    afterEach(() => clearArmedModifiers());

    it('incantesimo: spunta +1 di stato all\'attacco e ai danni, solo per il Bardo', () => {
        const mods = getCourageousAnthemRollModifiers(bard(5), 'spell');
        expect(mods.map(m => m.selectors[0]).sort()).toEqual(['spell-attack', 'spell-damage']);
        expect(mods.every(m => m.bonus === 1 && m.bonusType === 'status' && m.conditions.length > 0)).toBe(true);
        expect(getCourageousAnthemRollModifiers({ ...createEmptyCharacter(), level: 5 }, 'spell')).toEqual([]);
    });

    it('impulso: spunta +1 di stato all\'attacco e ai danni d\'impulso', () => {
        const mods = getCourageousAnthemRollModifiers(bard(5), 'impulse');
        expect(mods.map(m => m.selectors[0]).sort()).toEqual(['impulse-attack', 'impulse-damage']);
    });

    it('attacco con incantesimo spuntato: +1 sul tiro e +1 sui danni', () => {
        for (const m of getCourageousAnthemRollModifiers(bard(5), 'spell')) setArmedModifier(m, true);
        expect(applyArmedModifiers('spell-attack', 10, bard(5).buffs).modifier).toBe(11);
        expect(applyArmedToFormula('spell-damage', '2d6').formula).toBe('2d6+1');
    });

    it('impulso spuntato: +1 sul tiro per colpire e sui danni (solo i modificatori d\'impulso)', () => {
        for (const m of getCourageousAnthemRollModifiers(bard(5), 'impulse')) setArmedModifier(m, true);
        // una spunta da incantesimo non finisce nel tiro d'impulso e viceversa
        expect(applyArmedModifiers('spell-attack', 10).modifier).toBe(10);
        expect(applyArmedModifiers('impulse-attack', 10).modifier).toBe(11);
        expect(applyArmedToFormula('impulse-damage', '2d6+4').formula).toBe('2d6+4+1');
    });

    it('con Eroismo attivo (stato +1 all\'attacco) l\'attacco resta +1, non +2', () => {
        const heroism = withBuffs(bard(5), buff('attack', 1));
        const mods = getCourageousAnthemRollModifiers(heroism, 'spell');
        // L'Inno non aggiunge nulla all'attacco; i danni restano offerti (Eroismo non dà bonus ai danni)
        expect(mods.map(m => m.selectors[0])).toEqual(['spell-damage']);
        mods.forEach(m => setArmedModifier(m, true));
        // il 10 di partenza è già col +1 di Eroismo: nessun altro bonus
        expect(applyArmedModifiers('spell-attack', 10).modifier).toBe(10);
        // Colpi: stessa regola
        expect(getCourageousAnthemModifiers(heroism).map(m => m.selectors[0])).toEqual(['damage']);
    });

    it('un bonus di stato più alto già attivo assorbe l\'Inno; uno più basso non lo riduce a zero', () => {
        const big = withBuffs(bard(5), buff('attack', 2), buff('damage', 3));
        expect(getCourageousAnthemRollModifiers(big, 'spell')).toEqual([]);
        const circ = withBuffs(bard(5), buff('attack', 1, 'circumstance'));
        expect(getCourageousAnthemRollModifiers(circ, 'spell').map(m => m.selectors[0])).toContain('spell-attack');
    });

    it('impulso: la Cos dell\'Esplosione a 2 azioni (stato +4) assorbe l\'Inno ai danni', () => {
        const withCon = getCourageousAnthemRollModifiers(bard(5), 'impulse', 4);
        expect(withCon.map(m => m.selectors[0])).toEqual(['impulse-attack']);
        const oneAction = getCourageousAnthemRollModifiers(bard(5), 'impulse', 0);
        expect(oneAction.map(m => m.selectors[0]).sort()).toEqual(['impulse-attack', 'impulse-damage']);
    });

    it('TS: la spunta contro paura compare fra i modificatori opzionali del Bardo (pannello situazionale), non per altri', () => {
        const saves = (c: Character) => listOptionalRollModifiers(c).filter(m => m.source === 'Courageous Anthem' && m.selectors.includes('all-saves'));
        expect(saves(bard(5))).toHaveLength(1);
        expect(saves({ ...createEmptyCharacter(), level: 5 })).toHaveLength(0);
        // mai nei tiri d'arma, incantesimo o impulso
        expect(selectorMatches('all-saves', 'attack')).toBe(false);
    });

    it('Esplosione: la spunta armata a 1 azione non entra nel tiro a 2 azioni con Cos +4 (+4, non +5)', () => {
        const one = getCourageousAnthemScopedRollModifiers(bard(5), 'impulse', 'impulse:blast:fire:1', 0);
        const two = getCourageousAnthemScopedRollModifiers(bard(5), 'impulse', 'impulse:blast:fire:2', 4);
        expect(one.modifiers.map(m => m.selectors[0]).sort()).toEqual(['impulse-attack', 'impulse-damage']);
        // a 2 azioni la Cos (stato +4) assorbe la spunta ai danni
        expect(two.modifiers.map(m => m.selectors[0])).toEqual(['impulse-attack']);
        one.modifiers.forEach(m => setArmedModifier(m, true));
        // tiro a 2 azioni: la spunta dell'altra finestra resta fuori; il danno è quello già col +4 della Cos
        expect(applyArmedToFormula('impulse-damage', '2d6+4', [], two.scopeKey).formula).toBe('2d6+4');
        // la finestra a 1 azione, invece, la consuma
        expect(applyArmedToFormula('impulse-damage', '2d6', [], one.scopeKey).formula).toBe('2d6+1');
    });

    it('impulso: spunta armata, poi Eroismo (+1 di stato all\'attacco): +1 totale, non +2', () => {
        const before = getCourageousAnthemScopedRollModifiers(bard(5), 'impulse', 'impulse:blast:fire:1', 0);
        before.modifiers.forEach(m => setArmedModifier(m, true));
        const heroism = withBuffs(bard(5), buff('attack', 1));
        const after = getCourageousAnthemScopedRollModifiers(heroism, 'impulse', 'impulse:blast:fire:1', 0);
        expect(after.scopeKey).not.toBe(before.scopeKey);
        // l'attacco di partenza include già il +1 di Eroismo: la spunta vecchia non si somma
        expect(applyArmedModifiers('impulse-attack', 10, [], after.scopeKey).modifier).toBe(10);
        expect(applyArmedModifiers('impulse-attack', 9, [], before.scopeKey).modifier).toBe(10);
    });

    it('incantesimo: la spunta armata su un incantesimo non entra nel tiro di un altro', () => {
        const a = getCourageousAnthemScopedRollModifiers(bard(5), 'spell', 'spell:a');
        const b = getCourageousAnthemScopedRollModifiers(bard(5), 'spell', 'spell:b');
        a.modifiers.forEach(m => setArmedModifier(m, true));
        expect(applyArmedModifiers('spell-attack', 10, [], b.scopeKey).modifier).toBe(10);
        expect(applyArmedModifiers('spell-attack', 10, [], a.scopeKey).modifier).toBe(11);
    });

    it('Colpi: spunta armata, poi Eroismo (+1 di stato all\'attacco): attacco +1 totale, non +2; danni +1 restano', () => {
        const scoped = (c: Character) => getCourageousAnthemModifiers(c).map(m => ({ ...m, id: scopedModifierId('k', m.id) }));
        // spuntate prima di Eroismo
        scoped(bard(5)).forEach(m => setArmedModifier(m, true));
        const heroism = withBuffs(bard(5), buff('attack', 1));
        const offeredNow = scoped(heroism);
        // l'attacco dell'Inno non è più offerto (Eroismo lo assorbe) e la spunta vecchia non entra nel tiro
        expect(offeredNow.map(m => m.selectors[0])).toEqual(['damage']);
        const accept = acceptCurrentAnthemTicks(offeredNow);
        expect(applyArmedModifiers('attack', 10, [], 'k', accept).modifier).toBe(10);
        // Eroismo non dà danni: la spunta ai danni dell'Inno vale ancora +1
        expect(applyArmedToFormula('damage', '1d8+3', [], 'k', false, accept).formula).toBe('1d8+3+1');
    });

    it('Colpi: senza cambio di stato la spunta armata entra nel tiro (+1 attacco, +1 danni)', () => {
        const offered = getCourageousAnthemModifiers(bard(5)).map(m => ({ ...m, id: scopedModifierId('k', m.id) }));
        offered.forEach(m => setArmedModifier(m, true));
        const accept = acceptCurrentAnthemTicks(offered);
        expect(applyArmedModifiers('attack', 10, [], 'k', accept).modifier).toBe(11);
        expect(applyArmedToFormula('damage', '1d8', [], 'k', false, accept).formula).toBe('1d8+1');
        // altre spunte non dell'Inno passano il filtro
        expect(acceptCurrentAnthemTicks(undefined)({ id: 'weapon:k|sneak', name: 'x' } as never)).toBe(true);
        // senza elenco delle spunte offerte nessuna spunta dell'Inno entra
        expect(acceptCurrentAnthemTicks(undefined)(offered[0])).toBe(false);
    });

    it('store: una chiave di gruppo con "|" non rompe la deduplica scoped/non scoped', () => {
        const scope = 'impulse:blast:fire:1|a0d0';
        const scopedMod = { id: scopedModifierId(scope, 'bard:courageous-anthem:attack'), name: 'Courageous Anthem', bonus: 1, bonusType: 'status', selectors: ['impulse-attack'], conditions: [], source: 'Courageous Anthem' } as never;
        const unscopedSame = { id: 'bard:courageous-anthem:attack', name: 'Courageous Anthem', bonus: 1, bonusType: 'status', selectors: ['impulse-attack'], conditions: [], source: 'Courageous Anthem' } as never;
        setArmedModifier(scopedMod, true);
        setArmedModifier(unscopedSame, true);
        // la spunta senza scope con lo stesso id base è coperta da quella della finestra: conta una volta sola
        expect(getArmedForScope(scope)).toHaveLength(1);
        expect(applyArmedModifiers('impulse-attack', 10, [], scope).modifier).toBe(11);
    });

    it('TS: bonus di stato +1 solo alla Volontà → spunta presente, +0 sulla Volontà e +1 su Riflessi', () => {
        const willOnly = withBuffs(bard(5), buff('will', 1));
        const mods = getCourageousAnthemSaveModifiers(willOnly);
        expect(mods).toHaveLength(1);
        const existing = willOnly.buffs!;
        expect(stackOptionalBonus(mods, 'will', existing)).toBe(0);
        expect(stackOptionalBonus(mods, 'reflex', existing)).toBe(1);
        expect(stackOptionalBonus(mods, 'fortitude', existing)).toBe(1);
        // con +1 di stato a tutti i TS la spunta non serve a nessun tiro
        expect(getCourageousAnthemSaveModifiers(withBuffs(bard(5), buff('will', 1), buff('reflex', 1), buff('fortitude', 1)))).toEqual([]);
    });

    it('TS: +1 di stato opzionale solo contro paura, mai sempre attivo', () => {
        const mods = getCourageousAnthemSaveModifiers(bard(5));
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ bonus: 1, bonusType: 'status', selectors: ['all-saves'], conditions: ['fear'] });
        expect(getCourageousAnthemSaveModifiers({ ...createEmptyCharacter(), level: 5 })).toEqual([]);
        // già +1 di stato a tutti i TS (Eroismo): non aggiunge nulla
        expect(getCourageousAnthemSaveModifiers(withBuffs(bard(5), buff('all-saves', 1)))).toEqual([]);
    });
});
