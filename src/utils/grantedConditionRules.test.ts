/**
 * Le condizioni concesse (GrantItem) hanno come id lo slug, quelle aggiunte a mano il `_id` di Foundry: le regole dei dati valgono in entrambi i formati.
 * Nessun talento, oggetto o effetto dei dati concede oggi una condizione non di stato con numeri che arrivi al calcolo (l'Impreparato di Aquatic Combat
 * lo applica activeRules): qui la GrantItem si aggiunge a una fonte vera e si toglie dopo ogni test.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getConditions, getFeats, getGear, getWeapons } from '../data/pf2e-loader';
import { getEffectByName } from '../data/effectLibrary';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';
import { calculateConditionPenalties, getConditionSlug, getEffectiveConditions, getGrantedConditions, removeConditionWithGrants } from './conditionModifiers';
import { recalculateCharacter } from './characterRecalculator';
import { getSessionCharacterStats } from '../services/gmSessionCharacter';
import { getStrikeRows } from './printStrikes';
import { buildPrintPage1 } from './printSheet';
import { getClassIdByName } from '../data/classMetadata';
import { getConditionNameIt } from '../data/translations';

type Rules = unknown[];
const injected: Array<{ rules: Rules; rule: unknown }> = [];
/** Adds a GrantItem of the condition to a loaded source; `afterEach` takes it away again */
const grant = (source: { rules?: unknown[] }, condition: string) => {
    const rule = { key: 'GrantItem', inMemoryOnly: true, uuid: `Compendium.pf2e.conditionitems.Item.${condition}` };
    const rules = source.rules as Rules;
    rules.push(rule);
    injected.push({ rules, rule });
};
afterEach(() => {
    for (const { rules, rule } of injected.splice(0)) rules.splice(rules.indexOf(rule), 1);
});

const sword = () => getWeapons().find(w => w.name === 'Longsword')!;
const feat = () => getFeats().find(f => f.id === 'toughness')!;
const gear = () => getGear().find(g => g.name === 'Backpack')!;
const effectDef = () => getEffectByName('Bless')!;
const conditionId = (name: string) => getConditions().find(c => c.name === name)!.id;

const equipment = (worn: boolean) => [
    { id: sword().id, name: 'Longsword', bulk: 1, wielded: { hands: 1 } },
    { id: gear().id, name: 'Backpack', bulk: 0, worn },
] as unknown as Character['equipment'];
const sheet = (over: Partial<Character> = {}): Character => recalculateCharacter({ ...createEmptyCharacter(), level: 5, equipment: equipment(true), ...over } as Character);

const withFeat = () => sheet({ feats: [{ featId: feat().rawId || feat().id, level: 1 }] as unknown as Character['feats'] });
const withEffect = () => {
    const def = effectDef();
    const base = sheet();
    return recalculateCharacter({ ...base, activeEffects: [createActiveEffect(def, 'inst-test', { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) })] });
};

/** What the sheet shows: AC and Perception (the numbers the GM sees too) and the first attack of the Longsword */
const numbers = (c: Character) => {
    const stats = getSessionCharacterStats(c);
    const strike = getStrikeRows(c, { language: 'en' }).find(r => r.id === sword().id)!;
    return { ac: stats.ac, perception: stats.perception, attack: strike.attackBonus };
};
const delta = (before: ReturnType<typeof numbers>, after: ReturnType<typeof numbers>) => ({
    ac: after.ac - before.ac, perception: after.perception - before.perception, attack: after.attack - before.attack,
});

describe('condizioni concesse: applicano le regole dei dati', () => {
    it('da un talento: Prono dà −2 al tiro per colpire e, con l\'Impreparato che concede, −2 alla CA', () => {
        const before = numbers(withFeat());
        grant(feat(), 'Prone');
        const after = withFeat();
        expect(getEffectiveConditions(after).map(c => c.id)).toContain('prone');
        expect(delta(before, numbers(after))).toEqual({ ac: -2, perception: 0, attack: -2 });
    });

    it('da un oggetto: Impreparato dà −2 alla CA solo mentre l\'oggetto è indosso', () => {
        const before = numbers(sheet());
        grant(gear(), 'Off-Guard');
        expect(delta(before, numbers(sheet()))).toEqual({ ac: -2, perception: 0, attack: 0 });
        expect(delta(before, numbers(sheet({ equipment: equipment(false) })))).toEqual({ ac: 0, perception: 0, attack: 0 });
    });

    it('da un effetto: Accecato dà −4 alla Percezione', () => {
        const before = numbers(withEffect());
        grant(effectDef(), 'Blinded');
        expect(delta(before, numbers(withEffect()))).toEqual({ ac: 0, perception: -4, attack: 0 });
    });

    it('da un effetto: Privo di sensi porta anche Accecato, Impreparato e Prono', () => {
        const before = numbers(withEffect());
        grant(effectDef(), 'Unconscious');
        // −4 di stato a CA e Percezione; Impreparato −2 di circostanza alla CA; Prono −2 al tiro per colpire
        expect(delta(before, numbers(withEffect()))).toEqual({ ac: -6, perception: -4, attack: -2 });
    });
});

