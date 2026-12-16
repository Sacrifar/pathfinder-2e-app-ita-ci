import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Character } from '../types/character';
import { createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getHeritages } from '../data/pf2e-loader';
import { parseGrantedItems } from './featChoiceParsing';
import { setFeatPlanChoice } from './featPlanChoices';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatSlotRows } from './featSlotRows';
import { withoutRemovedFeat } from './backgroundItemFeats';
import { pickFeat, pickHeritageFeat, removeFeat, selectHeritage, type FeatPickerPlace } from './featActions';

const fixture = (name: string): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', name + '.json'), 'utf8'));
const investigator = () => fixture('Q19b-investigatore-L9');
const feat = (id: string) => getFeats().find(f => f.id === id)!;
const place = (over: Partial<FeatPickerPlace> = {}): FeatPickerPlace =>
    ({ selectionType: 'skillFeat', selectionLevel: 2, selectionSlotIndex: 0, entryIndex: null, ...over });
const has = (c: Character, id: string) => c.feats.some(f => f.featId === id || f.featId === feat(id).rawId);

/** Ogni funzione restituisce una scheda nuova: quella ricevuta resta com'era */
function untouched<T>(run: (c: Character) => T, character = investigator()): T {
    const copy = structuredClone(character);
    const result = run(character);
    expect(character).toEqual(copy);
    return result;
}

