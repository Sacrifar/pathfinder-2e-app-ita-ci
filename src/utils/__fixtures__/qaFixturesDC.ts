/**
 * Fixture QA della variante Doppia Classe (Dual Class): incantesimi della seconda classe calcolati e mostrati nella loro sotto-linguetta
 * (docs/report/seconda-classe-magia-ui.md). La seconda classe si accende col `patch` (variante e `secondaryClassId`), poi l'ultimo ricalcolo
 * costruisce `secondarySpellcasting`: nessun incantesimo della seconda classe e' gia' scelto, la ricetta QA ne aggiunge uno dall'interfaccia.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { getClassIdByName } from '../../data/classMetadata';
import { getSpellcastingStats } from '../spellStats';
import { secondaryClassView } from '../secondaryClassView';

/** CD e attacco di una classe incantatrice (quelli mostrati nella sua linguetta) */
const dcAndAttack = (c: Parameters<typeof getSpellcastingStats>[0]) => {
    const s = getSpellcastingStats(c);
    return { dc: s.spellDC, attack: s.spellAttack };
};

const dualClass = (second: string, specialization?: string): QaSpec['patch'] => c => ({
    variantRules: { ...c.variantRules, dualClass: true },
    secondaryClassId: getClassIdByName(second),
    ...(specialization ? { secondaryClassSpecializationId: specialization } : {}),
});

export const QA_SPECS_DC: QaSpec[] = [
    {
        file: 'DC1-mago-chierico-L5', no: 670, name: 'Mago e Chierico QA L5', cls: 'Wizard', level: 5, classKey: 'int', boosts: ['int', 'wis', 'con', 'dex'],
        note: 'Doppia Classe Mago + Chierico: tab Incantesimi con le sotto-linguette «Mago» e «Chierico»; il Chierico ha tradizione divina, Saggezza, slot fino al grado 3 e CD propria',
        spells: { known: ['Force Barrage', 'Detect Magic'], prepared: { 1: ['Force Barrage'] } },
        patch: dualClass('Cleric'),
        check: c => {
            expect(c.spellcasting?.tradition).toBe('arcane');
            expect(c.secondarySpellcasting?.tradition).toBe('divine');
            expect(c.secondarySpellcasting?.keyAbility).toBe('wis');
            expect(c.secondarySpellcasting?.spellSlots?.[3]?.max ?? 0).toBeGreaterThan(0);
            // Int 19 / Sag 18 (+4), addestrato a L5 (+7): CD 21, attacco +11 in tutte e due le linguette
            expect(dcAndAttack(c)).toEqual({ dc: 21, attack: 11 });
            expect(dcAndAttack(secondaryClassView(c)!)).toEqual({ dc: 21, attack: 11 });
        },
    },
    {
        file: 'DC2-guerriero-mago-L5', no: 671, name: 'Guerriero e Mago QA L5', cls: 'Fighter', level: 5, classKey: 'str', boosts: ['str', 'int', 'con', 'dex'],
        note: 'Doppia Classe Guerriero + Mago: la tab Incantesimi si apre sulla sotto-linguetta «Mago» (la prima classe non lancia incantesimi), tradizione arcana, Intelligenza',
        patch: dualClass('Wizard'),
        check: c => {
            expect(Object.keys(c.spellcasting?.spellSlots ?? {})).toEqual([]);
            expect(c.secondarySpellcasting?.tradition).toBe('arcane');
            expect(c.secondarySpellcasting?.keyAbility).toBe('int');
            // Int 18 (+4), addestrato a L5 (+7)
            expect(dcAndAttack(secondaryClassView(c)!)).toEqual({ dc: 21, attack: 11 });
        },
    },
    {
        file: 'DC3-mago-stregone-aberrante-L5', no: 672, name: 'Mago e Stregone aberrante QA L5', cls: 'Wizard', level: 5, classKey: 'int', boosts: ['int', 'cha', 'con', 'dex'],
        note: 'Doppia Classe Mago + Stregone con la linea di sangue Aberrante scelta (secondaryClassSpecializationId): nel piano, sotto la riga della seconda classe, «Linea di Sangue: Aberrante»; nella linguetta «Stregone» tradizione occulta e Carisma',
        patch: dualClass('Sorcerer', 'bloodline_aberrant'),
        check: c => {
            expect(c.classSpecializationId).toBeUndefined();
            expect(c.secondaryClassSpecializationId).toBe('bloodline_aberrant');
            expect(c.spellcasting?.tradition).toBe('arcane');
            expect(c.secondarySpellcasting?.tradition).toBe('occult');
            expect(c.secondarySpellcasting?.keyAbility).toBe('cha');
            // Car 18 (+4), addestrato a L5 (+7)
            expect(dcAndAttack(secondaryClassView(c)!)).toEqual({ dc: 21, attack: 11 });
        },
    },
];
