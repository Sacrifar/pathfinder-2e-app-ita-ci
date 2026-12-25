/**
 * Helper di test `withArchetypeFeats` (src/utils/__fixtures__/archetypeFeats.ts): una fixture con talenti nello slot 'archetype' deve accendere da sola
 * Archetipo Gratuito (`variantRules.freeArchetype`), l'unica cosa che il ricalcolo legge (featSlotUsage.isInactiveArchetypeFeat, getInactiveArchetypeFeats):
 * altrimenti il talento e' «inattivo» (resta in `feats`, nessun effetto) e il test fallisce o, peggio, passa per il motivo sbagliato.
 * I test confrontano il helper con i LETTORI di produzione, non con una copia della regola.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter, getInactiveArchetypeFeats } from './characterRecalculator';
import { getActiveFeats, getEffectiveFeats } from './featSlotUsage';
import { withArchetypeFeats } from './__fixtures__/archetypeFeats';
import { chosenFeats } from './__fixtures__/chosenFeats';

const fighter = (level: number, extra: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level, ...extra } as Character);
const featNamed = (name: string) => getFeats().find(f => f.name === name)!;
const rawId = (name: string) => featNamed(name).rawId || featNamed(name).id;

/** La stessa voce scritta a mano, senza il helper: il caso che causava i test rossi */
const byHand = (c: Character, name: string, level = 2): Character => ({ ...c, feats: [...(c.feats ?? []), { featId: rawId(name), level, source: 'class', slotType: 'archetype' }] });

describe('il problema: uno slot archetype senza Archetipo Gratuito è inattivo', () => {
    it('a mano (freeArchetype spento): il talento resta in `feats` ma non è attivo né effettivo, ed è tra gli inattivi', () => {
        const c = byHand(fighter(4), 'Acrobat Dedication');
        expect(c.feats).toHaveLength(1);
        expect(getActiveFeats(c)).toEqual([]);
        expect(getEffectiveFeats(c)).toEqual([]);
        expect(getInactiveArchetypeFeats(c as Character)).toHaveLength(1);
    });
});

