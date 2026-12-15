import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Character } from '../types/character';
import { getFeats } from '../data/pf2e-loader';
import { pickFeat, pickHeritageFeat, removeFeat, selectHeritage, type FeatPickerPlace } from './featActions';

const investigator = (): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures/Q19b-investigatore-L9.json'), 'utf8'));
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
        expect(out.feats.filter(f => f.source === 'heritage')).toHaveLength(1);
        expect(has(out, 'fleet')).toBe(false);
    });
});
