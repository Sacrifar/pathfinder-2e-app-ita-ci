import { describe, it, expect } from 'vitest';
import { getEffectByName, getEffectLibrary, getReceivedEffects } from '../data/effectLibrary';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { effectChoiceOptions, effectChoiceTitle } from './effectChoiceLabels';

const dict = (language: 'en' | 'it') => (k: string) => ((language === 'en' ? en : itDict) as Record<string, string>)[k] ?? k;
const choice = (name: string, flag: string) => {
    const c = getEffectByName(name)?.choices?.find(x => x.flag === flag);
    if (!c) throw new Error(`${name} / ${flag} missing`);
    return c;
};
const labels = (name: string, flag: string, language: 'en' | 'it') => effectChoiceOptions(choice(name, flag), dict(language), language).map(o => o.label);

describe('effect picker choice labels (L-E5b-1 ritocchi)', () => {
    it('Clinging Ice: the options name the degree of success and the unit, in English and Italian', () => {
        expect(labels('Clinging Ice', 'clingingIce', 'en')).toEqual(['Failure: -5 ft', 'Critical failure: -10 ft']);
        expect(labels('Clinging Ice', 'clingingIce', 'it')).toEqual(['Fallimento: -1,5 m', 'Fallimento critico: -3 m']);
        expect(effectChoiceTitle(choice('Clinging Ice', 'clingingIce'), dict('it'))).toBe('Penalità alla Velocità');
    });

    it('Elemental Betrayal: the elements are localized (no English slug in Italian)', () => {
        expect(labels('Elemental Betrayal', 'elementalBetrayal', 'it')).toEqual(['Aria', 'Terra', 'Fuoco', 'Metallo', 'Acqua', 'Legno']);
        expect(labels('Elemental Betrayal', 'elementalBetrayal', 'en')).toEqual(['Air', 'Earth', 'Fire', 'Metal', 'Water', 'Wood']);
        expect(effectChoiceTitle(choice('Elemental Betrayal', 'elementalBetrayal'), dict('it'))).toBe('Elemento');
    });

    it('Pact Broker: penalty with its degree of success', () => {
        expect(labels('Pact Broker', 'pactBroker', 'it')).toEqual(['Fallimento: -1', 'Fallimento critico: -2']);
        expect(labels('Pact Broker', 'pactBroker', 'en')).toEqual(['Failure: -1', 'Critical failure: -2']);
    });

    it('Wish-Twisted Form: damage types and the degree-of-success flag are localized', () => {
        expect(labels('Wish-Twisted Form (Failure)', 'wish-twisted-form', 'it')).toEqual(['Fallimento', 'Fallimento critico']);
        expect(labels('Wish-Twisted Form (Failure)', 'wishTwistedFormDamageType', 'it')).toContain('Vuoto');
        expect(effectChoiceTitle(choice('Wish-Twisted Form (Failure)', 'wish-twisted-form'), dict('it'))).toBe('Grado di successo');
        expect(effectChoiceTitle(choice('Wish-Twisted Form (Failure)', 'wishTwistedFormDamageType'), dict('en'))).toBe('Damage type');
    });

    it('Tempest Touch: the two -10 options are one entry that names both degrees (the pick stores only the value)', () => {
        const opts = effectChoiceOptions(choice('Tempest Touch', 'speedPenalty'), dict('it'), 'it');
        expect(opts.map(o => o.value)).toEqual(['-5', '-10']);
        expect(opts.map(o => o.label)).toEqual(['Successo: -1,5 m', 'Fallimento / Fallimento critico: -3 m']);
    });

    it('KO-06 Core Cannon: le opzioni «Compendium.pf2e…» sono etichette leggibili e tradotte, il valore salvato resta il riferimento', async () => {
        const { loadContentTranslations } = await import('../data/i18n');
        await loadContentTranslations();
        const c = choice('Core Cannon', 'core-cannon:potency-rune');
        const it = effectChoiceOptions(c, dict('it'), 'it');
        expect(it.map(o => o.label)).toEqual(["Potenziamento dell'Arma (+1)", "Potenziamento dell'Arma (+2)", "Potenziamento dell'Arma (+3)"]);
        expect(it[0].value).toBe('Compendium.pf2e.equipment-srd.Item.Weapon Potency (+1)');
        expect(effectChoiceOptions(c, dict('en'), 'en').map(o => o.label)).toEqual(['Weapon Potency (+1)', 'Weapon Potency (+2)', 'Weapon Potency (+3)']);
    });

    it('KO-06: nessuna opzione di nessun effetto della libreria mostra un riferimento «Compendium.»', () => {
        const bad: string[] = [];
        for (const def of getEffectLibrary()) {
            for (const c of def.choices ?? []) {
                for (const lang of ['en', 'it'] as const) {
                    for (const o of effectChoiceOptions(c, dict(lang), lang)) if (o.label.includes('Compendium.')) bad.push(`${def.name}/${c.flag}/${lang}: ${o.label}`);
                }
            }
        }
        expect(bad).toEqual([]);
    });

    it('every choice of a received effect has a title and, in each option, no raw dictionary key or English slug in Italian', () => {
        const t = dict('it');
        const bad: string[] = [];
        for (const def of getReceivedEffects()) {
            for (const c of def.choices ?? []) {
                if (effectChoiceTitle(c, t) === t('effects.choose')) bad.push(`${def.name}: title of ${c.flag}`);
                const options = effectChoiceOptions(c, t, 'it');
                if (new Set(options.map(o => o.value)).size !== options.length) bad.push(`${def.name}: duplicate value in ${c.flag}`);
                if (new Set(options.map(o => o.label)).size !== options.length) bad.push(`${def.name}: duplicate label in ${c.flag}`);
                for (const o of options) if (/^[a-z-]+$/.test(o.label) || o.label.includes('effects.')) bad.push(`${def.name}: ${o.label}`);
            }
        }
        expect(bad).toEqual([]);
    });
});

