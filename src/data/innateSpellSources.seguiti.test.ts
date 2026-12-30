import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getClassIdByName } from './classMetadata';
import { getSpellSelections } from './innateSpellSources';
import { getFeatById, getSpellById, getSpells } from './pf2e-loader';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getFeatPlanChoices } from '../utils/featPlanChoices';
import { prepareStoredCharacter } from '../utils/prepareStoredCharacter';
import { getSpellSources } from '../utils/spellSources';
import { getSpellcastingStats } from '../utils/spellStats';
import { getInnateSpellList } from '../utils/spellListData';

const spell = (name: string) => getSpells().find(s => s.name === name)!;
const feat = (featId: string, choiceMap?: Record<string, string>): CharacterFeat => ({
    featId, level: getFeatById(featId)!.level, slotType: 'class', source: 'class', customSlot: true, choiceMap,
});
const sheet = (overrides: Partial<Character>) => recalculateCharacter({
    ...createEmptyCharacter(), level: 13, classId: getClassIdByName('Fighter')!, ...overrides,
});
const rows = (c: Character) => c.spellcasting?.innateSpells ?? [];
const slots = (c: Character, index = 0) => getFeatPlanChoices(c, { language: 'it', t: k => k, getName: e => e.name }, index);
const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));

describe('L3.1 Bone Magic', () => {
    it('una scelta di tradizione non cancella il trucchetto salvato prima della domanda', () => {
        const c = sheet({ feats: [{ ...feat('bone-magic'), choices: ['daze'] }] });
        const box = slots(c).find(s => s.id.endsWith('-tradition'))!;
        expect(rows(reopen(box.select(c, 'occult')))).toMatchObject([{ spellId: spell('Daze').id, tradition: 'occult' }]);
    });
    it.each([['bone-magic', 'fossil-rider'], ['fLDhS0e6fBDjiCUA', 'IOlvpmeIwlk0IACr']])('%s: la scelta vale per Caller, Investiture e Fossil Rider, salvo Makari', (id, rider) => {
        const c = sheet({ level: 17, feats: [feat(id, { cantrip: spell('Daze').id, tradition: 'occult' }),
            feat('bone-caller'), feat('XuL3g2ExgadFtWbb'), feat(rider, { tradition: 'arcane' })] });
        expect(rows(c).map(s => s.tradition)).toEqual(Array(5).fill('occult'));
        expect(rows(reopen(c)).find(s => s.spellId === spell('Mask of Terror').id)).toMatchObject({ tradition: 'occult', maxUses: 1 });
        expect(slots(c, 3)).toHaveLength(0);
        expect(slots(c).find(s => s.id.endsWith('-tradition'))?.value).toBe('occult');
        expect(slots(c, 1)).toHaveLength(0);
        const makari = recalculateCharacter({ ...c, heritageId: 'e6ykfotynKPzR2PT' });
        expect(rows(makari).map(s => s.tradition)).toEqual(Array(5).fill('divine'));
        const lower = recalculateCharacter({ ...makari, level: 8, heritageId: undefined });
        expect(rows(lower).map(s => s.tradition)).toEqual(['occult']);
        expect(rows(reopen({ ...lower, level: 13 })).map(s => s.tradition)).toEqual(Array(4).fill('occult'));
        const back = reopen({ ...lower, level: 17 });
        expect(rows(back).map(s => s.tradition)).toEqual(Array(5).fill('occult'));
        const change = slots(back).find(s => s.id.endsWith('-tradition'))!;
        expect(rows(recalculateCharacter(change.select(back, 'primal'))).map(s => s.tradition)).toEqual(Array(5).fill('primal'));
    });
});

describe('L3.2 Elementally Infused', () => {
    it.each([['Air', 'Gale Blast'], ['Earth', 'Scatter Scree'], ['Fire', 'Ignition'], ['Metal', 'Needle Darts'], ['Water', 'Spout'], ['Wood', 'Root Reading']])('%s segue la Sapienza', (plane, name) => {
        const c = sheet({ backgroundId: 'YGJzgmHNqw9C72Kb', backgroundLoreChoice: `Plane of ${plane} Lore` });
        expect(rows(c)).toMatchObject([{ spellId: spell(name).id, tradition: 'primal', maxUses: 999 }]);
        expect(rows(reopen(c))).toHaveLength(1);
        expect(rows(recalculateCharacter({ ...c, backgroundLoreChoice: '' }))).toEqual([]);
    });
});

