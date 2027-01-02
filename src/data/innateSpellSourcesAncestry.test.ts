import { describe, it, expect } from 'vitest';
import { getFeats, getHeritages, getSpells } from './pf2e-loader';
import { ANCESTRY_INNATE_SPELL_SOURCES } from './innateSpellSourcesAncestry';
import { INNATE_SPELL_SOURCES, getInnateSpellsFromSource, getAllInnateSpellsForCharacter } from './innateSpellSources';
import { parseFeatChoices } from '../utils/featChoiceParsing';
import { getChoiceOptions } from '../utils/featChoiceOptions';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { createEmptyCharacter } from '../types';

const featIds = new Set(getFeats().map(f => f.rawId || f.id));
const heritageIds = new Set(getHeritages().map(h => h.id));
const spellIds = new Set(getSpells().map(s => s.id));
const byName = (name: string) => Object.values(ANCESTRY_INNATE_SPELL_SOURCES).find(s => s.name === name)!;
const spellName = (id: string) => getSpells().find(s => s.id === id)?.name;

describe('ANCESTRY_INNATE_SPELL_SOURCES', () => {
    it('is merged into INNATE_SPELL_SOURCES', () => {
        for (const id of Object.keys(ANCESTRY_INNATE_SPELL_SOURCES)) {
            expect(INNATE_SPELL_SOURCES[id]).toBe(ANCESTRY_INNATE_SPELL_SOURCES[id]);
        }
    });

    it('every key is a real feat/heritage id equal to source.id, and every spell exists', () => {
        for (const [key, src] of Object.entries(ANCESTRY_INNATE_SPELL_SOURCES)) {
            expect(src.id).toBe(key);
            const known = src.type === 'heritage' ? heritageIds.has(key) : featIds.has(key);
            expect(known, `${src.name} (${key}) is not a real ${src.type}`).toBe(true);
            if (Array.isArray(src.spells)) {
                for (const g of src.spells) expect(spellIds.has(g.spellId), `${src.name}: ${g.spellId}`).toBe(true);
            }
        }
    });

    // The row's `source` text is this name (SpellsPanel and the pickers show it when the heritage is not looked up by id)
    it('every heritage row is named like the heritage it points at', () => {
        const names = new Map(getHeritages().map(h => [h.id, h.name]));
        const wrong = Object.values(INNATE_SPELL_SOURCES)
            .filter(src => src.type === 'heritage' && names.has(src.id) && src.name !== names.get(src.id))
            .map(src => `${src.name} → ${names.get(src.id)}`);
        expect(wrong).toEqual([]);
    });

    it('does not override pre-existing registry entries', () => {
        const base = Object.keys(INNATE_SPELL_SOURCES).filter(k => !(k in ANCESTRY_INNATE_SPELL_SOURCES));
        expect(base.length).toBeGreaterThan(20);
    });

    it('spot checks', () => {
        const grants = (name: string) => (byName(name).spells as { spellId: string; frequency: string; tradition: string; heightenedRank?: number }[])
            .map(g => `${spellName(g.spellId)}|${g.frequency}|${g.tradition}`);
        expect(grants('Rat Magic')).toEqual(['Animal Messenger|once-per-day|primal']);
        expect(grants("Mariner's Fire")).toEqual(['Ignition|at-will|primal']);
        expect(grants("Storm's Lash")).toEqual(['Electric Arc|at-will|primal']);
        expect(grants('Duskwalker Magic')).toEqual(['Augury|once-per-day|divine', 'Peaceful Rest|once-per-day|divine']);
        expect(grants('Terrorize')).toEqual(['Fear|once-per-hour|primal']);
        const out = getInnateSpellsFromSource(byName('Rat Magic').id, 'feat');
        expect(out).toHaveLength(1);
        expect(out[0].maxUses).toBe(1);
    });

    it('Summon Air Elemental grants a fixed rank-5 primal spell, gated by the selected feat level', () => {
        for (const featId of ['569SxRBvTCDiHlbW', 'summon-air-elemental']) {
            const character = { level: 20, feats: [{ featId, level: 13 }] };
            const grants = getAllInnateSpellsForCharacter(character);
            expect(grants).toHaveLength(1);
            expect(grants[0]).toMatchObject({ spellId: 'lpT6LotUaQPfinjj', tradition: 'primal', heightenedRank: 5, maxUses: 1 });
            expect(getAllInnateSpellsForCharacter({ ...character, level: 12 })).toEqual([]);
            expect(getAllInnateSpellsForCharacter(character)).toEqual(grants);
        }
    });

    it('every spell offered by a selection filter exists', () => {
        for (const src of Object.values(ANCESTRY_INNATE_SPELL_SOURCES)) {
            const sels = [...(src.spellSelections ?? []).map(x => x.filter), ...(src.spellSelection?.filter ? [src.spellSelection.filter] : [])];
            for (const f of sels) for (const id of f.spellIds ?? []) expect(spellIds.has(id), `${src.name}: ${id}`).toBe(true);
        }
    });
});

