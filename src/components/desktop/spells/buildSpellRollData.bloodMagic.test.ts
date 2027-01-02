import { expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../../../types';
import { getClassIdByName } from '../../../data/classMetadata';
import { getSpellByStoredId } from '../../../utils/spellSlug';
import { SORCERER_BLOODLINE_SLUGS } from '../../../utils/sorcererBloodline';
import { processClassSpellExtras } from '../../../utils/classSpellExtras';
import { applyAncestralMage } from '../../../utils/sorcererEvolutions';
import { calculateSpellSlots } from '../../../data/spellSlotProgression';
import { getInnateSpellsFromSource } from '../../../data/innateSpellSources';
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

function ticks(character: Character, slug: string, castSource: SpellRollContext['castSource'] = 'slot', innateEntry?: SpellRollContext['innateEntry']) {
    const spell = getSpellByStoredId(slug)!;
    const { spellData } = buildSpellRollData({
        character, spell, castSource, innateEntry, variantActions: {}, focusSpellIdSet: new Set(character.spellcasting!.focusSpells),
        mainStats: { keyAbility: 'cha', keyMod: 4, spellAttack: 11, spellDC: 21 },
        language: 'it', t: k => k, getName: s => s.name, spellRequiresAttackRoll: () => false, bloodragerCastDrained: () => undefined,
    });
    return spellData.optionalModifiers?.filter(m => m.id.startsWith('class:blood-magic-damage:') || m.id === 'class:elemental-fury').map(m => m.bonus);
}

it.each([
    ['aesir', 'barbed-spear'], ['elemental', 'elemental-toss'],
    ['phoenix', 'rejuvenating-flames'], ['psychopomp', 'sepulchral-mask'],
])('%s: Magia del Sangue segue il grado automatico di %s', (line, slug) => {
    const c = sorcerer(line);
    expect(getSpellByStoredId(slug)!.rank).toBe(1);
    expect.soft(ticks({ ...c, level: 20 }, slug)).toEqual([10]);
    expect.soft(ticks({ ...c, level: 9 }, slug)).toEqual([5]);
});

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

it('Ancestral Blood Magic segue la singola riga innata di retaggio o talento di ascendenza', () => {
    const sea = getInnateSpellsFromSource('ZhXlvowfVIAr8E2x', 'feat').find(s => s.spellId === getSpellByStoredId('hydraulic-push')!.id)!;
    expect(sea.sourceKey).toBe('ZhXlvowfVIAr8E2x');
    const c = { ...sorcerer('elemental'), feats: [{ featId: 'apprentice-sea-witch', level: 5 }, { featId: 'ancestral-blood-magic', level: 1 }] } as Character;
    expect.soft(ticks(c, 'hydraulic-push', 'other', sea)).toEqual([1]);
    const raw = { ...c, feats: [{ ...c.feats[1], featId: 'avCmIwmwJH7d7gri' }] };
    expect.soft(ticks(raw, 'hydraulic-push', 'other', { ...sea, sourceType: 'heritage' })).toEqual([1]);
    expect(ticks(c, 'hydraulic-push', 'other', { ...sea, itemGrantKey: 'staff' })).toEqual([]);
    expect(ticks(c, 'hydraulic-push', 'other', { ...sea, sourceType: 'background' })).toEqual([]);
    expect(ticks(c, 'hydraulic-push', 'other', { ...sea, sourceKey: 'ancestral-mage' })).toEqual([]);
    expect(ticks(c, 'electric-arc', 'other', sea)).toEqual([]);
    expect(ticks({ ...c, feats: c.feats.slice(0, 1) }, 'hydraulic-push', 'other', sea)).toEqual([]);
});

it('Hydraulic Push concesso da Ancestral Mage innesca Magia del Sangue anche da slot', () => {
    const sea = getInnateSpellsFromSource('ZhXlvowfVIAr8E2x', 'feat');
    const push = sea.find(s => s.spellId === getSpellByStoredId('hydraulic-push')!.id)!;
    const base = sorcerer('elemental');
    const c = applyAncestralMage({ ...base, level: 10, feats: [
        { featId: 'apprentice-sea-witch', level: 5, source: 'ancestry' },
        { featId: 'avCmIwmwJH7d7gri', level: 1, source: 'class' },
        { featId: 'ancestral-mage', level: 10, source: 'class' },
    ], spellcasting: { ...base.spellcasting!, innateSpells: sea, spellSlots: calculateSpellSlots(base.classId, 10) } });
    expect(c.spellcasting!.grantedSpells).toContain(push.spellId);
    expect(ticks(c, 'hydraulic-push', 'other', push)).toEqual([1]);
    expect.soft(ticks(c, 'hydraulic-push')).toEqual([1]);
    expect(ticks(c, 'hydraulic-push', 'other')).toEqual([]);
    expect(ticks({ ...c, feats: c.feats.filter(f => f.featId !== 'avCmIwmwJH7d7gri') }, 'hydraulic-push')).toEqual([]);
    expect(ticks({ ...c, feats: c.feats.slice(0, 2) }, 'hydraulic-push')).toEqual([]);
    expect(ticks({ ...c, spellcasting: { ...c.spellcasting!, grantedSpells: [] } }, 'hydraulic-push')).toEqual([]);
});

it('Tempest Touch resta una rivelazione anche con Dedizione e Crossblooded Evolution', () => {
    const c = processClassSpellExtras({
        ...sorcerer('elemental'), classId: getClassIdByName('Oracle')!, classSpecializationId: 'mystery_tempest', level: 16,
        feats: [
            { featId: 'sorcerer-dedication', level: 2, source: 'class', choiceMap: { bloodline: 'undead' } },
            { featId: 'basic-blood-potency', level: 6, source: 'class' },
            { featId: 'advanced-blood-potency', level: 16, source: 'class' },
            { featId: 'crossblooded-evolution', level: 16, source: 'class', choiceMap: { bloodline: 'diabolic' } },
        ],
    });
    expect(c.spellcasting!.focusSpells).toContain(getSpellByStoredId('tempest-touch')!.id);
    expect(ticks(c, 'tempest-touch')).toEqual([]);
});
