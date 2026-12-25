import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getHeritages } from '../data/pf2e-loader';
import { parseGrantedItems } from './featChoiceParsing';
import { applyFeatSelection, clearFeatSlotType } from './featSelection';
import { setFeatPlanChoice } from './featPlanChoices';
import { recalculateCharacter } from './characterRecalculator';
import { getEffectiveFeats } from './featSlotUsage';

/** «You can select this feat more than once»: ogni concessione di un talento ripetibile dà la sua copia. */
const def = (slug: string) => getFeatById(slug)!;
type Slot = 'ancestry' | 'class' | 'skill' | 'general' | 'archetype';

const take = (c: Character, slug: string, slotType: Slot, level: number, choices?: Record<string, string>): Character => {
    const feat = def(slug);
    return applyFeatSelection(c, { feat, source: slotType === 'archetype' ? 'general' : slotType, slotType, level, choices, grantedItems: parseGrantedItems(feat) }, 0)!;
};
const fighter = (): Character => {
    const empty = createEmptyCharacter();
    return { ...empty, classId: getClassIdByName('Fighter'), level: 8, variantRules: { ...empty.variantRules, freeArchetype: true } } as Character;
};
const sage = (): Character => recalculateCharacter({
    ...fighter(),
    ancestryId: ancestries.find(a => a.name === 'Jotunborn')!.id,
    heritageId: getHeritages().find(h => h.name === 'Sage Jotunborn')!.id,
} as Character);

const copies = (c: Character, slug: string): CharacterFeat[] => c.feats.filter(f => getFeatById(f.featId)?.id === slug);
const grantedBy = (c: Character, slug: string, parent: string): CharacterFeat[] => copies(c, slug).filter(f => f.source === 'bonus' && f.grantedBy === parent);

