import { describe, it, expect } from 'vitest';
import { localizeDefenseType } from './defenseTypeLabel';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';

const tIt = (k: string) => itDict[k] ?? k;
const tEn = (k: string) => enDict[k] ?? k;

describe('localizeDefenseType: tradition damage types', () => {
    it('translates the four magical traditions in Italian', () => {
        expect(localizeDefenseType('arcane', tIt, 'it')).toBe('Arcano');
        expect(localizeDefenseType('divine', tIt, 'it')).toBe('Divino');
        expect(localizeDefenseType('occult', tIt, 'it')).toBe('Occulto');
        expect(localizeDefenseType('primal', tIt, 'it')).toBe('Primevo');
    });
    it('keeps the English names in English', () => {
        expect(localizeDefenseType('arcane', tEn, 'en')).toBe('Arcane');
        expect(localizeDefenseType('divine', tEn, 'en')).toBe('Divine');
        expect(localizeDefenseType('occult', tEn, 'en')).toBe('Occult');
        expect(localizeDefenseType('primal', tEn, 'en')).toBe('Primal');
    });
});

describe('localizeDefenseType: aggettivi dei tipi di danno (en/it)', () => {
    // Come damageIt: «da vuoto», «da vitalità» (revisione di #312)
    it('vuoto e vitalità seguono con «da»', () => {
        expect(localizeDefenseType('void damage', tIt, 'it')).toBe('Danni da vuoto');
        expect(localizeDefenseType('vitality damage', tIt, 'it')).toBe('Danni da vitalità');
    });
    it('in inglese elenca i tipi con "and" e non con la congiunzione italiana', () => {
        expect(localizeDefenseType('slashing/piercing damage from undead', tEn, 'en')).toBe('Slashing and piercing damage from undead');
        expect(localizeDefenseType('physical damage', tEn, 'en')).toBe('Physical damage');
    });
    it('in italiano mantiene aggettivi plurali e "e"', () => {
        expect(localizeDefenseType('slashing/piercing damage', tIt, 'it')).toBe('Danni taglienti e perforanti');
    });
});

describe('localizeDefenseType: origine «haunt» (The Dead Tell Tales)', () => {
    // La frase e' quella che definitionText ricava dalla regola del talento (recalcDefenses.test.ts)
    const phrase = 'void/spirit damage from haunt/spirit/undead';
    it('in italiano l’infestazione non resta in inglese, al singolare come le altre origini', () => {
        expect(localizeDefenseType(phrase, tIt, 'it')).toBe('Danni da vuoto e spirituali da infestazione / spirito / non morto');
    });
    it('in inglese resta haunt', () => {
        expect(localizeDefenseType(phrase, tEn, 'en')).toBe('Void and spirit damage from haunt / spirit / undead');
    });
});

describe('localizeDefenseType: frasi "all damage from ..." senza slug grezzi (Resistenza Furiosa)', () => {
    const bloodrager = 'all damage from the creature whose blood you last harvested';
    it('senza chiave dedicata non restituisce mai lo slug con i trattini ne "tutto" come tipo di danno', () => {
        const withoutCustom = (tr: (k: string) => string) => (k: string) => (k.startsWith('defense.custom.allDamageFromTheCreature') ? k : tr(k));
        for (const [tr, lang] of [[withoutCustom(tIt), 'it'], [withoutCustom(tEn), 'en']] as const) {
            const label = localizeDefenseType(bloodrager, tr, lang);
            expect(label).not.toMatch(/the-creature|-you-last|tutto/i);
            expect(label).toContain('the creature whose blood you last harvested');
        }
    });
    it('"all damage from X" usa il modello "Danni da X" e traduce le origini note', () => {
        expect(localizeDefenseType('all damage from fire/undead', tEn, 'en')).toBe('Damage from fire / undead');
        expect(localizeDefenseType('all damage from fire/undead', tIt, 'it')).toBe('Danni da fuoco / non morto');
    });
    it('una chiave dedicata (defense.custom.*) ha la precedenza sul testo di ripiego', () => {
        const key = 'defense.custom.allDamageFromTheCreatureWhoseBloodYouLastHarvested';
        const tCustom = (k: string) => (k === key ? 'la creatura di cui hai raccolto il sangue per ultima' : tIt(k));
        expect(localizeDefenseType(bloodrager, tCustom, 'it')).toBe('la creatura di cui hai raccolto il sangue per ultima');
    });
});

describe('localizeDefenseType: Resistenza Furiosa, frasi dedicate (en/it)', () => {
    it('Sanguinario: frase completa nella lingua', () => {
        expect(localizeDefenseType('all damage from the creature whose blood you last harvested', tIt, 'it')).toBe('Danni dalla creatura di cui hai raccolto il sangue per ultima');
        expect(localizeDefenseType('all damage from the creature whose blood you last harvested', tEn, 'en')).toBe('Damage from the creature whose blood you last harvested');
    });
    it('S5 tutti i sei elementi distinguono la creatura e il tratto di attacchi, incantesimi e capacità', () => {
        for (const element of ['air', 'earth', 'fire', 'metal', 'water', 'wood']) {
            const key = `all damage from ${element} creatures and abilities with the ${element} trait`;
            expect.soft(localizeDefenseType(key, tIt, 'it', 'Raging Resistance')).toMatch(/elementali.*composte.*attacchi, incantesimi e capacità con il tratto/);
            expect.soft(localizeDefenseType(key, tEn, 'en', 'Raging Resistance')).toMatch(/elementals.*made of.*attacks, spells, and abilities with the/);
        }
    });
    it('Spirito, Decadenza, Elementale e Superstizione non lasciano inglese in italiano', () => {
        const phrases = [
            'all damage from undead creatures',
            'all damage from fungus creatures',
            ...['air', 'earth', 'fire', 'metal', 'water', 'wood'].map(e => `all damage from ${e} creatures and abilities with the ${e} trait`),
            ...[['arcane', 'occult'], ['arcane', 'primal'], ['divine', 'occult'], ['divine', 'primal']].map(([a, b]) => `all damage from ${a} and ${b} spells`),
        ];
        for (const phrase of phrases) {
            const it = localizeDefenseType(phrase, tIt, 'it');
            expect(it, phrase).toMatch(/^Tutti i danni /);
            expect(it, phrase).not.toMatch(/\b(creatures|abilities|trait|spells|undead|fungus|and)\b/);
            expect(localizeDefenseType(phrase, tEn, 'en'), phrase).toBe(phrase.charAt(0).toUpperCase() + phrase.slice(1));
        }
        expect(localizeDefenseType('all damage from undead creatures', tIt, 'it')).toBe('Tutti i danni dalle creature non morte');
        expect(localizeDefenseType('all damage from fire creatures and abilities with the fire trait', tIt, 'it')).toBe('Tutti i danni dalle creature e dalle capacità con il tratto fuoco');
        expect(localizeDefenseType('all damage from fire creatures and abilities with the fire trait', tIt, 'it', 'Raging Resistance'))
            .toBe('Tutti i danni da attacchi e capacità degli elementali di fuoco o delle creature composte di fuoco, e da attacchi, incantesimi e capacità con il tratto fuoco');
        expect(localizeDefenseType('all damage from divine and primal spells', tIt, 'it')).toBe('Tutti i danni da incantesimi divini e primevi');
    });
});
