import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries, backgrounds } from '../data';
import { en as enDict } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { buildLevelSections } from '../components/desktop/levelSections';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { recalculateCharacter } from './characterRecalculator';
import { COMBAT_FLEXIBILITY_SOURCE, getCombatFlexibilitySlotLevel, getEligibleFlexibilityFeats } from './fighterCombatFlexibility';

const labels = { t: (key: string) => enDict[key] || key, language: 'en' as const, getName: (entity: { name: string }) => entity.name };
const fighterId = classes.find(c => c.name === 'Fighter')!.id;
const humanId = ancestries.find(a => a.name === 'Human')!.id;

const fighter = (level: number, patch: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), level, ancestryId: humanId, classId: fighterId,
    abilities: { strength: 18, dexterity: 14, constitution: 14, intelligence: 10, wisdom: 10, charisma: 10 },
    ...patch,
} as Character);

const flexSlots = (ch: Character) => getFeaturePlanChoices(ch, labels).filter(s => s.id.startsWith('fighter-flexibility-'));
const sectionsFor = (ch: Character) => buildLevelSections({
    character: ch, ...labels, choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null,
    backgroundName: '', heritageName: '', selectedAncestry: ancestries.find(a => a.id === ch.ancestryId),
    selectedBackground: backgrounds.find(b => b.id === ch.backgroundId), selectedClass: classes.find(c => c.id === ch.classId),
    onOpenSelection: () => {}, openChoiceModal: () => {},
});
const ultimate = { featId: 'ultimate-flexibility', level: 20, source: 'class' as const, slotType: 'class' as const };

