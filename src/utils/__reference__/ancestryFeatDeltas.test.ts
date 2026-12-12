/**
 * C5 + C6 (fase 5): ascendenze e talenti che cambiano i numeri, sul Guerriero di riferimento (specs/fighter.ts).
 *
 * C5 - Nano, Goblin, Elfo, Umano: PF d'ascendenza, velocità, aumenti fissi e pecca. I numeri sono scritti a mano qui
 * dalle tabelle di ascendenza del Player Core (`PF 2e - Player Core.txt`, blocchi "HIT POINTS / SIZE / SPEED / ATTRIBUTE BOOSTS /
 * ATTRIBUTE FLAW" di ogni ascendenza): Nano riga ~3713 (PF 10, Medium, velocità 20, Cos + Sag + 1 libero, pecca Car),
 * Elfo ~4023 (PF 6, 30, Des + Int + 1 libero, pecca Cos), Goblin ~4640 (PF 6, Small, 25, Des + Car + 1 libero, pecca Sag),
 * Umano ~5257 (PF 8, 25, due liberi). Il resto delle ascendenze e` gia` coperto dagli sweep.
 *
 * C6 - talenti generici di livello 1, ciascuno come delta dichiarato rispetto allo stesso PG senza il talento
 * (Player Core, elenco dei talenti generici, riga ~19500-20350):
 *   Toughness (riga ~20346): "Increase your maximum Hit Points by your level." -> +livello PF.
 *   Fleet (intestazione ~19744, testo riga 19747, tabella riepilogativa riga 19254): "You move more quickly on foot. Your Speed
 *   increases by 5 feet." -> +5 alla velocita` di terra. (La riga 4158 con la stessa frase e` Nimble Elf, non Fleet.)
 *   Incredible Initiative (riga ~19791): "+2 circumstance bonus to initiative rolls." -> +2 all'iniziativa.
 *   Canny Acumen (riga ~19513): "Choose Fortitude saves, Reflex saves, Will saves, or Perception. You become an expert in your
 *   choice. At 17th level, you become a master in your choice." -> il grado sale solo se sotto (E, poi M dal 17).
 *
 * Il PG-base e` il Guerriero di specs/fighter.ts (le sue àncore scritte a mano sono i numeri di partenza). Un numero del motore
 * che non coincide NON si corregge qui: si marca il caso e si segnala nel report del lotto come bug candidato.
 */
import { describe, it, expect, vi } from 'vitest';
import type { Character, CharacterFeat } from '../../types';
import { getFeats } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../characterRecalculator';
import { calculateConditionPenalties, getEffectiveConditions } from '../conditionModifiers';
import { getInitiativeMod } from '../sheetStats';
import { buildReference } from './buildReference';
import { expectedFor } from './oracle';
import { readSheet } from './readSheet';
import type { Ability, ReferenceSpec } from './referenceSpec';
import fighter from './specs/fighter';

function quietly<T>(fn: () => T): T {
    const spies = (['log', 'info', 'warn'] as const).map(k => vi.spyOn(console, k).mockImplementation(() => undefined));
    try { return fn(); } finally { spies.forEach(s => s.mockRestore()); }
}

const initiativeOf = (c: Character) => getInitiativeMod(c, calculateConditionPenalties(getEffectiveConditions(c)));

// ---------------------------------------------------------------------------------------------------------------
// C5 - ascendenze
// ---------------------------------------------------------------------------------------------------------------

interface AncestryCase {
    name: string;
    /** PF d'ascendenza (colonna "Hit Points") e velocita` di terra in piedi (colonna "Speed") */
    ancestryHp: number;
    speed: number;
    /** Aumenti fissi e pecca come scritti nella tabella di ascendenza; `free` e` la scelta dell'unico aumento libero (sempre For) */
    fixed: Ability[];
    flaw: Ability[];
    /** Modificatori attesi a L1 (scritti a mano: aumento fisso +1, pecca -1, For +3 = libero ascendenza + classe + libero L1, ecc.) */
    mods: Record<Ability, number>;
    /** PF attesi: ancestryHp + (10 + Cos) per livello. A L5 la Cos sale di 1 (aumento ai livelli 5: For/Des/Cos/Sag) */
    hp: { 1: number; 5: number };
    /** Tiri salvezza e Percezione a L1 (stesso Guerriero: cotta di maglia, esperto Tempra/Riflessi/Percezione, addestrato Volonta`) */
    l1: { fortitude: number; reflex: number; will: number; perception: number };
}

