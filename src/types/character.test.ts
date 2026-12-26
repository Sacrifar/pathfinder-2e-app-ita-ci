import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type AbilityName } from './character';
import { backgrounds } from '../data';
import { getArmorMaterialOptions, getWeaponShieldMaterialOptions } from '../utils/armorMaterialOptions';
import { isEasyToWearMaterial } from '../utils/armorPenalties';
import { boostsFromSources, getBoostSources, toggleBoostSource, type BoostSource } from '../utils/boostActions';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getMaterialItemLevel, getMaterialItemPrice } from '../utils/materialCost';
import { recalculateAbilityScores } from '../utils/recalcAbilitiesSkills';

const abilities: AbilityName[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const scoresWith = (picks: readonly string[]) =>
    Object.fromEntries(abilities.map(a => [a, picks.includes(a) ? 12 : 10]));

describe('background boosts saved by the window', () => {
    const groups = new Map<string, typeof backgrounds>();
    for (const bg of backgrounds) {
        const free = bg.abilityBoosts.filter(b => b === 'free').length;
        const shape = `${bg.abilityBoosts.length - free} named options + ${free} free`;
        if (!groups.has(shape)) groups.set(shape, []);
        groups.get(shape)!.push(bg);
    }

    for (const [shape, group] of groups) {
        describe(`${shape} (${group.length} backgrounds)`, () => {
            it.each(group)('$name keeps each legal selection and applies each boost once', bg => {
                const sheet = { ...createEmptyCharacter(), backgroundId: bg.id };
                const source = getBoostSources(sheet).find(s => s.id === 'background')!;
                const options = bg.abilityBoosts.filter(b => b !== 'free');
                const free = bg.abilityBoosts.length - options.length;
                const forced = options.length === 1 ? options : [];

                function checkSaved(saved: string[], picks: AbilityName[], expected = saved) {
                    const label = `${bg.name} ${JSON.stringify(saved)}`;
                    const imported = migrateCharacter({ backgroundId: bg.id, abilityBoosts: { background: [...saved] } });
                    expect(imported.abilityBoosts.background, label).toEqual(expected);
                    expect(recalculateAbilityScores(imported).abilityScores, label).toEqual(scoresWith([...forced, ...picks]));
                }
                function check(state: BoostSource, picks: AbilityName[]) {
                    checkSaved(boostsFromSources([state], {}).background, picks);
                }

                if (!options.length) {
                    // Every ordered selection of distinct free picks, including the empty list.
                    function visit(state: BoostSource, picks: AbilityName[]) {
                        check(state, picks);
                        if (picks.length === free) return;
                        for (const a of abilities) {
                            if (!picks.includes(a)) visit(toggleBoostSource(state, a), [...picks, a]);
                        }
                    }
                    visit(source, []);
                    return;
                }

                check(source, []);
                // Selecting the background itself can already have saved the forced boost.
                if (forced.length) {
                    const selected = { ...sheet, abilityBoosts: { ...sheet.abilityBoosts, background: forced } };
                    check(getBoostSources(selected).find(s => s.id === 'background')!, []);
                    // Older saves can lack the value the window preselects today (N4, N5).
                    checkSaved([], []);
                    checkSaved(['', forced[0]], [], forced);
                    checkSaved([...forced, ...forced], [], forced);
                    if (free) {
                        for (const a of abilities) {
                            if (a !== forced[0]) checkSaved(['', a], [a]);
                        }
                    }
                }
                if (free && !forced.length) {
                    for (const a of abilities) check(toggleBoostSource(source, a, 1), [a]);
                }
                for (const option of options) {
                    const first = toggleBoostSource(source, option, 0);
                    check(first, [option]);
                    if (!free) continue;
                    for (const a of abilities) {
                        if (a !== option) check(toggleBoostSource(first, a, 1), [option, a]);
                    }
                    if (!forced.length) {
                        // Reverse click order: the same option in the first slot empties the free one (rilievo L2-2).
                        const reverse = boostsFromSources([toggleBoostSource(toggleBoostSource(source, option, 1), option, 0)], {}).background;
                        expect(reverse, bg.name).toEqual([option, '']);
                        checkSaved(reverse, [option]);
                        // A duplicate imported from an older save still grants only one boost.
                        checkSaved([option, option], [option], [option]);
                    }
                }
            });
        });
    }
});

describe('imported character sheet data', () => {
    it('keeps empty background slots in place and discards invalid boosts', () => {
        const migrate = (background: unknown[]) => migrateCharacter({
            abilityBoosts: { background, ancestry: ['', 'dex'], free: ['', 'con'], levelUp: { 5: ['', 'wis'] } },
        }).abilityBoosts;
        expect(migrate(['', 'cha'])).toEqual({
            background: ['', 'cha'], ancestry: ['dex'], class: 'str', free: ['con'], levelUp: { 5: ['wis'] },
        });
        expect(migrate(['wis', '']).background).toEqual(['wis', '']);
        expect(migrate(['xyz', 'cha']).background).toEqual(['cha']);
        expect(migrate([null, '', false, 'cha']).background).toEqual(['', 'cha']);

        const amnesiac = backgrounds.find(b => b.name === 'Amnesiac')!;
        expect(migrateCharacter({
            backgroundId: amnesiac.id, abilityBoosts: { background: ['', 'cha'] },
        }).abilityBoosts.background).toEqual(['cha']);
    });

    it('applies the fixed Constitution boost of Magical Experiment only once after import', () => {
        const character = migrateCharacter({
            backgroundId: 'WIWR8jURAdSAzxIh', abilityBoosts: { background: ['', 'con'] },
        });
        expect(recalculateCharacter(character).abilityScores.con).toBe(12);
        expect(character.abilityBoosts.background).toEqual(['con']);
    });

    it('keeps the forced Constitution and free Charisma of Energy Scarred after import', () => {
        const character = migrateCharacter({
            backgroundId: 'xbyQ1RAF6x4ceXLf', abilityBoosts: { background: ['', 'cha'] },
        });
        expect(recalculateCharacter(character).abilityScores).toEqual(scoresWith(['con', 'cha']));
        expect(character.abilityBoosts.background).toEqual(['', 'cha']);
    });

    it.each([
        ['Acolyte', ['', 'cha'], ['', 'cha'], ['cha']],
        ['Acolyte', ['wis', ''], ['wis', ''], ['wis']],
        ['Acolyte', ['', 'cha', 'wis'], ['wis', 'cha'], ['wis', 'cha']],
        ['Acolyte', ['cha', 'dex'], ['', 'dex'], ['dex']],
        ['Acolyte', ['wis', 'wis'], ['wis'], ['wis']],
        ['Acolyte', ['int', 'cha', 'str'], ['int', 'cha'], ['int', 'cha']],
        ['Feral Child', ['dex', ''], ['dex', ''], ['dex']],
        ['Feral Child', ['wis', 'dex'], ['dex'], ['dex']],
        ['The Hunted', ['dex', 'wis'], ['dex', 'wis'], ['dex', 'wis']],
        ['The Hunted', ['cha', 'wis', 'con', 'dex'], ['wis', 'con'], ['wis', 'con']],
        ['Magical Experiment', ['cha'], ['con'], ['con']],
        ['Magical Experiment', ['con', 'con'], ['con'], ['con']],
        ['Energy Scarred', ['con', ''], ['con', ''], ['con']],
        ['Energy Scarred', ['', 'con'], ['con'], ['con']],
        ['Energy Scarred', ['con', 'con'], ['con'], ['con']],
        ['Energy Scarred', ['cha'], ['con', 'cha'], ['con', 'cha']],
        ['Energy Scarred', ['str', 'cha'], ['con', 'cha'], ['con', 'cha']],
        ['Energy Scarred', ['con', 'con', 'cha'], ['con', 'cha'], ['con', 'cha']],
        ['Amnesiac', ['dex', '', 'dex', 'int', 'str', 'wis'], ['dex', 'int', 'str'], ['dex', 'int', 'str']],
    ] as const)('respects the boost slots of %s when importing %j', (name, background, expected, applied) => {
        const backgroundId = backgrounds.find(b => b.name === name)!.id;
        const character = migrateCharacter({ backgroundId, abilityBoosts: { background } });
        expect(recalculateCharacter(character).abilityScores).toEqual(scoresWith(applied));
        expect(character.abilityBoosts.background).toEqual(expected);
        expect(migrateCharacter(character).abilityBoosts.background).toEqual(expected);
    });

    it('repairs null and partial nested fields without mutating the export', () => {
        const data = {
            name: null, level: null, heroPoints: null,
            abilityScores: { str: 18, dex: null },
            abilityBoosts: { ancestry: null, free: ['dex'], levelUp: { 5: null, 10: ['wis'] } },
            armorClass: null, speed: null, saves: null,
            hitPoints: { current: 0, max: null, temporary: null, maxOverride: null },
            currency: { sp: '12' }, intBonusSkills: null, skillIncreases: null,
        };
        const before = JSON.stringify(data);
        const character = migrateCharacter(data);
        expect(character.name).toBe('');
        expect(character.level).toBe(1);
        expect(character.heroPoints).toBe(1);
        expect(character.abilityScores).toEqual({ str: 18, dex: 10, con: 10, int: 10, wis: 10, cha: 10 });
        expect(character.abilityBoosts).toEqual({ ancestry: [], background: [], class: 'str', free: ['dex'], levelUp: { 5: [], 10: ['wis'] } });
        expect(character.hitPoints).toEqual({ current: 0, max: 0, temporary: 0, maxOverride: undefined });
        expect(character.speed).toEqual({ land: 25 });
        expect(character.armorClass).toEqual({ base: 10, proficiency: 'untrained', itemBonus: 0 });
        expect(character.currency).toEqual({ cp: 0, sp: 12, gp: 0, pp: 0 });
        expect(character.intBonusSkills).toEqual({});
        expect(character.skillIncreases).toEqual({});
        expect(JSON.stringify(data)).toBe(before);
    });

    it('replaces non-finite values while retaining real zero values', () => {
        const character = migrateCharacter({
            level: NaN, heroPoints: 0, hitPoints: { current: NaN, max: 20, temporary: 0, maxOverride: Infinity },
            currency: { cp: Infinity, sp: 'bad', gp: 0, pp: null },
            speed: { land: 0, fly: NaN }, abilityScores: [],
        });
        expect(character.level).toBe(1);
        expect(character.heroPoints).toBe(0);
        expect(character.hitPoints).toEqual({ current: 0, max: 20, temporary: 0, maxOverride: undefined });
        expect(character.currency).toEqual({ cp: 0, sp: 0, gp: 0, pp: 0 });
        expect(character.speed).toEqual({ land: 0 });
        expect(character.abilityScores).toEqual(createEmptyCharacter().abilityScores);
    });

    it('ignores empty collection entries that would crash migration or rendering', () => {
        const character = migrateCharacter({
            equipment: [null, { id: 'torch', name: 'Torch', quantity: null, bulk: 0.1 }],
            skills: [null, {}, { name: 'Athletics', ability: 'str', proficiency: 'trained' }],
            conditions: [null, { id: 'prone' }],
            buffs: [null, { id: 'legacy-buff', name: 'Legacy buff', selector: 'ac', type: 'status', bonus: '2' }],
            pausedBuffs: {},
            resistances: [null, { id: 'fire', type: 'Fire', value: 5 }],
            immunities: [null, { id: 'poison', type: 'Poison' }],
        });
        expect(character.equipment).toHaveLength(1);
        expect(character.equipment[0]).toMatchObject({ id: 'torch', quantity: 1 });
        expect(character.equipment[0].instanceId).toBeTruthy();
        expect(character.skills).toHaveLength(1);
        expect(character.conditions).toEqual([{ id: 'prone' }]);
        expect(character.buffs[0]).toMatchObject({ id: 'legacy-buff', bonus: 2 });
        expect(character.pausedBuffs).toEqual([]);
        expect(character.resistances).toEqual([{ id: 'fire', type: 'fire', value: 5, origin: 'manual' }]);
        expect(character.immunities).toEqual([{ id: 'poison', type: 'poison', origin: 'manual' }]);
    });

    it('repairs partial spell lists and counters and keeps future-level choices', () => {
        const data = {
            level: 1,
            feats: [{ featId: 'test-future-feat', level: 10, source: 'class', choices: ['kept'] }],
            abilityBoosts: { levelUp: { 10: ['int', 'wis'] } },
            spellcasting: {
                knownSpells: ['heal', null], focusSpells: null, spellSlots: { 1: { max: 2 }, 5: null },
                focusPool: { max: 1 }, preparedSpells: null, innateSpells: [null], heightenedSpells: null,
                preparedSlots: { 1: [null, { spellId: 'heal', expended: true }], 5: [{ spellId: 'bless' }] },
            },
        };
        const before = JSON.stringify(data);
        const character = migrateCharacter(data);
        expect(character.feats[0]).toMatchObject({ level: 10, choices: ['kept'] });
        expect(character.abilityBoosts.levelUp[10]).toEqual(['int', 'wis']);
        expect(character.spellcasting).toMatchObject({
            knownSpells: ['heal'], focusSpells: [], rituals: [], signatureSpells: [],
            preparedSpells: undefined, innateSpells: [], heightenedSpells: [],
            spellSlots: { 1: { max: 2, used: 0 }, 5: { max: 0, used: 0 } },
            focusPool: { current: 0, max: 1 },
            preparedSlots: { 1: [{ spellId: null }, { spellId: 'heal', expended: true }], 5: [{ spellId: 'bless' }] },
        });
        expect(JSON.stringify(data)).toBe(before);
    });

    it('repairs invalid variant flags instead of retaining truthy strings or nulls', () => {
        const character = migrateCharacter({ variantRules: { dualClass: 'false', freeArchetype: true, proficiencyWithoutLevel: null } });
        expect(character.variantRules.dualClass).toBe(false);
        expect(character.variantRules.proficiencyWithoutLevel).toBe(false);
        expect(character.variantRules.freeArchetype).toBe(true);
    });
});

describe('fix-materiali-it: il materiale legacy darkwood salvato diventa duskwood', () => {
    const saved = () => ({
        equipment: [
            { id: 'armor-1', name: 'Rattan Armor', quantity: 1, bulk: 1, customization: { material: 'darkwood', materialGrade: 'standard', customName: 'Corazza' } },
            { id: 'bow-1', name: 'Shortbow', quantity: 1, bulk: 1, customization: { material: 'darkwood' } },
            { id: 'shield-1', name: 'Wooden Shield', quantity: 1, bulk: 1, customization: { material: 'darkwood', materialGrade: 'high', currentHP: 7 } },
            { id: 'sword-1', name: 'Longsword', quantity: 1, bulk: 1, customization: { material: 'dawnsilver' } },
            { id: 'torch', name: 'Torch', quantity: 1, bulk: 0.1 },
        ],
    });
    const material = (c: ReturnType<typeof migrateCharacter>, id: string) =>
        (c.equipment.find(i => i.id === id)?.customization as { material?: string } | undefined)?.material;

    it('armatura, arma e scudo salvati con darkwood diventano duskwood, il resto della personalizzazione resta, gli altri materiali no', () => {
        const data = saved();
        const before = JSON.stringify(data);
        const c = migrateCharacter(data);
        expect(['armor-1', 'bow-1', 'shield-1'].map(id => material(c, id))).toEqual(['duskwood', 'duskwood', 'duskwood']);
        expect(c.equipment.find(i => i.id === 'armor-1')?.customization).toEqual({ material: 'duskwood', materialGrade: 'standard', customName: 'Corazza' });
        expect(c.equipment.find(i => i.id === 'shield-1')?.customization).toEqual({ material: 'duskwood', materialGrade: 'high', currentHP: 7 });
        expect(material(c, 'sword-1')).toBe('dawnsilver');
        expect(c.equipment.find(i => i.id === 'torch')?.customization).toBeUndefined();
        // l'export non cambia
        expect(JSON.stringify(data)).toBe(before);
    });

    it('è idempotente: una seconda migrazione non cambia nulla', () => {
        const once = migrateCharacter(saved());
        const twice = migrateCharacter(JSON.parse(JSON.stringify(once)));
        expect(twice.equipment).toEqual(once.equipment);
        expect(material(twice, 'armor-1')).toBe('duskwood');
    });

    it('nel menu dei materiali non compare più la riga legacy «Legno Crepuscolare» accanto a duskwood', () => {
        const c = migrateCharacter(saved());
        const armorIds = getArmorMaterialOptions('wood', material(c, 'armor-1')).map(m => m.id);
        expect(armorIds).toContain('duskwood');
        expect(armorIds).not.toContain('darkwood');
        expect(getWeaponShieldMaterialOptions(material(c, 'bow-1')).map(m => m.id)).not.toContain('darkwood');
        // prima della migrazione la riga legacy c'era (B418: il materiale salvato resta in elenco)
        expect(getArmorMaterialOptions('wood', 'darkwood').map(m => m.id)).toContain('darkwood');
    });

    it('stesse regole e stesso prezzo: darkwood e duskwood danno lo stesso prezzo, livello e armatura facile da indossare', () => {
        for (const kind of ['weapon', 'armor', 'shield'] as const) {
            for (const grade of ['standard', 'high'] as const) {
                const ctx = { kind, bulk: 1, basePrice: 2, itemName: kind === 'shield' ? 'Wooden Shield' : undefined };
                expect(getMaterialItemPrice('darkwood', grade, ctx), `${kind} ${grade}`).toBe(getMaterialItemPrice('duskwood', grade, ctx));
                expect(getMaterialItemLevel('darkwood', grade, ctx), `${kind} ${grade}`).toBe(getMaterialItemLevel('duskwood', grade, ctx));
            }
        }
        expect(isEasyToWearMaterial('darkwood', 'wood')).toBe(isEasyToWearMaterial('duskwood', 'wood'));
    });
});

describe('biografia: alleati, nemici, organizzazioni', () => {
    it('un vecchio salvataggio senza i campi si apre; senza biografia resta senza', () => {
        expect(migrateCharacter({ biography: { age: '30' } }).biography).toEqual({ age: '30' });
        expect(migrateCharacter({}).biography).toBeUndefined();
    });

    it('le stringhe si conservano, i valori non stringa si scartano e il resto della biografia non cambia', () => {
        const data = { biography: { age: '30', allies: 'Ana', enemies: 42, organizations: ['Gilda'] } };
        const before = JSON.stringify(data);
        const bio = migrateCharacter(data).biography;
        expect(bio).toEqual({ age: '30', allies: 'Ana' });
        expect(JSON.stringify(data)).toBe(before);
    });
});
