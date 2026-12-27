import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import { parseFeatChoices } from './featChoiceParsing';
import { foundryOptionLabelTranslationsIt } from '../data/translations';
import { getAncestryGrantedActionNames } from './featGrantedActions';
import { getEnvenomDebilitations, getEnvenomDebilitationsHtml } from './vishkanyaVenom';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const labels = { language: 'en', t: (k: string) => k, getName: (e: { name: string }) => e.name } as never;
const entry = (name: string, choices: string[] | undefined, level: number, useSlug = false) =>
    ({ featId: useSlug ? feat(name).id : (feat(name).rawId || feat(name).id), level, source: 'ancestry', slotType: 'ancestry', choices }) as never;

const vishkanya = (level: number, feats: Character['feats'], ancestry = 'Vishkanya'): Character => ({
    ...createEmptyCharacter(),
    classId: classes.find(c => c.name === 'Fighter')!.id,
    ancestryId: ancestries.find(a => a.name === ancestry)!.id,
    level,
    feats,
}) as Character;

describe('B327: Stronger Debilitating Venom choice', () => {
    it('is a ChoiceSet with the four debilitations, different for each copy', () => {
        const choice = parseFeatChoices(feat('Stronger Debilitating Venom'));
        expect(choice).toHaveLength(1);
        expect(choice[0].options?.map(o => o.value).sort()).toEqual(['bungling', 'devitalizing', 'nauseating', 'weakening']);
        expect(choice[0].distinctOwnerFeatId).toBe(feat('Stronger Debilitating Venom').id);
    });

    it('the second copy does not offer the debilitation of the first', () => {
        const c = recalculateCharacter(vishkanya(13, [
            entry('Stronger Debilitating Venom', ['bungling'], 13),
            entry('Stronger Debilitating Venom', undefined, 13),
        ]));
        const values = (i: number) => getFeatPlanChoices(c, labels).filter(p => p.parentId === `feat-${i}`).flatMap(p => p.options.map(o => o.value));
        expect(values(0)).toContain('bungling');
        expect(values(1).sort()).toEqual(['devitalizing', 'nauseating', 'weakening']);
    });

    it('Debilitating Venom offers Hampering or Stumbling (the other one on a second copy)', () => {
        const choice = parseFeatChoices(feat('Debilitating Venom'));
        expect(choice[0].options?.map(o => o.value).sort()).toEqual(['hampering', 'stumbling']);
        expect(choice[0].distinctOwnerFeatId).toBe(feat('Debilitating Venom').id);
    });
});

describe('B327: Italian names of the debilitations', () => {
    it('every option label has its Italian name (user decision 2026-11-15)', () => {
        const options = [...parseFeatChoices(feat('Debilitating Venom')), ...parseFeatChoices(feat('Stronger Debilitating Venom'))].flatMap(c => c.options ?? []);
        expect(options).toHaveLength(6);
        const names = options.map(o => foundryOptionLabelTranslationsIt[o.label]);
        expect(names.sort()).toEqual(['Destabilizzante', 'Impacciante', 'Indebolente', 'Intralciante', 'Nauseante', 'Prosciugante']);
    });
});

