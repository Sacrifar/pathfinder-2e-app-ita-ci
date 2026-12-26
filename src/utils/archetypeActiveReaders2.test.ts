/**
 * Secondo giro dei lettori che decidono «possiede / applica» (lotto sf2-attivi-motore-2): un talento REALE messo a mano nello slot
 * 'archetype' vale solo con Archetipo Gratuito acceso (spento: nessun effetto, la voce resta in `feats`).
 */

import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { DEVOTION_SPELL_SOURCES, getDevotionSpellsForCharacter, hasArchetypeSpellcasting } from '../data/devotionSpellSources';
import { getBardMuseSpell } from '../data/classGrantedSpells';
import { getRepertoireBaseIds } from './deepLore';
import { getSpellsKnownLimits } from './spellListData';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getAllInnateSpellsForCharacter } from '../data/innateSpellSources';
import { hasMiraculousPossibility } from './preparedSlots';
import { hasMagicHands } from './treatWounds';
import { getExtraSignatureSpells } from './spellHeightening';
import { hasFearsomeFamiliar } from './summonSources';
import { hasFocusAbilities } from './focusCalculator';

const feat = (name: string) => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat not found: ${name}`);
    return f;
};
const inArchetypeSlot = (featId: string, level = 2, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId, level, source: 'class', slotType: 'archetype', ...extra });
const hero = (feats: CharacterFeat[], freeArchetype: boolean, level = 20, extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
    variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
    feats, ...extra,
});

describe('lettori del lotto 2 residuo: slot archetype con Archetipo Gratuito spento = nessun effetto', () => {
    it('Dedizione con incantesimo devozionale (devozione): lista, presenza e focus solo da acceso', () => {
        const source = Object.values(DEVOTION_SPELL_SOURCES).find(s => s.featId.endsWith('-dedication') && s.devotionSpell && getFeats().some(f => f.id === s.featId));
        expect(source, 'una Dedizione con incantesimo devozionale nei dati').toBeTruthy();
        const feats = [inArchetypeSlot(source!.featId)];
        expect(getDevotionSpellsForCharacter(hero(feats, false, 10))).toEqual([]);
        expect(hasArchetypeSpellcasting(hero(feats, false, 10))).toBe(false);
        expect(getDevotionSpellsForCharacter(hero(feats, true, 10))).toEqual([source!.devotionSpell!.spellId]);
        expect(hasArchetypeSpellcasting(hero(feats, true, 10))).toBe(true);
        // in uno slot di classe conta sempre
        const classSlot = [{ ...feats[0], slotType: 'class' as const }];
        expect(hasArchetypeSpellcasting(hero(classSlot, false, 10))).toBe(true);
    });

    it('il talento nel posto spento o acceso non dà né la magia né il posto della musa', () => {
        const bard = { classId: getClassIdByName('Bard')! };
        const without = prepareStoredCharacter(hero([], false, 1, bard));
        const limit = (c: Character) => getSpellsKnownLimits(c, [])[1];
        for (const [name, muse] of [['Bamboozling Performance', 'muse_trickster'], ['Zoophonic Communication', 'muse_zoophonia']]) {
            const selected = prepareStoredCharacter({ ...without, classSpecializationId: muse });
            const spell = getBardMuseSpell(selected)!;
            expect(getRepertoireBaseIds(selected)).toContain(spell);
            expect(limit(selected)).toBe(limit(without) + 1);
            for (const id of [feat(name).rawId!, feat(name).id]) for (const enabled of [false, true]) {
                const c = { ...without, feats: [inArchetypeSlot(id, 1)], variantRules: { ...without.variantRules, freeArchetype: enabled } };
                for (const sheet of [c, prepareStoredCharacter(c)]) {
                    expect.soft(getBardMuseSpell(sheet)).toBeUndefined();
                    expect.soft(getRepertoireBaseIds(sheet)).not.toContain(spell);
                    expect.soft(limit(sheet)).toBe(limit(without));
                }
            }
        }
        expect(getBardMuseSpell(hero([inArchetypeSlot('bard-dedication', 2, { choices: ['muse_maestro'] })], true))).toBeUndefined();
    });

    it('incantesimi innati da talento (registro innati): nessun incantesimo da spento', () => {
        const withInnate = getFeats().find(f => {
            const spells = getAllInnateSpellsForCharacter({ level: 12, feats: [{ featId: f.rawId || f.id, level: 2, choices: undefined }] });
            return spells.length > 0 && f.traits.includes('archetype');
        });
        expect(withInnate, 'un talento d\'archetipo con incantesimi innati nei dati').toBeTruthy();
        const id = withInnate!.rawId || withInnate!.id;
        const feats = [inArchetypeSlot(id)];
        expect(getAllInnateSpellsForCharacter({ level: 12, variantRules: hero([], false).variantRules, feats })).toEqual([]);
        expect(getAllInnateSpellsForCharacter({ level: 12, variantRules: hero([], true).variantRules, feats }).length).toBeGreaterThan(0);
    });

    it('Miraculous Possibility (preparedSlots)', () => {
        const feats = [inArchetypeSlot(feat('Miraculous Possibility').id, 18)];
        expect(hasMiraculousPossibility(hero(feats, false))).toBe(false);
        expect(hasMiraculousPossibility(hero(feats, true))).toBe(true);
    });

    it('Magic Hands (Cura ferite) e Fearsome Familiar (evocazioni)', () => {
        const hands = [inArchetypeSlot(feat('Magic Hands').id, 6)];
        expect(hasMagicHands(hero(hands, false))).toBe(false);
        expect(hasMagicHands(hero(hands, true))).toBe(true);
        const familiar = [inArchetypeSlot(feat('Fearsome Familiar').id, 8)];
        expect(hasFearsomeFamiliar(hero(familiar, false))).toBe(false);
        expect(hasFearsomeFamiliar(hero(familiar, true))).toBe(true);
    });

    it('Signature Spell Expansion (stregone, livello 10): +2 incantesimi firma solo da acceso', () => {
        const sorcerer = { classId: getClassIdByName('Sorcerer')! };
        const feats = [inArchetypeSlot(feat('Signature Spell Expansion').id, 10)];
        const off = getExtraSignatureSpells(hero(feats, false, 10, sorcerer));
        const on = getExtraSignatureSpells(hero(feats, true, 10, sorcerer));
        expect(on - off).toBe(2);
    });

    it('talento che dà un punto focus: hasFocusAbilities solo da acceso', () => {
        const source = Object.values(DEVOTION_SPELL_SOURCES).find(s => s.grantsFocusPoint && getFeats().some(f => f.id === s.featId));
        expect(source).toBeTruthy();
        const feats = [inArchetypeSlot(source!.featId)];
        expect(hasFocusAbilities(hero(feats, false, 10))).toBe(false);
        expect(hasFocusAbilities(hero(feats, true, 10))).toBe(true);
    });
});
