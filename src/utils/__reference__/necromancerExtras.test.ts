/**
 * L5-8b: numeri propri del Necromante che non stanno nei campi base della spec di riferimento.
 * Valori scritti a mano dal manuale (Impossible Magic, cap. "Necromancer": `PF 2e - Impossible Magic.txt` righe ~1579-2030 e grave spell ~13095-13380),
 * non dalle funzioni del motore:
 * - Undead Lore (Int): addestrata al 1°, esperta al 3°, maestra al 7°, leggendaria al 15° (~1858-1873);
 * - servitori (thrall): livello -1, 1 PF, Velocità 15 piedi (+5 con la fascinazione Ossa), Colpo con il modificatore di attacco degli incantesimi,
 *   1d6 +1d6 al 5° "and every 4 levels thereafter" (~1934-1939, ~1810);
 * - Create Thrall: 2 servitori, 3 con il Burattinaio (Thrall Proliferation, ~1788; ~13163);
 * - Thrall Charge: +1d6 al 1° rango, 2d6 al 2°, 3d6 al 6°, 4d6 al 10° (~13358-13363); i grave spell si potenziano alla metà del livello per eccesso (~1778);
 * - Dirge: otto trucchetti, harm + quattro incantesimi di 1° rango, due incantesimi in più a ogni livello (~1711-1726);
 * - Blood: recuperi 1 PF per servitore distrutto, +1 al 5° e ogni 4 livelli (~1826); Refocus: 2 Punti Focus se si distrugge un servitore (~1777).
 */
import { describe, it, expect, beforeAll, vi } from 'vitest';
import type { Character } from '../../types';
import { getSpellById } from '../../data/pf2e-loader';
import { calculateSkills } from '../sheetStats';
import { calculateConditionPenalties, getEffectiveConditions } from '../conditionModifiers';
import { getEffectiveArmorPenalties } from '../inventorArmor';
import { getEquippedArmorEntry } from '../equippedDefense';
import { getArmor } from '../../data/pf2e-loader';
import {
    getBloodThrallHealing, getDirgeSize, getGraveSpellRank, getGraveSpells, getNecromancerFocusPoolMax, getRefocusPoints,
    getThrallChargeDice, getThrallStrikeDice, getThrallsPerCreateThrall, getFatalMethod, getGrimFascination,
} from '../necromancerThralls';
import { getThrallStats } from '../necromancerThrallModel';
import { buildReference } from './buildReference';
import { proficiencyBonus } from './oracle';
import spec from './specs/necromancer';
import reaperSpec from './specs/necromancer-reaper';

const LEVELS = [1, 5, 10, 20] as const;
// Int +3/+4/+4/+5 (spec necromancer); rango di Undead Lore e modificatore atteso, scritti a mano
const UNDEAD_LORE: Record<number, { int: number; rank: 'T' | 'E' | 'M' | 'L'; modifier: number }> = {
    1: { int: 3, rank: 'T', modifier: 3 + (1 + 2) },
    5: { int: 4, rank: 'E', modifier: 4 + (5 + 4) },
    10: { int: 4, rank: 'M', modifier: 4 + (10 + 6) },
    20: { int: 5, rank: 'L', modifier: 5 + (20 + 8) },
};
// Modificatore di attacco degli incantesimi (Int + competenza): T fino al 6°, E 7-14, M 15-18, L dal 19°
const SPELL_ATTACK: Record<number, number> = { 1: 3 + (1 + 2), 5: 4 + (5 + 2), 10: 4 + (10 + 4), 20: 5 + (20 + 8) };
const GRAVE_RANK: Record<number, number> = { 1: 1, 5: 3, 10: 5, 20: 10 }; // metà del livello arrotondata per eccesso
const STRIKE_DICE: Record<number, number> = { 1: 1, 5: 2, 10: 3, 20: 5 }; // 1d6 + 1 al 5°, 9°, 13°, 17°
const CHARGE_DICE: Record<number, number> = { 1: 1, 5: 2, 10: 2, 20: 4 }; // per rango: 1°→1, 2°→2, 6°→3, 10°→4 (rango 3 e 5 = 2 dadi)
const BLOOD_HP: Record<number, number> = { 1: 1, 5: 2, 10: 3, 20: 5 };
const DIRGE_SPELLS: Record<number, number> = { 1: 5, 5: 13, 10: 23, 20: 43 }; // 5 + 2 per ogni livello dal 2°

function quietly<T>(fn: () => T): T {
    const spies = (['log', 'info', 'warn'] as const).map(k => vi.spyOn(console, k).mockImplementation(() => undefined));
    try { return fn(); } finally { spies.forEach(s => s.mockRestore()); }
}

