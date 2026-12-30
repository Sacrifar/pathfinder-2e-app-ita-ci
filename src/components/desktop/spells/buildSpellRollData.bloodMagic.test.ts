import { expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../../../types';
import { getClassIdByName } from '../../../data/classMetadata';
import { getSpellByStoredId } from '../../../utils/spellSlug';
import { SORCERER_BLOODLINE_SLUGS } from '../../../utils/sorcererBloodline';
import { processClassSpellExtras } from '../../../utils/classSpellExtras';
import { calculateSpellSlots } from '../../../data/spellSlotProgression';
import { buildSpellRollData, type SpellRollContext } from './buildSpellRollData';

function sorcerer(line: string) {
    const classId = getClassIdByName('Sorcerer')!;
    return processClassSpellExtras({
        ...createEmptyCharacter(), level: 5, classId, classSpecializationId: 'bloodline_' + line,
        sorcererExemplar: 'fire',
        spellcasting: { knownSpells: [], focusSpells: [], spellcastingType: 'spontaneous', tradition: 'primal',
            spellSlots: calculateSpellSlots(classId, 5), keyAbility: 'cha', proficiency: 'trained' },
    } as Character);
}

function ticks(character: Character, slug: string, castSource: SpellRollContext['castSource'] = 'slot') {
    const spell = getSpellByStoredId(slug)!;
    const { spellData } = buildSpellRollData({
        character, spell, castSource, variantActions: {}, focusSpellIdSet: new Set(character.spellcasting!.focusSpells),
        mainStats: { keyAbility: 'cha', keyMod: 4, spellAttack: 11, spellDC: 21 },
        language: 'it', t: k => k, getName: s => s.name, spellRequiresAttackRoll: () => false, bloodragerCastDrained: () => undefined,
    });
    return spellData.optionalModifiers?.filter(m => m.id.startsWith('class:blood-magic-damage:') || m.id === 'class:elemental-fury').map(m => m.bonus);
}

it('Magia del sangue esclude i trucchetti di entrambe le vie', () => {
    expect.soft(ticks(sorcerer('diabolic'), 'ignition')).toEqual([]);
    expect.soft(ticks(sorcerer('elemental'), 'electric-arc')).toEqual([]);
    for (const line of SORCERER_BLOODLINE_SLUGS) {
        expect(ticks(sorcerer(line), 'ignition'), line).toEqual([]);
    }
});

it('una sola spunta al rango del dono da slot o della magia di linea da focus', () => {
    const c = sorcerer('elemental');
    expect.soft(ticks(c, 'fireball')).toEqual([3]);
    expect.soft(ticks(c, 'elemental-toss')).toEqual([3]);
    expect.soft(ticks(c, 'fireball', 'other')).toEqual([]);
    expect.soft(ticks(c, 'lightning-bolt')).toEqual([]);
    expect.soft(ticks(c, 'fire-ray')).toEqual([]);
});
