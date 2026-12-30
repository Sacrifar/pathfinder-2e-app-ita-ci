import { expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getFeats } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { checkSlotFeatPrerequisites } from './featOffers';
import { getAllInstincts } from './barbarianTotems';
import { SORCERER_BLOODLINE_SLUGS } from './sorcererBloodline';

function check(name: string, cls: string, data: Partial<Character>) {
    const c = { ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level: 20, ...data };
    return checkSlotFeatPrerequisites(getFeats().find(f => f.name === name)!, c, c);
}

it('nel catalogo quattro requisiti con articolo davanti al tipo di specializzazione', () => {
    const matches = getFeats().filter(f => f.prerequisites.some(p =>
        /^an? (instinct|implement|bloodline|muse|doctrine|research field|mystery|philosophy|way|hybrid study|rune|style|element|conscious mind|lesson|gate|innovation|arcane school|eidolon)\b/i.test(p)));
    expect(matches.map(f => f.name).sort()).toEqual(['Bloodline Mutation', 'Entreat with Forebears', 'Esoteric Reflexes', 'Scouring Rage']);
});

it('Scouring Rage nel posto di 8° e sui dieci istinti al 6°', () => {
    const can = (id: string, level: number) => check('Scouring Rage', 'Barbarian', { classSpecializationId: 'instinct_' + id, level });
    expect.soft(check('Scouring Rage', 'Barbarian', {
        level: 8, classSpecializationId: 'instinct_elemental',
        barbarianInstinctChoice: { elementalElement: 'air', elementalDamageType: 'electricity', elementalEvolution: 'slashing' },
        feats: [{ featId: 'elemental-evolution', level: 2, source: 'class' }],
    })).toEqual({ met: true, reasons: [] });
    expect(getAllInstincts()).toHaveLength(10);
    for (const { id } of getAllInstincts()) {
        expect.soft(can(id, 6).met, id).toBe(['elemental', 'decay', 'dragon', 'spirit'].includes(id));
    }
});

for (const name of ['Entreat with Forebears', 'Bloodline Mutation']) {
    it(name + ' verifica le 18 linee e lascia al GM le corrispondenze dubbie', () => {
        for (const id of SORCERER_BLOODLINE_SLUGS) {
            const r = check(name, 'Sorcerer', { classSpecializationId: 'bloodline_' + id });
            expect.soft(r.met, id).toBe(!['imperial', 'harrow'].includes(id));
            if (id === 'shadow' || (id === 'genie' && name === 'Entreat with Forebears')) expect.soft(r.warnings, id).toHaveLength(1);
        }
    });
}

it('Esoteric Reflexes richiede una reazione concessa da un implemento già acquisito', () => {
    const can = (implementsList: string[], level = 14) => check('Esoteric Reflexes', 'Thaumaturge', {
        level, thaumaturgeImplements: { implements: implementsList },
    });
    for (const id of ['amulet', 'bell', 'shield', 'weapon']) expect.soft(can(['tome', id]), id).toEqual({ met: true, reasons: [] });
    expect.soft(can(['tome', 'mirror', 'bell']).met).toBe(false);
    expect(can(['tome', 'mirror', 'bell'], 15).met).toBe(true);
});