describe.each(LEVELS)('Necromante di riferimento, livello %i: numeri propri', level => {
    let character: Character;
    beforeAll(() => { quietly(() => { character = buildReference(spec, level); }); });

    it('Undead Lore usa Int e segue 1° T, 3° E, 7° M, 15° L', () => {
        quietly(() => {
            const penalties = calculateConditionPenalties(getEffectiveConditions(character));
            const armorData = character.equippedArmor ? getArmor().find(a => a.id === character.equippedArmor) : undefined;
            const custom = getEquippedArmorEntry(character)?.customization as { checkPenaltyOverride?: number; speedPenaltyOverride?: number } | undefined;
            const lore = calculateSkills(character, penalties, getEffectiveArmorPenalties(character, armorData, custom)).find(s => s.name === 'Undead Lore');
            expect(lore, 'Undead Lore presente tra le abilità').toBeDefined();
            const expected = UNDEAD_LORE[level];
            // La derivazione a mano coincide con la formula del manuale (competenza di Player Core)
            expect(expected.modifier).toBe(expected.int + proficiencyBonus(level, expected.rank));
            expect(lore!.ability).toBe('int');
            expect(lore!.modifier, `Undead Lore L${level}`).toBe(expected.modifier);
        });
    });

    it('la scelta del PG-tipo è Burattinaio + fascinazione Ossa', () => {
        expect(getFatalMethod(character)).toBe('puppeteer');
        expect(getGrimFascination(character)).toBe('bone');
    });

    it('Mietitore: nessun servitore in più per Create Thrall (2) e stessa riserva focus', () => {
        quietly(() => {
            const reaper = buildReference(reaperSpec, level);
            expect(getFatalMethod(reaper)).toBe('reaper');
            expect(getThrallsPerCreateThrall(reaper)).toBe(2);
            expect(getNecromancerFocusPoolMax(reaper)).toBe(2);
        });
    });

    it('grave spell: due Punti Focus (necrotic bomb + fascinazione), due trucchetti da tomba, rango = metà del livello per eccesso', () => {
        const graves = getGraveSpells(character);
        expect(getNecromancerFocusPoolMax(character)).toBe(2);
        expect(graves.focus.map(id => getSpellById(id)?.name)).toEqual(['Necrotic Bomb', 'Bone Spear']);
        expect(graves.cantrips.map(id => getSpellById(id)?.name)).toEqual(['Create Thrall', 'Thrall Charge']);
        expect(getGraveSpellRank(level)).toBe(GRAVE_RANK[level]);
    });

    it('servitori: livello -1, 1 PF, Velocità 15 +5 (Ossa), attacco = modificatore di attacco incantesimi, d6 del Colpo e di Thrall Charge', () => {
        quietly(() => {
            const stats = getThrallStats(character);
            expect(stats.level).toBe(-1);
            expect(stats.maxHitPoints).toBe(1);
            expect(stats.speed).toBe(15 + 5);
            expect(stats.attackModifier, `attacco del servitore L${level}`).toBe(SPELL_ATTACK[level]);
            expect(stats.strikeDice).toBe(STRIKE_DICE[level]);
            expect(getThrallStrikeDice(level)).toBe(STRIKE_DICE[level]);
            expect(getThrallChargeDice(GRAVE_RANK[level])).toBe(CHARGE_DICE[level]);
            expect(stats.chargeExtraDice).toBe(CHARGE_DICE[level]);
            // "You can destroy the thrall as part of this Strike to add a status bonus to the Strike's damage equal to this spell's rank" (~13359)
            expect(stats.chargeDestroyBonus).toBe(GRAVE_RANK[level]);
        });
    });

    it('Create Thrall: 3 servitori con il Burattinaio (2 + 1 di Thrall Proliferation)', () => {
        expect(getThrallsPerCreateThrall(character)).toBe(3);
    });

    it('Dirge: 8 trucchetti e (harm + 4) + 2 per ogni livello guadagnato', () => {
        expect(getDirgeSize(level)).toEqual({ cantrips: 8, spells: DIRGE_SPELLS[level] });
    });

    it('Blood: PF recuperati per servitore distrutto = 1, +1 al 5° e ogni 4 livelli', () => {
        expect(getBloodThrallHealing(level)).toBe(BLOOD_HP[level]);
    });

    it('Refocus: 2 Punti Focus se si distrugge un servitore, altrimenti 1 (tetto = riserva)', () => {
        expect(getRefocusPoints(character, true)).toBe(2);
        expect(getRefocusPoints(character, false)).toBe(1);
    });
});