const ANCESTRY_CASES: AncestryCase[] = [
    {
        // Nano: 10 PF, velocita` 20, Cos + Sag + 1 libero, pecca Car. Cos: fisso +1 + libero(Guerriero) +1 = +2; Sag: fisso +1 + libero +1 = +2
        name: 'Dwarf', ancestryHp: 10, speed: 20, fixed: ['con', 'wis'], flaw: ['cha'],
        mods: { str: 3, dex: 1, con: 2, int: 0, wis: 2, cha: -1 },
        hp: { 1: 10 + (10 + 2) * 1, 5: 10 + (10 + 3) * 5 },
        l1: { fortitude: 2 + 5, reflex: 1 + 5, will: 2 + 3, perception: 2 + 5 },
    },
    {
        // Goblin: 6 PF, velocita` 25, Des + Car + 1 libero, pecca Sag. Sag: pecca -1, libero +1 = 0
        name: 'Goblin', ancestryHp: 6, speed: 25, fixed: ['dex', 'cha'], flaw: ['wis'],
        mods: { str: 3, dex: 2, con: 1, int: 0, wis: 0, cha: 1 },
        hp: { 1: 6 + (10 + 1) * 1, 5: 6 + (10 + 2) * 5 },
        l1: { fortitude: 1 + 5, reflex: 2 + 5, will: 0 + 3, perception: 0 + 5 },
    },
    {
        // Elfo: 6 PF, velocita` 30, Des + Int + 1 libero, pecca Cos. Cos: pecca -1, libero +1 = 0
        name: 'Elf', ancestryHp: 6, speed: 30, fixed: ['dex', 'int'], flaw: ['con'],
        mods: { str: 3, dex: 2, con: 0, int: 1, wis: 1, cha: 0 },
        hp: { 1: 6 + (10 + 0) * 1, 5: 6 + (10 + 1) * 5 },
        l1: { fortitude: 0 + 5, reflex: 2 + 5, will: 1 + 3, perception: 1 + 5 },
    },
    {
        // Umano: 8 PF, velocita` 25, due aumenti liberi (For e Des nel PG-tipo), nessuna pecca; e` il Guerriero di fighter.ts
        name: 'Human', ancestryHp: 8, speed: 25, fixed: [], flaw: [],
        mods: { str: 3, dex: 2, con: 1, int: 0, wis: 1, cha: 0 },
        hp: { 1: 8 + (10 + 1) * 1, 5: 8 + (10 + 2) * 5 },
        l1: { fortitude: 1 + 5, reflex: 2 + 5, will: 1 + 3, perception: 1 + 5 },
    },
];

/** Il Guerriero di riferimento con un'altra ascendenza: gli aumenti fissi e la pecca li applica il motore dai dati. */
function fighterWith(c: AncestryCase): ReferenceSpec {
    return {
        ...fighter,
        ancestry: c.name,
        ancestryHp: c.ancestryHp,
        boosts: {
            ...fighter.boosts,
            ancestryFixed: c.fixed,
            ancestryFlaws: c.flaw,
            // L'unico aumento libero va in For (l'Umano ne ha due: For e Des, come nel PG di base)
            ancestry: c.name === 'Human' ? fighter.boosts.ancestry : ['str'],
        },
    };
}

describe.each(ANCESTRY_CASES)('C5 ascendenza $name sul Guerriero', c => {
    const spec = fighterWith(c);
    const at = (level: number) => quietly(() => {
        const character = buildReference(spec, level);
        return { character, sheet: readSheet(character) };
    });

    it('modificatori di L1: aumenti fissi, pecca e libero (valori a mano)', () => {
        expect(at(1).sheet.mods).toEqual(c.mods);
    });

    it('PF a L1 e L5 = PF d\'ascendenza + (10 + Cos) per livello (valori a mano)', () => {
        expect(at(1).sheet.hp).toBe(c.hp[1]);
        expect(at(5).sheet.hp).toBe(c.hp[5]);
    });

    it('velocita` di terra = colonna "Speed" dell\'ascendenza (cotta di maglia, For +3: nessuna penalita`)', () => {
        expect(at(1).character.speed.land).toBe(c.speed);
        expect(at(5).character.speed.land).toBe(c.speed);
    });

    it('tiri salvezza e Percezione di L1 (valori a mano)', () => {
        const s = at(1).sheet;
        expect({ fortitude: s.fortitude, reflex: s.reflex, will: s.will, perception: s.perception }).toEqual(c.l1);
    });

    it('CA di L1: il tetto di Des della cotta di maglia (+1) livella tutte le ascendenze (10 + 1 + 4 + 3 = 18)', () => {
        expect(at(1).sheet.ac).toBe(18);
    });

    it('i valori scritti a mano coincidono con l\'oracolo', () => {
        const e = expectedFor(spec, 1);
        expect(e.mods).toEqual(c.mods);
        expect(e.hp.value).toBe(c.hp[1]);
        expect(expectedFor(spec, 5).hp.value).toBe(c.hp[5]);
    });
});

// ---------------------------------------------------------------------------------------------------------------
// C6 - talenti numerici (delta rispetto allo stesso PG senza il talento)
// ---------------------------------------------------------------------------------------------------------------

