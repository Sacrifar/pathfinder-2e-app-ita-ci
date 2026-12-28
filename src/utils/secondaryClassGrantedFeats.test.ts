/**
 * Dual Class: i talenti che la specializzazione (e la dottrina) della SECONDA classe concede, ricavati a ogni ricalcolo
 * dall'id salvato (secondaryClassGrantedFeats.ts).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getActiveFeats, occupiesFeatSlot } from './featSlotUsage';
import { calculateMaxFocusPoints } from './focusCalculator';
import { getDomainSpells } from './clericDomainSystem';
import { secondaryClassView } from './secondaryClassView';

function dual(first: string, second: string, level: number, extra: Partial<Character> = {}): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter(initializeSpellcastingForClass({
        ...c, id: `pg-${first}-${second}`, level, classId: getClassIdByName(first)!, secondaryClassId: getClassIdByName(second)!,
        variantRules: { ...c.variantRules, dualClass: true }, ...extra,
    }));
}
const secondGrants = (c: Character) => (c.feats ?? []).filter(f => f.grantedBy?.startsWith('second-class:'));
const firstEntries = (c: Character) => (c.feats ?? []).filter(f => !f.grantedBy?.startsWith('second-class:'));
const toggleDual = (c: Character, on: boolean) => recalculateCharacter({ ...c, variantRules: { ...c.variantRules, dualClass: on } });
const settled = (c: Character) => {
    expect(recalculateCharacter(c)).toEqual(c);
    const saved = JSON.parse(JSON.stringify(c));
    expect(migrateCharacter(JSON.parse(JSON.stringify(saved))).feats).toEqual(saved.feats);
};

describe('Dual Class: talenti concessi dalla specializzazione della seconda classe', () => {
    // Lingering Composition insegna un incantesimo di focalizzazione: la Riserva ne conta uno in più (Player Core p. 298)
    it('Guerriero + Bardo maestro: Lingering Composition, senza slot, la Riserva sale di un punto solo', () => {
        const base = dual('Fighter', 'Bard', 3);
        const c = recalculateCharacter({ ...base, secondaryClassSpecializationId: 'muse_maestro' });
        expect(secondGrants(c)).toEqual([
            { featId: 'lingering-composition', level: 1, source: 'class', slotType: 'class', grantedBy: 'second-class:specialization:muse_maestro' },
        ]);
        expect(secondGrants(c).every(f => !occupiesFeatSlot(f))).toBe(true);
        expect([calculateMaxFocusPoints(base), calculateMaxFocusPoints(c)]).toEqual([1, 2]);
        expect(firstEntries(c)).toEqual(firstEntries(base));
        settled(c);

        // cambio di musa: la concessione vecchia se ne va, arriva la nuova
        const enigma = recalculateCharacter({ ...c, secondaryClassSpecializationId: 'muse_enigma' });
        expect(secondGrants(enigma).map(f => f.featId)).toEqual(['bardic-lore']);
        // cambio di seconda classe: nessuna concessione del Bardo resta
        const druid = recalculateCharacter({ ...c, secondaryClassId: getClassIdByName('Druid'), secondaryClassSpecializationId: undefined });
        expect(secondGrants(druid)).toEqual([]);
    });

    it('Guerriero + Investigatore forense: due talenti, una specializzazione, nessuno slot', () => {
        const c = dual('Fighter', 'Investigator', 2, { secondaryClassSpecializationId: 'method_forensic' });
        expect(secondGrants(c).map(f => f.featId).sort()).toEqual(['battle-medicine', 'forensic-acumen']);
        expect(secondGrants(c).every(f => f.grantedBy === 'second-class:specialization:method_forensic' && !occupiesFeatSlot(f))).toBe(true);
        settled(c);
    });

    it('Guerriero + Chierico di clausura: Domain Initiate con il dominio scelto; Classe Doppia spenta e riaccesa lo conserva', () => {
        const c0 = dual('Fighter', 'Cleric', 3, { secondaryClassSpecializationId: 'doctrine_cloistered' });
        const di = secondGrants(c0);
        expect(di).toEqual([{ featId: 'domain-initiate', level: 1, source: 'bonus', slotType: 'class', grantedBy: 'second-class:doctrine:cloistered' }]);
        expect(calculateMaxFocusPoints(c0)).toBe(0); // dominio non ancora scelto: nessun incantesimo di focalizzazione

        // il dominio si sceglie sulla voce, come per la prima classe (scelte del talento nel piano)
        const feats: CharacterFeat[] = (c0.feats ?? []).map(f => (f === di[0] ? { ...f, choices: ['fire'] } : f));
        const c = recalculateCharacter({ ...c0, feats });
        expect(getDomainSpells(secondaryClassView(c)!).map(d => d.domainId)).toEqual(['fire']);
        expect(c.spellcasting?.focusPool?.max).toBe(1);
        expect(c.spellcasting?.focusSpells?.length).toBe(1);
        settled(c);

        const off = toggleDual(c, false);
        expect(secondGrants(off)).toEqual(secondGrants(c)); // la voce resta, con il dominio
        expect(getActiveFeats(off).some(f => f.grantedBy?.startsWith('second-class:'))).toBe(false); // ma non vale
        expect(off.spellcasting?.focusPool?.max ?? 0).toBe(0);
        const on = toggleDual(off, true);
        expect(secondGrants(on)).toEqual(secondGrants(c));
        expect(on.spellcasting?.focusPool?.max).toBe(1);

        // dottrina del sacerdote guerriero: Domain Initiate se ne va, arriva Shield Block (se il Guerriero non l'ha già)
        const warpriest = recalculateCharacter({ ...c, secondaryClassSpecializationId: 'doctrine_warpriest' });
        expect(secondGrants(warpriest).some(f => f.featId === 'domain-initiate')).toBe(false);
        const fighterHasShieldBlock = firstEntries(warpriest).some(f => f.featId === 'shield-block' && (f.level ?? 1) <= 1);
        expect(secondGrants(warpriest).some(f => f.featId === 'shield-block')).toBe(!fighterHasShieldBlock);
        settled(warpriest);
    });

    it('Ranger + Chierico sacerdote guerriero: le voci della prima classe restano quelle del Ranger da solo', () => {
        const ranger = dual('Ranger', 'Cleric', 5);
        const alone = toggleDual(ranger, false);
        const c = recalculateCharacter({ ...ranger, secondaryClassSpecializationId: 'doctrine_warpriest' });
        expect(firstEntries(c)).toEqual(firstEntries(alone));
        expect(secondGrants(c).some(f => f.featId === 'shield-block')).toBe(true);
        settled(c);
    });

    it('livello giù e su: le concessioni restano nella lista (invariante del builder)', () => {
        const c = dual('Fighter', 'Bard', 5, { secondaryClassSpecializationId: 'muse_maestro' });
        expect(secondGrants(c)).toHaveLength(1);
        const low = recalculateCharacter({ ...c, level: 1 });
        expect(secondGrants(low)).toEqual(secondGrants(c));
        expect(secondGrants(recalculateCharacter({ ...low, level: 5 }))).toEqual(secondGrants(c));
    });
});
