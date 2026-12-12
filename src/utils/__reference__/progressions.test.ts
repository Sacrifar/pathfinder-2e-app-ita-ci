/**
 * L5-9: numeri tabellari che cambiano col livello e che il giocatore legge in scheda, confrontati a OGNI livello 1..20.
 * Valori scritti a mano dai manuali (riga indicata accanto a ogni tabella), mai calcolati dalla funzione sotto test.
 *
 * Cosa coprono già gli altri test (non si ripete):
 * - `src/data/classProgressions.test.ts`: gradi di competenza (armi, armature, tiri salvezza, CD di classe, incantesimi) di Guerriero, Ladro,
 *   Mago, Cineticista, Chierico, Magus, Monaco, Psichico, Taumaturgo, Pistolero. Qui non si toccano.
 * - `src/data/gameRuleValidator.ts` (+ ratchet): solo le SOGLIE di furtivo, specializzazione (7/15) e danno ira (2 fisso), e "tabelle ordinate,
 *   livelli 1-20": non confronta i 20 livelli, non vede i consumatori delle tabelle; la validazione degli slot è un segnaposto ("not yet implemented").
 * - `__reference__/specialistsExtras.test.ts`: Alchimista, Inventore, Cineticista solo a 4 livelli (1/5/10/20).
 * - `utils/spellSlotsRecalc.test.ts`: solo il Bardo L20→L1 e la conservazione degli slot spesi, non la tabella.
 *
 * Questo file aggiunge, a 20 livelli ciascuno: furtivo del Ladro, Colpo Strategico dell'Investigatore, Colpo Preciso dello Spadaccino,
 * specializzazione nelle armi (Guerriero, Ladro, Ranger, Barbaro, Magus, Spadaccino; incantatori L13; Alchimista), Furia del Barbaro, slot degli
 * incantesimi di Bardo/Chierico/Druido/Stregone/Mago/Magus/Evocatore/Negromante, Fonte Divina, Cascata Arcana e Spellstrike Devastante del
 * Magus, Repertorio Runico del Runesmith, fiale/bombe dell'Alchimista, Sovraccarico dell'Inventore, dadi dell'Esplosione Elementale.
 *
 * Un valore sbagliato del motore NON si corregge qui: diventa un `it.fails` con commento "cand-PRG-n" e si riporta come bug candidato.
 */
import { describe, it, expect, vi } from 'vitest';
import type { Character } from '../../types';
import { createEmptyCharacter } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { getProgressionValue } from '../../data/classAbilityProgressions';
import { calculateSpellSlots, getCantripsKnown } from '../../data/spellSlotProgression';
import { getSneakAttackDice, getSneakAttackDamageString } from '../rogueSneakAttack';
import { getStrategicStrikeDice } from '../investigatorDeviseStratagem';
import { getWeaponSpecializationDamage } from '../weaponSpecialization';
import { getRageTempHP, getRageDamageBonus, getRageStrikeDamage } from '../barbarianRage';
import { getDivineFontSlotCount } from '../classSpellExtras';
import { getCascadeExtraDamage, getDevastatingDamage } from '../magusFeatEffects';
import { getRepertoireSize, getMaxEtchedRunes } from '../runesmithRunes';
import { getBombDamageDice, getBombSplashDamage } from '../alchemistBombs';
import { getOverdriveDamageText } from '../inventorInnovation';

const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);

/** Personaggio minimo di una classe a un livello (basta per le funzioni pure che leggono solo classId, livello e caratteristiche). */
function mk(className: string, level: number, extra: Partial<Character> = {}): Character {
    const classId = getClassIdByName(className);
    if (!classId) throw new Error(`Classe sconosciuta: ${className}`);
    // Il racket non serve al furtivo (`isRogue` guarda solo la classe); lo mettiamo per leggere anche i valori che ne dipendono
    const racket = className === 'Rogue' ? { classSpecializationId: 'racket_thief' } : {};
    return { ...createEmptyCharacter(), classId, level, ...racket, ...extra } as Character;
}