function withFeat(character: Character, name: string, choices: string[] = [], choiceMap: Record<string, string> = {}): Character {
    const data = getFeats().find(f => f.name === name);
    if (!data) throw new Error(`Talento "${name}" non trovato nei dati`);
    // featId come lo salva la UI (rawId, altrimenti slug); livello 1 cosi` il talento conta a ogni livello del PG di prova
    const feat: CharacterFeat = { featId: data.rawId || data.id, level: 1, source: 'general', slotType: 'general', choices, choiceMap };
    return recalculateCharacter({ ...character, feats: [...character.feats, feat] });
}

const baseAt = (level: number) => quietly(() => buildReference(fighter, level));

describe('C6 talenti numerici sul Guerriero (umano, di riferimento)', () => {
    describe('Toughness: PF massimi + livello', () => {
        it.each([1, 5, 10, 20])('a L%i i PF crescono di esattamente il livello (àncora a mano: PF base 8 + (10 + Cos) x livello)', level => {
            quietly(() => {
                const base = baseAt(level);
                const withTough = withFeat(base, 'Toughness');
                expect(readSheet(base).hp).toBe(fighter.anchors[level].hp);
                expect(readSheet(withTough).hp - readSheet(base).hp).toBe(level);
                expect(withTough.hitPoints.max).toBe(fighter.anchors[level].hp! + level);
            });
        });
    });

    describe('Fleet: velocita` +5 piedi', () => {
        it.each([1, 10])('a L%i la velocita` di terra passa da 25 a 30', level => {
            quietly(() => {
                const base = baseAt(level);
                expect(base.speed.land).toBe(25);
                expect(withFeat(base, 'Fleet').speed.land).toBe(30);
            });
        });
    });

    describe('Incredible Initiative: +2 circostanza all\'iniziativa', () => {
        // Iniziativa = Percezione (àncore del Guerriero: L1 6, L5 11, L10 19) +2 col talento
        it.each([[1, 6], [5, 11], [10, 19]])('a L%i l\'iniziativa parte da %i (Percezione) e sale di 2', (level, perception) => {
            quietly(() => {
                const base = baseAt(level);
                expect(initiativeOf(base)).toBe(perception);
                expect(initiativeOf(withFeat(base, 'Incredible Initiative'))).toBe(perception + 2);
            });
        });
    });

    describe('Canny Acumen: esperto nella scelta, maestro dal 17 (solo se il grado sale)', () => {
        const WILL = 'system.saves.will.rank';
        const canny = (c: Character, path: string) => withFeat(c, 'Canny Acumen', [path], { cannyAcumen: path });

        // Volonta` del Guerriero: addestrato a L1 (4), esperto da L3 (L5: 11); a L17 resta esperto (gear di L10: runa resiliente +1),
        // a L20 esperto con resiliente +3. Esperto -> maestro = +2 al bonus di competenza.
        it.each([
            [1, 4, 6, 'addestrato -> esperto (+2)'],
            [5, 11, 11, 'gia` esperto: resta invariato'],
            [17, 26, 28, 'esperto -> maestro dal 17 (+2)'],
            [20, 31, 33, 'esperto -> maestro (+2), resiliente +3 invariata'],
        ])('Volonta` a L%i: %i -> %i (%s)', (level, before, after) => {
            quietly(() => {
                const base = baseAt(level);
                expect(readSheet(base).will, `PG base L${level}`).toBe(before);
                expect(readSheet(canny(base, WILL)).will).toBe(after);
            });
        });

        it('il talento scelto su Volonta` non cambia gli altri tiri salvezza ne` la Percezione', () => {
            quietly(() => {
                const base = baseAt(5);
                const a = readSheet(base);
                const b = readSheet(canny(base, WILL));
                expect({ fortitude: b.fortitude, reflex: b.reflex, perception: b.perception }).toEqual({ fortitude: a.fortitude, reflex: a.reflex, perception: a.perception });
            });
        });

        it('Tempra a L1 e Percezione a L5: il Guerriero e` gia` esperto, nessun cambiamento', () => {
            quietly(() => {
                expect(readSheet(canny(baseAt(1), 'system.saves.fortitude.rank')).fortitude).toBe(fighter.anchors[1].fortitude);
                expect(readSheet(canny(baseAt(5), 'system.perception.rank')).perception).toBe(fighter.anchors[5].perception);
            });
        });

        it('Riflessi a L17: esperto -> maestro vale solo se il grado era esperto; il Guerriero e` maestro dal 15, invariato', () => {
            quietly(() => {
                const base = baseAt(17);
                expect(readSheet(canny(base, 'system.saves.reflex.rank')).reflex).toBe(readSheet(base).reflex);
            });
        });
    });
});