describe.each([['L3.6', 'words-of-unraveling'], ['L3.7', 'entities-from-afar']])('%s %s', (_, id) => {
    it('al livello minimo anche la Dedizione del Bardo arriva a esperto', () => {
        const level = feat(id).level;
        const base = [feat('bard-dedication'), feat('eldritch-researcher-dedication')];
        const before = sheet({ level, feats: base });
        const occult = (c: Character) => getSpellSources(c).filter(s => s.tradition === 'occult');
        expect(occult(before).find(s => s.kind === 'archetype')?.proficiency).toBe('trained');
        for (const key of [id, getFeatById(id)!.rawId!]) {
            const c = sheet({ level, feats: [...base, feat(key)] });
            expect(occult(c).map(s => s.kind)).toEqual(expect.arrayContaining(['archetype', 'innate']));
            for (const source of occult(c)) {
                expect(source.proficiency).toBe('expert');
                const stats = getSpellcastingStats(c, { kind: 'source', source });
                expect(stats.proficiency).toBe('expert');
                expect(stats.spellDC).toBe(stats.spellAttack + 10);
            }
            const low = recalculateCharacter({ ...c, level: level - 1 });
            expect(occult(low).find(s => s.kind === 'archetype')?.proficiency).toBe('trained');
            expect(occult(reopen({ ...low, level })).find(s => s.kind === 'archetype')?.proficiency).toBe('expert');
        }
    });
});

describe('L3.12 Pirate’s Pet', () => {
    it.each(["pirate's-pet", 'TICDIaGvSqWHncox'])('%s: solo magie per il famiglio, Phase Familiar ogni ora senza focus', id => {
        const c = sheet({ level: 4, feats: [feat('pirate-dedication'), feat(id)] });
        const box = slots(c, 1).find(s => s.id.endsWith('-spell'));
        const names = ["Familiar's Resurrection", 'Floating Harness', 'Groom Companion', 'Juvenile Companion', 'Pet Cache',
            'Phase Familiar', 'Rapid Adaptation', 'Thundering Dominance', 'Timely Tutor', 'Watchdog'];
        expect(box?.options.map(o => getSpellById(o.value)!.name).sort()).toEqual(names);
        for (const excluded of ['Heal Companion', 'Magic Hide']) {
            expect(rows(sheet({ ...c, feats: [feat(id, { spell: spell(excluded).id })] }))).toEqual([]);
        }
        for (const name of names) {
            const chosen = reopen(recalculateCharacter(box!.select(c, spell(name).id)));
            const grants = getInnateSpellList(chosen, getSpellById).filter(s => s.sourceKey === 'TICDIaGvSqWHncox');
            expect(grants).toMatchObject([{ spellId: spell(name).id, tradition: 'primal', maxUses: 1 }]);
            expect(grants[0].period).toBe(name === 'Phase Familiar' ? 'hour' : undefined);
            expect(grants[0].spell.traits).not.toContain('focus');
            expect(chosen.spellcasting?.focusSpells ?? []).not.toContain(spell(name).id);
            expect(rows(recalculateCharacter({ ...chosen, level: 3 }))).toEqual([]);
        }
    });
});