describe('talento ripetibile avuto da un\'altra fonte: la concessione dà un\'altra copia', () => {
    it('retaggio Sage Jotunborn + Eagle Knight Dedication: due Additional Lore, Politics su quella della dedizione', () => {
        const before = sage();
        expect(copies(before, 'additional-lore')).toHaveLength(1);
        const c = take(before, 'eagle-knight-dedication', 'archetype', 2);
        expect(copies(c, 'additional-lore')).toHaveLength(2);
        expect(grantedBy(c, 'additional-lore', 'eagle-knight-dedication')[0]?.choices).toEqual(['Politics']);
    });

    it('Additional Lore preso a mano in uno slot + Eagle Knight Dedication: due copie', () => {
        const own = take(fighter(), 'additional-lore', 'skill', 2, { lore: 'Sailing' });
        const c = take(own, 'eagle-knight-dedication', 'archetype', 2);
        expect(copies(c, 'additional-lore')).toHaveLength(2);
        expect(grantedBy(c, 'additional-lore', 'eagle-knight-dedication')[0]?.choices).toEqual(['Politics']);
    });

    it('la stessa Lore gia\' presa (Politics): nessuna seconda copia uguale', () => {
        const own = take(fighter(), 'additional-lore', 'skill', 2, { lore: 'politics lore' });
        const c = take(own, 'eagle-knight-dedication', 'archetype', 2);
        expect(copies(c, 'additional-lore')).toHaveLength(1);
    });

    it('scelto con General Training un talento ripetibile gia\' posseduto: arriva la seconda copia', () => {
        const own = take(fighter(), 'additional-lore', 'skill', 2, { lore: 'Sailing' });
        const c = take(own, 'general-training', 'ancestry', 1, { feat: 'additional-lore' });
        expect(grantedBy(c, 'additional-lore', 'general-training')).toHaveLength(1);
    });

    it.each([
        ['linguist-dedication', 'multilingual', 'archetype', 'skill'],
        ['terrain-scout', 'terrain-stalker', 'class', 'skill'],
        ['jotunborn-lore', 'additional-lore', 'ancestry', 'skill'],
    ] as const)('%s concede le sue copie di %s anche a chi ne ha gia\' una; ripreso o modificato non le accumula', (parent, child, slotType, ownSlot) => {
        const base = parent === 'jotunborn-lore' ? sage() : fighter();
        const own = take(base, child, ownSlot, 2);
        const expected = parseGrantedItems(def(parent)).length;
        const once = take(own, parent, slotType, 4);
        expect(grantedBy(once, child, parent)).toHaveLength(expected);
        const twice = take(once, parent, slotType, 4);
        expect(grantedBy(twice, child, parent)).toHaveLength(expected);
        expect(copies(twice, child)).toHaveLength(copies(once, child).length);
        const index = twice.feats.findIndex(f => getFeatById(f.featId)?.id === parent);
        const edited = setFeatPlanChoice(twice, index, 'rank', '1');
        expect(copies(edited, child)).toHaveLength(copies(once, child).length);
    });

    it('Underbrush Trailblazer con Terrain Stalker (underbrush) gia\' preso: la copia concessa lascia scegliere un altro terreno', () => {
        const own = take(fighter(), 'terrain-stalker', 'skill', 2, { terrainStalker: 'underbrush' });
        const c = take(own, 'underbrush-trailblazer', 'archetype', 4);
        const granted = grantedBy(c, 'terrain-stalker', 'underbrush-trailblazer');
        expect(granted).toHaveLength(1);
        expect(granted[0].choices ?? []).toEqual([]);
    });

    it('Underbrush Trailblazer con Terrain Stalker di un altro terreno: la copia concessa e\' underbrush', () => {
        const own = take(fighter(), 'terrain-stalker', 'skill', 2, { terrainStalker: 'snow' });
        const c = take(own, 'underbrush-trailblazer', 'archetype', 4);
        expect(grantedBy(c, 'terrain-stalker', 'underbrush-trailblazer')[0]?.choices).toEqual(['underbrush']);
    });

    it('un talento non ripetibile gia\' posseduto non viene concesso di nuovo', () => {
        const own = take(fighter(), 'alchemical-crafting', 'skill', 2);
        const c = take(own, 'alchemical-scholar', 'ancestry', 5);
        expect(copies(c, 'alchemical-crafting')).toHaveLength(1);
    });

    it('Alchemical Scholar al 1° precede la copia manuale di Alchemical Crafting al 2°', () => {
        const own = take(fighter(), 'alchemical-crafting', 'skill', 2);
        const c = take(own, 'alchemical-scholar', 'ancestry', 1);
        expect(copies(c, 'alchemical-crafting')).toHaveLength(2);
        for (const level of [1, 2]) {
            const active = getEffectiveFeats({ ...c, level }).filter(f => def(f.featId).id === 'alchemical-crafting');
            expect(active).toEqual([expect.objectContaining({ level: 1, grantedBy: 'alchemical-scholar' })]);
        }
    });

    // «Special You can take this feat only at 1st level»: una volta sola, la frase non parla di riprenderlo
    it('Orc Sight gia\' posseduto e scelto con una concessione: resta uno', () => {
        const own = take(fighter(), 'orc-sight', 'ancestry', 1);
        const c = take(own, 'general-training', 'ancestry', 5, { feat: 'orc-sight' });
        expect(copies(c, 'orc-sight')).toHaveLength(1);
    });

    it('Jalmeri Heavenseeker con Qi Spells gia\' preso: nessun secondo Qi Spells (la concessione vieta il doppione)', () => {
        const own = take(fighter(), 'qi-spells', 'class', 2);
        const c = take(own, 'jalmeri-heavenseeker-dedication', 'archetype', 4);
        expect(copies(c, 'qi-spells')).toHaveLength(1);
    });

    // Scheda salvata con la regola vecchia: la dedizione non ha la sua copia, e un altro genitore se ne va
    it('sostituito il genitore che aveva le copie: Eagle Knight, rimasto senza, ne riceve una anche con quella del retaggio', () => {
        const both = take(take(sage(), 'jotunborn-lore', 'ancestry', 5), 'eagle-knight-dedication', 'archetype', 2);
        const legacy = { ...both, feats: both.feats.filter(f => !(f.source === 'bonus' && f.grantedBy === 'eagle-knight-dedication')) };
        const next = take(legacy, 'fleet', 'ancestry', 5);
        expect(grantedBy(next, 'additional-lore', 'jotunborn-lore')).toHaveLength(0);
        expect(grantedBy(next, 'additional-lore', 'eagle-knight-dedication')[0]?.choices).toEqual(['Politics']);
        const cleared = clearFeatSlotType(legacy, 'ancestry')!;
        expect(grantedBy(cleared, 'additional-lore', 'eagle-knight-dedication')).toHaveLength(1);
    });
});
