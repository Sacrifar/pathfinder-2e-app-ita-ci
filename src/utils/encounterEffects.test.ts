/**
 * Library effects whose duration is the encounter (and the stances' effects on allies, which have no duration in the data) end when the
 * encounter does, with their temporary HP. Received ones follow the ally; the others stay.
 */
import { describe, expect, it } from 'vitest';
import { ancestries, classes } from '../data';
import { ALLY_BUFF_CATALOG } from '../data/allyBuffCatalog';
import { getEffectById, getEffectByName, type EffectDef } from '../data/effectLibrary';
import { createEmptyCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { activateLibraryEffect } from './compositionDuration';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';
import { claimTempHp } from './tempHpFromEffect';
import { applyCombatResetEffects, applyEncounterEndEffects, applyTurnStartEffects } from './turnEffects';

const hero = (): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'pg', level: 8,
    classId: classes.find(c => c.name === 'Fighter')!.id, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
} as Character);
const on = (def: EffectDef, character: Character = hero()): Character =>
    recalculateCharacter(activateLibraryEffect(character, createActiveEffect(def, `card-${def.id}`, { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) })));
const cards = (c: Character) => (c.activeEffects ?? []).length;

describe('fine dello scontro: gli effetti «encounter» della libreria', () => {
    // The four of the library with that duration, then the stances' effects on allies
    it.each(['Inspiring Marshal Stance', 'Steam Knight', 'Masquerade of Seasons Stance', 'Curse Maelstrom State', 'Sea Glass Guardians',
        'Shattershields', 'Ghosts in the Storm', 'Kindle Inner Flames', 'Orchard\'s Endurance', 'Thermal Nimbus', 'Devrin\'s Cunning Stance',
        'Push Back the Dead!'])('%s: finisce con lo scontro, non al turno', name => {
        const def = getEffectByName(name)!;
        const lit = on(def);
        expect(cards(lit)).toBe(1);
        expect(cards(applyTurnStartEffects(lit))).toBe(1);
        for (const after of [applyCombatResetEffects(lit), applyEncounterEndEffects(lit)]) expect(cards(after), def.duration).toBe(0);
    });

    it('le offerte agli alleati delle posizioni sono ritirate con lo scontro, le altre restano', () => {
        const offers = ALLY_BUFF_CATALOG.flatMap(entry => (entry.source.type === 'library'
            ? [{ key: entry.key, name: getEffectById(entry.source.effectId)!.name }] : []));
        const stances = ['Shattershields', 'Kindle Inner Flames', 'Ghosts in the Storm', 'Sea Glass Guardians', 'Orchard\'s Endurance', 'Thermal Nimbus']
            .map(name => ({ key: offers.find(o => o.name === name)!.key }));
        const offering = { ...hero(), manualAllyOffers: [...stances, { key: 'spell:protection', rounds: 10 }] };
        for (const after of [applyCombatResetEffects(offering), applyEncounterEndEffects(offering)]) {
            expect(after.manualAllyOffers?.map(o => o.key)).toEqual(['spell:protection']);
        }
    });

    it('con la carta se ne vanno anche i suoi PF temporanei', () => {
        const lit = on(getEffectByName('Steam Knight')!);
        const withHp = claimTempHp({ ...lit, hitPoints: { ...lit.hitPoints, temporary: 9 } }, lit.activeEffects![0]);
        expect(applyCombatResetEffects(withHp).hitPoints.temporary).toBe(0);
    });

    it('restano gli effetti che non dipendono dallo scontro, e quelli ricevuti da un alleato', () => {
        const stays = on(getEffectByName('Throne Card')!, on(getEffectByName('Bless')!, on(getEffectByName('Scout')!)));
        expect(cards(stays)).toBe(3);
        expect(cards(applyCombatResetEffects(stays))).toBe(3);
        const lit = on(getEffectByName('Steam Knight')!);
        const received = { ...lit, activeEffects: lit.activeEffects!.map(e => ({ ...e, fromAlly: { name: 'Ally', key: 'k' } })) } as unknown as Character;
        expect(cards(applyCombatResetEffects(received))).toBe(1);
    });
});
