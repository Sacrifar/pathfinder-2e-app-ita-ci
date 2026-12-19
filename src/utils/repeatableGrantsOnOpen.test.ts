import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getFeats, getHeritages } from '../data/pf2e-loader';
import { parseGrantedItems } from './featChoiceParsing';
import { addMissingRepeatableGrants, applyFeatSelection } from './featSelection';
import { resolveGrantedFeat } from './originGrants';
import { isRepeatableFeat } from './repeatableFeat';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { recalculateCharacter } from './characterRecalculator';
import { COMBAT_FLEXIBILITY_SOURCE } from './fighterCombatFlexibility';

/** Schede salvate quando la copia di un talento ripetibile saltava se il personaggio ne aveva già una: all'apertura la ricevono. */
type Slot = 'ancestry' | 'class' | 'skill' | 'archetype';
const take = (c: Character, slug: string, slotType: Slot, level: number, choices?: Record<string, string>): Character => {
    const feat = getFeatById(slug)!;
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

/** La scheda com'era salvata allora: senza le copie concesse da `parents`, passata per il JSON di localStorage */
const oldSheet = (c: Character, ...parents: string[]): Character => JSON.parse(JSON.stringify({
    ...c, feats: c.feats.filter(f => !(f.source === 'bonus' && f.grantedBy && parents.includes(f.grantedBy))),
}));
const copies = (c: Character, slug: string): CharacterFeat[] => c.feats.filter(f => getFeatById(f.featId)?.id === slug);
const open = prepareStoredCharacter;

describe('apertura di una scheda salvata con la regola vecchia', () => {
    it('Eagle Knight accanto al retaggio Sage Jotunborn: una copia in più, e la seconda apertura non cambia nulla', () => {
        const stored = oldSheet(take(sage(), 'eagle-knight-dedication', 'archetype', 2), 'eagle-knight-dedication');
        expect(copies(stored, 'additional-lore')).toHaveLength(1);
        const first = open(stored);
        expect(copies(first, 'additional-lore')).toHaveLength(2);
        expect(copies(first, 'additional-lore').find(f => f.grantedBy === 'eagle-knight-dedication'))
            .toMatchObject({ source: 'bonus', level: 2, slotType: 'archetype', choices: ['Politics'] });
        const second = open(JSON.parse(JSON.stringify(first)));
        expect(second.feats).toEqual(first.feats);
    });

    it('Jotunborn Lore saltata tutta: due copie; le scelte già fatte restano', () => {
        const taken = take(take(sage(), 'additional-lore', 'skill', 2, { lore: 'Sailing' }), 'jotunborn-lore', 'ancestry', 5);
        const stored = oldSheet(taken, 'jotunborn-lore');
        const first = open(stored);
        expect(copies(first, 'additional-lore')).toHaveLength(copies(stored, 'additional-lore').length + 2);
        // l'apertura passa gli _id di Foundry a slug (migrateFeatIds): il resto della voce è quello di prima
        stored.feats.forEach(old => expect(first.feats).toContainEqual({ ...old, featId: getFeatById(old.featId)!.id }));
        expect(open(JSON.parse(JSON.stringify(first))).feats).toEqual(first.feats);
    });

    it('livello sceso sotto il talento che concede: la copia arriva lo stesso e non si toglie nulla', () => {
        const stored = { ...oldSheet(take(take(fighter(), 'additional-lore', 'skill', 2, { lore: 'Sailing' }), 'eagle-knight-dedication', 'archetype', 4), 'eagle-knight-dedication'), level: 1 };
        const first = open(stored);
        expect(copies(first, 'additional-lore')).toHaveLength(2);
        expect(first.feats.length).toBe(stored.feats.length + 1);
    });

    it('scelta di General Training: arriva la copia mancante', () => {
        const taken = take(take(fighter(), 'additional-lore', 'skill', 2, { lore: 'Sailing' }), 'general-training', 'ancestry', 5, { feat: 'additional-lore' });
        const first = open(oldSheet(taken, 'general-training'));
        expect(copies(first, 'additional-lore')).toHaveLength(2);
    });

    it.each([
        ['la stessa Lore fissata è già presa', () => take(take(fighter(), 'additional-lore', 'skill', 2, { lore: 'Politics' }), 'eagle-knight-dedication', 'archetype', 4), 'eagle-knight-dedication'],
        ['talento non ripetibile', () => take(take(fighter(), 'alchemical-crafting', 'skill', 2), 'alchemical-scholar', 'ancestry', 1), 'alchemical-scholar'],
        ['la concessione vieta il doppione', () => take(take(fighter(), 'qi-spells', 'class', 2), 'jalmeri-heavenseeker-dedication', 'archetype', 4), 'jalmeri-heavenseeker-dedication'],
    ] as const)('%s: nessuna copia', (_why, build, parent) => {
        const stored = oldSheet(build(), parent);
        expect(addMissingRepeatableGrants(stored)).toBe(stored);
    });

    it('senza un\'altra copia sulla scheda la regola vecchia non saltava nulla: non si aggiunge', () => {
        const stored = oldSheet(take(fighter(), 'eagle-knight-dedication', 'archetype', 4), 'eagle-knight-dedication');
        expect(addMissingRepeatableGrants(stored)).toBe(stored);
    });

    it('ogni talento che concede un ripetibile: la seconda apertura non cambia nulla e nessuna voce salvata sparisce', () => {
        const unsettled: string[] = [];
        const lost: string[] = [];
        let added = 0;
        const key = (f: CharacterFeat) => `${getFeatById(f.featId)?.id}@${f.level}/${f.source}/${f.slotType}`;
        for (const parent of getFeats()) {
            const target = parseGrantedItems(parent).map(g => resolveGrantedFeat(g.uuid)).find(t => !!t && isRepeatableFeat(t));
            if (!target) continue;
            const stored: Character = {
                ...fighter(),
                feats: [
                    { featId: target.id, level: 2, source: 'skill', slotType: 'skill' },
                    { featId: parent.id, level: 4, source: 'class', slotType: 'class' },
                    { featId: parent.id, level: 6, source: 'general', slotType: 'general' },
                ],
            };
            if (addMissingRepeatableGrants(stored) !== stored) added++;
            const first = open(JSON.parse(JSON.stringify(stored)));
            const second = open(JSON.parse(JSON.stringify(first)));
            if (JSON.stringify(second.feats) !== JSON.stringify(first.feats)) unsettled.push(parent.id);
            const present = new Set(first.feats.map(key));
            if (!stored.feats.every(f => present.has(key(f)))) lost.push(parent.id);
        }
        expect(unsettled).toEqual([]);
        expect(lost).toEqual([]);
        expect(added).toBeGreaterThan(50);
    }, 120000);

    // Combat Flexibility riscrive in coda alla lista le voci temporanee a ogni ricalcolo (B723): la lista deve assestarsi
    it('Combattente con un talento di Combat Flexibility: una copia, poi la lista è ferma', () => {
        const taken = take(take({ ...fighter(), level: 9 }, 'additional-lore', 'skill', 2, { lore: 'Sailing' }), 'eagle-knight-dedication', 'archetype', 4);
        const day = '2026-01-01T00:00:00.000Z';
        const flexible = recalculateCharacter({ ...taken, fighterFlexibility: { temporaryFeats: [{ featId: 'sudden-charge', level: 2, sourceDate: day }], lastUpdateDate: day } } as Character);
        expect(flexible.feats.at(-1)?.grantedBy).toBe(COMBAT_FLEXIBILITY_SOURCE);
        const stored = oldSheet(flexible, 'eagle-knight-dedication');
        const first = open(stored);
        expect(copies(first, 'additional-lore')).toHaveLength(2);
        expect(copies(first, 'sudden-charge')).toHaveLength(1);
        const second = open(JSON.parse(JSON.stringify(first)));
        expect(second.feats).toEqual(first.feats);
        expect(open(JSON.parse(JSON.stringify(second))).feats).toEqual(first.feats);
    });
});
