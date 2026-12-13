import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { ActiveEffect, Character } from '../types';
import { ancestries, classes } from '../data';
import { effectNameIt, getEffectByName, getEffectLibrary, type EffectDef } from '../data/effectLibrary';
import { ALLY_BUFF_CATALOG } from '../data/allyBuffCatalog';
import { recalculateCharacter } from './characterRecalculator';
import { getClassIdByName } from '../data/classMetadata';
import { initialEffectRank } from './effectPickerRank';
import { createActiveEffect, defaultEffectRank, effectItemLevel, MAX_EFFECT_RANK } from './effectInstances';

// Giunzioni d'aura del Cineticista (Aria, Acqua) nella libreria effetti: valgono per chi le riceve, anche per il cineticista stesso o per
// un alleato senza sessione GM. Fuoco e Metallo agiscono sui nemici, Legno e' PF temporanei: restano fuori dalla libreria.

const fighter = classes.find(c => c.name === 'Fighter')!;
const build = (level: number, effects: ActiveEffect[] = []): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: fighter.id, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id, activeEffects: effects,
    } as Character);
const effect = (name: string): EffectDef => {
    const def = getEffectByName(name);
    if (!def) throw new Error(`effect ${name} missing`);
    return def;
};
const on = (def: EffectDef, rank?: number): ActiveEffect => createActiveEffect(def, `inst-${def.id}`, { rank: rank ?? defaultEffectRank(def) });
const fireResistance = (ch: Character) => ch.resistances.find(r => r.type === 'fire' && r.source?.kind === 'effect')?.value;

describe("Aura Junction (Air) nella libreria", () => {
    it('Velocita di terra +10 ft (stato) finche l effetto e attivo', () => {
        const base = build(8);
        const air = build(8, [on(effect('Aura Junction (Air)'))]);
        expect(air.speed.land).toBe(base.speed.land + 10);
    });

    it('il volo sale di 10 ft se il personaggio ha gia una Velocita di volo', () => {
        const withFly = build(8, [on(effect('Potion of Flying (Standard)'))]);
        const both = build(8, [on(effect('Potion of Flying (Standard)')), on(effect('Aura Junction (Air)'))]);
        expect(withFly.speed.fly).toBe(40);
        expect(both.speed.fly).toBe(50);
    });

    it('disattivato non cambia nulla', () => {
        expect(build(8).speed.land).toBe(build(8, []).speed.land);
    });
});

describe("Aura Junction (Water) nella libreria", () => {
    it("a livello 8 del cineticista la resistenza al fuoco e 4 (meta del livello)", () => {
        expect(fireResistance(build(8, [on(effect('Aura Junction (Water)'), 8)]))).toBe(4);
    });

    it("il livello del cineticista puo arrivare a 20 (resistenza 10): oltre il tetto dei gradi degli incantesimi", () => {
        const water = effect('Aura Junction (Water)');
        expect(effectItemLevel(water, { rank: 20 })).toBe(20);
        expect(fireResistance(build(20, [on(water, 20)]))).toBe(10);
        expect(effectItemLevel(water, { rank: 99 })).toBe(20);
        expect(MAX_EFFECT_RANK).toBe(10);
    });

    it("il valore piu basso offerto e il livello 5 (Gate's Threshold, resistenza 2)", () => {
        const water = effect('Aura Junction (Water)');
        expect(defaultEffectRank(water)).toBe(5);
        expect(fireResistance(build(8, [on(water)]))).toBe(2);
        expect(water.rankIsLevel).toBe(true);
    });

    it('il selettore parte dal livello della scheda solo se ha la giunzione d aura dell acqua, altrimenti dal minimo', () => {
        const water = effect('Aura Junction (Water)');
        const kineticist: Character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Kineticist')!, level: 9, kineticistGateMode: 'single',
            kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['water_gate_aura_junction'] } },
        } as Character;
        expect(initialEffectRank(water, kineticist)).toBe(9);
        expect(initialEffectRank(water, build(3))).toBe(5);
    });
});

describe('ricerca e nomi', () => {
    it('i due effetti stanno nella libreria con il nome italiano gia usato per le offerte agli alleati', () => {
        const names = getEffectLibrary().map(e => e.name);
        expect(names).toContain('Aura Junction (Air)');
        expect(names).toContain('Aura Junction (Water)');
        expect(effectNameIt(effect('Aura Junction (Air)'))).toBe("Giunzione dell'aria (aura)");
        expect(effectNameIt(effect('Aura Junction (Water)'))).toBe("Giunzione dell'acqua (aura)");
    });

    it('Fuoco, Metallo e Legno non entrano nella libreria (agiscono sui nemici o sono PF temporanei)', () => {
        const names = getEffectLibrary().map(e => e.name);
        for (const el of ['Fire', 'Metal', 'Wood', 'Earth']) expect(names).not.toContain(`Aura Junction (${el})`);
    });

    it("l'offerta agli alleati (catalogo, id con prefisso rules) e la voce di libreria sono effetti distinti, mai due voci uguali nello stesso elenco", () => {
        const air = effect('Aura Junction (Air)');
        const offer = ALLY_BUFF_CATALOG.find(e => e.key === 'aura:kineticist:air-aura-junction')!;
        expect(offer).toBeDefined();
        expect(air.id.startsWith('ally-rules:')).toBe(false);
        // la libreria resta una sola voce per nome
        expect(getEffectLibrary().filter(e => e.name === 'Aura Junction (Air)')).toHaveLength(1);
    });
});
