/**
 * L5-8a: numeri propri di Alchimista, Inventore e Cineticista che non stanno nei campi base della spec di riferimento.
 * Valori scritti a mano dai manuali (Player Core 2 "Alchemist", Guns & Gears "Inventor", Rage of Elements "Kineticist"), non dalle funzioni del motore.
 *
 * Numeri "propri" (5 righe per classe):
 * - Alchimista: CD di classe (Int, grado T/E 9°/M 17°: già nel PG base); fiale versatili (2 + Int, massimo = riserva); Advanced Alchemy
 *   (4 + Int oggetti al giorno); recupero di 2 fiale ogni 10 minuti (3 dal 9°) e Double Brew (2 oggetti da Quick Alchemy dal 9°); la fiala usata come
 *   bomba (1/2/3/4 d6 + scoppio 1/2/3/4 per tipo lesser 1°, moderate 4°, greater 12°, major 18°; bonus oggetto 0/+1/+2/+3), attacco con Des e grado
 *   "bombe alchemiche".
 * - Inventore: CD di classe (Int); innovazione = armatura (Subterfuge Suit nel PG-tipo); Overdrive (danno extra: successo mezza Int, critico Int,
 *   +1/+2/+3 da Expert 3°/Master 7°/Legendary 15°); Artigianato dalla classe (esperto 3°, maestro 7°, leggendario 15°: nel PG base come
 *   `extraIncreases`); Explode (2d6, +1d6 per livello dal 3°); Breakthrough (7°) e Revolutionary (15°).
 * - Cineticista: CD di classe (Cos); attacco d'impulso (Cos + stesso grado della CD, "typically 10 lower than your class DC"); dadi
 *   dell'Esplosione Elementale (+1 dado ogni 4 livelli da 1: livelli 5/9/13/17); Cos come bonus di stato al danno a 2 azioni; gradi propri
 *   (Tempra leggendaria 15°, CD leggendaria 19°, nessuna arma marziale né armatura media: nel PG base).
 */
import { describe, it, expect, beforeAll, vi } from 'vitest';
import type { Character } from '../../types';
import { getWeapons } from '../../data/pf2e-loader';
import { getClassIdByName } from '../../data/classMetadata';
import { getResourceTemplatesForClass } from '../../data/classResourceTemplates';
import { getProgressionValue } from '../../data/classAbilityProgressions';
import { calculateWeaponAttack, ProficiencyRank } from '../pf2e-math';
import { getAdvancedAlchemyMaxSlots, getQuickAlchemyBatchSize } from '../alchemistQuickAlchemy';
import { getVialRecoveryPer10Minutes } from '../alchemistVials';
import { getBombDamageDice, getBombInfo, getBombSplashDamage } from '../alchemistBombs';
import { getOverdriveDamageText, getExplodeDamage, hasBreakthroughInnovation, hasRevolutionaryInnovation } from '../inventorInnovation';
import { getInnovationSuit } from '../classFeatureChoices';
import { getImpulseAttackBreakdown } from '../impulseRollModifiers';
import { recalculateCharacter } from '../characterRecalculator';
import { setSituationToggle } from '../situationalToggles';
import { buildReference } from './buildReference';
import { expectedFor } from './oracle';
import { readSheet } from './readSheet';
import alchemist from './specs/alchemist';
import inventor from './specs/inventor';
import kineticist from './specs/kineticist';

const LEVELS = [1, 5, 10, 20] as const;

function quietly<T>(fn: () => T): T {
    const spies = (['log', 'info', 'warn'] as const).map(k => vi.spyOn(console, k).mockImplementation(() => undefined));
    try { return fn(); } finally { spies.forEach(s => s.mockRestore()); }
}

/**
 * Confronta il valore della scheda con quello del manuale. Una divergenza già nota (`known`) si dichiara con il valore sbagliato che la scheda
 * mostra oggi: se sparisce il test diventa rosso (ratchet) e va tolta la voce; il valore del manuale resta scritto accanto.
 */
function expectManual<T>(label: string, sheet: T, manual: T, known?: { bug: string; sheet: T }) {
    if (known) {
        expect(known.sheet, `${label}: la divergenza nota ${known.bug} deve differire dal manuale`).not.toEqual(manual);
        expect(sheet, `${label}: la scheda mostra ancora ${JSON.stringify(known.sheet)} (${known.bug}); il manuale dice ${JSON.stringify(manual)}`).toEqual(known.sheet);
    } else {
        expect(sheet, label).toEqual(manual);
    }
}