describe('condizioni concesse: nessun doppio conteggio', () => {
    it('Impreparato messo a mano e concesso da un oggetto: una voce sola, CA −2', () => {
        const before = numbers(sheet());
        grant(gear(), 'Off-Guard');
        const both = sheet({ conditions: [{ id: conditionId('Off-Guard') }] as Character['conditions'] });
        expect(getEffectiveConditions(both).filter(c => getConditionSlug(c.id) === 'off-guard')).toHaveLength(1);
        expect(delta(before, numbers(both))).toEqual({ ac: -2, perception: 0, attack: 0 });
    });

    it('Prono concesso da talento e da oggetto, più Impreparato a mano: CA −2 e tiro −2, una volta sola', () => {
        const before = numbers(withFeat());
        grant(feat(), 'Prone');
        grant(gear(), 'Prone');
        const c = sheet({ feats: withFeat().feats, conditions: [{ id: conditionId('Off-Guard') }] as Character['conditions'] });
        expect(getEffectiveConditions(c).filter(x => getConditionSlug(x.id) === 'prone')).toHaveLength(1);
        expect(delta(before, numbers(c))).toEqual({ ac: -2, perception: 0, attack: -2 });
    });

    it('Combattimento Acquatico (−2 alla CA da activeRules) con un Impreparato concesso: CA −2, non −4', () => {
        const before = numbers(sheet());
        const def = getEffectByName('Aquatic Combat')!;
        const aquatic = () => {
            const base = sheet();
            return recalculateCharacter({ ...base, activeEffects: [createActiveEffect(def, 'inst-aquatic', { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) })] });
        };
        expect(numbers(aquatic()).ac - before.ac).toBe(-2);
        grant(gear(), 'Off-Guard');
        expect(numbers(aquatic()).ac - before.ac).toBe(-2);
    });
});

describe('condizioni concesse sulla scheda stampata', () => {
    const printed = (c: Character, language: 'en' | 'it') => buildPrintPage1(c, language).defenses.conditions;

    it('una condizione senza valore non ha il numero (One with the Spirits: «Occultato», non «Occultato 1»)', () => {
        const def = getEffectByName('One with the Spirits')!;
        const c = sheet({ activeEffects: [createActiveEffect(def, 'inst-spirits', { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) })] });
        expect(printed(c, 'en')).toEqual(['Concealed']);
        expect(printed(c, 'it')).toEqual([getConditionNameIt('concealed')]);
    });

    it('una condizione con valore tiene il numero: Maldestro 1 concesso, e il Danno persistente 2 della maledizione delle fiamme', () => {
        const pole = [...getGear(), ...getWeapons()].find(w => w.name === 'Giant Catch Pole')!;
        const armed = sheet({ equipment: [{ id: pole.id, name: pole.name, bulk: 2, worn: true, wielded: { hands: 2 } }] as unknown as Character['equipment'] });
        expect(printed(armed, 'en')).toEqual(['Clumsy 1']);
        const flames = sheet({ classId: getClassIdByName('Oracle'), classSpecializationId: 'flames', oracleCurse: { curseboundValue: 2, maxCurseboundValue: 4 } });
        expect(printed(flames, 'en')).toContain('Persistent Damage 2');
    });
});

describe('condizioni: slug e _id di Foundry danno lo stesso risultato', () => {
    it('ogni condizione dei dati: stesse penalità e stesse condizioni concesse, anche con i due formati insieme', () => {
        for (const c of getConditions()) {
            const slug = c.name.toLowerCase().replace(/\s+/g, '-');
            const byId = calculateConditionPenalties([{ id: c.id, value: 2 }]);
            expect(calculateConditionPenalties([{ id: slug, value: 2 }]), slug).toEqual(byId);
            expect(calculateConditionPenalties([{ id: c.id, value: 2 }, { id: slug, value: 2 }]), slug).toEqual(byId);
            expect(getGrantedConditions([{ id: slug }]), slug).toEqual(getGrantedConditions([{ id: c.id }]));
        }
    });

    it('togliere Morente salvato come slug lascia Prono, come con il _id', () => {
        const byId = removeConditionWithGrants([{ id: conditionId('Dying') }], conditionId('Dying'));
        expect(removeConditionWithGrants([{ id: 'dying' }], 'dying')).toEqual(byId);
        expect(byId.map(c => getConditionSlug(c.id))).toEqual(['prone']);
    });
});