describe('withArchetypeFeats: aggiunge i talenti e accende Archetipo Gratuito', () => {
    it('i lettori di produzione vedono il talento: attivo, effettivo, non tra gli inattivi', () => {
        const c = withArchetypeFeats(fighter(4), ['Acrobat Dedication']);
        expect(c.variantRules.freeArchetype).toBe(true);
        expect(getActiveFeats(c).map(f => f.featId)).toEqual([rawId('Acrobat Dedication')]);
        expect(getEffectiveFeats(c)).toHaveLength(1);
        expect(getInactiveArchetypeFeats(c)).toEqual([]);
    });

    it('anche dopo il ricalcolo il talento c\'è, è attivo e il suo effetto arriva alla scheda (Stonebound Dedication: +PF massimi)', () => {
        const base = recalculateCharacter(fighter(4));
        const withFeat = recalculateCharacter(withArchetypeFeats(fighter(4), ['Stonebound Dedication']));
        expect(getEffectiveFeats(withFeat).map(f => f.featId)).toContain(rawId('Stonebound Dedication'));
        expect(withFeat.hitPoints.max).toBeGreaterThan(base.hitPoints.max);
        // lo stesso a mano, senza il helper, non dà nulla (il talento è inattivo): il test non passerebbe per il motivo giusto
        const handMade = recalculateCharacter(byHand(fighter(4), 'Stonebound Dedication'));
        expect(chosenFeats(handMade.feats!)).toHaveLength(1);
        expect(handMade.hitPoints.max).toBe(base.hitPoints.max);
    });

    it('gli altri flag delle varianti e i talenti già presenti restano; Archetipo Gratuito si accende anche con variantRules parziale o assente', () => {
        const existing = [{ featId: 'toughness', level: 1, source: 'general' as const, slotType: 'general' as const }];
        const c = withArchetypeFeats(fighter(4, { feats: existing, variantRules: { dualClass: true, freeArchetypeIgnoreDedicationRestriction: true } as Character['variantRules'] }), ['Acrobat Dedication']);
        expect(c.variantRules).toMatchObject({ freeArchetype: true, dualClass: true, freeArchetypeIgnoreDedicationRestriction: true, ancestryParagon: false });
        expect(c.feats?.[0]).toEqual(existing[0]);
        expect(c.feats).toHaveLength(2);
        const none = withArchetypeFeats({ ...fighter(4), variantRules: undefined } as unknown as Character, ['Acrobat Dedication']);
        expect(none.variantRules).toEqual({ ...createEmptyCharacter().variantRules, freeArchetype: true });
    });

    it('non modifica l\'ingresso, non ricalcola e una seconda chiamata lascia le varianti uguali', () => {
        const input = fighter(4);
        const before = JSON.stringify(input);
        const once = withArchetypeFeats(input, ['Acrobat Dedication']);
        expect(JSON.stringify(input)).toBe(before);
        expect(input.feats ?? []).toEqual([]);
        // senza ricalcolo: nessun campo derivato è stato toccato
        expect(once.skills).toEqual(input.skills);
        const twice = withArchetypeFeats(once, []);
        expect(twice.variantRules).toEqual(once.variantRules);
    });

    it('forma dell\'id e campi della voce: `_id` Foundry di default (come lo salva l\'app), slug a richiesta; livello e scelte passano', () => {
        const dedication = featNamed('Werecreature Dedication');
        const [raw, slug] = [
            withArchetypeFeats(fighter(4), [{ feat: 'Werecreature Dedication' }]).feats![0],
            withArchetypeFeats(fighter(4), [{ feat: 'Werecreature Dedication', idForm: 'slug', level: 2, choices: ['x'], choiceMap: { a: 'b' } }]).feats![0],
        ];
        expect(raw).toMatchObject({ featId: dedication.rawId || dedication.id, level: dedication.level, source: 'class', slotType: 'archetype' });
        expect(slug).toMatchObject({ featId: dedication.id, level: 2, choices: ['x'], choiceMap: { a: 'b' } });
        // nome, slug o _id: lo stesso talento
        expect(withArchetypeFeats(fighter(4), [dedication.id]).feats![0].featId).toBe(dedication.rawId || dedication.id);
        expect(withArchetypeFeats(fighter(4), [dedication.rawId || dedication.id]).feats![0].featId).toBe(dedication.rawId || dedication.id);
    });

    it('un talento concesso da un altro talento (`grantedBy`) segue il suo concedente: attivo con il concedente attivo', () => {
        const c = withArchetypeFeats(fighter(6), ['Werecreature Dedication', { feat: 'Dire Growth', level: 6, grantedBy: rawId('Werecreature Dedication') }]);
        const granted = c.feats!.find(f => f.featId === rawId('Dire Growth'))!;
        expect(granted.grantedBy).toBe(rawId('Werecreature Dedication'));
        expect(getActiveFeats(c)).toHaveLength(2);
    });

    it('`grantedBy` con Archetipo Gratuito SPENTO: il concedente è inattivo, quindi lo è anche il talento concesso (il percorso del concedente)', () => {
        const on = withArchetypeFeats(fighter(6), ['Werecreature Dedication', { feat: 'Dire Growth', level: 6, grantedBy: rawId('Werecreature Dedication') }]);
        const off = { ...on, variantRules: { ...on.variantRules, freeArchetype: false } } as Character;
        expect(off.feats).toHaveLength(2);
        expect(getActiveFeats(off)).toEqual([]);
        expect(getInactiveArchetypeFeats(off)).toHaveLength(2);
        // con la variante accesa tornano attivi entrambi (la causa è la variante, non il talento)
        expect(getActiveFeats(on)).toHaveLength(2);
        // un concedente che non è una voce di talento (Dedizione di un archetipo di classe) non lo rende inattivo nemmeno con la variante spenta
        const orphan = { ...off, feats: [off.feats![1]] } as Character;
        expect(getActiveFeats(orphan)).toHaveLength(1);
    });
});

describe('withArchetypeFeats: fallisce forte invece di far passare un test per il motivo sbagliato', () => {
    it('talento che non esiste: errore con il nome', () => {
        expect(() => withArchetypeFeats(fighter(4), ['Talento Che Non Esiste'])).toThrow(/Talento Che Non Esiste/);
    });

    it('talento a un livello sopra quello della scheda: il ricalcolo lo ignorerebbe (effetto vuoto) → errore con la causa', () => {
        expect(() => withArchetypeFeats(fighter(1), ['Acrobat Dedication'])).toThrow(/livello|level/i);
    });

    it('`allowInactive`: per i test dell\'invariante del builder (talento sopra il livello) restituisce la voce, che il ricalcolo ignora; tornando su si riattiva', () => {
        const low = withArchetypeFeats(fighter(1), ['Acrobat Dedication'], { allowInactive: true });
        expect(low.feats).toHaveLength(1);
        expect(getEffectiveFeats(low)).toEqual([]);
        expect(getEffectiveFeats({ ...low, level: 4 } as Character)).toHaveLength(1);
    });
});