// ---------------------------------------------------------------------------------------------------------------------------
// Alchimista (Player Core 2, "Alchemist", righe ~3720-3842). Modificatore di Int: 3 / 4 / 4 / 5 (spec).
// ---------------------------------------------------------------------------------------------------------------------------
// "Advanced Alchemy: ... up to 4 + your Intelligence modifier" (~3727)
const ADVANCED_ALCHEMY: Record<number, number> = { 1: 4 + 3, 5: 4 + 4, 10: 4 + 4, 20: 4 + 5 };
// "Versatile Vials: ... a number of versatile vials up to 2 + your Intelligence modifier, which is also your maximum number of vials" (~3736-3744)
const VIALS_MAX: Record<number, number> = { 1: 2 + 3, 5: 2 + 4, 10: 2 + 4, 20: 2 + 5 };
// "Double Brew 9th: ... you can create two items" (~3818); senza: 1
const QUICK_ALCHEMY_ITEMS: Record<number, number> = { 1: 1, 5: 1, 10: 2, 20: 2 };
// "For every 10 minutes ... you regain 2 vials" (~3750); "Alchemical Expertise 9th: ... three vials instead of two" (~3817)
const VIALS_PER_10_MIN: Record<number, number> = { 1: 2, 5: 2, 10: 3, 20: 3 };
// Fiala versatile come bomba (~3777-3782): lesser (1°) 1d6 + 1 scoppio; moderate (4°) 2d6 + 2, +1 oggetto; greater (12°) 3d6 + 3, +2; major (18°) 4d6 + 4, +3
const VIAL: Record<number, { dice: number; splash: number; itemBonus: number; flask: string }> = {
    1: { dice: 1, splash: 1, itemBonus: 0, flask: 'Acid Flask (Lesser)' },
    5: { dice: 2, splash: 2, itemBonus: 1, flask: 'Acid Flask (Moderate)' },
    10: { dice: 2, splash: 2, itemBonus: 1, flask: 'Acid Flask (Moderate)' }, // greater solo dal 12°
    20: { dice: 4, splash: 4, itemBonus: 3, flask: 'Acid Flask (Major)' },
};
// Modificatore di Des 2 / 3 / 4 / 5 e grado "bombe alchemiche": T fino al 6°, E dal 7° ("Alchemical Weapon Expertise"), M dal 15°
const BOMB_RANK: Record<number, 'T' | 'E' | 'M'> = { 1: 'T', 5: 'T', 10: 'E', 20: 'M' };
const DEX_MOD: Record<number, number> = { 1: 2, 5: 3, 10: 4, 20: 5 };
const PROFICIENCY: Record<string, number> = { T: 2, E: 4, M: 6, L: 8 };
// Divergenze note dell'Alchimista: nessuna (cand-ALC-1..3 corrette da B397-B399, cand-ALC-4 da B400)

