/**
 * Piano di Creazione: un talento messo da parte da una variante spenta (Classe Doppia, Archetipo Gratuito) resta (si può riaccendere),
 * ma la sua riga dice che è inattivo e le sue sotto-scelte non chiedono nulla (QA finale 7ac4e79cd, FL6).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character, CharacterFeat } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { buildLevelSections, countPendingChoices, isChoicePending } from './levelSections';

const feat = (name: string) => getFeats().find(f => f.name === name)!;
const entry = (name: string, level: number, slotType: CharacterFeat['slotType']): CharacterFeat =>
    ({ featId: feat(name).rawId || feat(name).id, level, source: slotType === 'skill' ? 'skill' : 'class', slotType });

function fighterRogue(feats: CharacterFeat[], dualClass = true, freeArchetype = false): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter({
        ...c, id: 'fl6', level: 6, classId: getClassIdByName('Fighter')!, secondaryClassId: getClassIdByName('Rogue')!,
        variantRules: { ...c.variantRules, dualClass, freeArchetype }, feats,
    });
}

const sections = (c: Character) => buildLevelSections({
    character: c, t: (k: string) => k, language: 'en', getName: (e: { name: string }) => e.name, choiceSummary: () => '',
    ancestryName: '', className: 'Fighter', secondaryClassName: 'Rogue', backgroundName: '', heritageName: '',
    onOpenSelection: () => undefined, onOpenFeatBrowser: () => undefined,
} as unknown as Parameters<typeof buildLevelSections>[0]);

const rowsOf = (c: Character, name: string) => {
    const index = c.feats.findIndex(f => f.featId === (feat(name).rawId || feat(name).id));
    const rows = sections(c).flatMap(s => s.choices);
    return { row: rows.find(r => r.featEntryIndex === index), children: rows.filter(r => r.parentId === `feat-${index}`) };
};

const toggle = (c: Character, dualClass: boolean) => recalculateCharacter({ ...c, variantRules: { ...c.variantRules, dualClass } });

describe('piano: talento di una variante spenta', () => {
    const on = () => fighterRogue([entry('Assurance', 3, 'skill')]);

    it('Guerriero + Ladro 6°, Sicurezza al 3° (slot di abilità dato solo dal Ladro): variante accesa, riga dello slot e scelta richiesta', () => {
        const { row, children } = rowsOf(on(), 'Assurance');
        expect(row?.label).toBe('builder.skillFeat');
        expect(row?.staleNote).toBeUndefined();
        expect(children).toHaveLength(1);
        expect(children[0].choiceRequired).toBe(true);
    });

    it('variante spenta: riga «Talento inattivo» col motivo, sotto-scelta non richiesta e fuori dal conteggio', () => {
        const off = toggle(on(), false);
        const { row, children } = rowsOf(off, 'Assurance');
        expect(row).toMatchObject({ label: 'builder.inactiveFeat', staleNote: 'feats.inactiveDualClass', required: false });
        expect(children).toHaveLength(1);
        expect(children[0].choiceRequired).toBe(false);
        expect([row!, ...children].filter(isChoicePending)).toEqual([]);
        const without = fighterRogue([], false);
        expect(countPendingChoices(sections(off), 6)).toBe(countPendingChoices(sections(without), 6));
    });

    it('riaccesa: tornano la riga dello slot e la richiesta; la scelta fatta prima resta anche a variante spenta', () => {
        expect(rowsOf(toggle(toggle(on(), false), true), 'Assurance').children[0].choiceRequired).toBe(true);
        const picked = on();
        picked.feats[0] = { ...picked.feats[0], choices: ['athletics'], choiceMap: { assurance: 'athletics' } };
        const off = rowsOf(toggle(recalculateCharacter(picked), false), 'Assurance');
        expect(off.children[0].value).toBeTruthy();
        expect(off.row?.label).toBe('builder.inactiveFeat');
    });

    it('Archetipo Gratuito spento: stessa riga, col suo motivo', () => {
        const c = fighterRogue([entry('Wizard Dedication', 2, 'archetype')], true, false);
        const { row, children } = rowsOf(c, 'Wizard Dedication');
        expect(row).toMatchObject({ label: 'builder.inactiveFeat', staleNote: 'feats.inactiveFreeArchetype' });
        expect(children.filter(isChoicePending)).toEqual([]);
    });
});
