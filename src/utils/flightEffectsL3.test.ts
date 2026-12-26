import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { ActiveEffect, Character } from '../types';
import { ancestries, classes } from '../data';
import { effectNameIt, getEffectByName, type EffectDef } from '../data/effectLibrary';
import { getFeats } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter } from './characterRecalculator';
import { recalculateSpeed } from './recalcMovementSenses';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';
import { getSuggestedEffects } from './effectSuggestions';

// Lotto 3 «volo»: effetti di volo dei talenti (Wings of Air, Divine Wings, Energize Wings, Race the Skies, Blizzard Evasion,
// Kishin Rage, Ascend, Juvenile Flight) nella libreria effetti. Il personaggio ha terra 25 (Umano).

const fighter = classes.find(c => c.name === 'Fighter')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const featEntry = (name: string, level: number) => {
    const feat = getFeats().find(f => f.name === name);
    if (!feat) throw new Error(`feat ${name} missing`);
    return { featId: feat.rawId ?? feat.id, level, source: 'class', intBonusSkills: {} } as unknown as Character['feats'][number];
};
const build = (level: number, effects: ActiveEffect[] = [], feats: Array<[string, number]> = []): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: fighter.id, ancestryId: human, level,
        feats: feats.map(([n, l]) => featEntry(n, l)), activeEffects: effects,
    } as Character);
const effect = (name: string): EffectDef => {
    const def = getEffectByName(name);
    if (!def) throw new Error(`effect ${name} missing`);
    return def;
};
const on = (name: string) => {
    const def = effect(name);
    return createActiveEffect(def, `inst-${def.id}`, { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) });
};
const fly = (c: Character) => c.speed.fly;

describe('Lotto 3 volo: effetti di volo in libreria', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('senza l\'effetto il personaggio non vola e la terra è 25', () => {
        const c = build(14);
        expect(c.speed.land).toBe(25);
        expect(fly(c)).toBeUndefined();
    });

    it.each([
        ['Wings of Air', 9, 25], ['Divine Wings', 9, 25], ['Energize Wings', 5, 30],
    ])('%s: il talento propone l\'effetto, attivato dà fly %i → %i, nome italiano presente', (name, level, expected) => {
        const c = build(level, [], [[name, level]]);
        expect(getSuggestedEffects(c).map(s => s.def.name)).toContain(effect(name).name);
        expect(fly(build(level, [on(name)], [[name, level]]))).toBe(expected);
        expect(effectNameIt(effect(name))).toBeTruthy();
        expect(effectNameIt(effect(name))).not.toBe(name);
    });

    it('Race the Skies: volo = max(20, terra); Blizzard Evasion: 40; Kishin Rage: terra', () => {
        expect(fly(build(10, [on('Race the Skies')]))).toBe(25);
        expect(fly(build(10, [on('Blizzard Evasion')]))).toBe(40);
        expect(fly(build(10, [on('Kishin Rage')]))).toBe(25);
        for (const n of ['Race the Skies', 'Blizzard Evasion', 'Kishin Rage']) expect(effectNameIt(effect(n)), n).toBeTruthy();
    });

    it.each([['Kishin Rage', 17], ['Ascend', 14]])('%s: il talento (livello %i) propone l\'effetto', (name, level) => {
        expect(getSuggestedEffects(build(level, [], [[name, level]])).map(s => s.def.name)).toContain(effect(name).name);
    });

    // SF-L8 punto 1: Volo Incerto 7,5 m (25 ft) contro Volo Giovanile 10,5 m (35 ft). Remaster (Infernal Inheritance, talento di 5° livello):
    // «The fly Speed you gain from Fledgling Flight increases to 25 feet» = 7,5 m; l'effetto 35 ft e' la versione PRE-remaster (Ancestry Guide, 9° livello:
    // volo = terra, +10 di stato con Fledgling Flight) e non va proposto dal talento Remaster. Resta attivabile a mano, con la nota.
    it('Juvenile Flight: il talento Remaster (livello 5) NON propone l\'effetto pre-remaster (35 ft); l\'effetto resta in libreria con la nota', () => {
        const c = build(9, [], [['Fledgling Flight', 1], ['Juvenile Flight', 5]]);
        expect(getSuggestedEffects(c).map(s => s.def.name)).not.toContain(effect('Juvenile Flight').name);
        expect(effect('Juvenile Flight').noteKeys).toEqual(['effects.note.juvenileFlightLegacy']);
        expect(effect('Juvenile Flight').description).toContain('Pre-remaster');
        // Senza l'effetto attivo nessuna Velocita' di volo persistente: Volo Incerto e' un movimento una volta per round
        expect(fly(c)).toBeUndefined();
    });

    it('Race the Skies e Blizzard Evasion sono azioni, non talenti: restano in libreria (ricerca a mano), mai suggeriti per fonte', () => {
        const c = build(10);
        const names = getSuggestedEffects(c).map(s => s.def.name);
        expect(names).not.toContain(effect('Race the Skies').name);
        expect(names).not.toContain(effect('Blizzard Evasion').name);
    });

    it('Race the Skies con terra 20 (Nano) → 20; con terra 30 (Elfo) → 30: il pavimento è 20, il resto segue la terra', () => {
        const flyFor = (ancestryName: string): number | undefined => {
            const id = ancestries.find(a => a.name === ancestryName)!.id;
            return recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, ancestryId: id, level: 10, activeEffects: [on('Race the Skies')] } as Character).speed.fly;
        };
        expect(flyFor('Dwarf')).toBe(20);
        expect(flyFor('Elf')).toBe(30);
    });

    it('Ascend: volo = 2 × terra (50); Juvenile Flight: terra, +10 di stato con Fledgling Flight', () => {
        expect(fly(build(14, [on('Ascend')]))).toBe(50);
        expect(effectNameIt(effect('Ascend'))).toBeTruthy();
        expect(fly(build(9, [on('Juvenile Flight')]))).toBe(25);
        expect(fly(build(9, [on('Juvenile Flight')], [['Fledgling Flight', 1]]))).toBe(35);
        expect(effectNameIt(effect('Juvenile Flight'))).toBeTruthy();
    });
});