describe.each(LEVELS)('Alchimista di riferimento, livello %i: numeri propri', level => {
    let character: Character;
    beforeAll(() => { quietly(() => { character = buildReference(alchemist, level); }); });

    it('Advanced Alchemy: 4 + Int oggetti al giorno', () => {
        expectManual(`oggetti Advanced Alchemy L${level}`, getAdvancedAlchemyMaxSlots(character), ADVANCED_ALCHEMY[level]);
    });

    it('fiale versatili: massimo 2 + Int (riserva di classe)', () => {
        const template = getResourceTemplatesForClass(getClassIdByName('Alchemist')!).find(t => t.name === 'Versatile Vials');
        expect(template, 'riserva Versatile Vials tra i modelli di classe').toBeDefined();
        const max = typeof template!.maxUses === 'function' ? template!.maxUses(level, character) : template!.maxUses;
        expectManual(`fiale versatili L${level}`, max, VIALS_MAX[level]);
    });

    it('Quick Alchemy (Double Brew dal 9°) e recupero delle fiale ogni 10 minuti (Alchemical Expertise dal 9°)', () => {
        expectManual(`oggetti per Quick Alchemy L${level}`, getQuickAlchemyBatchSize(character), QUICK_ALCHEMY_ITEMS[level]);
        expectManual(`fiale ogni 10 minuti L${level}`, getVialRecoveryPer10Minutes(character), VIALS_PER_10_MIN[level]);
    });

    it('fiala usata come bomba: dadi d6 per tipo di fiala, nessuna Int al danno, scoppio per tipo', () => {
        const manual = VIAL[level];
        expectManual(`dadi della bomba L${level}`, getBombDamageDice(character), `${manual.dice}d6`);
        expectManual(`danno mostrato dal modale L${level}`, getBombInfo(character).totalDamage, `${manual.dice}d6`);
        expectManual(`scoppio L${level}`, getBombSplashDamage(character), manual.splash);
    });

    it('attacco con una bomba: Des + grado "bombe alchemiche" (gruppo bomb) + bonus oggetto del tipo', () => {
        const flask = getWeapons().find(w => w.name === VIAL[level].flask);
        expect(flask, `dati di ${VIAL[level].flask}`).toBeDefined();
        const entry = { id: flask!.id, instanceId: `ref-bomb-${level}`, name: flask!.name, bulk: flask!.bulk, wielded: { hands: 1 }, runes: {} };
        const manual = DEX_MOD[level] + level + PROFICIENCY[BOMB_RANK[level]] + VIAL[level].itemBonus;
        quietly(() => {
            const sheet = calculateWeaponAttack(character, flask!, entry as Parameters<typeof calculateWeaponAttack>[2])[0];
            expectManual(`attacco con ${flask!.name} L${level}`, sheet, manual);
        });
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Inventore (Guns & Gears, "Inventor", righe ~800-1500). Modificatore di Int: 3 / 4 / 4 / 5 (spec).
// ---------------------------------------------------------------------------------------------------------------------------
// OVERDRIVE: critico = danno extra pari a Int; successo = metà Int; Expert Overdrive (3°) +1 sul successo, Master (7°) +2 in tutto, Legendary (15°) +3
const OVERDRIVE: Record<number, { success: string; critical: string }> = {
    1: { success: 'half Int', critical: 'Int' },
    5: { success: 'half Int +1', critical: 'Int +1' },
    10: { success: 'half Int +2', critical: 'Int +2' },
    20: { success: 'half Int +3', critical: 'Int +3' },
};
// EXPLODE: 2d6; "At 3rd level, and every level thereafter, increase your explosion's damage by 1d6" → 2d6 a 1°-2°, poi livello d6
const EXPLODE: Record<number, string> = { 1: '2d6', 5: '5d6', 10: '10d6', 20: '20d6' };

describe.each(LEVELS)('Inventore di riferimento, livello %i: numeri propri', level => {
    let character: Character;
    beforeAll(() => { quietly(() => { character = buildReference(inventor, level); }); });

    it('innovazione armatura: la Subterfuge Suit del PG-tipo è riconosciuta come innovazione', () => {
        expect(getInnovationSuit(character)).toBe('subterfuge');
    });

    it('Overdrive: danno extra mezza Int (successo) e Int (critico) più +1/+2/+3 da Expert (3°) / Master (7°) / Legendary (15°)', () => {
        const text = getOverdriveDamageText(character);
        expectManual(`Overdrive successo L${level}`, text.success, OVERDRIVE[level].success);
        expectManual(`Overdrive critico L${level}`, text.critical, OVERDRIVE[level].critical);
    });

    it('Explode: 2d6, poi un d6 in più a ogni livello dal 3°', () => {
        expectManual(`Explode L${level}`, getExplodeDamage(character), EXPLODE[level]);
    });

    it('Breakthrough (7°) e Revolutionary (15°) innovation', () => {
        expectManual(`Breakthrough L${level}`, hasBreakthroughInnovation(character), level >= 7);
        expectManual(`Revolutionary L${level}`, hasRevolutionaryInnovation(character), level >= 15);
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Cineticista (Rage of Elements, "Kineticist", righe ~660-1240). Modificatore di Cos: 3 / 4 / 4 / 5 (spec).
// ---------------------------------------------------------------------------------------------------------------------------
const CON_MOD: Record<number, number> = { 1: 3, 5: 4, 10: 4, 20: 5 };
// Esplosione Elementale: "Level (+4) The damage increases by one die": dadi 1 al 1°, +1 ai livelli 5/9/13/17
const BLAST_DICE: Record<number, number> = { 1: 1, 5: 2, 10: 3, 20: 5 };
const RANK_TO_ENUM = { T: ProficiencyRank.Trained, E: ProficiencyRank.Expert, M: ProficiencyRank.Master, L: ProficiencyRank.Legendary } as const;

describe.each(LEVELS)('Cineticista di riferimento, livello %i: numeri propri', level => {
    let character: Character;
    beforeAll(() => { quietly(() => { character = buildReference(kineticist, level); }); });

    it('attacco d\'impulso: Cos + stesso grado e stesso modificatore della CD di classe (di norma 10 sotto la CD)', () => {
        const rank = expectedFor(kineticist, level).ranks.classDC as 'T' | 'E' | 'M' | 'L'; // grado dai passi del manuale: T 1°, E 7°, M 15°, L 19°
        const manual = CON_MOD[level] + level + PROFICIENCY[rank];
        quietly(() => {
            // Il grado che la scheda usa per l'attacco d'impulso è una scala inline di ImpulsePanel (non importabile): qui si controlla
            // l'aritmetica (Cos + livello + competenza) con il grado del manuale; il grado di `character.classDCProficiency` è già nel PG base
            expectManual(`attacco d'impulso L${level}`, getImpulseAttackBreakdown(character, RANK_TO_ENUM[rank]).total, manual);
        });
    });

    it('dadi dell\'Esplosione Elementale: tabella di progressione (1 al 1°, +1 ogni 4 livelli)', () => {
        const progression = getProgressionValue<{ dice: number; diceSize: number }>('elemental-blast-damage', level);
        expectManual(`dadi di Esplosione Elementale L${level}`, progression?.dice, BLAST_DICE[level]);
    });

    // Giunzioni di porta (`kineticistJunctions`, Rage of Elements ~870-900 "Gate Junctions", Fire): valgono solo con l'aura cinetica attiva
    // (toggle situazionale `self:effect:kinetic-aura`).
    // "An elemental resistance grants you resistance to damage while your kinetic aura is active. This resistance is equal to your level"
    it.runIf(level >= 5)('giunzione "resistenza elementale" (Fuoco: freddo e fuoco) scelta al 5°: resistenza pari al livello, solo con l\'aura attiva', () => {
        quietly(() => {
            const withJunction = recalculateCharacter({
                ...character,
                kineticistJunctions: { baseJunctions: ['fire_impulse_junction'], 5: { choice: 'expand_the_portal', junctionIds: ['fire_gate_elemental_resistance'] } },
            });
            const resistance = (c: Character, type: string) => c.resistances.find(r => r.type === type)?.value;
            expect(resistance(withJunction, 'fire'), 'senza aura nessuna resistenza').toBeUndefined();
            const on = recalculateCharacter(setSituationToggle(withJunction, 'self:effect:kinetic-aura', true));
            expectManual(`resistenza al fuoco L${level}`, resistance(on, 'fire'), level);
            expectManual(`resistenza al freddo L${level}`, resistance(on, 'cold'), level);
        });
    });

    // "A skill junction makes you trained in the listed skill and grants you the listed skill feat ... While your kinetic aura is active, you gain a
    // +1 status bonus to the listed skill; the bonus increases to +2 at 10th level and +3 at 17th level." Fuoco: Intimidazione (Intimidating Glare).
    // Scelta alla soglia del 9° livello (assente a L5): Intimidazione = Car 0 + livello + addestrato 2 + bonus di stato (+2 dal 10°, +3 dal 17°).
    it.runIf(level >= 10)('giunzione "abilità" (Fuoco: Intimidazione) scelta al 9°: addestrata, +2/+3 di stato con l\'aura attiva', () => {
        quietly(() => {
            const withJunction = recalculateCharacter({
                ...character,
                kineticistJunctions: { baseJunctions: ['fire_impulse_junction'], 9: { choice: 'expand_the_portal', junctionIds: ['fire_gate_skill_junction'] } },
            });
            const status = level >= 17 ? 3 : 2;
            expectManual(`Intimidazione senza aura L${level}`, readSheet(withJunction).skills.intimidation, 0 + (level + 2));
            const on = recalculateCharacter(setSituationToggle(withJunction, 'self:effect:kinetic-aura', true));
            expectManual(`Intimidazione con aura L${level}`, readSheet(on).skills.intimidation, 0 + (level + 2) + status);
        });
    });
});
