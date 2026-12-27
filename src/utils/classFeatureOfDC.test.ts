/**
 * Dual Class (Gamemastery Guide p. 192): i privilegi della seconda classe usano la CD di classe della seconda classe (la sua
 * caratteristica chiave e il suo grado), anche quando il sistema e' letto dal personaggio intero (classFeatureOf.ts).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getHeritages, getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getRangerClassDC } from './rangerFeatEffects';
import { getDragonetBreath } from './dragonetBreath';

const RANK = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const mod = (score: number) => Math.floor((score - 10) / 2);

/** Personaggio a due classi ricalcolato, poi Forza 18 e Destrezza 14: la CD del Guerriero (Forza) e quella della seconda classe differiscono */
function dual(first: string, second: string, level: number, extra: Partial<Character> = {}, on = true): Character {
    const c = createEmptyCharacter();
    const built = recalculateCharacter(initializeSpellcastingForClass({
        ...c, id: `dc-${first}-${second}`, level, classId: getClassIdByName(first)!,
        secondaryClassId: getClassIdByName(second)!,
        abilityBoosts: { ...c.abilityBoosts, class: 'str' },
        variantRules: { ...c.variantRules, dualClass: on },
        ...extra,
    } as Character));
    return { ...built, abilityScores: { ...built.abilityScores, str: 18, dex: 14 } };
}

/** CD attesa della seconda classe: la sua voce `dedicated` (caratteristica e grado), al livello del personaggio */
function secondDC(c: Character, className: string): number {
    const entry = c.classDCs!.find(d => d.dedicated && d.classType === className)!;
    return 10 + mod(c.abilityScores[entry.ability]) + c.level + RANK.indexOf(entry.proficiency) * 2;
}

describe('sistemi che leggono la CD di classe della seconda classe', () => {
    it('Guerriero + Ladro livello 12: Debilitazione Critica sul Colpo con la CD del Ladro (Destrezza), non quella del Guerriero; spenta non c\'e\'', () => {
        const critical = getFeats().find(f => f.name === 'Critical Debilitation')!;
        const extra = {
            secondaryClassSpecializationId: 'racket_thief', rogueDebilitations: ['critical'],
            feats: [{ featId: critical.rawId || critical.id, level: 12, source: 'class' as const }],
        };
        const c = dual('Fighter', 'Rogue', 12, extra);
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        const isCritical = (id: string) => id.endsWith('|rogue:debilitating-strike:critical');
        const mods = getWeaponOptionalModifiers(c, longsword, undefined, undefined, 'w1').filter(m => isCritical(m.id));
        expect(mods).toHaveLength(1);
        const expected = secondDC(c, 'Rogue');
        expect(c.classDCs!.find(d => d.classType === 'Rogue')?.ability).toBe('dex');
        // dal fix F-8 il nome è in inglese («DC n»), la riga in italiano è `sourceIt` («CD n»)
        expect(mods[0].name).toContain(`Critical Debilitation – Fortitude DC ${expected},`);
        expect(mods[0].sourceIt).toContain(`Debilitazione Critica – Tempra CD ${expected},`);
        // la CD del Guerriero usa la Forza (18): sarebbe piu' alta di 2, mai quella
        expect(c.classKeyAbility).toBe('str');
        const off = dual('Fighter', 'Rogue', 12, extra, false);
        expect(getWeaponOptionalModifiers(off, longsword, undefined, undefined, 'w1').some(m => isCritical(m.id))).toBe(false);
    });

    it('Guerriero + Ladro livello 12: Attacco Furtivo 3d6 sullo stocco, come per il Ladro; spenta non c\'e\'', () => {
        const rapier = getWeapons().find(w => w.name === 'Rapier')!;
        const sneak = (c: Character) => getWeaponOptionalModifiers(c, rapier, undefined, undefined, 'w1').filter(m => m.id.endsWith('|rogue:sneak-attack:damage'));
        const mods = sneak(dual('Fighter', 'Rogue', 12, { secondaryClassSpecializationId: 'racket_thief' }));
        expect(mods).toHaveLength(1);
        expect(mods[0].dice).toBe('3d6');
        expect(sneak(dual('Fighter', 'Rogue', 12, { secondaryClassSpecializationId: 'racket_thief' }, false))).toHaveLength(0);
    });

    it('Mago + Guerriero livello 9: Dazing Blow sul Colpo con la CD del Guerriero, non quella del Mago (Intelligenza)', () => {
        const dazing = getFeats().find(f => f.name === 'Dazing Blow')!;
        const c = dual('Wizard', 'Fighter', 9, {
            abilityBoosts: { ...createEmptyCharacter().abilityBoosts, class: 'int' },
            feats: [{ featId: dazing.rawId || dazing.id, level: 8, source: 'class' as const }],
        });
        expect(c.classKeyAbility).toBe('int');
        // le due CD differiscono (Intelligenza del Mago contro la caratteristica del Guerriero): il test le distingue
        expect(secondDC(c, 'Fighter')).not.toBe(10 + mod(c.abilityScores.int) + 9 + RANK.indexOf(c.classDCProficiency!) * 2);
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        const mods = getWeaponOptionalModifiers(c, longsword, undefined, undefined, 'w1').filter(m => /Dazing Blow/.test(m.name));
        expect(mods.length).toBeGreaterThan(0);
        expect(mods.map(m => `${m.name} ${m.degreeNote ?? ''}`).join(' ')).toContain(`DC ${secondDC(c, 'Fighter')}`);
    });

    it('Guerriero + Ranger livello 9: la CD del Ranger (Trappole Potenti, finestra del Ranger) e\' esperta (Ranger Expertise), quella del Guerriero ancora addestrata', () => {
        const c = dual('Fighter', 'Ranger', 9);
        expect(c.classDCProficiency).toBe('trained');
        expect(c.classDCs!.find(d => d.dedicated && d.classType === 'Ranger')?.proficiency).toBe('expert');
        expect(getRangerClassDC(c)).toBe(secondDC(c, 'Ranger'));
    });

    it('Soffio del Draghetto: «your class DC or spell DC, whichever is higher» guarda le CD di tutte e due le classi', () => {
        const dragonet = getFeats().find(f => f.name === 'Dragonet Breath')!;
        const heritageId = getHeritages().find(h => h.name === 'Homing Drake')!.id;
        const extra = { heritageId, feats: [{ featId: dragonet.rawId || dragonet.id, level: 1, source: 'ancestry' as const, slotType: 'ancestry' as const }] };
        // Mago (Intelligenza 10) + Guerriero (Forza 18): la CD piu' alta e' quella del Guerriero, seconda classe
        const c = dual('Wizard', 'Fighter', 5, extra);
        expect(getDragonetBreath(c)?.dc).toBe(secondDC(c, 'Fighter'));
        // spenta la variante resta la CD del Mago
        const off = dual('Wizard', 'Fighter', 5, extra, false);
        expect(getDragonetBreath(off)!.dc).toBeLessThan(secondDC(c, 'Fighter'));
    });
});
