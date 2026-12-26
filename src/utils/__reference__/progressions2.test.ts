/**
 * L5-9b (seconda metà di L5-9): numeri tabellari che cambiano col livello e che il giocatore legge in scheda, confrontati a OGNI livello 1..20.
 * Valori scritti a mano dai manuali (riga indicata accanto a ogni tabella), mai calcolati dalla funzione sotto test.
 * La prima metà (Ladro, Investigatore, specializzazione armi delle classi principali, Ira, slot di 8 incantatori, Fonte Divina, Magus, Runesmith,
 * Alchimista, Inventore, Cineticista) sta su un altro branch in `progressions.test.ts`: qui non si ripete.
 *
 * Coperti qui: Ranger (precisione della preda 1d8/2d8/3d8 e Raffica), Spadaccino (Colpo Preciso, velocità vivace), Pistolero (Precisione da
 * Pistolero, Un Colpo Un Morto), Guardiano (resistenza dell'armatura, CA con piastre intere, specializzazione 11°/17°), Taumaturgo (Antitesi
 * Personale, oggetti, livelli dei gradi), Campione (reazione: resistenza, danno extra, persistente), Monaco (Movimento Incredibile), Psichico
 * (slot, Scatena la Psiche, Ristora la Mente, esplosioni), Animista (slot preparati, apparizioni), Strega (slot).
 * Specializzazione dell'eidolon: già coperta a 20 livelli da `summonerExtras.test.ts` (L5-8c), non si ripete.
 *
 * Un valore sbagliato del motore NON si corregge qui: diventa un `it.fails` con commento "cand-PRG-1n" e si riporta come bug candidato.
 */
import { describe, it, expect, vi } from 'vitest';
import type { Character } from '../../types';
import { createEmptyCharacter } from '../../types';
import { ancestries } from '../../data';
import { getArmor, getWeapons } from '../../data/pf2e-loader';
import { getClassIdByName } from '../../data/classMetadata';
import { getSpecializationsForClass } from '../../data/classSpecializations';
import { calculateSpellSlots, getCantripsKnown } from '../../data/spellSlotProgression';
import { recalculateCharacter } from '../characterRecalculator';
import { setSituationToggle } from '../situationalToggles';
import { collectSituationalEffects } from '../situationalEffects';
import { getClassFeatureStrikeDamage, getStrikeMapModifiers } from '../classFeatureStrikes';
import { getPreciseStrikeDamage, getPreciseStrikeFinisherDice } from '../swashbucklerPanache';
import { getSlingerPrecision } from '../gunslingerPrecision';
import { getOneShotOneKillDice } from '../gunslingerDeeds';
import { getArmorResistanceDisplay } from '../guardianTaunt';
import { getWeaponSpecializationDamage } from '../weaponSpecialization';
import { getAC } from '../sheetStats';
import { calculateConditionPenalties } from '../conditionModifiers';
import { getPersonalAntithesisValue } from '../thaumaturgeExploitVulnerability';
import { getMaxImplements, getThaumaturgeTierLevels, getThaumaturgicIncreaseLevels } from '../thaumaturgeImplement';
import {
    getChampionAuraRadius, getReactionBonusDamage, getReactionPersistentDamage, getReactionResistance,
} from '../championReactionSystem';
import { getIncredibleMovementBonus } from '../classSpeedBonus';
import { getUnleashPsycheSpellDamageBonus } from '../psychicAmps';
import { getRestoreTheMindHealing } from '../psychicActions';
import { getPsychicBlasts } from '../psychicBlasts';
import { getApparitionCantripCount } from '../animistApparitionCasting';
import { getMaxApparitions } from '../animistApparitions';

const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);
/** Valori della scheda a ogni livello 1..20 (indice 0 = livello 1). */
const across = <T>(fn: (level: number) => T): T[] => LEVELS.map(fn);
/** Elenco a 20 valori da tratti [primo livello, valore] (il valore vale fino al tratto successivo). */
const steps = <T>(...from: Array<[number, T]>): T[] =>
    LEVELS.map(l => [...from].reverse().find(([start]) => l >= start)![1]);

