/**
 * Lettori del motore e della scheda che decidono «il personaggio possiede / applica questo talento»: un talento reale messo a
 * mano nello slot 'archetype' vale solo con Archetipo Gratuito acceso (spento: nessun effetto, la voce resta in `feats`).
 * Lotto sf2-attivi-motore: deepLore, dedicationSpellcasting, archetypeDomainFeats (copiesOf), classSpellExtras, ancestryBackgroundEffects.
 */

import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { chosenFeats } from './__fixtures__/chosenFeats';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { hasDeepLore, getDeepLoreSpellsForRepertoire } from './deepLore';
import { getDedicationSpellcastingList } from './dedicationSpellcasting';
import { getPickedDomains, getGodlingDomain } from './archetypeDomainFeats';
import { getCharacterFontSpells } from './classSpellExtras';
import { resolveLoreSkills } from './ancestryBackgroundEffects';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const inArchetypeSlot = (name: string, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId: feat(name).id, level: 2, source: 'class', slotType: 'archetype', ...extra });
const hero = (feats: CharacterFeat[], freeArchetype: boolean, level = 14): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
    variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
    feats,
});

describe('lettori che decidono «possiede»: slot archetype con Archetipo Gratuito spento = nessun effetto', () => {
    it('Dedizione che dà incantesimi (Wizard Dedication): lista dedizioni vuota da spenta, presente da accesa', () => {
        const feats = [inArchetypeSlot('Wizard Dedication')];
        expect(getDedicationSpellcastingList(hero(feats, false, 5))).toEqual([]);
        const on = getDedicationSpellcastingList(hero(feats, true, 5));
        expect(on.map(d => d.archetypeSlug)).toEqual(['wizard']);
        expect(on[0].tradition).toBe('arcane');
        // la stessa Dedizione in uno slot di classe (o concessa) conta sempre
        const classSlot: CharacterFeat[] = [{ ...feats[0], slotType: 'class' }];
        expect(getDedicationSpellcastingList(hero(classSlot, false, 5)).map(d => d.archetypeSlug)).toEqual(['wizard']);
    });

    it('Dedizione inattiva: nemmeno i suoi gradi (Basic Wizard Spellcasting) contano; niente effetto a pezzi', () => {
        const feats = [inArchetypeSlot('Wizard Dedication'), inArchetypeSlot('Basic Wizard Spellcasting', { level: 4 })];
        expect(getDedicationSpellcastingList(hero(feats, false, 6))).toEqual([]);
        const on = getDedicationSpellcastingList(hero(feats, true, 6));
        expect(on[0].slots[1]).toBe(1);
    });

    it('figlio concesso (slotType archetype, grantedBy = Dedizione inattiva): escluso da spento, presente da acceso; da una Dedizione attiva resta', () => {
        // Wizard Dedication attiva (slot di classe); il grado Basic e\' concesso da una Cleric Dedication a mano in slot archetipo
        const wizard: CharacterFeat = { ...inArchetypeSlot('Wizard Dedication'), slotType: 'class' };
        const basicFromInactive = inArchetypeSlot('Basic Wizard Spellcasting', { level: 4, source: 'bonus', grantedBy: 'cleric-dedication' });
        const feats = [wizard, inArchetypeSlot('Cleric Dedication'), basicFromInactive];
        const off = getDedicationSpellcastingList(hero(feats, false, 6)).find(d => d.archetypeSlug === 'wizard');
        const on = getDedicationSpellcastingList(hero(feats, true, 6)).find(d => d.archetypeSlug === 'wizard');
        expect(off?.slots[1] ?? 0).toBe(0);
        expect(on?.slots[1]).toBe(1);
        // il figlio di una Dedizione attiva (slot di classe) non e\' toccato dalla variante
        const fromActive = [wizard, { ...basicFromInactive, grantedBy: 'wizard-dedication' }];
        expect(getDedicationSpellcastingList(hero(fromActive, false, 6)).find(d => d.archetypeSlug === 'wizard')?.slots[1]).toBe(1);
        // Godling: il dominio resta per copia
        const godling = inArchetypeSlot('Godling Dedication', { level: 12, choiceMap: { godlingDomain: 'moon' } });
        const kidDomain: CharacterFeat = { ...godling, source: 'bonus', grantedBy: 'wizard-dedication' };
        expect(getPickedDomains(hero([inArchetypeSlot('Wizard Dedication'), kidDomain], false), 'Godling Dedication', 'godlingDomain')).toEqual([]);
        expect(getPickedDomains(hero([inArchetypeSlot('Wizard Dedication'), kidDomain], true), 'Godling Dedication', 'godlingDomain')).toEqual(['moon']);
    });

    it('Deep Lore: hasDeepLore e incantesimi del repertorio solo con la variante accesa', () => {
        const feats = [inArchetypeSlot('Deep Lore', { level: 14 })];
        const withPick = (c: Character): Character => ({ ...c, spellbook: { ...c.spellbook, deepLore: { extraSpells: { 1: 'spell-x' } } } } as Character);
        expect(hasDeepLore(hero(feats, false))).toBe(false);
        expect(getDeepLoreSpellsForRepertoire(withPick(hero(feats, false)))).toEqual([]);
        expect(hasDeepLore(hero(feats, true))).toBe(true);
        expect(getDeepLoreSpellsForRepertoire(withPick(hero(feats, true)))).toEqual(['spell-x']);
        // la voce resta (invariante del builder)
        expect(hero(feats, false).feats).toHaveLength(1);
    });

    it('Dominio scelto sul talento (Godling Dedication): getGodlingDomain / getPickedDomains seguono la variante', () => {
        const feats = [inArchetypeSlot('Godling Dedication', { level: 12, choiceMap: { godlingDomain: 'moon' } })];
        expect(getGodlingDomain(hero(feats, false))).toBeUndefined();
        expect(getPickedDomains(hero(feats, false), 'Godling Dedication', 'godlingDomain')).toEqual([]);
        expect(getGodlingDomain(hero(feats, true))).toBe('moon');
    });

    it('Versatile Font: i due incantesimi del font solo con la variante accesa', () => {
        const feats = [inArchetypeSlot('Versatile Font', { level: 4 })];
        expect(getCharacterFontSpells(hero(feats, false, 6))).not.toContain('harm');
        expect(getCharacterFontSpells(hero(feats, true, 6))).toEqual(expect.arrayContaining(['heal', 'harm']));
    });

    it('Versatile Font riconosciuto anche per Foundry _id (come salvato dal selettore): stesso effetto dello slug', () => {
        const byId = [{ ...inArchetypeSlot('Versatile Font', { level: 4 }), featId: feat('Versatile Font').rawId! }];
        expect(byId[0].featId).toBe('yZ7EcM9CLddZz8Hl');
        expect(getCharacterFontSpells(hero(byId, false, 6))).not.toContain('harm');
        expect(getCharacterFontSpells(hero(byId, true, 6))).toEqual(expect.arrayContaining(['heal', 'harm']));
        const classSlot = [{ ...byId[0], slotType: 'class' as const }];
        expect(getCharacterFontSpells(hero(classSlot, false, 6))).toEqual(expect.arrayContaining(['heal', 'harm']));
    });

    it('giro completo: Wizard Dedication in slot archetipo, incantesimo noto; FA spento poi riacceso → knownSpells intatto', () => {
        const feats = [inArchetypeSlot('Wizard Dedication'), inArchetypeSlot('Basic Wizard Spellcasting', { level: 4 })];
        const on = recalculateCharacter(hero(feats, true, 6));
        expect(on.spellcasting?.archetypeCasting).toBeTruthy();
        const withSpell: Character = { ...on, spellcasting: { ...on.spellcasting!, knownSpells: ['spell-x'] } };
        const off = recalculateCharacter({ ...withSpell, variantRules: { ...withSpell.variantRules, freeArchetype: false } });
        expect(off.spellcasting?.archetypeCasting).toBeUndefined();
        expect(chosenFeats(off.feats)).toHaveLength(2);
        const back = recalculateCharacter({ ...off, variantRules: { ...off.variantRules, freeArchetype: true } });
        expect(back.spellcasting?.archetypeCasting).toBe(on.spellcasting?.archetypeCasting);
        expect(back.spellcasting?.knownSpells).toEqual(['spell-x']);
    });

    it('Additional Lore: la Lore aggiuntiva entra tra le abilità solo con la variante accesa', () => {
        const feats = [inArchetypeSlot('Additional Lore', { level: 3, choices: ['Cooking'] })];
        expect(resolveLoreSkills(hero(feats, false, 5))).toEqual([]);
        expect(resolveLoreSkills(hero(feats, true, 5)).map(s => s.name)).toEqual(['Cooking Lore']);
    });
});
