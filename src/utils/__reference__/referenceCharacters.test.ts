/**
 * Personaggi di riferimento (fase 5): per ogni spec in `specs/` (auto-scoperte con import.meta.glob) e per i livelli 1/5/10/20,
 * i numeri della scheda devono essere uguali a quelli dell'oracolo (formule dalle regole) e alle àncore scritte a mano.
 * Una divergenza già nota si dichiara in `spec.known` (ratchet: se sparisce il test diventa rosso, se ne compare una nuova pure).
 * Un PG che mostra un bug NON si corregge qui: voce in `known` + nota nel report del lotto.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { Character } from '../../types';
import { getArmor, getWeapons } from '../../data/pf2e-loader';
import { buildReference, findWeaponData } from './buildReference';
import { expectedFor, gearAt, divineFontSlots } from './oracle'; // L5-3: divineFontSlots
import type { Calc, Expected } from './oracle';
import { readSheet } from './readSheet';
import type { SheetReading } from './readSheet';
import { checkField } from './ratchet';
import type { KnownField, ReferenceSpec, SheetNumbers } from './referenceSpec';

const specModules = import.meta.glob('./specs/*.ts', { eager: true }) as Record<string, { default: ReferenceSpec }>;
const specs = Object.values(specModules).map(m => m.default);
const LEVELS = [1, 5, 10, 20];

/** Costruisce senza il rumore dei console.log del motore (getClassDC & co. stampano a ogni chiamata). */
function quietly<T>(fn: () => T): T {
    const spies = (['log', 'info', 'warn'] as const).map(k => vi.spyOn(console, k).mockImplementation(() => undefined));
    try { return fn(); } finally { spies.forEach(s => s.mockRestore()); }
}

interface Ctx {
    spec: ReferenceSpec;
    level: number;
    character: Character;
    sheet: SheetReading;
    expected: Expected;
}

/** Confronta un campo scheda/oracolo/àncora con il ratchet delle divergenze note (vedi ratchet.ts). */
function check(ctx: Ctx, field: KnownField, sheetValue: number | string | undefined, oracle: Calc | number | string | undefined, anchor?: number | string) {
    checkField({ specId: ctx.spec.id, level: ctx.level, known: ctx.spec.known }, field, sheetValue, oracle, anchor);
}