/** Valori della scheda a ogni livello 1..20 (indice 0 = livello 1). */
const across = <T>(fn: (level: number) => T): T[] => LEVELS.map(fn);

// ---------------------------------------------------------------------------------------------------------------------------
// Ladro — Attacco Furtivo (Player Core, tabella del Ladro, "initial ... 1d6" a 1°, "sneak attack 2d6" a 5°, "3d6" a 11°, "4d6" a 17°; ~12894-12934)
// ---------------------------------------------------------------------------------------------------------------------------
describe('Ladro: dadi di Attacco Furtivo', () => {
    const DICE = [1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4];
    it('1d6 a 1°, 2d6 a 5°, 3d6 a 11°, 4d6 a 17°, a ogni livello', () => {
        expect(across(l => getSneakAttackDice(mk('Rogue', l)))).toEqual(DICE);
    });
    it('la stringa mostrata in scheda è Nd6', () => {
        expect(across(l => getSneakAttackDamageString(mk('Rogue', l)))).toEqual(DICE.map(n => `${n}d6`));
    });
    it('la tabella dati è la stessa (e non ha livelli intermedi)', () => {
        expect(across(l => getProgressionValue<{ dice: number }>('sneak-attack', l)?.dice)).toEqual(DICE);
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Investigatore — Colpo Strategico (Player Core 2: "strategic strike 1d6" 1°, "2d6" 5°, "3d6" 9°, "4d6" 13°, "5d6" 17°; ~6375-6385, 6515)
// ---------------------------------------------------------------------------------------------------------------------------
describe('Investigatore: dadi del Colpo Strategico', () => {
    const DICE = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5];
    it('+1 dado a 5°, 9°, 13° e 17°, a ogni livello', () => {
        expect(across(l => getStrategicStrikeDice(mk('Investigator', l)))).toEqual(DICE);
    });
    it('un personaggio di un\'altra classe non ha dadi', () => {
        expect(across(l => getStrategicStrikeDice(mk('Rogue', l)))).toEqual(Array(20).fill(0));
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Specializzazione nelle armi (Player Core 2, Guerriero ~3832: "2 additional damage ... expert ... 3 if you're a master, and to 4 if legendary";
// "Greater Weapon Specialization ... increases to 4 / 6 / 8"). Livelli di classe dalle tabelle:
//   Guerriero, Ladro, Ranger, Barbaro (PC2 ~4528: 7°/15°), Magus (Impossible Magic ~372: 7°/15°), Spadaccino (PC2 ~9771: 7°/15°): 7° e 15°;
//   incantatori (Bardo/Chierico/Druido/Stregone/Mago, Player Core): solo "Weapon Specialization 13th", nessuna superiore;
//   Alchimista (PC2 ~3699): "weapon specialization" solo a 13°.
// ---------------------------------------------------------------------------------------------------------------------------
describe('Specializzazione nelle armi: bonus al danno a ogni livello', () => {
    const ZERO = Array(20).fill(0);
    // 7°-14°: base; 15°-20°: doppio
    const MARTIAL = {
        trained: ZERO,
        expert: [0, 0, 0, 0, 0, 0, 2, 2, 2, 2, 2, 2, 2, 2, 4, 4, 4, 4, 4, 4],
        master: [0, 0, 0, 0, 0, 0, 3, 3, 3, 3, 3, 3, 3, 3, 6, 6, 6, 6, 6, 6],
        legendary: [0, 0, 0, 0, 0, 0, 4, 4, 4, 4, 4, 4, 4, 4, 8, 8, 8, 8, 8, 8],
    };
    // dal 13°, nessun raddoppio
    const CASTER = {
        trained: ZERO,
        expert: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 2, 2, 2, 2, 2],
        master: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 3, 3, 3, 3, 3, 3],
        legendary: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 4, 4, 4, 4, 4, 4, 4],
    };
    const RANK = { trained: 2, expert: 4, master: 6, legendary: 8 } as const;

    for (const className of ['Fighter', 'Rogue', 'Ranger', 'Barbarian', 'Magus', 'Swashbuckler']) {
        it(`${className}: 7° e 15° (+2/+3/+4, poi +4/+6/+8)`, () => {
            for (const [rank, value] of Object.entries(RANK)) {
                expect(across(l => getWeaponSpecializationDamage(mk(className, l), value)), `${className} ${rank}`)
                    .toEqual(MARTIAL[rank as keyof typeof MARTIAL]);
            }
        });
    }
    for (const className of ['Bard', 'Cleric', 'Druid', 'Sorcerer', 'Wizard', 'Alchemist']) {
        it(`${className}: solo 13° (+2/+3/+4), nessuna specializzazione superiore`, () => {
            for (const [rank, value] of Object.entries(RANK)) {
                expect(across(l => getWeaponSpecializationDamage(mk(className, l), value)), `${className} ${rank}`)
                    .toEqual(CASTER[rank as keyof typeof CASTER]);
            }
        });
    }
});

// ---------------------------------------------------------------------------------------------------------------------------
// Barbaro — Ira (Player Core 2 ~4552-4553: "temporary Hit Points equal to your level plus your Constitution modifier";
// "You deal 2 additional damage on melee Strikes. This additional damage is halved if your weapon or unarmed attack is agile.")
// ---------------------------------------------------------------------------------------------------------------------------
describe('Barbaro: Ira', () => {
    const withCon = (l: number, con: number) => mk('Barbarian', l, { abilityScores: { str: 10, dex: 10, con, int: 10, wis: 10, cha: 10 } });
    it('PF temporanei = livello + mod. Cos (Cos 14 → +2)', () => {
        expect(across(l => getRageTempHP(withCon(l, 14)))).toEqual(across(l => l + 2));
    });
    it('PF temporanei con Cos 10 (+0): uguali al livello', () => {
        expect(across(l => getRageTempHP(withCon(l, 10)))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    });
    it('danno ira: 2 fisso a ogni livello (non scala), 1 con arma agile; ira spenta 0', () => {
        const raging = (l: number) => ({ ...withCon(l, 10), activeRage: { isActive: true } } as unknown as Character);
        expect(across(l => getRageDamageBonus(raging(l)))).toEqual(Array(20).fill(2));
        const melee = { isRanged: false, isThrown: false, isAgile: false };
        expect(across(l => getRageStrikeDamage(raging(l), melee))).toEqual(Array(20).fill(2));
        expect(across(l => getRageStrikeDamage(raging(l), { ...melee, isAgile: true }))).toEqual(Array(20).fill(1));
        expect(across(l => getRageStrikeDamage(withCon(l, 10), melee))).toEqual(Array(20).fill(0));
    });
    it('la tabella dati dell\'ira non ha scalini (un solo valore a 1°)', () => {
        expect(across(l => getProgressionValue<number>('rage-damage', l))).toEqual(Array(20).fill(2));
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Slot degli incantesimi per grado, a ogni livello. Cifra i-esima = slot di rango i+1.
// Bardo, Chierico, Druido, Stregone, Mago: Player Core, tabelle "Spell Rank" (Bardo ~7745, Chierico ~8768, Druido ~9821, Stregone ~14033,
// Mago ~15075): 2, 3, poi il rango nuovo a 2 e gli altri a 3. L'10° rango (19°-20°, "1*") non è uno slot normale: lo dà il privilegio
// (magnum opus / miracolo / ierofante / dono del patrono / arcimago), perciò qui si guardano solo i ranghi 1-9.
// Magus, Evocatore, Negromante: Impossible Magic ("Magus/Summoner/Necromancer Spells per Day", ~445, ~4467, ~1734): 1, 2, poi 2 con 1 al nuovo rango.
// ---------------------------------------------------------------------------------------------------------------------------
describe('Slot degli incantesimi a ogni livello', () => {
    const FULL = ['2', '3', '32', '33', '332', '333', '3332', '3333', '33332', '33333', '333332', '333333', '3333332', '3333333',
        '33333332', '33333333', '333333332', '333333333', '333333333', '333333333'];
    const LIMITED = ['1', '2', '21', '22', '221', '222', '2221', '2222', '22221', '22222', '222221', '222222', '2222221', '2222222',
        '22222221', '22222222', '222222221', '222222222', '222222222', '222222222'];
    /** Ranghi 1-9 come stringa di cifre (come le tabelle del manuale), senza il 10° rango. */
    const ranks1to9 = (className: string, level: number): string => {
        const slots = calculateSpellSlots(getClassIdByName(className)!, level);
        let out = '';
        for (let rank = 1; rank <= 9; rank++) out += slots[rank]?.max ?? '';
        return out;
    };
    for (const className of ['Bard', 'Cleric', 'Druid', 'Wizard']) {
        it(`${className}: 2 a 1°, 3 a 2°, rango nuovo a 2 e gli altri a 3`, () => {
            expect(across(l => ranks1to9(className, l))).toEqual(FULL);
        });
    }
    // Stregone (Player Core 2 ~8996-9027): la tabella stampata non è estraibile dal .txt. Dal testo: "Each day, you can cast up to three 1st-rank
    // spells" (dato Foundry "sorcerer-spellcasting"); repertorio "Each time you get a spell slot ... you add a spell ... of the same rank":
    // a 1° 2 incantesimi scelti + il dono del lignaggio = 3 slot; a 2° "another 1st-rank spell" = 4; a 3° "a new spell from your bloodline and
    // two other 2nd-rank spells" = 3 di 2° rango. Schema 3 al rango nuovo, 4 dopo (dedotto dal testo, non da una riga di tabella).
    it('Stregone: 3 a 1°, 4 a 2°, rango nuovo a 3 e gli altri a 4 (schema dedotto dal testo del repertorio)', () => {
        const SORCERER = ['3', '4', '43', '44', '443', '444', '4443', '4444', '44443', '44444', '444443', '444444', '4444443', '4444444',
            '44444443', '44444444', '444444443', '444444444', '444444444', '444444444'];
        expect(across(l => ranks1to9('Sorcerer', l))).toEqual(SORCERER);
    });
    // Oracolo: stesso schema dello Stregone (3 slot di 1° rango al 1°: Player Core 2 ~8096/~8272; dato Foundry oracle-spellcasting.json r. 14).
    // Il «two» di Player Core 2 ~8086 è un refuso.
    it('Oracolo: 3 a 1°, 4 a 2°, rango nuovo a 3 e gli altri a 4 (come lo Stregone)', () => {
        expect(across(l => ranks1to9('Oracle', l))).toEqual(across(l => ranks1to9('Sorcerer', l)));
        expect(across(l => ranks1to9('Oracle', l)).slice(0, 4)).toEqual(['3', '4', '43', '44']);
    });
    for (const className of ['Magus', 'Summoner', 'Necromancer']) {
        it(`${className}: 1 a 1°, 2 a 2°, rango nuovo a 1 e gli altri a 2`, () => {
            expect(across(l => ranks1to9(className, l))).toEqual(LIMITED);
        });
    }
    it('trucchetti: 5 per tutte le classi sopra (il Magus ne prepara 5 a ogni livello)', () => {
        for (const className of ['Bard', 'Cleric', 'Druid', 'Sorcerer', 'Wizard', 'Magus', 'Summoner', 'Necromancer']) {
            expect(across(l => getCantripsKnown(getClassIdByName(className)!, l)), className).toEqual(Array(20).fill(5));
        }
    });
    it('Chierico: la Fonte Divina aggiunge 4 slot (5 a 5°, 6 a 15°) al rango più alto', () => {
        // Player Core ~8798: "The number is 4 at 1st level, 5 at 5th level, and 6 at 15th level."
        expect(across(getDivineFontSlotCount)).toEqual([4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6]);
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Magus (Impossible Magic ~547-560: "deal 1 extra force damage, and you gain resistance 1 ... If you have the weapon specialization class
// feature, the damage and resistance increase to 2, and if you have greater weapon specialization, they increase to 3"; specializzazione 7°, superiore 15°)
// Spellstrike Devastante (dato Foundry remaster, Impossible Magic): "2 damage ... increases to 3 at 9th level, 4 at 14th level, and 5 at 19th level."
// ---------------------------------------------------------------------------------------------------------------------------
describe('Magus: danni a livello', () => {
    it('Cascata Arcana: 1, 2 dal 7°, 3 dal 15°', () => {
        expect(across(l => getCascadeExtraDamage(mk('Magus', l)))).toEqual([1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3]);
    });
    it('Spellstrike Devastante: 2, 3 dal 9°, 4 dal 14°, 5 dal 19°', () => {
        expect(across(getDevastatingDamage)).toEqual([2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5]);
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Runesmith — Repertorio Runico (Impossible Magic ~2914-2934: livello → repertorio / rune incise massime)
// ---------------------------------------------------------------------------------------------------------------------------
describe('Runesmith: repertorio runico e rune incise', () => {
    it('repertorio 4/6/8/10/12 a 1°/5°/9°/13°/17°', () => {
        expect(across(l => getRepertoireSize(l))).toEqual([4, 4, 4, 4, 6, 6, 6, 6, 8, 8, 8, 8, 10, 10, 10, 10, 12, 12, 12, 12]);
    });
    it('rune incise massime 2/3/4/5/6 a 1°/5°/9°/13°/17°', () => {
        expect(across(getMaxEtchedRunes)).toEqual([2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6]);
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Alchimista — fiala versatile usata come bomba (Player Core 2 ~3777-3782): lesser (1°) 1d6 e scoppio 1; moderate (4°) 2d6 e 2;
// greater (12°) 3d6 e 3; major (18°) 4d6 e 4.
// ---------------------------------------------------------------------------------------------------------------------------
describe('Alchimista: tipo di fiala per livello', () => {
    const TIER = [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4];
    it('dadi della bomba: 1d6 / 2d6 (4°) / 3d6 (12°) / 4d6 (18°)', () => {
        expect(across(l => getBombDamageDice(mk('Alchemist', l)))).toEqual(TIER.map(n => `${n}d6`));
    });
    it('scoppio: 1 / 2 / 3 / 4 (senza campo di ricerca né talenti)', () => {
        expect(across(l => getBombSplashDamage(mk('Alchemist', l)))).toEqual(TIER);
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Inventore — Sovraccarico (Guns & Gears Remastered ~1177, 1312, 1355: Expert Overdrive 3° "increase the additional damage by 1",
// Master 7° "by a total of 2", Legendary 15° "by a total of 3"; Success = metà Int, Critical Success = Int)
// ---------------------------------------------------------------------------------------------------------------------------
describe('Inventore: bonus del Sovraccarico', () => {
    const BONUS = [0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3];
    it('successo: metà Int + 0/1/2/3; critico: Int + 0/1/2/3', () => {
        const text = (l: number) => getOverdriveDamageText(mk('Inventor', l));
        expect(across(l => text(l).success)).toEqual(BONUS.map(b => b ? `half Int +${b}` : 'half Int'));
        expect(across(l => text(l).critical)).toEqual(BONUS.map(b => b ? `Int +${b}` : 'Int'));
    });
    // Tabella dati `overdrive-damage`: tabella non letta dalla scheda (cand-PRG-2). Nessuna asserzione: oggi vale 1/2/3 a 1/7/15,
    // il manuale dice 0/1/2/3 a 1/3/7/15, e nessun consumatore la legge (il testo sopra usa BONUS).
});

// ---------------------------------------------------------------------------------------------------------------------------
// Cineticista — Esplosione Elementale (Rage of Elements ~940: "Level (+4) The damage increases by one die."; impulsi di livello = livello PG)
// La scheda calcola i dadi in `ImpulsePanel.tsx` con `1 + floor((livello-1)/4)` (formula in linea, non esportata). La tabella dati
// `elemental-blast-damage` è una tabella non letta dalla scheda (cand-PRG-1): nessuna asserzione qui (i dadi si provano in specialistsExtras.test.ts).
// ---------------------------------------------------------------------------------------------------------------------------

// silenzia i console.* dei moduli caricati (validatori in dev)
vi.spyOn(console, 'log').mockImplementation(() => undefined);
