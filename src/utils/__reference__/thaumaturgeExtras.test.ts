/**
 * L5-7a: numeri propri del Taumaturgo che non stanno nei 16 campi base della spec di riferimento.
 * Valori scritti a mano dal manuale (Dark Archive Remastered, cap. "Thaumaturge"), non dalle funzioni del motore:
 * - Esoteric Lore (Car): addestrata al 1°, esperta al 3°, maestra al 7°, leggendaria al 15° (~2175-2180);
 * - antitesi personale di Exploit Vulnerability: debolezza pari a "2 + half your level" (~2260);
 * - aumenti di abilità extra di Thaumaturgic Expertise (9°) e Mastery (17°), solo Arcano/Natura/Occultismo/Religione.
 */
import { describe, it, expect, beforeAll, vi } from 'vitest';
import type { Character } from '../../types';
import { getArmor } from '../../data/pf2e-loader';
import { calculateConditionPenalties, getEffectiveConditions } from '../conditionModifiers';
import { getEffectiveArmorPenalties } from '../inventorArmor';
import { getEquippedArmorEntry } from '../equippedDefense';
import { calculateSkills } from '../sheetStats';
import { getPersonalAntithesisValue, getExploitVulnerabilityState } from '../thaumaturgeExploitVulnerability';
import { getThaumaturgicSkillIncreases } from '../thaumaturgeImplement';
import { buildReference } from './buildReference';
import { proficiencyBonus } from './oracle';
import spec from './specs/thaumaturge';

const LEVELS = [1, 5, 10, 20] as const;
// Car +3/+4/+4/+5 (spec thaumaturge); rango di Esoteric Lore per livello e modificatore atteso, scritti a mano
const ESOTERIC_LORE: Record<number, { cha: number; rank: 'T' | 'E' | 'M' | 'L'; modifier: number }> = {
    1: { cha: 3, rank: 'T', modifier: 3 + (1 + 2) },
    5: { cha: 4, rank: 'E', modifier: 4 + (5 + 4) },
    10: { cha: 4, rank: 'M', modifier: 4 + (10 + 6) },
    20: { cha: 5, rank: 'L', modifier: 5 + (20 + 8) },
};
// Antitesi personale: 2 + metà del livello (arrotondata per difetto)
const ANTITHESIS: Record<number, number> = { 1: 2, 5: 2 + 2, 10: 2 + 5, 20: 2 + 10 };

function quietly<T>(fn: () => T): T {
    const spies = (['log', 'info', 'warn'] as const).map(k => vi.spyOn(console, k).mockImplementation(() => undefined));
    try { return fn(); } finally { spies.forEach(s => s.mockRestore()); }
}

describe.each(LEVELS)('Taumaturgo di riferimento, livello %i: numeri propri', level => {
    let character: Character;
    beforeAll(() => { quietly(() => { character = buildReference(spec, level); }); });

    it('Esoteric Lore usa Car e segue 1° T, 3° E, 7° M, 15° L', () => {
        quietly(() => {
            const penalties = calculateConditionPenalties(getEffectiveConditions(character));
            const armorData = character.equippedArmor ? getArmor().find(a => a.id === character.equippedArmor) : undefined;
            const custom = getEquippedArmorEntry(character)?.customization as { checkPenaltyOverride?: number; speedPenaltyOverride?: number } | undefined;
            const lore = calculateSkills(character, penalties, getEffectiveArmorPenalties(character, armorData, custom)).find(s => s.name === 'Esoteric Lore');
            expect(lore, 'Esoteric Lore presente tra le abilità').toBeDefined();
            const expected = ESOTERIC_LORE[level];
            // La derivazione a mano coincide con la formula del manuale (competenza di Player Core)
            expect(expected.modifier).toBe(expected.cha + proficiencyBonus(level, expected.rank));
            expect(lore!.ability).toBe('cha');
            expect(lore!.modifier, `Esoteric Lore L${level}`).toBe(expected.modifier);
        });
    });

    it('antitesi personale: 2 + metà del livello', () => {
        expect(getPersonalAntithesisValue(character)).toBe(ANTITHESIS[level]);
        // Nessuna debolezza da creature finché non si usa Exploit Vulnerability
        expect(getExploitVulnerabilityState(character).exploitations).toHaveLength(0);
    });

    it('aumenti di abilità extra: 9° e 17° solo con livello raggiunto', () => {
        const extra = getThaumaturgicSkillIncreases(character);
        const expected = [[9, 'Nature'], [17, 'Arcana']].filter(([l]) => (l as number) <= level);
        expect(extra.map(e => [e.level, e.skill])).toEqual(expected);
    });
});