// Modello ibrido (recalcMovementSenses.ts): v = formula sulla terra FINALE; se la formula segue la terra
// (formula(finale) !== formula(0)) il bonus e stack(propri ∪ terra) - stack(terra), altrimenti stack(propri).
describe('volo/nuoto derivati dalla terra: formula sulla terra finale', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    // bonus di stato a TUTTE le Velocita (la fonte oracleCurse: lo estende a ogni tipo) o solo alla terra
    const statusBuff = (bonus: number, all: boolean) => ({
        id: 'b', name: 'Stato', bonus, type: 'status' as const, selector: 'speed' as const, ...(all ? { source: 'oracleCurse:test' } : {}),
    });
    const buildWith = (level: number, effects: ActiveEffect[], buff?: ReturnType<typeof statusBuff>, ancestryName = 'Human'): Character => {
        const id = ancestries.find(a => a.name === ancestryName)!.id;
        const base = recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, ancestryId: id, level, activeEffects: effects } as Character);
        // the buff goes in after the full recalculation (it would be rebuilt from the class there): only the Speed step runs again
        return buff ? recalculateSpeed({ ...base, buffs: [buff] }) : base;
    };

    it('Ascend (2 × terra) con terra 25 + 10 di stato solo-terra: terra 35, volo 70', () => {
        const c = buildWith(14, [on('Ascend')], statusBuff(10, false));
        expect(c.speed.land).toBe(35);
        expect(fly(c)).toBe(70);
    });
    it('Adapt Self (Swim) con terra 25 + 10 di stato solo-terra: nuoto 15', () => {
        const c = buildWith(5, [on('Adapt Self (Swim)')], statusBuff(10, false));
        expect(c.speed.land).toBe(35);
        expect(c.speed.swim).toBe(15);
    });
    it('volo fisso 30 contro volo = terra, terra 25 + 10 di stato a tutte: vince il fisso (40), non 35', () => {
        const c = buildWith(17, [on('Energize Wings'), on('Kishin Rage')], statusBuff(10, true));
        expect(c.speed.land).toBe(35);
        expect(fly(c)).toBe(40);
    });
    it('Nano (terra 20) + 5 di stato a tutte + Cyclonic Ascent (max(30, terra)): 35', () => {
        const c = buildWith(8, [on('Cyclonic Ascent')], statusBuff(5, true), 'Dwarf');
        expect(c.speed.land).toBe(25);
        expect(fly(c)).toBe(35);
    });
});