describe.each(specs)('PG di riferimento: $id', spec => {
    it('i dati di equipaggiamento della spec coincidono con la tabella del manuale riportata nei dati del gioco', () => {
        for (const gear of Object.values(spec.gear)) {
            if (gear.armor) {
                const data = getArmor().find(a => a.name === gear.armor!.name);
                expect(data, `armatura ${gear.armor.name}`).toBeDefined();
                expect({ category: data!.category, acBonus: data!.acBonus, dexCap: data!.dexCap, checkPenalty: data!.checkPenalty, strength: data!.strength })
                    .toEqual({ category: gear.armor.category, acBonus: gear.armor.acBonus, dexCap: gear.armor.dexCap, checkPenalty: gear.armor.checkPenalty, strength: gear.armor.strengthMod });
            }
            if (gear.weapon) {
                const data = getWeapons().find(w => w.name === gear.weapon!.name);
                expect(data, `arma ${gear.weapon.name}`).toBeDefined();
                expect({ category: data!.category, group: data!.group, damage: data!.damage })
                    .toEqual({ category: gear.weapon.category, group: gear.weapon.group, damage: `1d${gear.weapon.die}` });
                expect((data!.traits ?? []).map(t => String(t).toLowerCase()).includes('finesse'), `arma ${gear.weapon.name}: tratto Finezza`).toBe(gear.weapon.finesse === true);
            }
        }
    });

    if (spec.spellTable) {
        it('la tabella degli slot della spec è completa: 20 righe, rango più alto = metà del livello arrotondata per eccesso (max 9), 10° rango solo da 19', () => {
            const table = spec.spellTable!;
            for (let level = 1; level <= 20; level++) {
                const row = table.perDay[level];
                expect(row, `riga del livello ${level}`).toBeDefined();
                // L5-7a/L5-7b: `noTenthRank` (Magus, Animista) = la tabella degli slot si ferma al 9° rango anche a 19-20
                expect(row.length, `ranghi al livello ${level}`).toBe(level >= 19 && !table.noTenthRank ? 10 : Math.min(9, Math.ceil(level / 2)));
                expect(row.every(n => n >= 1), `slot a zero al livello ${level}`).toBe(true);
            }
        });
    }

    describe.each(LEVELS)('livello %i', level => {
        let ctx: Ctx;
        beforeAll(() => {
            quietly(() => {
                const character = buildReference(spec, level);
                const weapon = gearAt(spec, level).weapon;
                const entry = weapon ? character.equipment.find(e => e.id === findWeaponData(weapon).id) : undefined;
                ctx = {
                    spec, level, character,
                    sheet: readSheet(character, weapon && entry ? { gear: weapon, entry } : undefined),
                    expected: expectedFor(spec, level),
                };
            });
        });
        afterAll(() => { vi.restoreAllMocks(); });

        const anchor = (k: keyof SheetNumbers) => spec.anchors[level]?.[k];

        it('caratteristiche: i modificatori della scheda = oracolo', () => {
            for (const a of ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const) {
                check(ctx, `mod:${a}`, ctx.sheet.mods[a], ctx.expected.mods[a]);
            }
        });

        it('difesa: CA, PF e tre tiri salvezza', () => {
            check(ctx, 'ac', ctx.sheet.ac, ctx.expected.ac, anchor('ac'));
            check(ctx, 'hp', ctx.sheet.hp, ctx.expected.hp, anchor('hp'));
            check(ctx, 'fortitude', ctx.sheet.fortitude, ctx.expected.fortitude, anchor('fortitude'));
            check(ctx, 'reflex', ctx.sheet.reflex, ctx.expected.reflex, anchor('reflex'));
            check(ctx, 'will', ctx.sheet.will, ctx.expected.will, anchor('will'));
        });

        it('Percezione e CD di classe', () => {
            check(ctx, 'perception', ctx.sheet.perception, ctx.expected.perception, anchor('perception'));
            check(ctx, 'classDC', ctx.sheet.classDC, ctx.expected.classDC, anchor('classDC'));
        });

        it('abilità: tutte le 16 abilità base = oracolo; le àncore a mano coincidono', () => {
            for (const [name, calc] of Object.entries(ctx.expected.skills)) {
                check(ctx, `skill:${name}`, ctx.sheet.skills[name], calc);
            }
            for (const [name, value] of Object.entries(spec.skillAnchors?.[level] ?? {})) {
                expect(ctx.expected.skills[name].value, `${spec.id} L${level} ${name}: oracolo ≠ àncora`).toBe(value);
            }
        });

        it('gradi di competenza: i campi di Character coincidono con i passi del manuale', () => {
            const r = ctx.sheet.ranks;
            const e = ctx.expected.ranks;
            check(ctx, 'rank:perception', r.perception, e.perception);
            check(ctx, 'rank:fortitude', r.fortitude, e.fortitude);
            check(ctx, 'rank:reflex', r.reflex, e.reflex);
            check(ctx, 'rank:will', r.will, e.will);
            check(ctx, 'rank:classDC', r.classDC, e.classDC);
            check(ctx, 'rank:armor', r.armor, e.armor);
            for (const c of ['unarmored', 'light', 'medium', 'heavy'] as const) check(ctx, `rank:armor:${c}`, r.armorByCategory[c], e.armorByCategory[c]);
            for (const c of ['simple', 'martial', 'advanced', 'unarmed'] as const) check(ctx, `rank:weapon:${c}`, r.weaponByCategory[c], e.weaponByCategory[c]);
        });

        // I gruppi opzionali si registrano solo se la spec li prevede (niente it.skip nel repo)
        if (gearAt(spec, level).weapon) {
            it('colpire e danno con l\'arma del PG-tipo (rune per livello)', () => {
                check(ctx, 'attack', ctx.sheet.attack, ctx.expected.attack, anchor('attack'));
                check(ctx, 'damage', ctx.sheet.damage, ctx.expected.damage, anchor('damage'));
                check(ctx, 'rank:weapon', ctx.sheet.ranks.weapon, ctx.expected.ranks.weapon);
            });
        }

        if (spec.precision) {
            it('danno di precisione: dadi (e danno fisso) dalla tabella del manuale', () => {
                check(ctx, 'precisionDice', ctx.sheet.precisionDice, ctx.expected.precisionDice, anchor('precisionDice'));
                if (spec.precision!.flat) check(ctx, 'precisionFlat', ctx.sheet.precisionFlat, ctx.expected.precisionFlat, anchor('precisionFlat'));
                // L5-6: facce del dado di precisione (Slinger's Precision: d4, d6 dal 13°)
                if (spec.precision!.die) check(ctx, 'precisionDie', ctx.sheet.precisionDie, ctx.expected.precisionDie, anchor('precisionDie'));
            });
        }

        if (spec.ranks.spell) {
            it('incantesimi: grado e caratteristica da character.spellcasting; CD e attacco da getSpellcastingStats = oracolo', () => {
                check(ctx, 'spell:rank', ctx.sheet.spell?.rank, ctx.expected.ranks.spell);
                check(ctx, 'spell:ability', ctx.sheet.spell?.ability, spec.spellAbility);
                check(ctx, 'spellDC', ctx.sheet.spell?.dc, ctx.expected.spellDC, anchor('spellDC'));
                check(ctx, 'spellAttack', ctx.sheet.spell?.attack, ctx.expected.spellAttack, anchor('spellAttack'));
            });
        }

        if (spec.spellTable) {
            it('slot per rango e trucchetti: scheda (spellcasting.spellSlots, scuola compresa) = tabella "Spells per Day" + curriculum; calculateSpellSlots = tabella', () => {
                const expected = ctx.expected.spellSlots!;
                const sheet = ctx.sheet.spellSlots;
                const anchors = spec.spellAnchors?.[level];
                // Il 10° rango compare solo con lo slot unico del 19°; un rango assente vale 0 slot (anche nella scheda)
                for (let rank = 1; rank <= 10; rank++) {
                    check(ctx, `slots:${rank}`, sheet?.slots[rank] ?? 0, expected.slots[rank] ?? 0, anchors ? anchors.slots[rank] ?? 0 : undefined);
                    check(ctx, `baseSlots:${rank}`, sheet?.baseSlots[rank] ?? 0, expected.baseSlots[rank] ?? 0);
                }
                check(ctx, 'cantrips', sheet?.cantrips, expected.cantrips, anchors?.cantrips);
            });
        }

        // L5-4: incantatori spontanei: repertorio per rango (uno per slot + voci extra) e riserva focus
        if (spec.spellTable?.repertoire || spec.focusPool !== undefined || spec.focusSteps) { // L5-7b: focusSteps
            it('repertorio per rango (tetto di SpellsPanel) e Punti Focus massimi', () => {
                const anchors = spec.spellAnchors?.[level];
                const expected = ctx.expected.spellSlots?.repertoire;
                if (expected) {
                    // Un rango assente vale 0 incantesimi (anche nella scheda)
                    for (let rank = 1; rank <= 10; rank++) {
                        check(ctx, `repertoire:${rank}`, ctx.sheet.repertoire?.[rank] ?? 0, expected[rank] ?? 0, anchors?.repertoire ? anchors.repertoire[rank] ?? 0 : undefined);
                    }
                }
                if (spec.focusPool !== undefined || spec.focusSteps) check(ctx, 'focus', ctx.sheet.focus, ctx.expected.focus, anchors?.focus);
            });
        }

        // L5-7b: Psichico, mente cosciente: psi cantrip e un incantesimo concesso per rango
        if (spec.consciousMind) {
            it('mente cosciente: psi cantrip (3 al 1°, deeper al 6°, deepest al 10°) e un incantesimo concesso per rango lanciabile', () => {
                const anchors = spec.spellAnchors?.[level];
                check(ctx, 'psiCantrips', ctx.sheet.psiCantrips, ctx.expected.psiCantrips, anchors?.psiCantrips);
                for (let rank = 1; rank <= 9; rank++) {
                    check(ctx, `granted:${rank}`, ctx.sheet.granted?.[rank] ?? 0, ctx.expected.granted?.[rank] ?? 0, anchors?.granted ? anchors.granted[rank] ?? 0 : undefined);
                }
            });
        }

        // L5-7b: Animista, apparizioni: numero sintonizzabile, slot e trucchetti da apparizione, grado delle Sapienze
        if (spec.apparitions) {
            it('apparizioni: numero sintonizzabile, slot per rango e trucchetti da apparizione, grado delle Sapienze = tabella "Animist Spells per Day"', () => {
                const anchors = spec.spellAnchors?.[level];
                const expected = ctx.expected.apparitions!;
                check(ctx, 'apparitions', ctx.sheet.apparitions?.count, expected.count, anchors?.apparitions);
                for (let rank = 1; rank <= 10; rank++) {
                    check(ctx, `apparitionSlots:${rank}`, ctx.sheet.apparitions?.slots[rank] ?? 0, expected.slots[rank] ?? 0, anchors?.apparitionSlots ? anchors.apparitionSlots[rank] ?? 0 : undefined);
                }
                check(ctx, 'apparitionCantrips', ctx.sheet.apparitions?.cantrips, expected.cantrips, anchors?.apparitionCantrips);
                check(ctx, 'rank:apparitionLore', ctx.sheet.apparitions?.loreRank, expected.loreRank);
            });
        }

        // L5-3: Fonte Divina (Chierico): slot ristretti al rango più alto, a parte dagli slot della tabella
        if (spec.spellTable?.divineFont) {
            it('Fonte Divina: rango e numero degli slot (restrictedSlots) = Player Core "Divine Font" (4 / 5 al 5° / 6 al 15°, rango più alto)', () => {
                const expected = divineFontSlots(spec.spellTable!, level)!;
                const anchors = spec.spellAnchors?.[level]?.divineFont;
                check(ctx, 'font:rank', ctx.sheet.spellSlots?.divineFont?.rank, expected.rank, anchors?.rank);
                check(ctx, 'font:slots', ctx.sheet.spellSlots?.divineFont?.slots, expected.slots, anchors?.slots);
            });
        }
    });
});
