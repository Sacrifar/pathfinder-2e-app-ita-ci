/**
 * Entities From Afar (14) e Words of Unraveling: «If you couldn't already cast occult spells, these spells use Intelligence as your spellcasting
 * ability». Chi lancia già incantesimi occulti usa la caratteristica di tutti gli innati, Carisma (difetti 4g1b, punto 8).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { initializeSpellcastingForClass } from './spellcastingInitializer';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const entry = (name: string, form: 'slug' | '_id' = 'slug') => ({ featId: form === 'slug' ? feat(name).id : feat(name).rawId!, level: feat(name).level, source: 'class' as const });
const build = (cls: string, name: string, form: 'slug' | '_id' = 'slug', extra: Partial<Character> = {}, others: string[] = []): Character =>
    recalculateCharacter(initializeSpellcastingForClass(recalculateCharacter({
        ...createEmptyCharacter(), id: 'innate', classId: getClassIdByName(cls)!, level: 16,
        // senza la Dedizione un talento d'archetipo non ha effetto
        feats: [...others, 'Eldritch Researcher Dedication'].map(o => entry(o)).concat(entry(name, form)), ...extra,
    } as Character)));
/** La caratteristica degli incantesimi di quel talento (senza indicazione gli innati usano Carisma) */
const abilities = (c: Character, name: string) => [...new Set((c.spellcasting?.innateSpells ?? []).filter(s => s.sourceKey === feat(name).rawId).map(s => s.keyAbility ?? 'cha'))];

describe.each(['Entities From Afar', 'Words of Unraveling'])('%s', name => {
    it.each(['slug', '_id'] as const)('chi non lancia incantesimi occulti usa Intelligenza (%s)', form => {
        expect(abilities(build('Fighter', name, form), name)).toEqual(['int']);
        expect(abilities(build('Wizard', name, form), name)).toEqual(['int']);
        expect(abilities(prepareStoredCharacter(JSON.parse(JSON.stringify(build('Fighter', name, form))) as Character), name)).toEqual(['int']);
    });

    it.each(['slug', '_id'] as const)('chi li lancia già usa Carisma (%s)', form => {
        const bard = build('Bard', name, form);
        expect(abilities(bard, name)).toEqual(['cha']);
        expect(abilities(prepareStoredCharacter(JSON.parse(JSON.stringify(bard)) as Character), name)).toEqual(['cha']);
        expect(abilities(build('Fighter', name, form, {}, ['Bard Dedication']), name)).toEqual(['cha']);
    });
});
