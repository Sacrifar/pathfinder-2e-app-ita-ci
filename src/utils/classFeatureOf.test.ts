/**
 * Dual Class (Gamemastery Guide p. 192): «add everything from each class [...] class features». Un solo modo di leggere un privilegio
 * per l'una o l'altra classe (classFeatureOf.ts): il sistema della classe gira sul personaggio come lo vede quella classe.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { classViewOf, classViews, hasClassFeatureOf } from './classFeatureOf';
import { secondaryClassModalView, applySecondaryClassModalUpdate } from './secondaryClassView';
import { calculateClassDC } from './classProficiency';

/** Guerriero (spinta di classe su Forza) + Ladro ladro: chiavi diverse (Forza / Destrezza), gradi diversi al livello 11 */
function fighterRogue(level: number, on = true): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter(initializeSpellcastingForClass({
        ...c, id: 'fighter-rogue', level,
        classId: getClassIdByName('Fighter')!,
        secondaryClassId: getClassIdByName('Rogue')!, secondaryClassSpecializationId: 'racket_thief',
        abilityBoosts: { ...c.abilityBoosts, class: 'str', free: ['dex', 'con', 'wis', 'int'] },
        variantRules: { ...c.variantRules, dualClass: on },
    }));
}

describe('classFeatureOf: il privilegio di una classe, prima o seconda', () => {
    it('Guerriero + Ladro: il Guerriero vede il personaggio, il Ladro la vista della seconda classe; il Mago nessuno', () => {
        const c = fighterRogue(5);
        expect(classViewOf(c, 'Fighter')).toBe(c);
        const rogue = classViewOf(c, 'Rogue');
        expect(rogue?.classId).toBe(getClassIdByName('Rogue'));
        expect(rogue?.classSpecializationId).toBe('racket_thief');
        expect(classViewOf(c, 'Wizard')).toBeUndefined();
        expect(hasClassFeatureOf(c, 'Rogue')).toBe(true);
        expect(classViews(c)).toHaveLength(2);
    });

    it('variante spenta: solo la prima classe', () => {
        const c = fighterRogue(5, false);
        expect(classViewOf(c, 'Rogue')).toBeUndefined();
        expect(hasClassFeatureOf(c, 'Fighter')).toBe(true);
        expect(classViews(c)).toEqual([c]);
    });

    it('mai la vista della vista: dentro la finestra della seconda classe risponde solo la sua classe', () => {
        const view = secondaryClassModalView(fighterRogue(5))!;
        // nella vista la «seconda» classe e' il Guerriero: senza la guardia i privilegi si conterebbero due volte
        expect(classViews(view)).toEqual([view]);
        expect(classViewOf(view, 'Rogue')).toBe(view);
        expect(classViewOf(view, 'Fighter')).toBeUndefined();
    });
});

describe('la vista della seconda classe porta la sua CD di classe', () => {
    it('Guerriero + Ladro livello 11: nella vista la CD usa la Destrezza e il grado del Ladro, non la Forza del Guerriero', () => {
        const c = fighterRogue(11);
        const entry = c.classDCs?.find(d => d.dedicated && d.classType === 'Rogue');
        expect(entry?.ability).toBe('dex');
        expect(c.classKeyAbility).toBe('str');
        const view = classViewOf(c, 'Rogue')!;
        expect(view.classKeyAbility).toBe(entry!.ability);
        expect(view.classDCProficiency).toBe(entry!.proficiency);
        const dc = calculateClassDC(view, ['dex'])!;
        expect(dc.keyAbility).toBe('dex');
        expect(dc.rank).toBe(entry!.proficiency);
        expect(dc.value).toBe(10 + Math.floor((c.abilityScores.dex - 10) / 2) + 11 + ['untrained', 'trained', 'expert', 'master', 'legendary'].indexOf(entry!.proficiency) * 2);
    });

    it('senza la voce della classe giusta (seconda classe appena cambiata) la vista non prende la CD di un\'altra classe', () => {
        const c = fighterRogue(11);
        const stale: Character = { ...c, classDCs: (c.classDCs ?? []).map(d => d.dedicated ? { ...d, classType: 'Wizard' } : d) };
        const view = classViewOf(stale, 'Rogue')!;
        expect(view.classKeyAbility).toBeUndefined();
        expect(view.classDCProficiency).toBeUndefined();
        // la CD si ricava dalla progressione del Ladro
        expect(calculateClassDC(view, ['dex'])?.keyAbility).toBe('dex');
    });

    it('la scrittura dalla finestra della seconda classe lascia al personaggio la CD della prima classe', () => {
        const c = fighterRogue(11);
        const back = applySecondaryClassModalUpdate(c, { ...secondaryClassModalView(c)!, rogueDebilitations: ['off-guard'] });
        expect(back.rogueDebilitations).toEqual(['off-guard']);
        expect(back.classKeyAbility).toBe(c.classKeyAbility);
        expect(back.classDCProficiency).toBe(c.classDCProficiency);
    });
});