describe('VC5: opzioni «CA» e «Attacco» (etichette PF2E.ArmorClassLabel / PF2E.AttackLabel)', () => {
    it('Cutting Eye: la prima opzione è CA / AC, non il valore grezzo «ac»', () => {
        expect(labels('Cutting Eye', 'defense', 'it')).toEqual(['CA', 'Tempra', 'Riflessi', 'Volontà']);
        expect(labels('Cutting Eye', 'defense', 'en')).toEqual(['AC', 'Fortitude', 'Reflex', 'Will']);
    });
    it('Infectious Enthusiasm: «attack» e «cha-based» sono risolti', () => {
        const l = labels('Infectious Enthusiasm', 'infectiousEnthusiasm', 'it');
        expect(l).toContain('Tiri per colpire');
        expect(l).toContain('Prove di abilità basate sul Carisma');
        expect(labels('Infectious Enthusiasm', 'infectiousEnthusiasm', 'en')).toEqual(expect.arrayContaining(['Attack rolls', 'Charisma-based skill checks']));
    });
    it.each([
        ["Traveler's Transit", 'traveler', ['Velocità di scalata', 'Velocità di nuoto', 'Velocità di volo'], ['Climb Speed', 'Swim Speed', 'Fly Speed']],
        ['Tempest Form', 'tempestForm', ['Nebbia'], ['Mist']],
        ['Entreat Spirit', 'skill', ['Prova di Conoscenza'], ['Lore skill check']],
        ['Spirit of the Beast', 'spirit-of-the-beast', ['Aspetto della Potenza', 'Aspetto della Rapidità', "Aspetto dell'Intuito"], ['Aspect of Might', 'Aspect of Swiftness', 'Aspect of Insight']],
    ])('%s: opzioni risolte in italiano e in inglese', (name, flag, it_, en_) => {
        expect(labels(name, flag, 'it')).toEqual(expect.arrayContaining(it_));
        expect(labels(name, flag, 'en')).toEqual(expect.arrayContaining(en_));
    });
});