describe('featActions', () => {
    it('pickFeat scrive nel posto aperto', () => {
        const out = untouched(c => pickFeat(c, place(), { feat: feat('cat-fall'), source: 'skill' }))!;
        expect(has(out, 'cat-fall')).toBe(true);
        expect(has(out, 'additional-lore')).toBe(false);
    });

    it('pickFeat oltre i posti standard segna la voce come posto aggiunto', () => {
        const extra = { ...investigator(), extraFeatSlots: [{ type: 'skill' as const, level: 2 }] };
        const added = (slot: number) => untouched(c => pickFeat(c, place({ selectionSlotIndex: slot }), { feat: feat('cat-fall'), source: 'skill' }), extra)!
            .feats.find(f => f.featId === 'cat-fall' || f.featId === feat('cat-fall').rawId);
        expect(added(1)?.customSlot).toBe(true);
        expect(added(0)?.customSlot).toBeUndefined();
    });

    it('pickFeat sulla voce concessa dalla specializzazione torna null (la pagina non ci arriva: la voce è bloccata prima)', () => {
        const index = investigator().feats.findIndex(f => f.featId === 'quick-identification');
        const out = untouched(c => pickFeat(c, place({ selectionLevel: 1, entryIndex: index }), { feat: feat('cat-fall'), source: 'skill' }));
        expect(out).toBeNull();
    });

    it.each([
        ['talento che non esiste', 'non-esiste'],
        ['talento presente solo come copia concessa', 'cooperative-nature'],
    ])('removeFeat non ha nulla da togliere: %s', (_name, id) => {
        expect(untouched(c => removeFeat(c, place(), id))).toBeNull();
    });

    it('removeFeat toglie il talento del posto aperto', () => {
        const out = untouched(c => removeFeat(c, place(), 'additional-lore'))!;
        expect(has(out, 'additional-lore')).toBe(false);
    });

    it('removeFeat accetta lo _id appena scritto da pickFeat', () => {
        const added = pickFeat(investigator(), place(), { feat: feat('cat-fall'), source: 'skill' })!;
        const id = added.feats.find(f => f.source === 'skill' && f.level === 2)!.featId;
        expect(id).toBe(feat('cat-fall').rawId);
        const out = untouched(c => removeFeat(c, place(), id), added);
        expect(out).not.toBeNull();
        expect(has(out!, 'cat-fall')).toBe(false);
    });

    it('removeFeat salta Quick Identification prima del posto e conserva la Conoscenza di livello 2', () => {
        const c = investigator();
        const other = c.feats.find(f => f.featId === 'additional-lore')!;
        const start: Character = {
            ...c, extraFeatSlots: [{ type: 'skill', level: 1 }],
            feats: [...c.feats, { ...other, level: 1, choices: ['Sailing'], choiceMap: { lore: 'Sailing' } }],
        };
        const out = untouched(s => removeFeat(s, place({ selectionLevel: 1 }), 'additional-lore'), start)!;
        expect(out.feats.filter(f => f.featId === other.featId)).toEqual([other]);
        expect(has(out, 'quick-identification')).toBe(true);
    });

    const training = (): Character => {
        const c = investigator();
        return {
            ...c,
            feats: [
                ...c.feats.filter(f => !['natural-skill', 'toughness'].includes(f.featId)),
                { featId: feat('general-training').rawId!, level: 1, source: 'ancestry', slotType: 'ancestry', choiceMap: { feat: 'toughness' } },
                { featId: 'toughness', level: 1, source: 'bonus', slotType: 'ancestry', grantedBy: 'general-training' },
            ],
        };
    };

    it('dal piano del 1° con Fleet di retaggio rimuove solo General Training e Toughness del 1°', () => {
        const c = training();
        const row = getFeatSlotRows(c, 1).find(r => r.slot.type === 'ancestry')!;
        expect(c.feats[0]).toMatchObject({ featId: 'fleet', source: 'heritage' });
        expect(row.feat?.featId).toBe(feat('general-training').rawId);
        const slot = place({ selectionType: 'ancestryFeat', selectionLevel: 1, selectionSlotIndex: row.slotIndex });
        const out = untouched(s => removeFeat(s, slot, 'general-training'), c)!;
        expect(out.feats.filter(f => f.source === 'ancestry' && f.level === 1)).toEqual([]);
        expect(has(out, 'toughness')).toBe(false);
        expect(out.feats).toContainEqual(c.feats[0]);
        expect(out.feats.filter(f => f.level === 5)).toEqual(c.feats.filter(f => f.level === 5));
        expect(out.buffs?.filter(b => b.selector === 'initiative' && b.bonus === 2)).toHaveLength(1);
    });

    it.each([
        ['background', { featId: 'forager', source: 'bonus' }],
        ['classe', { featId: 'quick-identification', source: 'class', grantedBy: 'specialization:method_esoterica' }],
    ] as const)('dal piano salta la concessione di %s prima del posto e conserva la seconda copia', (_name, grant) => {
        const c = investigator();
        const other = c.feats.find(f => f.featId === 'additional-lore')!;
        const first = { ...other, level: 1, choices: ['Sailing'], choiceMap: { lore: 'Sailing' } };
        const start: Character = {
            ...c, extraFeatSlots: [{ type: 'skill', level: 1 }],
            feats: [{ ...grant, level: 1, slotType: 'skill' }, first, ...c.feats.filter(f => f.featId !== grant.featId)],
        };
        const row = getFeatSlotRows(start, 1).find(r => r.slot.type === 'skill')!;
        expect(row.feat).toBe(first);
        const out = untouched(s => removeFeat(s, place({ selectionLevel: 1, selectionSlotIndex: row.slotIndex }), other.featId), start)!;
        expect(out.feats.filter(f => f.featId === other.featId)).toEqual([other]);
        expect(has(out, grant.featId)).toBe(true);
    });

    it.each([
        ['Dedizione', 'wrestler-dedication', 'titan-wrestler'],
        ['bonus', 'deceptive-tactics', 'lengthy-diversion'],
    ])('dal piano salta la concessione di %s prima del secondo posto di classe', (_name, parent, child) => {
        const base: Character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Commander')!, level: 10,
            extraFeatSlots: [{ type: 'class', level: 8 }],
        };
        const slot = (selectionLevel: number, selectionSlotIndex = 0) => place({ selectionType: 'classFeat', selectionLevel, selectionSlotIndex });
        const take = (c: Character, id: string, level: number, skillMastery?: string, index = 0) =>
            pickFeat(c, slot(level, index), {
                feat: feat(id), source: 'class', grantedItems: parseGrantedItems(feat(id)),
                choices: skillMastery ? { skillMastery } : undefined,
            })!;
        const granted = take(take(base, 'rogue-dedication', 2), parent, 8);
        const first = untouched(s => take(s, 'skill-mastery', 8, 'cat-fall', 1), granted);
        const c = untouched(s => take(s, 'skill-mastery', 10, 'battle-medicine'), first);
        const row = getFeatSlotRows(c, 8).filter(r => r.slot.type === 'class')[1];
        expect(row.feat?.choiceMap?.skillMastery).toBe('cat-fall');
        const bonus = c.feats.find(f => f.featId === child)!;
        expect(bonus).toMatchObject({ level: 8, slotType: 'class', grantedBy: parent });
        expect(c.feats.indexOf(bonus)).toBeLessThan(c.feats.indexOf(row.feat!));
        expect(has(c, 'cat-fall')).toBe(true);
        const out = untouched(s => removeFeat(s, slot(8, row.slotIndex), 'skill-mastery'), c)!;
        expect(out.feats).toContainEqual(bonus);
        expect(out.archetypeDedications?.rogue?.featsCount).toBe(2);
        expect(has(out, 'cat-fall')).toBe(false);
        expect(out.feats.filter(f => f.featId === feat('skill-mastery').rawId).map(f => f.level)).toEqual([10]);
        expect(out.feats.find(f => f.featId === 'battle-medicine')).toMatchObject({ grantedBy: 'skill-mastery', level: 10 });
    });

    it('posto non trovato: una casella vuota non rimuove nessuna copia né le sue concessioni', () => {
        const c = training();
        const id = 'general-training';
        expect(withoutRemovedFeat(c, id, feat(id), undefined)).toBe(c.feats);
        expect(untouched(s => removeFeat(s, place({ selectionType: 'ancestryFeat', selectionLevel: 1, selectionSlotIndex: 1 }), id), c)).toBeNull();
    });

    it('posto non trovato: se la riga del piano contiene un altro talento la scheda resta identica', () => {
        const c = training();
        const row = getFeatSlotRows(c, 9).find(r => r.slot.type === 'ancestry')!;
        expect(row.feat?.featId).toBe('multitalented');
        const slot = place({ selectionType: 'ancestryFeat', selectionLevel: 9, selectionSlotIndex: row.slotIndex });
        expect(untouched(s => removeFeat(s, slot, 'general-training'), c)).toBeNull();
    });

    it('removeFeat toglie solo General Training di livello 5 e la sua scelta', () => {
        const c = investigator();
        const start: Character = {
            ...c, heritageId: undefined, heritageChoice: undefined,
            feats: [
                ...c.feats.filter(f => f.source !== 'heritage' && f.featId !== 'natural-skill'),
                { featId: feat('general-training').rawId!, level: 1, source: 'ancestry', slotType: 'ancestry', choiceMap: { feat: 'fleet' } },
                { featId: 'fleet', level: 1, source: 'bonus', slotType: 'ancestry', grantedBy: 'general-training' },
            ],
        };
        const out = untouched(s => removeFeat(s, place({ selectionType: 'ancestryFeat', selectionLevel: 5 }), 'general-training'), start)!;
        expect(out.feats.filter(f => f.grantedBy === 'general-training')).toEqual([start.feats[start.feats.length - 1]]);
        expect(has(out, 'general-training')).toBe(true);
        expect(has(out, 'incredible-initiative')).toBe(false);
    });

    it('removeFeat conserva Titan Wrestler comprato prima di Wrestler Dedication', () => {
        const c = fixture('Q09-automa-augmentation-L17');
        const slot = place({ selectionType: 'classFeat', selectionLevel: 6 });
        const dedication = feat('wrestler-dedication');
        const start = pickFeat(c, slot, { feat: dedication, source: 'class', grantedItems: parseGrantedItems(dedication) })!;
        const out = untouched(s => removeFeat(s, slot, dedication.id), start)!;
        expect(has(out, dedication.id)).toBe(false);
        expect(out.feats.filter(f => f.featId === 'titan-wrestler')).toEqual([c.feats.find(f => f.featId === 'titan-wrestler')]);
    });

    it('selectHeritage elimina la Dedizione di Elfo Antico e il talento Inventor solo cambiando retaggio', () => {
        const elf = fixture('Q22e-elfo-antico-L1');
        const dedication = feat('inventor-dedication');
        const start = pickHeritageFeat(elf, dedication.id, { feat: dedication, grantedItems: parseGrantedItems(dedication) })!;
        const same = untouched(c => selectHeritage(c, elf.heritageId!), start);
        expect(same.feats.find(f => f.featId === 'inventor')).toMatchObject({ grantedBy: dedication.id, level: 1 });
        const other = getHeritages().find(h => h.ancestrySlug === 'elf' && h.id !== elf.heritageId)!;
        const out = untouched(c => selectHeritage(c, other.id), same);
        expect(has(out, dedication.id)).toBe(false);
        expect(has(out, 'inventor')).toBe(false);
        expect(out.archetypeDedications?.inventor).toBeUndefined();
    });

    it.each(['rimozione', 'sostituzione', 'cambio della scelta'])('%s di Ancestral Paragon elimina la catena e il +2 all’iniziativa', action => {
        const slot = place({ selectionType: 'generalFeat', selectionLevel: 3 });
        const paragon = feat('ancestral-paragon');
        const base = fixture('DC2-guerriero-mago-L5');
        const picked = pickFeat(base, slot, { feat: paragon, source: 'general', grantedItems: parseGrantedItems(paragon) })!;
        const index = picked.feats.findIndex(f => f.featId === paragon.rawId);
        const first = setFeatPlanChoice(picked, index, 'ancestralParagon', 'general-training');
        const child = first.feats.findIndex(f => f.featId === 'general-training');
        const start = recalculateCharacter(setFeatPlanChoice(first, child, 'feat', 'incredible-initiative'));
        const bonus = (c: Character) => c.buffs?.filter(b => b.selector === 'initiative' && b.bonus === 2) ?? [];
        expect(bonus(start)).toHaveLength(1);
        const out = untouched(c => {
            if (action === 'rimozione') return removeFeat(c, slot, paragon.id)!;
            if (action === 'sostituzione') return pickFeat(c, slot, { feat: feat('toughness'), source: 'general' })!;
            return recalculateCharacter(setFeatPlanChoice(c, index, 'ancestralParagon', 'cooperative-nature'));
        }, start);
        expect(has(out, 'general-training')).toBe(false);
        expect(has(out, 'incredible-initiative')).toBe(false);
        expect(bonus(out)).toEqual([]);
        if (action === 'sostituzione') expect(has(out, 'toughness')).toBe(true);
        if (action === 'cambio della scelta') expect(has(out, 'cooperative-nature')).toBe(true);
    });

    it('selectHeritage tiene le scelte solo se il retaggio è lo stesso', () => {
        const start = { ...investigator(), heritageSkillChoice: 'Arcana' };
        expect(untouched(c => selectHeritage(c, c.heritageId!), start).heritageSkillChoice).toBe('Arcana');
        expect(untouched(c => selectHeritage(c, 'altro-retaggio'), start).heritageSkillChoice).toBeUndefined();
    });

    it.each([
        ['senza retaggio', { ...investigator(), heritageId: undefined }, { feat: feat('diehard') }],
        ['senza talento scelto', investigator(), undefined],
        ['lo stesso talento di prima', investigator(), { feat: feat('fleet') }],
    ])('pickHeritageFeat non cambia nulla: %s', (_name, start, pick) => {
        expect(untouched(c => pickHeritageFeat(c, 'fleet', pick), start as Character)).toBeNull();
    });

    it('pickHeritageFeat sostituisce il talento del retaggio precedente', () => {
        const out = untouched(c => pickHeritageFeat(c, 'diehard', { feat: feat('diehard') }))!;
        expect(out.heritageChoice).toBe('diehard');
        expect(out.feats.filter(f => f.source === 'heritage')).toEqual([
            expect.objectContaining({ featId: feat('diehard').rawId, level: 1, slotType: 'ancestry', grantedBy: out.heritageId }),
        ]);
        expect(has(out, 'fleet')).toBe(false);
    });
});