const classId = (name: string): string => {
    const id = getClassIdByName(name);
    if (!id) throw new Error(`Classe sconosciuta: ${name}`);
    return id;
};
/** Personaggio minimo per le funzioni pure (basta classId, livello, caratteristiche). */
const mk = (className: string, level: number, extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: classId(className), level, ...extra }) as Character;
/** Personaggio ricalcolato (passa dal motore come in scheda). */
const build = (className: string, level: number, extra: Partial<Character> = {}): Character =>
    recalculateCharacter(mk(className, level, extra));
const toggle = (c: Character, atom: string, on = true): Character => recalculateCharacter(setSituationToggle(c, atom, on));
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;

// ---------------------------------------------------------------------------------------------------------------------------
// Ranger — Cacciatore: Precisione (Player Core ~12037-12044 e Cacciatore Maestro 17°, ~12190-12201):
//   "The first time you hit your hunted prey in a round, you also deal 1d8 additional precision damage ... At 11th level 2d8, at 19th level 3d8"
//   Masterful Hunter (17°): "The second time in a round you hit your hunted prey, you also deal 1d8 precision damage. At 19th level, your second hit
//   deals 2d8, and your third hit deals 1d8."
//   Raffica: penalità ai colpi multipli contro la preda -3 (-2 agile) al 2° attacco; al 17° con arma da maestro -2 (-1 agile) (~12180-12182).
// ---------------------------------------------------------------------------------------------------------------------------
describe('Ranger: Cacciatore (Precisione e Raffica) a 20 livelli', () => {
    const hunting = (edge: string, level: number): Character =>
        toggle(build('Ranger', level, { classSpecializationId: `edge_${edge}` } as Partial<Character>), 'self:effect:hunt-prey');
    const dice = (level: number) => getClassFeatureStrikeDamage(hunting('precision', level), weapon('Shortbow')).optional
        .map(o => [o.dice, o.conditions.find(a => a.startsWith('hit:')) ?? 'first'] as const);

    it('1° colpo sulla preda: 1d8 (1°), 2d8 (11°), 3d8 (19°)', () => {
        const FIRST = steps<string>([1, '1d8'], [11, '2d8'], [19, '3d8']);
        expect(across(l => dice(l).find(d => d[1] === 'first')?.[0])).toEqual(FIRST);
    });
    it('2° colpo: nulla fino al 16°, 1d8 dal 17°, 2d8 dal 19°', () => {
        const SECOND = steps<string | undefined>([1, undefined], [17, '1d8'], [19, '2d8']);
        expect(across(l => dice(l).find(d => d[1] === 'hit:second-in-round')?.[0])).toEqual(SECOND);
    });
    it('3° colpo: 1d8 solo dal 19°', () => {
        const THIRD = steps<string | undefined>([1, undefined], [19, '1d8']);
        expect(across(l => dice(l).find(d => d[1] === 'hit:third-in-round')?.[0])).toEqual(THIRD);
    });
    it('senza la preda cacciata (interruttore spento) nessun dado extra a nessun livello', () => {
        const off = (l: number) => getClassFeatureStrikeDamage(build('Ranger', l, { classSpecializationId: 'edge_precision' } as Partial<Character>), weapon('Shortbow')).optional;
        expect(across(l => off(l).length)).toEqual(Array(20).fill(0));
    });
    it('Raffica: -3 (-2 agile) al 2° attacco; -2 (-1 agile) dal 17° (arma da maestro, dal 13° per Ranger)', () => {
        const map = (l: number, w: string) => getStrikeMapModifiers(hunting('flurry', l), weapon(w)).map(m => m.mapPenalty);
        expect(across(l => map(l, 'Longsword'))).toEqual(steps<number[]>([1, [3]], [17, [2]]));
        expect(across(l => map(l, 'Dagger'))).toEqual(steps<number[]>([1, [2]], [17, [1]]));
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Spadaccino — Colpo Preciso (Player Core 2 ~9795-9797): "2 additional precision damage. If the Strike is part of a finisher, 2d6 instead.
// At 5th, 9th, 13th, and 17th level, increase the amount of additional damage on a Strike by 1 and the additional damage on a finisher by 1d6."
// Velocità Vivace (~9877): +10 ft di bonus di status dal 3° (Stile Brillante dà +5 col panache), "this bonus increases by 5 feet at 7th, 11th, 15th,
// and 19th levels. When you don't have panache, you still get half this status bonus, rounded down to the nearest 5-foot increment."
// ---------------------------------------------------------------------------------------------------------------------------
describe('Spadaccino: Colpo Preciso e Velocità Vivace a 20 livelli', () => {
    const PRECISE = steps<number>([1, 2], [5, 3], [9, 4], [13, 5], [17, 6]);
    const panache = (l: number) => toggle(build('Swashbuckler', l), 'self:effect:panache');
    it('danno fisso 2/3/4/5/6 e dadi di finale 2d6..6d6 (funzioni di visualizzazione)', () => {
        expect(across(l => getPreciseStrikeDamage(mk('Swashbuckler', l)))).toEqual(PRECISE);
        expect(across(l => getPreciseStrikeFinisherDice(mk('Swashbuckler', l)))).toEqual(PRECISE);
    });
    it('danno applicato al Colpo con panache (stocco): flat 2/3/4/5/6; dadi opzionali di finale Nd6', () => {
        const damage = (l: number) => getClassFeatureStrikeDamage(panache(l), weapon('Rapier'));
        expect(across(l => damage(l).flat.map(f => f.value))).toEqual(PRECISE.map(v => [v]));
        expect(across(l => damage(l).optional.map(o => o.dice))).toEqual(PRECISE.map(v => [`${v}d6`]));
    });
    it('velocità: il pannello situazionale mostra ciò che il panache aggiunge sopra la metà sempre attiva', () => {
        // Totale col panache 5 (1-2°), 10, 15, 20, 25, 30; senza panache 0, 5, 5, 10, 10, 15 → differenza
        const extra = (l: number) => collectSituationalEffects(build('Swashbuckler', l)).groups
            .find(g => g.toggle === 'self:effect:panache')?.effects.find(e => e.source.slug === 'stylish-combatant' && e.selectors?.includes('speed'))?.value;
        expect(across(extra)).toEqual(steps<number>([1, 5], [7, 10], [15, 15]));
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Pistolero (Guns & Gears Remastered ~7101-7140, 7437-7440):
//   Precisione da Pistolero: +2 danni di precisione con balestre non a ripetizione e 1d4 con armi da fuoco non a ripetizione; con Leggenda del
//   Pistolero (13°) +3 e 1d6.
//   Un Colpo Un Morto (Cecchino): "an additional 1d6 precision damage ... increases to 2d6 at 9th level and 3d6 at 15th level."
// ---------------------------------------------------------------------------------------------------------------------------
describe('Pistolero: Precisione da Pistolero e Un Colpo Un Morto a 20 livelli', () => {
    const crossbow = { group: 'crossbow', traits: [] as string[] };
    const firearm = { group: 'firearm', traits: [] as string[] };
    it('balestra: +2, +3 dal 13°', () => {
        expect(across(l => getSlingerPrecision(mk('Gunslinger', l), crossbow))).toEqual(steps([1, { flat: 2 }], [13, { flat: 3 }]));
    });
    it('arma da fuoco: 1d4, 1d6 dal 13°', () => {
        expect(across(l => getSlingerPrecision(mk('Gunslinger', l), firearm))).toEqual(steps([1, { dice: '1d4' }], [13, { dice: '1d6' }]));
    });
    it('le armi a ripetizione e le altre classi non hanno la precisione', () => {
        expect(across(l => getSlingerPrecision(mk('Gunslinger', l), { ...firearm, traits: ['repeating'] }))).toEqual(Array(20).fill(undefined));
        expect(across(l => getSlingerPrecision(mk('Fighter', l), firearm))).toEqual(Array(20).fill(undefined));
    });
    it('Un Colpo Un Morto: 1d6, 2d6 dal 9°, 3d6 dal 15°', () => {
        expect(across(getOneShotOneKillDice)).toEqual(steps<string>([1, '1d6'], [9, '2d6'], [15, '3d6']));
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Guardiano (Battlecry! ~2321-2350, 2430-2470)
//   Armatura del Guardiano: "resistance to physical damage equal to 1 + half your level" con armatura media o pesante.
//   Competenza armature: media/pesante esperto 5° (Unbreakable Expertise), maestro 11°, leggendario 15°; leggera/senza armatura esperto 11°, maestro 15°.
//   Specializzazione nelle armi 11° (+2/+3/+4), maggiore 17° (+4/+6/+8) [non 7°/15° come le classi marziali della prima metà].
// ---------------------------------------------------------------------------------------------------------------------------
describe('Guardiano a 20 livelli', () => {
    const fullPlate = () => getArmor().find(a => a.name === 'Full Plate')!;
    const guardianInPlate = (level: number): Character => {
        const fp = fullPlate();
        return recalculateCharacter(mk('Guardian', level, {
            equippedArmor: fp.id,
            abilityScores: { str: 18, dex: 16, con: 14, int: 10, wis: 12, cha: 10 },
            armorClass: { base: 10, proficiency: 'trained', itemBonus: 0, acBonus: fp.acBonus, dexCap: fp.dexCap },
        } as Partial<Character>));
    };
    it('resistenza fisica dell\'armatura: 1 + metà livello (arrotondato per difetto)', () => {
        const RES = [1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11];
        expect(across(l => getArmorResistanceDisplay(guardianInPlate(l)))).toEqual(RES.map(value => expect.objectContaining({ applies: true, value })));
    });
    it('CA con piastre intere: 10 + livello + competenza (2/4/6/8) + 6 (limite Des 0)', () => {
        const PROF = steps<number>([1, 2], [5, 4], [11, 6], [15, 8]);
        expect(across(l => getAC(guardianInPlate(l), calculateConditionPenalties([])))).toEqual(across(l => 10 + l + PROF[l - 1] + 6));
    });
    it('grado di competenza dell\'armatura pesante: addestrato, esperto 5°, maestro 11°, leggendario 15°', () => {
        expect(across(l => guardianInPlate(l).armorClass.proficiency)).toEqual(steps<string>([1, 'trained'], [5, 'expert'], [11, 'master'], [15, 'legendary']));
    });
    it('specializzazione nelle armi: +2/+3/+4 dall\'11°, doppi dal 17°', () => {
        const base = (v: number) => steps<number>([1, 0], [11, v], [17, v * 2]);
        for (const [value, base_] of [[4, 2], [6, 3], [8, 4]] as const) {
            expect(across(l => getWeaponSpecializationDamage(mk('Guardian', l), value)), `rango ${value}`).toEqual(base(base_));
        }
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Taumaturgo (Dark Archive Remastered ~2160-2200, 2284-2294)
//   Oggetti: il primo al 1°, "second implement" al 5°, "third implement" al 15°.
//   Antitesi Personale: debolezza "equal to 2 + half your level" (arrotondato per difetto).
//   Oggetto Adepto 7°, Secondo Adepto 11°, Oggetto Paragone 17°; Competenza Taumaturgica 9°, Maestria Taumaturgica 17°.
// ---------------------------------------------------------------------------------------------------------------------------
describe('Taumaturgo a 20 livelli', () => {
    it('Antitesi Personale: 2 + metà livello', () => {
        const WEAK = [2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12];
        expect(across(l => getPersonalAntithesisValue(mk('Thaumaturge', l)))).toEqual(WEAK);
    });
    it('numero di oggetti: 1, 2 dal 5°, 3 dal 15°', () => {
        expect(across(l => getMaxImplements(mk('Thaumaturge', l)))).toEqual(steps<number>([1, 1], [5, 2], [15, 3]));
    });
    it('livelli dei gradi dell\'oggetto e degli aumenti taumaturgici dai dati di classe', () => {
        expect(getThaumaturgeTierLevels()).toEqual({ adept: 7, secondAdept: 11, paragon: 17 });
        expect(getThaumaturgicIncreaseLevels()).toEqual([9, 17]);
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Campione — reazione (Player Core 2 ~5700-5810)
//   Alleato protetto (Giustizia, Liberazione, Redenzione, Grandiosità): resistenza "equal to 2 + your level".
//   Egoismo (Desecrazione, "Selfish Shield"): "2 + half your level"; Relentless 9°: con Car +3 o più, "Charisma modifier + half your level";
//     danni spirituali extra sui Colpi: 1, 2 al 9°, 3 al 16°.
//   Comando di Ferro (Obbedienza): stessi 1/2/3. Vendetta Distruttiva (Iniquità): 2, 4 al 9°, 6 al 16°.
//   Relentless 9° (Grandiosità): danni persistenti spirituali pari al mod. Carisma.
// ---------------------------------------------------------------------------------------------------------------------------
describe('Campione: reazione a 20 livelli', () => {
    const options = getSpecializationsForClass(classId('Champion'))[0].options;
    const champ = (cause: string, level: number, cha = 10): Character => {
        const id = options.find(o => o.name === cause)!.id;
        return { classId: classId('Champion'), level, classSpecializationId: id, feats: [], abilityScores: { cha } } as unknown as Character;
    };
    it('resistenza dell\'alleato: 2 + livello (Giustizia, Liberazione, Redenzione, Grandiosità)', () => {
        for (const cause of ['Justice', 'Liberation', 'Redemption', 'Grandeur']) {
            expect(across(l => getReactionResistance(champ(cause, l))), cause).toEqual(across(l => 2 + l));
        }
    });
    it('Egoismo (Desecrazione): 2 + metà livello; dal 9° con Car +4 (18): Car + metà livello', () => {
        expect(across(l => getReactionResistance(champ('Desecration', l)))).toEqual(across(l => 2 + Math.floor(l / 2)));
        expect(across(l => getReactionResistance(champ('Desecration', l, 18)))).toEqual(across(l => (l >= 9 ? 4 : 2) + Math.floor(l / 2)));
    });
    it('Egoismo con Car +2 (14) dal 9°: resta 2 + metà livello (Relentless chiede Car +3)', () => {
        expect(across(l => getReactionResistance(champ('Desecration', l, 14)))).toEqual(across(l => 2 + Math.floor(l / 2)));
    });
    it('Comando di Ferro e Vendetta Distruttiva non danno resistenza', () => {
        expect(across(l => getReactionResistance(champ('Obedience', l)))).toEqual(Array(20).fill(0));
        expect(across(l => getReactionResistance(champ('Iniquity', l)))).toEqual(Array(20).fill(0));
    });
    it('danni spirituali extra sui Colpi: 1/2/3 (Desecrazione, Obbedienza), 2/4/6 (Iniquità), nulla per le altre', () => {
        const spirit = steps<number>([1, 1], [9, 2], [16, 3]);
        expect(across(l => getReactionBonusDamage(champ('Desecration', l)))).toEqual(spirit);
        expect(across(l => getReactionBonusDamage(champ('Obedience', l)))).toEqual(spirit);
        expect(across(l => getReactionBonusDamage(champ('Iniquity', l)))).toEqual(steps<number>([1, 2], [9, 4], [16, 6]));
        for (const cause of ['Justice', 'Liberation', 'Redemption', 'Grandeur']) {
            expect(across(l => getReactionBonusDamage(champ(cause, l))), cause).toEqual(Array(20).fill(0));
        }
    });
    it('Grandiosità, Reazione Implacabile: persistente = mod. Carisma dal 9° (Car 18 → 4), nulla prima', () => {
        expect(across(l => getReactionPersistentDamage(champ('Grandeur', l, 18)))).toEqual(steps<number>([1, 0], [9, 4]));
    });
    it('raggio dell\'aura: 15 piedi a ogni livello (30 solo con Espandere l\'Aura)', () => {
        expect(across(l => getChampionAuraRadius(champ('Justice', l)))).toEqual(Array(20).fill(15));
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Monaco — Movimento Incredibile (Player Core 2 ~7207-7215): +10 ft al 3°, +15 al 7°, +20 all'11°, +25 al 15°, +30 al 19° (bonus di status, senza armatura)
// ---------------------------------------------------------------------------------------------------------------------------
describe('Monaco: Movimento Incredibile', () => {
    const BONUS = steps<number>([1, 0], [3, 10], [7, 15], [11, 20], [15, 25], [19, 30]);
    it('bonus a ogni livello', () => {
        expect(across(getIncredibleMovementBonus)).toEqual(BONUS);
    });
    it('velocità sulla scheda (base 25) senza armatura, a ogni livello', () => {
        // `recalculateSpeed` esce subito senza un'ascendenza (nessuna velocità base): serve una con 25 piedi
        const ancestryId = ancestries.find(a => a.speed === 25)!.id;
        expect(across(l => build('Monk', l, { ancestryId }).speed.land)).toEqual(BONUS.map(b => 25 + b));
    });
    it('un Guerriero non ha il bonus', () => {
        const ancestryId = ancestries.find(a => a.speed === 25)!.id;
        expect(across(l => build('Fighter', l, { ancestryId }).speed.land)).toEqual(Array(20).fill(25));
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Slot degli incantesimi per grado: cifra i-esima = slot di rango i+1 (10° rango incluso, "1*"/"1†" ai livelli 19-20).
// Psichico: Dark Archive Remastered "Psychic Spells per Day" ~574-596 (trucchetti 3*), Strega: Player Core ~14030-14060 (trucchetti 5).
// ---------------------------------------------------------------------------------------------------------------------------
describe('Slot a ogni livello: Psichico, Strega, Animista', () => {
    /** Ranghi 1-10 come stringa di cifre, come le righe delle tabelle del manuale. */
    const slotString = (className: string, level: number): string => {
        const slots = calculateSpellSlots(classId(className), level);
        let out = '';
        for (let rank = 1; rank <= 10; rank++) out += slots[rank]?.max ?? '';
        return out;
    };
    it('Psichico: 1 a 1°, 2 a 2°, rango nuovo a 1 e gli altri a 2, 10° rango a 19-20; 3 trucchetti', () => {
        const PSYCHIC = ['1', '2', '21', '22', '221', '222', '2221', '2222', '22221', '22222', '222221', '222222', '2222221', '2222222',
            '22222221', '22222222', '222222221', '222222222', '2222222221', '2222222221'];
        expect(across(l => slotString('Psychic', l))).toEqual(PSYCHIC);
        expect(across(l => getCantripsKnown(classId('Psychic'), l))).toEqual(Array(20).fill(3));
    });
    it('Strega: 2 a 1°, 3 a 2°, rango nuovo a 2 e gli altri a 3, 10° rango (dono del patrono) a 19-20; 5 trucchetti', () => {
        const WITCH = ['2', '3', '32', '33', '332', '333', '3332', '3333', '33332', '33333', '333332', '333333', '3333332', '3333333',
            '33333332', '33333333', '333333332', '333333333', '3333333331', '3333333331'];
        expect(across(l => slotString('Witch', l))).toEqual(WITCH);
        expect(across(l => getCantripsKnown(classId('Witch'), l))).toEqual(Array(20).fill(5));
    });
    // Animista (War of Immortals ~538-545, 596): la tabella "Spells per Day" non è estraibile dal .txt. Dal manuale: 1 incantesimo di 1° rango e 2 trucchetti
    // preparati al 1°; rango nuovo ai livelli 3, 5, 7, 9, 11, 13, 15, 17 (tabella di avanzamento). I conteggi per rango (1, poi 2 + 1 sul rango nuovo)
    // sono dedotti dallo schema degli altri incantatori limitati, non da una riga di tabella.
    it('Animista: rango massimo preparato 1° a 1°, +1 ai livelli dispari da 3° a 17°; 2 trucchetti; 1 slot a 1°', () => {
        const top = (l: number) => {
            const slots = calculateSpellSlots(classId('Animist'), l);
            return Math.max(...Object.keys(slots).map(Number).filter(r => (slots[r]?.max ?? 0) > 0));
        };
        expect(across(top)).toEqual(steps<number>([1, 1], [3, 2], [5, 3], [7, 4], [9, 5], [11, 6], [13, 7], [15, 8], [17, 9]));
        expect(across(l => getCantripsKnown(classId('Animist'), l))).toEqual(Array(20).fill(2));
        expect(slotString('Animist', 1)).toBe('1');
    });
    it('Animista: apparizioni attive 2, 3 dal 7°, 4 dal 15° (Terza/Quarta Apparizione); trucchetti da apparizione 2/3/4 (tabella Foundry)', () => {
        expect(across(getMaxApparitions)).toEqual(steps<number>([1, 2], [7, 3], [15, 4]));
        expect(across(getApparitionCantripCount)).toEqual(steps<number>([1, 2], [7, 3], [15, 4]));
    });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Psichico — numeri dei privilegi (Dark Archive Remastered):
//   Scatena la Psiche (~640-652): bonus di status al danno degli incantesimi "equal to double the spell's rank".
//   Ristora la Mente (~850-860): l'alleato recupera "2 + double your level" PF.
//   Scoppio Psichico (Psi Burst, ~1559-1566): 1d4 al 2°, "At 3rd level and every 2 levels thereafter, the damage increases by 1d4".
//   Scatena Violento (~1676-1685): 2d6 al 4°, "At 5th level and every 2 levels thereafter, the damage increases by 1d6".
//   Catastrofe Psichica (~1929-1935): "1d6 bludgeoning damage per level".
// ---------------------------------------------------------------------------------------------------------------------------
describe('Psichico: numeri a 20 livelli', () => {
    const unleashed = (level: number): Character => mk('Psychic', level, {
        psychicUnleashPsyche: { isActive: true, roundsRemaining: 2, roundsUntilRecover: 0 },
    } as Partial<Character>);
    it('Scatena la Psiche: bonus al danno = 2 x rango dell\'incantesimo (ranghi 1-10); a psiche quieta 0', () => {
        const ranks = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
        expect(ranks.map(r => getUnleashPsycheSpellDamageBonus(unleashed(20), r))).toEqual([2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
        expect(ranks.map(r => getUnleashPsycheSpellDamageBonus(mk('Psychic', 20), r))).toEqual(Array(10).fill(0));
    });
    it('Ristora la Mente: 2 + 2 x livello', () => {
        expect(across(l => getRestoreTheMindHealing(mk('Psychic', l)))).toEqual(across(l => 2 + 2 * l));
    });
    it('Scoppio Psichico: 1d4 al 2°, +1d4 ogni 2 livelli dal 3° (2°..20°)', () => {
        const burst = (l: number) => getPsychicBlasts({ violentUnleash: false, psiCatastrophe: false, cranialDetonation: false, psiBurst: true }, l)[0].formula;
        const D4 = [1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10]; // livelli 2..20
        expect(LEVELS.slice(1).map(burst)).toEqual(D4.map(n => `${n}d4`));
    });
    it('Scatena Violento: 2d6 al 4°, +1d6 ogni 2 livelli dal 5° (4°..20°)', () => {
        const unleash = (l: number) => getPsychicBlasts({ violentUnleash: true, psiCatastrophe: false, cranialDetonation: false }, l)[0].formula;
        const D6 = [2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10]; // livelli 4..20
        expect(LEVELS.slice(3).map(unleash)).toEqual(D6.map(n => `${n}d6`));
    });
    it('Catastrofe Psichica: 1d6 per livello', () => {
        const cat = (l: number) => getPsychicBlasts({ violentUnleash: false, psiCatastrophe: true, cranialDetonation: false }, l)[0].formula;
        expect(across(cat)).toEqual(across(l => `${l}d6`));
    });
});

// silenzia i console.* dei moduli caricati (validatori in dev)
vi.spyOn(console, 'log').mockImplementation(() => undefined);
vi.spyOn(console, 'warn').mockImplementation(() => undefined);