describe('B327: Envenom exposes the chosen debilitations', () => {
    it('Vishkanya gets the Envenom action from Innate Venom; other ancestries do not', () => {
        expect(getAncestryGrantedActionNames(vishkanya(1, []))).toEqual(new Set(['envenom']));
        expect(getAncestryGrantedActionNames(vishkanya(1, [], 'Human'))).toEqual(new Set());
    });

    it('lists the debilitation chosen with Stronger Debilitating Venom (Foundry _id or slug) with its damage reduction', () => {
        for (const useSlug of [false, true]) {
            const c = vishkanya(13, [entry('Stronger Debilitating Venom', ['devitalizing'], 13, useSlug)]);
            expect(getEnvenomDebilitations(c)).toEqual([expect.objectContaining({ id: 'devitalizing', dice: 3, level: 13 })]);
        }
    });

    it('lists Debilitating Venom picks too, without damage reduction, and several copies together', () => {
        const c = vishkanya(13, [
            entry('Debilitating Venom', ['stumbling'], 5),
            entry('Stronger Debilitating Venom', ['bungling'], 13),
            entry('Stronger Debilitating Venom', ['weakening'], 13),
        ]);
        expect(getEnvenomDebilitations(c).map(d => [d.id, d.dice])).toEqual([['stumbling', 0], ['bungling', 1], ['weakening', 1]]);
    });

    it('without the feats, with an empty pick or above the character level nothing changes', () => {
        expect(getEnvenomDebilitations(vishkanya(13, []))).toEqual([]);
        expect(getEnvenomDebilitationsHtml(vishkanya(13, []), 'en')).toBe('');
        expect(getEnvenomDebilitations(vishkanya(13, [entry('Stronger Debilitating Venom', undefined, 13)]))).toEqual([]);
        expect(getEnvenomDebilitations(vishkanya(9, [entry('Stronger Debilitating Venom', ['bungling'], 13)]))).toEqual([]);
        expect(getEnvenomDebilitations(vishkanya(13, [entry('Stronger Debilitating Venom', ['not-a-debilitation'], 13)]))).toEqual([]);
    });

    it('the Envenom card text shows the damage reduction and the three stages', () => {
        const c = vishkanya(13, [entry('Stronger Debilitating Venom', ['bungling'], 13)]);
        const html = getEnvenomDebilitationsHtml(c, 'en');
        expect(html).toContain('Bungling');
        expect(html).toContain('Reduce damage by 1 die');
        expect(html).toContain('Stage 1</strong> no effect');
        expect(html).toContain('Stage 2</strong> Clumsy 1');
        expect(html).toContain('Stage 3</strong> Clumsy 2');
        const weak = getEnvenomDebilitationsHtml(vishkanya(13, [entry('Stronger Debilitating Venom', ['weakening'], 13)]), 'en');
        expect(weak).toContain('Stage 1</strong> Enfeebled 1');
    });

    it('Italian text uses condition names and metres, never feet', () => {
        const c = vishkanya(13, [entry('Debilitating Venom', ['hampering'], 5), entry('Stronger Debilitating Venom', ['nauseating'], 13)]);
        const html = getEnvenomDebilitationsHtml(c, 'it');
        expect(html).toContain('<strong>Intralciante</strong>');
        expect(html).toContain('<strong>Nauseante</strong>');
        expect(html).toContain('Nauseato 1');
        expect(html).toContain('Nauseato 2');
        expect(html).toContain('penalità di status di –1,5 m alla Velocità');
        expect(html).toContain('penalità di status di –3 m alla Velocità');
        expect(html).not.toMatch(/\bft\b|piedi|status penalty/);
    });

    it('Hampering penalties are status penalties, with the minus sign (English in feet)', () => {
        const html = getEnvenomDebilitationsHtml(vishkanya(5, [entry('Debilitating Venom', ['hampering'], 5)]), 'en');
        expect(html).toContain('Stage 1</strong> –5 ft status penalty to Speed');
        expect(html).toContain('Stage 3</strong> –10 ft status penalty to Speed');
    });

    it('Stumbling stage 3 has an untyped Speed penalty (the feat says "a –5-foot penalty to Speed")', () => {
        const c = vishkanya(5, [entry('Debilitating Venom', ['stumbling'], 5)]);
        const en = getEnvenomDebilitationsHtml(c, 'en');
        expect(en).toContain('Stage 3</strong> Off-Guard and –5 ft penalty to Speed');
        expect(en).not.toContain('status');
        const it = getEnvenomDebilitationsHtml(c, 'it');
        expect(it).toContain('penalità di –1,5 m alla Velocità');
        expect(it).not.toContain('di status');
        expect(it).not.toMatch(/status|\bft\b|piedi/);
    });
});
