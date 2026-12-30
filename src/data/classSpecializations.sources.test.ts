import { expect, it } from 'vitest';
import { getClassIdByName } from './classMetadata';
import { getClassFeatureFiles } from './classFeatureFiles';
import { getSpecializationById, getSpecializationsForClass } from './classSpecializations';
import { getSorcererGiftSpells } from '../utils/sorcererBloodlineSpells';
import { getSpellByStoredId } from '../utils/spellSlug';
import type { Character } from '../types';

const options = (name: string) => getSpecializationsForClass(getClassIdByName(name)!).flatMap(t => t.options);

it('fonti di linee, misteri e studi nel catalogo e nel dettaglio', () => {
    const files = getClassFeatureFiles<{ system: { publication: { title: string } } }>('specialization sources');
    for (const name of ['Sorcerer', 'Oracle', 'Magus']) {
        for (const spec of options(name)) {
            const file = spec.id.replace(/^study_/, 'magus/').replace(/^mystery_/, '').replace(/_/g, '-');
            const title = files['../data/pf2e/class-features/' + file + '.json']?.default.system.publication.title;
            expect.soft(spec.source, spec.id).toBe(title?.replace(/^Pathfinder /, '').replace(/^Lost Omens /, 'Lost Omens: '));
            expect(getSpecializationById(spec.id)?.source).toBe(spec.source);
        }
    }
});

it('Fenice è l’unico scarto dal minimo delle 18 linee, nessuno sui 44 doni degli 11 misteri', () => {
    for (const name of ['Sorcerer', 'Oracle']) {
        const specs = options(name);
        expect(specs).toHaveLength(name === 'Oracle' ? 11 : 18);
        const gifts = specs.flatMap(spec => getSorcererGiftSpells({
            classId: getClassIdByName(name), classSpecializationId: spec.id, level: 20,
        } as Character));
        if (name === 'Oracle') expect(gifts).toHaveLength(44);
        const higher = gifts.filter(g => getSpellByStoredId(g.spellId)?.rank !== g.rank);
        expect(higher.map(g => getSpellByStoredId(g.spellId)?.name)).toEqual(name === 'Oracle' ? [] : ['Cleanse Affliction']);
    }
});
