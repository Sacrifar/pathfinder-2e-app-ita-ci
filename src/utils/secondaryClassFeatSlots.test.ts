/**
 * Dual Class (Gamemastery Guide pp. 192-193): «A dual-class character gains the class feats and class features for both classes at
 * each level». Ogni livello di talento di classe della seconda classe ha uno slot suo (`slotType: 'secondClass'`), con i talenti
 * della seconda classe. Si spegne con la variante (il talento resta, invariante del builder) e torna quando si riaccende.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatLevels } from '../data/classProgressions';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { getFeats, getFeatById } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getCharacterFeatSlots } from './levelingSchedule';
import { getFeatSlotRows } from './featSlotRows';
import { applyFeatSelection, clearFeatSlotType, findOpenSlotFeatIndex, FEAT_PICKER_SLOT } from './featSelection';
import { getActiveFeats, isInactiveArchetypeFeat } from './featSlotUsage';
import { checkPrerequisites } from './prereqValidator';
import { isOwnClassDedication } from './featAvailability';
import { buildLevelSections } from '../components/desktop/levelSections';
import { getFeatsByLevel } from './printLevels';

function dual(first: string, second: string, level: number, extra: Partial<Character> = {}): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter(initializeSpellcastingForClass({
        ...c, id: `pg-${first}-${second}`, level, classId: getClassIdByName(first)!, secondaryClassId: getClassIdByName(second)!,
        variantRules: { ...c.variantRules, dualClass: true }, ...extra,
    }));
}

const secondSlotLevels = (c: Character) => getCharacterFeatSlots(c).filter(s => s.type === 'secondClass').map(s => s.level);
const classFeatOf = (className: string, level: number) => getFeats().find(f => f.category === 'class' && f.level === level
    && f.traits.includes(className.toLowerCase()) && !f.traits.includes('archetype') && f.prerequisites.length === 0)!;
const pick = (c: Character, featId: string, level: number, slotIndex = 0) =>
    recalculateCharacter(applyFeatSelection(c, { feat: getFeatById(featId)!, source: 'class', slotType: 'secondClass', level }, slotIndex)!);
const sections = (c: Character, onOpenSelection: (type: string, level?: number, slotIndex?: number) => void = () => undefined) =>
    buildLevelSections({
        character: c, t: (k: string) => k, language: 'en', getName: (e: { name: string }) => e.name, choiceSummary: () => '',
        ancestryName: '', className: 'Cleric', secondaryClassName: 'Fighter', backgroundName: '', heritageName: '',
        onOpenSelection, onOpenFeatBrowser: () => undefined,
    } as unknown as Parameters<typeof buildLevelSections>[0]);

describe('Dual Class: slot dei talenti di classe della seconda classe', () => {
    it('ai livelli dei talenti della seconda classe, non a quelli della prima (Chierico dal 2, Guerriero dall\'1)', () => {
        expect(getFeatLevels(getClassIdByName('Cleric')!, 'classFeats')).not.toContain(1);
        expect(getFeatLevels(getClassIdByName('Fighter')!, 'classFeats')).toContain(1);
        const clericFighter = dual('Cleric', 'Fighter', 5);
        expect(secondSlotLevels(clericFighter)).toEqual([1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
        expect(getCharacterFeatSlots(clericFighter).filter(s => s.level === 1).map(s => s.type)).toEqual(['ancestry', 'secondClass']);
        const fighterCleric = dual('Fighter', 'Cleric', 5);
        expect(secondSlotLevels(fighterCleric)).toEqual([2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
        expect(getCharacterFeatSlots(fighterCleric).filter(s => s.level === 1).map(s => s.type)).toEqual(['ancestry', 'class']);
    });

    it('senza Classe Doppia, senza seconda classe o con la seconda uguale alla prima: nessuno slot', () => {
        const c = dual('Cleric', 'Fighter', 5);
        expect(secondSlotLevels({ ...c, variantRules: { ...c.variantRules, dualClass: false } })).toEqual([]);
        expect(secondSlotLevels({ ...c, secondaryClassId: undefined })).toEqual([]);
        expect(secondSlotLevels({ ...c, secondaryClassId: c.classId })).toEqual([]);
    });

    it('nel piano (desktop e mobile usano buildLevelSections): riga col nome della seconda classe che apre il suo selettore', () => {
        const opened: unknown[] = [];
        const level2 = sections(dual('Cleric', 'Fighter', 5), (...args) => opened.push(args)).find(s => s.level === 2)!;
        const rows = level2.choices.filter(ch => ch.type === 'secondClassFeat');
        expect(rows).toHaveLength(1);
        expect(rows[0].label).toBe('builder.secondClassFeat'.replace('{class}', 'Fighter'));
        // la riga della prima classe c'e' ancora, prima di quella della seconda
        const types = level2.choices.map(ch => ch.type);
        expect(types.indexOf('classFeat')).toBeGreaterThanOrEqual(0);
        expect(types.indexOf('classFeat')).toBeLessThan(types.indexOf('secondClassFeat'));
        rows[0].onClick?.();
        expect(opened).toEqual([['secondClassFeat', 2, 0]]);
        expect(FEAT_PICKER_SLOT.secondClassFeat).toBe('secondClass');
    });

    it('scelta, sostituzione e svuotamento: lo slot della seconda classe non tocca quello della prima', () => {
        const first = classFeatOf('Cleric', 2);
        const second = classFeatOf('Fighter', 2);
        const other = getFeats().find(f => f.category === 'class' && f.level === 2 && f.traits.includes('fighter') && !f.traits.includes('archetype')
            && f.prerequisites.length === 0 && f.id !== second.id)!;
        let c = recalculateCharacter(applyFeatSelection(dual('Cleric', 'Fighter', 5), { feat: first, source: 'class', slotType: 'class', level: 2 }, 0)!);
        c = pick(c, second.id, 2);
        const rows = getFeatSlotRows(c, 2);
        expect(rows.find(r => r.slot.type === 'class')?.feat?.featId).toBe(first.rawId || first.id);
        expect(rows.find(r => r.slot.type === 'secondClass')?.feat?.featId).toBe(second.rawId || second.id);
        expect(findOpenSlotFeatIndex(c, 'secondClass', 2, 0)).toBe(c.feats.findIndex(f => f.slotType === 'secondClass'));
        // sostituzione: un altro talento del Guerriero nello stesso slot
        const replaced = pick(c, other.id, 2);
        expect(replaced.feats.filter(f => f.slotType === 'secondClass').map(f => f.featId)).toEqual([other.rawId || other.id]);
        expect(replaced.feats.some(f => f.slotType === 'class' && f.featId === (first.rawId || first.id))).toBe(true);
        // svuotamento del tipo di slot: solo quelli della seconda classe
        const cleared = clearFeatSlotType(replaced, 'secondClass')!;
        expect(cleared.feats.some(f => f.slotType === 'secondClass')).toBe(false);
        expect(cleared.feats.some(f => f.slotType === 'class')).toBe(true);
    });

    it('variante spenta: il talento resta ma e\' inattivo e la riga dello slot sparisce; riaccesa torna', () => {
        const second = classFeatOf('Fighter', 1);
        const on = pick(dual('Cleric', 'Fighter', 5), second.id, 1);
        const entry = on.feats.find(f => f.slotType === 'secondClass')!;
        expect(getActiveFeats(on)).toContain(entry);
        const off = recalculateCharacter({ ...on, variantRules: { ...on.variantRules, dualClass: false } });
        const offEntry = off.feats.find(f => f.slotType === 'secondClass')!;
        expect(offEntry).toBeDefined();
        expect(isInactiveArchetypeFeat(off, offEntry)).toBe(true);
        expect(getActiveFeats(off).some(f => f.slotType === 'secondClass')).toBe(false);
        expect(getFeatSlotRows(off, 1).some(r => r.slot.type === 'secondClass')).toBe(false);
        const back = recalculateCharacter({ ...off, variantRules: { ...off.variantRules, dualClass: true } });
        expect(getFeatSlotRows(back, 1).find(r => r.slot.type === 'secondClass')?.feat?.featId).toBe(entry.featId);
        expect(getActiveFeats(back).some(f => f.slotType === 'secondClass')).toBe(true);
    });

    it('variante spenta: i talenti concessi da un talento dello slot della seconda classe lo seguono (stessa ricorsione dell\'Archetipo Gratuito)', () => {
        const second = classFeatOf('Fighter', 1);
        const on = pick(dual('Cleric', 'Fighter', 5), second.id, 1);
        const granterId = on.feats.find(f => f.slotType === 'secondClass')!.featId;
        const child: CharacterFeat = { featId: 'battle-medicine', level: 1, source: 'bonus', slotType: 'secondClass', grantedBy: granterId };
        const withChild = { ...on, feats: [...on.feats, child] };
        expect(isInactiveArchetypeFeat(withChild, child)).toBe(false);
        const off = { ...withChild, variantRules: { ...withChild.variantRules, dualClass: false } };
        expect(isInactiveArchetypeFeat(off, child)).toBe(true);
        // un concesso col tipo dello slot ma da un talento ancora attivo (slot di classe) resta attivo
        const first = classFeatOf('Cleric', 2);
        const fromClass = recalculateCharacter(applyFeatSelection(off, { feat: first, source: 'class', slotType: 'class', level: 2 }, 0)!);
        const classChild: CharacterFeat = { ...child, level: 2, grantedBy: first.rawId || first.id };
        expect(isInactiveArchetypeFeat({ ...fromClass, feats: [...fromClass.feats, classChild] }, classChild)).toBe(false);
    });

    it('variante spenta, piano: niente riga dello slot; il talento resta visibile come riga senza slot, segnata inattiva', () => {
        const second = classFeatOf('Fighter', 2);
        const on = pick(dual('Cleric', 'Fighter', 5), second.id, 2);
        const off = recalculateCharacter({ ...on, variantRules: { ...on.variantRules, dualClass: false } });
        const level2 = sections(off).find(s => s.level === 2)!;
        expect(level2.choices.some(ch => ch.type === 'secondClassFeat')).toBe(false);
        const index = off.feats.findIndex(f => f.slotType === 'secondClass');
        const row = level2.choices.find(ch => ch.featEntryIndex === index);
        expect(row?.label).toBe('builder.inactiveFeat');
        expect(row?.staleNote).toBe('feats.inactiveDualClass');
        expect(row?.value).toBe(second.name);
    });

    it('livello giu\' e su: il talento resta e torna nel suo slot', () => {
        const second = classFeatOf('Fighter', 4);
        const at5 = pick(dual('Cleric', 'Fighter', 5), second.id, 4);
        const at2 = recalculateCharacter({ ...at5, level: 2 });
        expect(at2.feats.some(f => f.slotType === 'secondClass' && f.level === 4)).toBe(true);
        const back = recalculateCharacter({ ...at2, level: 5 });
        expect(getFeatSlotRows(back, 4).find(r => r.slot.type === 'secondClass')?.feat?.featId).toBe(second.rawId || second.id);
    });

    it('salvataggio e ricarica: lo slot resta della seconda classe (migrate non lo riscrive)', () => {
        const second = classFeatOf('Fighter', 2);
        const c = pick(dual('Cleric', 'Fighter', 5), second.id, 2);
        const loaded = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(c))));
        const entry = loaded.feats.find(f => f.featId === (second.rawId || second.id)) as CharacterFeat;
        expect(entry).toMatchObject({ slotType: 'secondClass', source: 'class', level: 2 });
        expect(getFeatSlotRows(loaded, 2).find(r => r.slot.type === 'secondClass')?.feat).toBe(entry);
    });

    it('stampa: la riga dello slot della seconda classe, a destra con quelli di classe', () => {
        const second = classFeatOf('Fighter', 2);
        const c = pick(dual('Cleric', 'Fighter', 5), second.id, 2);
        const level2 = getFeatsByLevel(c, 'en').find(l => l.level === 2)!;
        const slot = level2.slots.find(s => s.type === 'secondClass');
        expect(slot?.name).toBe(second.name);
    });
});

describe('Dual Class: prerequisiti con la seconda classe', () => {
    it('la musa della seconda classe soddisfa i talenti che la chiedono (Guerriero + Bardo maestro)', () => {
        const feat = getFeats().find(f => f.traits.includes('bard') && f.prerequisites.some(p => /^maestro muse$/i.test(p.trim())))!;
        expect(feat, 'talento del Bardo che chiede la musa maestro').toBeDefined();
        const withMuse = dual('Fighter', 'Bard', 8, { secondaryClassSpecializationId: 'muse_maestro' });
        expect(checkPrerequisites(feat, withMuse).met).toBe(true);
        expect(checkPrerequisites(feat, dual('Fighter', 'Bard', 8, { secondaryClassSpecializationId: 'muse_enigma' })).met).toBe(false);
        expect(checkPrerequisites(feat, { ...withMuse, variantRules: { ...withMuse.variantRules, dualClass: false } }).met).toBe(false);
    });

    it('un privilegio della seconda classe soddisfa i talenti che lo chiedono, senza avviso (Mago + Ladro: Sly Striker, attacco furtivo)', () => {
        const feat = getFeats().find(f => f.name === 'Sly Striker')!;
        expect(feat.prerequisites.map(p => p.toLowerCase())).toContain('sneak attack');
        const c = dual('Wizard', 'Rogue', 8);
        const withSneak = checkPrerequisites(feat, c);
        expect(withSneak.met).toBe(true);
        expect((withSneak.warnings ?? []).map(w => w.toLowerCase())).not.toContain('sneak attack');
        const off = checkPrerequisites(feat, { ...c, variantRules: { ...c.variantRules, dualClass: false } });
        expect(off.met).toBe(false);
        expect(off.unmet).toEqual(['sneak attack']);
    });

    it('la specializzazione di un\'altra classe non soddisfa per nome (Barbaro furia + Evocatore con eidolon drago: «dragon instinct» no)', () => {
        const feat = getFeats().find(f => f.name === 'Draconic Arrogance')!;
        expect(feat.prerequisites.map(p => p.toLowerCase())).toContain('dragon instinct');
        const dragonEidolon = getSpecializationsForClass(getClassIdByName('Summoner')!).flatMap(t => t.options).find(o => /dragon/i.test(o.name))!;
        expect(dragonEidolon, 'eidolon drago').toBeDefined();
        const c = dual('Barbarian', 'Summoner', 2, { classSpecializationId: 'instinct_fury', secondaryClassSpecializationId: dragonEidolon.id });
        expect(checkPrerequisites(feat, c).met).toBe(false);
        // e al contrario: l'istinto del drago del Barbaro seconda classe soddisfa
        const swapped = dual('Summoner', 'Barbarian', 2, { classSpecializationId: dragonEidolon.id, secondaryClassSpecializationId: 'instinct_dragon' });
        expect(checkPrerequisites(feat, swapped).met).toBe(true);
    });

    it('un «no» verificato della prima classe non diventa un avviso per la seconda (Barbaro furia + Guerriero o Evocatore senza eidolon)', () => {
        const feat = getFeats().find(f => f.name === 'Draconic Arrogance')!;
        expect(checkPrerequisites(feat, dual('Barbarian', 'Fighter', 2, { classSpecializationId: 'instinct_fury' })).met).toBe(false);
        expect(checkPrerequisites(feat, dual('Barbarian', 'Summoner', 2, { classSpecializationId: 'instinct_fury', secondaryClassSpecializationId: undefined })).met).toBe(false);
    });

    it('la Dedizione della prima classe resta esclusa anche con la variante accesa (Guerriero + Mago)', () => {
        const dedication = getFeats().find(f => f.name === 'Fighter Dedication')!;
        expect(checkPrerequisites(dedication, dual('Fighter', 'Wizard', 2)).met).toBe(false);
    });

    it('la Dedizione della seconda classe non si puo\' prendere: e\' una classe propria (Guerriero + Mago)', () => {
        const dedication = getFeats().find(f => f.name === 'Wizard Dedication')!;
        const c = dual('Fighter', 'Wizard', 2);
        expect(isOwnClassDedication(c, dedication)).toBe(true);
        expect(checkPrerequisites(dedication, c).met).toBe(false);
        expect(isOwnClassDedication({ ...c, variantRules: { ...c.variantRules, dualClass: false } }, dedication)).toBe(false);
    });
});
