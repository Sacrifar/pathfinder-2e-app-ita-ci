import { expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { it as italian } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import { getReachedClassFeatures } from './activeRules';

it.each(['favored-prey', 'oGu9AtUAx0SpRXy8'])('Preda Prescelta al 4° con %s', featId => {
    const c: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Ranger')!, level: 4,
        feats: [{ featId, level: 4, source: 'class', slotType: 'class' }] };
    const row = (ch: Character) => getFeatPlanChoices(ch, { language: 'it', t: k => italian[k] || k, getName: e => e.nameIt || e.name })
        .find(s => s.id === 'feat-0-favoredPrey');
    const prey = row(c);
    expect(prey?.options.map(o => o.label)).toEqual(['Animali', 'Bestie', 'Draghi', 'Funghi e piante']);
    const picked = prey!.select(c, 'dragons');
    expect(row(picked)?.value).toBe('dragons');
    expect(row(prey!.select(picked, 'animals'))?.value).toBe('animals');
});

it.each(['Ranger', 'Champion', 'Investigator', 'Swashbuckler'])('%s raggiunge Martial Weapon Mastery al 13°', name => {
    const features = (level: number) => getReachedClassFeatures({ ...createEmptyCharacter(), classId: getClassIdByName(name)!, level });
    expect(features(12).map(s => s.slug)).not.toContain('martial-weapon-mastery');
    expect(features(13).filter(s => s.slug.endsWith('weapon-mastery')).map(s => s.id)).toEqual(['i6563IU7x4L9oRgC']);
});