describe('L3.8–10 gradi inferiori', () => {
    it('L3.8 senza potenziamento al 9° e al 17° il registro e il ricalcolo danno solo le due magie di base', () => {
        const core = feat('core-attunement', { base1: 'fear', base2: 'invisibility', enhance1: 'fireball', enhance2: 'wall-of-stone' });
        const stale = { ...feat('greater-augmentation'), choices: ['automaton-lore', 'core-attunement'] };
        for (const c of [sheet({ level: 9, feats: [core] }), sheet({ level: 17, feats: [core] }), sheet({ level: 17, feats: [core, stale] })]) {
            expect(getSpellSelections(core.featId, c).map(s => s.key)).toEqual(['base1', 'base2']);
            expect(rows(c).map(s => getSpellById(s.spellId)?.name)).toEqual(['Fear', 'Invisibility']);
        }
    });

    it('L3.8 le risposte tornano dopo il cambio del potenziamento e la risalita di livello', () => {
        const core = { ...feat('AYXqqeLSqCYhgUY7'), choices: ['fear', 'invisibility', 'fireball', 'wall-of-stone'] };
        const c = sheet({ level: 17, feats: [core, feat('5FHLom2tpC0X3nbf'), feat('automaton-lore')] });
        const change = (pg: Character, pick: string) => {
            const box = slots(pg, 1).find(s => s.choiceIndex === 0)!;
            expect(box.options.map(o => o.value)).toContain(pick);
            return reopen(box.select(pg, pick));
        };
        const check = (pg: Character, count: number) => {
            const expected = ['Fear', 'Invisibility', 'Fireball', 'Wall of Stone'].slice(0, count).map(name => spell(name).id);
            expect(rows(pg).map(s => s.spellId)).toEqual(expected);
            expect(getSpellSelections(core.featId, pg)).toHaveLength(count);
        };
        check(c, 2);
        const enhanced = change(c, 'core-attunement');
        check(enhanced, 4);
        const low = reopen({ ...enhanced, level: 16 });
        check(low, 2);
        const up = reopen({ ...low, level: 17 });
        check(up, 4);
        const other = change(up, 'automaton-lore');
        check(other, 2);
        check(change(other, 'core-attunement'), 4);
    });

    it.each([
        ['L3.8', 'core-attunement', 'arcane', [1, 2, 5, 6]],
        ['L3.9', 'transcendent-realization', 'occult', [3]],
        ['L3.10', 'virtue-forged-tattoos', 'arcane', [3]],
    ] as const)('%s %s: dal primo grado al limite della casella', (_, id, tradition, limits) => {
        for (const key of [id, getFeatById(id)!.rawId!]) {
            const c = sheet({ level: 17, feats: [feat(key), feat('greater-augmentation', { greaterAugmentation: 'core-attunement' })] });
            const boxes = slots(c);
            expect(boxes).toHaveLength(limits.length);
            for (const [i, limit] of limits.entries()) {
                const options = boxes[i].options.map(o => getSpellById(o.value)!);
                expect(options.every(s => s.traditions.includes(tradition) && !s.traits.includes('focus') && !s.isRitual)).toBe(true);
                expect([...new Set(options.map(s => s.rank))].sort()).toEqual(Array.from({ length: limit }, (_, n) => n + 1));
                const chosen = reopen(recalculateCharacter(boxes[i].select(c, spell('Fear').id)));
                expect(rows(chosen)).toMatchObject([{ spellId: spell('Fear').id, tradition, maxUses: 1 }]);
                expect(rows(chosen)[0].heightenedRank ?? 1).toBe(limit === 3 ? 3 : 1);
                expect(slots(chosen)[i].value).toBe(spell('Fear').id);
                const low = recalculateCharacter({ ...chosen, level: 8 });
                expect(rows(low)).toHaveLength(0);
                expect(rows(recalculateCharacter({ ...low, level: 17 }))).toHaveLength(1);
            }
        }
    });

    it('L3.8 preserva le quattro vecchie chiavi e le spese dopo aver cambiato una scelta', () => {
        const old = feat('core-attunement', {
            'core-attunement_base1_0': 'fear', 'core-attunement_base2_1': 'invisibility',
            'core-attunement_enhance1_2': 'wall-of-stone', 'core-attunement_enhance2_3': 'disintegrate',
        });
        const c = sheet({ level: 17, feats: [old, feat('greater-augmentation', { greaterAugmentation: 'core-attunement' })] });
        expect(rows(c)).toHaveLength(4);
        const used = { ...c, spellcasting: { ...c.spellcasting!, innateSpells: rows(c).map(s => ({ ...s, uses: 0 })) } };
        const changed = reopen(recalculateCharacter(slots(used)[1].select(used, spell('Force Barrage').id)));
        expect(rows(changed).map(s => [getSpellById(s.spellId)?.name, s.uses])).toEqual([
            ['Fear', 0], ['Force Barrage', 1], ['Wall of Stone', 0], ['Disintegrate', 0],
        ]);
    });

    it('L3.8 cambiando la seconda risposta di una scheda con il solo array restano le altre tre', () => {
        const old = { ...feat('core-attunement'), choices: ['fear', 'invisibility', 'wall-of-stone', 'disintegrate'] };
        const c = sheet({ level: 17, feats: [old, feat('greater-augmentation', { greaterAugmentation: 'core-attunement' })] });
        const changed = reopen(slots(c)[1].select(c, spell('Force Barrage').id));
        expect(rows(changed).map(s => getSpellById(s.spellId)?.name)).toEqual(['Fear', 'Force Barrage', 'Wall of Stone', 'Disintegrate']);
        expect(slots(changed).map(s => s.value)).toEqual(rows(changed).map(s => s.spellId));
    });
});

describe('L3.11 Axuma', () => {
    it('ignora le risposte di lista o grado errati al ricalcolo', () => {
        const c = sheet({ feats: [feat('CxTtzIPni048jK3U', { cantrip1: 'fear', rank1: 'heal', rank2: 'daze' })] });
        expect(rows(c)).toEqual([]);
    });
    it.each(["axuma's-awakening", 'CxTtzIPni048jK3U'])('%s: quattro domande e quattro innati', id => {
        let c = sheet({ feats: [feat(id)] });
        const names = ['Ignition', 'Figment', 'Fear', 'Invisibility'];
        expect(slots(c)).toHaveLength(4);
        for (const [i, name] of names.entries()) {
            const slot = slots(c)[i];
            const options = slot.options.map(o => getSpellById(o.value)!);
            expect(options.map(s => s.name)).toContain(name);
            expect(options.every(s => s.rank === [0, 0, 1, 2][i] && s.traditions.includes('arcane') && !s.traits.includes('focus'))).toBe(true);
            if (i === 1) expect(options.map(s => s.name)).not.toContain('Ignition');
            c = recalculateCharacter(slot.select(c, spell(name).id));
        }
        expect(rows(c)).toMatchObject(names.map((name, i) => ({ spellId: spell(name).id, tradition: 'arcane', maxUses: i < 2 ? 999 : 1 })));
        const low = recalculateCharacter({ ...c, level: 10 });
        expect(rows(low)).toHaveLength(0);
        expect(rows(reopen({ ...low, level: 11 }))).toHaveLength(4);
    });
});