describe('Combat Flexibility: slot di talento nel piano', () => {
    it('le opzioni sono in ordine alfabetico globale per nome visualizzato (EN e IT)', () => {
        for (const language of ['en', 'it'] as const) {
            const l = { ...labels, language, getName: (e: { name: string; nameIt?: string }) => (language === 'it' && e.nameIt) || e.name };
            const slot = getFeaturePlanChoices(fighter(9), l).find(s => s.id === 'fighter-flexibility-0')!;
            const names = slot.options.map(o => o.label);
            const sorted = [...names].sort((a, b) => a.localeCompare(b, language, { sensitivity: 'base' }));
            expect(names).toEqual(sorted);
        }
    });

    it('nessuno slot prima del livello 9', () => {
        expect(flexSlots(fighter(8))).toHaveLength(0);
    });

    it('uno slot al livello 9 (talenti da guerriero fino al livello 8), comparso nel piano al livello 9', () => {
        const ch = fighter(9);
        const slots = flexSlots(ch);
        expect(slots.map(s => s.level)).toEqual([9]);
        expect(slots[0].options.length).toBeGreaterThan(0);
        expect(slots[0].options.every(o => o.value)).toBe(true);
        const rows = sectionsFor(ch).find(s => s.level === 9)!.choices;
        expect(rows.some(r => r.id === 'fighter-flexibility-0')).toBe(true);
    });

    it('il secondo slot arriva al livello 15, il terzo solo con Flessibilità Suprema', () => {
        expect(flexSlots(fighter(14))).toHaveLength(1);
        expect(flexSlots(fighter(15)).map(s => s.level)).toEqual([9, 15]);
        expect(flexSlots(fighter(20)).map(s => s.level)).toEqual([9, 15]);
        expect(flexSlots(fighter(20, { feats: [ultimate] })).map(s => s.level)).toEqual([9, 15, 20]);
        expect(getCombatFlexibilitySlotLevel(fighter(20, { feats: [ultimate] }), 2)).toBe(20);
    });

    it('Flessibilità Suprema sotto il suo livello non apre il terzo slot (i talenti restano salvati)', () => {
        const ch = fighter(16, { feats: [ultimate] });
        expect(flexSlots(ch)).toHaveLength(2);
        expect(ch.feats.some(f => f.featId === 'ultimate-flexibility')).toBe(true);
    });

    it('le opzioni sono solo talenti da guerriero di classe del livello massimo dello slot', () => {
        const ch = fighter(15);
        const [first, second] = flexSlots(ch);
        const byValue = (v: string) => getEligibleFlexibilityFeats(ch, 0).concat(getEligibleFlexibilityFeats(ch, 1)).find(f => (f.rawId || f.id) === v)!;
        expect(first.options.every(o => { const f = byValue(o.value); return f.category === 'class' && f.traits.includes('fighter') && f.level <= 8; })).toBe(true);
        expect(second.options.every(o => { const f = byValue(o.value); return f.category === 'class' && f.traits.includes('fighter') && f.level <= 14; })).toBe(true);
        expect(second.options.some(o => byValue(o.value).level > 8)).toBe(true);
    });

    it('la scelta viene applicata dal ricalcolo, sostituita da una nuova scelta e rimossa dal livello', () => {
        const ch = fighter(9);
        const [slot] = flexSlots(ch);
        const a = slot.options.find(o => o.label === 'Exacting Strike')!;
        const b = slot.options.find(o => o.label === 'Sudden Charge')!;
        expect(a && b).toBeTruthy();

        const withA = slot.select(ch, a.value);
        const mirrored = (c: Character) => c.feats.filter(f => f.grantedBy === COMBAT_FLEXIBILITY_SOURCE);
        expect(mirrored(withA).map(f => f.featId)).toEqual([a.value]);
        expect(mirrored(withA)[0].level).toBe(9);

        // Cambiare scelta sostituisce il talento
        const withB = flexSlots(withA)[0].select(withA, b.value);
        expect(mirrored(withB).map(f => f.featId)).toEqual([b.value]);

        // Il piano mostra il talento scelto come valore dello slot, senza riga "talento gratuito" duplicata
        const rows = sectionsFor(withB).flatMap(s => s.choices);
        expect(rows.find(r => r.id === 'fighter-flexibility-0')!.value).toBe('Sudden Charge');
        expect(rows.some(r => r.id.startsWith('freeFeat-') && r.value === 'Sudden Charge')).toBe(false);

        // Scendere di livello: lo slot sparisce e il talento non e' piu' applicato, ma la scelta resta salvata
        const down = recalculateCharacter({ ...withB, level: 8 });
        expect(mirrored(down)).toHaveLength(0);
        expect(down.fighterFlexibility?.temporaryFeats.map(f => f.featId)).toEqual([b.value]);

        // Risalire di livello la ripristina
        const up = recalculateCharacter({ ...down, level: 9 });
        expect(mirrored(up).map(f => f.featId)).toEqual([b.value]);
    });

    it('il secondo slot scompare sotto il livello 15 e il suo talento torna al ritorno al livello 15', () => {
        const ch = fighter(15);
        const second = flexSlots(ch)[1];
        const pick = second.options.find(o => o.label === 'Whirlwind Strike')!;
        expect(pick).toBeTruthy();
        const set = flexSlots(ch)[1].select(ch, pick.value);
        const mirrored = (c: Character) => c.feats.filter(f => f.grantedBy === COMBAT_FLEXIBILITY_SOURCE);
        expect(mirrored(set)).toHaveLength(1);
        expect(mirrored(set)[0].level).toBe(15);
        expect(mirrored(recalculateCharacter({ ...set, level: 14 }))).toHaveLength(0);
        expect(mirrored(recalculateCharacter({ ...set, level: 15 }))).toHaveLength(1);
    });

    // SF2 H2: «Ultimate Flexibility» (feat of level 20) opens the third slot; its mirrored feat takes level 20, never a fixed lower one
    it('il terzo slot (Flessibilità Suprema) vale livello 20 e non e\' attivo sotto il 20, la scelta resta salvata', () => {
        const ch = fighter(20, { feats: [ultimate] });
        const third = flexSlots(ch)[2];
        const pick = third.options.find(o => o.label === 'Whirlwind Strike') ?? third.options[0];
        expect(pick).toBeTruthy();
        const set = third.select(ch, pick.value);
        const mirrored = (c: Character) => c.feats.filter(f => f.grantedBy === COMBAT_FLEXIBILITY_SOURCE);
        expect(mirrored(set)).toHaveLength(1);
        expect(mirrored(set)[0].level).toBe(20);
        const down = recalculateCharacter({ ...set, level: 19 });
        expect(mirrored(down)).toHaveLength(0);
        expect(down.fighterFlexibility?.temporaryFeats.map(f => f.featId).filter(Boolean)).toEqual([pick.value]); // slot precedenti vuoti = voci ''
        expect(mirrored(recalculateCharacter({ ...down, level: 20 }))).toHaveLength(1);
    });

    it('un talento non ammesso (livello troppo alto) viene rifiutato', () => {
        const ch = fighter(9);
        const [slot] = flexSlots(ch);
        expect(slot.select(ch, 'inesistente').fighterFlexibility?.temporaryFeats ?? []).toHaveLength(0);
    });

    it('le stringhe del piano esistono in italiano e inglese', () => {
        for (const key of ['fighter.combatFlexibility', 'fighter.flexibilitySlot']) {
            expect(enDict[key], key).toBeTruthy();
            expect(itDict[key], key).toBeTruthy();
        }
        expect(itDict['fighter.flexibilitySlot']).toContain('{max}');
    });
});