describe('choice-based ancestry feats (spell and/or tradition picked by the player)', () => {
    const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
    const feat = (name: string) => byName(name).id;
    const grants = (name: string, choiceMap?: Record<string, string>, extra: Partial<Parameters<typeof getAllInnateSpellsForCharacter>[0]> = {}) =>
        getAllInnateSpellsForCharacter({ level: 20, ...extra, feats: [{ featId: feat(name), level: 1, choiceMap, choices: choiceMap ? Object.values(choiceMap) : undefined }, ...(extra.feats ?? [])] });

    it('registers every Player Core / PC2 choice feat', () => {
        for (const n of ['Otherworldly Acumen', 'Cautious Curiosity', 'Hag Magic', 'Celestial Magic', 'Fiendish Magic', 'Extraplanar Supplication',
            'Summon Nephilim Kin', 'Trickster Tengu', 'Evolved Spellhorn', 'Resplendent Spellhorn', 'Call of the Green Man', 'Draconic Veil',
            'Form of the Dragon', 'Bone Investiture', 'Fossil Rider']) expect(byName(n), n).toBeDefined();
        expect(byName('Elytron Surki').type).toBe('heritage');
    });

    it('a chosen spell becomes an innate spell with its tradition, rank and frequency', () => {
        const hag = grants('Hag Magic', { spell: spellId('Nightmare') });
        expect(hag).toHaveLength(1);
        expect(hag[0]).toMatchObject({ spellId: spellId('Nightmare'), tradition: 'occult', heightenedRank: 4, maxUses: 1 });
        const sup = grants('Extraplanar Supplication', { spell: spellId('Bane') });
        expect(sup[0]).toMatchObject({ tradition: 'divine', maxUses: 1 });
        expect(grants('Extraplanar Supplication')).toEqual([]); // nothing chosen yet
        const tt = grants('Trickster Tengu', { spell: spellId('Aerial Form') });
        expect(tt[0]).toMatchObject({ tradition: 'primal', heightenedRank: 7 });
    });

    it('Celestial / Fiendish Magic grant two spells at rank 2 divine', () => {
        const c = grants('Celestial Magic', { spell1: spellId('Clear Mind'), spell2: spellId('Share Life') });
        expect(c.map(x => [x.tradition, x.heightenedRank])).toEqual([['divine', 2], ['divine', 2]]);
        expect(grants('Fiendish Magic', { spell1: spellId('Shatter'), spell2: spellId('Paranoia') })).toHaveLength(2);
    });

    it('Spellhorn feats pick one spell per rank, arcane', () => {
        const e = grants('Evolved Spellhorn', { rank1: spellId('Fear'), rank2: spellId('Invisibility') });
        expect(e.map(x => x.tradition)).toEqual(['arcane', 'arcane']);
        const filters = (n: string) => byName(n).spellSelections!.map(x => x.filter.rank);
        expect(filters('Evolved Spellhorn')).toEqual([1, 2]);
        expect(filters('Resplendent Spellhorn')).toEqual([3, 4]);
    });

    it('tradition choice: Cautious Curiosity follows the chosen tradition, arcane by default', () => {
        expect(grants('Cautious Curiosity').map(x => x.tradition)).toEqual(['arcane', 'arcane']);
        expect(grants('Cautious Curiosity', { tradition: 'occult' }).map(x => [x.tradition, x.heightenedRank])).toEqual([['occult', 2], ['occult', 2]]);
        expect(grants('Cautious Curiosity', { tradition: 'primal' }).map(x => x.tradition)).toEqual(['arcane', 'arcane']); // not an allowed option
    });

    it('Otherworldly Acumen: chosen spell + chosen tradition', () => {
        const out = grants('Otherworldly Acumen', { spell: spellId('Invisibility'), tradition: 'occult' });
        expect(out[0]).toMatchObject({ spellId: spellId('Invisibility'), tradition: 'occult', maxUses: 1 });
        expect(byName('Otherworldly Acumen').spellsFollowTradition).toBe(true);
    });

    it('Call of the Green Man is rank 5, rank 6 from level 17', () => {
        expect(grants('Call of the Green Man', undefined, { level: 13 })[0].heightenedRank).toBe(5);
        expect(grants('Call of the Green Man', undefined, { level: 16 })[0].heightenedRank).toBe(5);
        expect(grants('Call of the Green Man', undefined, { level: 17 })[0].heightenedRank).toBe(6);
    });

    it('Draconic Veil / Form of the Dragon follow the draconic exemplar, else the stored choice', () => {
        const primalLineage = [{ featId: getFeats().find(f => f.name === 'Primal Dragonblood')!.rawId!, level: 1 }];
        expect(grants('Draconic Veil', { tradition: 'occult' }, { feats: primalLineage })[0].tradition).toBe('primal');
        expect(grants('Form of the Dragon', undefined, { sorcererExemplar: 'divine' })[0]).toMatchObject({ tradition: 'divine', heightenedRank: 8 });
        expect(grants('Draconic Veil', { tradition: 'occult' })[0]).toMatchObject({ tradition: 'occult', heightenedRank: 5 });
        expect(grants('Draconic Veil')[0].tradition).toBe('arcane');
    });

    it('Bone Investiture and Fossil Rider default to primal without Bone Magic, ignoring old independent picks', () => {
        expect(grants('Bone Investiture')[0]).toMatchObject({ tradition: 'primal', heightenedRank: 5 });
        expect(grants('Fossil Rider', { tradition: 'arcane' })[0].tradition).toBe('primal');
        expect(grants('Fossil Rider')[0].tradition).toBe('primal');
    });

    it('Mountainkeeper Tengu: heritageChoice is the divine/primal tradition; Elytron Surki grants Fly (primal)', () => {
        const h = (heritageChoice?: string) => getAllInnateSpellsForCharacter({ level: 3, heritageId: byName('Mountainkeeper Tengu').id, heritageChoice });
        expect(h('divine')[0]).toMatchObject({ spellId: spellId('Vitality Lash'), tradition: 'divine', maxUses: 999 });
        expect(h('primal')[0].tradition).toBe('primal');
        expect(h()[0].tradition).toBe('primal');
        const surki = (level: number, choice?: string) => getAllInnateSpellsForCharacter({
            level, heritageId: byName('Elytron Surki').id,
            feats: choice ? [{ featId: 'Ds4MuyTe7t2Xosks', level: 9, choices: [choice], choiceMap: { evolution: choice } }] : [],
        });
        // Fly is the glowing-wings evolution: only with Grand Metamorphosis (level 9) choosing it
        expect(surki(1)).toEqual([]);
        expect(surki(9, 'resonating-membranes')).toEqual([]);
        expect(surki(8, 'glowing-wings')).toEqual([]);
        expect(surki(9, 'glowing-wings')[0]).toMatchObject({ spellId: spellId('Fly'), tradition: 'primal', maxUses: 1 });
    });

    it('Grand Metamorphosis offers the evolutions of the surki heritage', () => {
        const gm = getFeats().find(f => f.name === 'Grand Metamorphosis')!;
        const [choice] = parseFeatChoices(gm);
        expect(choice.optionsSource).toBe('surkiEvolutions');
        expect(getChoiceOptions(choice, { ...createEmptyCharacter(), heritageId: byName('Elytron Surki').id })).toEqual(['glowing-wings', 'resonating-membranes']);
    });

    it('registered choice feats skip the generic spell ChoiceSet prompt', () => {
        const spellhorn = getFeats().find(f => f.name === 'Evolved Spellhorn')!;
        expect(parseFeatChoices(spellhorn).filter(c => c.type === 'spell')).toEqual([]);
    });

    it('the chosen spell reaches the sheet innate list with its tradition after a full recalculation', () => {
        const c = recalculateCharacter({
            ...createEmptyCharacter(), level: 13,
            feats: [{ featId: feat('Hag Magic'), level: 13, source: 'ancestry', slotType: 'ancestry', choiceMap: { spell: spellId('Charm') }, choices: [spellId('Charm')] }],
        });
        const sp = c.spellcasting?.innateSpells?.find(x => x.spellId === spellId('Charm'));
        expect(sp).toMatchObject({ tradition: 'occult', maxUses: 1, heightenedRank: 4 });
    });
});
