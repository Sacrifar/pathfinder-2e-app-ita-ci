/**
 * Contatore degli effetti di libreria accesi a mano, quando la durata si legge dai dati: round, e minuti fino a 10 (Player Core,
 * «Durations»: calano all'inizio del turno). «Fino alla fine del (prossimo) turno» finisce a fine turno. Ore, giorni, incontro e
 * le durate che un grado più alto allunga restano solo scritte.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { migrateCharacter, type ActiveEffect, type Character } from '../types/character';
import { getEffectById, getEffectLibrary, type EffectDef } from '../data/effectLibrary';
import { getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect } from './effectInstances';
import { activateEffect } from './effectActivation';
import { activateLibraryEffect, HEIGHTENED_DURATION_EFFECTS, isLingeringCard, libraryEffectCounter, maxActiveEffectRounds } from './compositionDuration';
import { applyCombatResetEffects, applyTurnStartEffects, tickTurnEffects } from './turnEffects';
import { applyGiftToCharacter } from './sessionGift';
import { toggleImpulseLibraryEffect } from './impulseStanceEffects';
import { activateTerrainAttunementEffect } from './terrainAttunementEffect';
import { ALLY_BUFF_CATALOG } from '../data/allyBuffCatalog';

const def = (name: string): EffectDef => getEffectLibrary().find(d => d.name === name)!;
const counter = (name: string) => libraryEffectCounter(def(name));
const sheet = (): Character => recalculateCharacter(migrateCharacter(
    JSON.parse(readFileSync(join(process.cwd(), 'scripts', 'qa', 'fixtures', 'G-bardo-composizioni-L5.json'), 'utf8')),
));
const light = (c: Character, name: string, instance = 'e1') => activateLibraryEffect(c, createActiveEffect(def(name), instance));
const timers = (c: Character) => (c.activeEffects ?? []).map((e: ActiveEffect) => e.roundsRemaining);
const turn = (c: Character) => applyTurnStartEffects(tickTurnEffects(c));

describe('doni del GM, Ascesa Ciclonica e Sintonia del terreno: lo stesso contatore della libreria', () => {
    // Il dono del GM passa solo per gli effetti che si subiscono (`received`)
    const gift = (c: Character, effect: EffectDef, id = 'g1') => applyGiftToCharacter(
        c, { id, fromName: 'GM', effect: { effectId: effect.id } }, 'unused', '2026-12-12T10:00:00.000Z');
    const received = (match: (rounds: number | undefined) => boolean): EffectDef =>
        getEffectLibrary().find(d => d.received && !d.partOf && match(libraryEffectCounter(d)?.rounds))!;

    it('il dono di un effetto a round parte col contatore e finisce; uno senza durata resta senza', () => {
        const timed = received(rounds => rounds !== undefined && rounds > 1);
        const full = libraryEffectCounter(timed)!.rounds;
        expect(timers(gift(sheet(), timed))).toEqual([full]);
        expect(timers(turn(gift(sheet(), timed)))).toEqual([full - 1]);
        expect(timers(gift(sheet(), received(rounds => rounds === undefined)))).toEqual([undefined]);
    });

    it('il dono ripetuto rinnova i round rimasti; con la carta piena non cambia nulla', () => {
        const timed = received(rounds => rounds !== undefined && rounds > 1);
        const full = libraryEffectCounter(timed)!.rounds;
        const again = gift(turn(gift(sheet(), timed)), timed, 'g2');
        expect(again.activeEffects!.map(e => [e.id, e.roundsRemaining])).toEqual([['gm:g2', full]]);
        expect(gift(again, timed, 'g3').activeEffects).toBe(again.activeEffects);
    });

    it('Ascesa Ciclonica dalla carta dell\'impulso: 100 round', () => {
        expect(timers(toggleImpulseLibraryEffect(sheet(), 'Cyclonic Ascent', 'i1'))).toEqual([100]);
    });

    it('Sintonia del terreno: 1 round, poi cade', () => {
        const on = activateTerrainAttunementEffect(sheet(), 'mountain', 3, 't1');
        expect(timers(on)).toEqual([1]);
        expect(turn(on).activeEffects).toEqual([]);
    });

    it('ogni voce offribile di libreria senza round nel catalogo ha un effetto senza contatore', () => {
        const gaps = ALLY_BUFF_CATALOG.filter(e => e.category !== 'aura' && e.source.type === 'library' && e.rounds === undefined)
            .filter(e => e.source.type === 'library' && libraryEffectCounter(getEffectById(e.source.effectId)!) !== undefined)
            .map(e => e.key);
        expect(gaps).toEqual([]);
    });
});

describe('quali effetti hanno il contatore, e di quanto', () => {
    it('round e minuti fino a 10', () => {
        expect(counter('Heroism')).toEqual({ rounds: 100 });
        expect(counter('Bless')).toEqual({ rounds: 10 });
        expect(counter('Life Boost')).toEqual({ rounds: 4 });
        expect(counter('Shield')).toEqual({ rounds: 1 });
        expect(counter('Bottle the Storm')).toEqual({ rounds: 1 });
        expect(counter('Cheetah\'s Elixir (Moderate)')).toEqual({ rounds: 100 });
        expect(counter('Skeptic\'s Elixir (Lesser)')).toEqual({ rounds: 10 });
    });

    it('durate ricontrollate sui manuali: fine di questo turno, fine del prossimo, 1 minuto', () => {
        // «until the end of your turn»
        for (const name of ['Chatterer of Follies', 'High-Speed Regeneration Speed Boost', 'Prayer-Touched Weapon']) {
            expect([name, counter(name)]).toEqual([name, { rounds: 0, expiry: 'turn-end' }]);
        }
        // «before the end of your/their next turn», «until the end of its next turn»
        for (const name of ['Guiding Words', 'Hand Chords', 'Sulfur Bomb']) {
            expect([name, counter(name)]).toEqual([name, { rounds: 1, expiry: 'turn-end' }]);
        }
        expect(counter('Entreat Spirit')).toEqual({ rounds: 10 });
    });

    it('durata che dipende da altro (Sostenere, competenza, tiro salvezza del bersaglio): resta solo scritta', () => {
        for (const name of ['Body of Air', 'Eye of the Arclords', 'Wand of Fey Flames']) {
            expect([name, def(name).duration !== undefined, counter(name)]).toEqual([name, true, undefined]);
        }
    });

    it('ore, giorni, incontro, oltre 10 minuti e senza durata: nessun contatore', () => {
        for (const name of ['Cheetah\'s Elixir (Greater)', 'Energy Aegis', 'Anointed Ground', 'Mountain Resilience', 'Inspiring Marshal Stance']) {
            expect([name, counter(name)]).toEqual([name, undefined]);
        }
        const unlimited = getEffectLibrary().filter(d => d.duration === undefined);
        expect(unlimited.length).toBeGreaterThan(0);
        expect(unlimited.filter(d => libraryEffectCounter(d))).toEqual([]);
    });

    it('mantenuti: finiscono se non li Mantieni, il minuto resta solo scritto; l\'effetto di un round per ogni Mantenere conta', () => {
        // Segnati nei dati dell'effetto (Forbidding Ward, il mazzo) o solo nell'incantesimo (Word of Truth, Garden of Healing)
        for (const name of ['Forbidding Ward', 'Benevolent Spirit Deck', 'Word of Truth', 'Garden of Healing']) {
            expect([name, counter(name)]).toEqual([name, undefined]);
        }
        expect(counter('Sting of the Sea')).toEqual({ rounds: 1, expiry: 'turn-end' });
    });

    it('«fino alla fine del turno» e «del prossimo turno» finiscono a fine turno; il testo corretto dove i dati lo contraddicono', () => {
        expect(counter('Agile Feet')).toEqual({ rounds: 0, expiry: 'turn-end' });
        expect(counter('Physical Boost')).toEqual({ rounds: 1, expiry: 'turn-end' });
        expect(counter('Serrate')).toEqual({ rounds: 1 }); // «until the start of your next turn»
        expect(counter('Flamboyant Cruelty')).toEqual({ rounds: 0, expiry: 'turn-end' }); // «until the end of your turn»
        expect(counter('Staggering Fire')).toEqual({ rounds: 0, expiry: 'turn-end' }); // «until the end of its turn»
    });

    it('le durate che salgono col grado sono tutte nell\'elenco senza contatore', () => {
        const heightened = getEffectLibrary().filter(d => d.sources.some(s => s.kind === 'spell'
            && /Heightened[\s\S]*?duration (increases|is until)/i.test(getSpells().find(sp => sp.name === s.name)?.description ?? '')));
        // Quelle in ore o giorni non avrebbero comunque il contatore (Tailwind, Darkvision)
        const timed = heightened.filter(d => /(round|minute)/.test(d.duration ?? '')).map(d => d.name).sort();
        expect(timed).toEqual([...HEIGHTENED_DURATION_EFFECTS].sort());
        for (const name of HEIGHTENED_DURATION_EFFECTS) expect([name, counter(name)]).toEqual([name, undefined]);
    });
});

describe('come calano', () => {
    it('1 minuto acceso nel proprio turno: 10 round, il primo inizio turno dopo ne toglie uno, al decimo finisce', () => {
        let c = light(sheet(), 'Bless');
        expect(timers(c)).toEqual([10]);
        c = turn(c);
        expect(timers(c)).toEqual([9]);
        for (let i = 0; i < 9; i++) c = turn(c);
        expect(c.activeEffects).toEqual([]);
    });

    it('lo stesso incantesimo acceso due volte resta due carte, ognuna col suo conto (non è una composizione)', () => {
        const twice = light(turn(light(sheet(), 'Heroism', 'a')), 'Heroism', 'b');
        expect(timers(twice)).toEqual([99, 100]);
    });

    it('fino alla fine di questo turno: finisce a fine turno', () => {
        expect(tickTurnEffects(light(sheet(), 'Agile Feet')).activeEffects).toEqual([]);
    });

    it('fino alla fine del prossimo turno: acceso nel proprio turno dura tutto il successivo', () => {
        const on = light(sheet(), 'Physical Boost');
        const myNext = turn(on);
        expect(myNext.activeEffects).toHaveLength(1);
        expect(tickTurnEffects(myNext).activeEffects).toEqual([]);
    });

    it('fino alla fine del prossimo turno: acceso fuori dal proprio turno finisce alla fine di quello che arriva', () => {
        const myTurn = applyTurnStartEffects(light(sheet(), 'Physical Boost'));
        expect(myTurn.activeEffects).toHaveLength(1);
        expect(tickTurnEffects(myTurn).activeEffects).toEqual([]);
    });

    it('azzerata l\'iniziativa: cadono quelli di un round, di fine turno e di 1 minuto, restano quelli da 10 minuti', () => {
        const c = light(light(light(light(sheet(), 'Shield', 'a'), 'Physical Boost', 'b'), 'Bless', 'c'), 'Heroism', 'd');
        // Senza un tuo turno Benedizione (10 round) resta; vista una fine turno, se ne va
        expect(applyCombatResetEffects(c).activeEffects?.map(e => e.id)).toEqual(['c', 'd']);
        expect(applyCombatResetEffects(tickTurnEffects(c)).activeEffects?.map(e => e.id)).toEqual(['d']);
    });

    it('il contatore resta dopo salvataggio e ricarica; il GM e le offerte (`activateEffect`) non lo mettono', () => {
        const stored = light(light(sheet(), 'Physical Boost', 'a'), 'Bless', 'b');
        expect(migrateCharacter(JSON.parse(JSON.stringify(stored))).activeEffects).toEqual(stored.activeEffects);
        expect(timers(activateEffect(sheet(), createActiveEffect(def('Bless'), 'g')))).toEqual([undefined]);
    });
});

describe('i − e + sulla carta', () => {
    it('fino alla durata intera; l\'avviso di Composizione Prolungata solo per le composizioni che prolunga', () => {
        const c = light(sheet(), 'Heroism');
        expect(maxActiveEffectRounds(c, c.activeEffects![0])).toBe(100);
        expect(isLingeringCard(c.activeEffects![0])).toBe(false);
        const anthem = light(sheet(), 'Courageous Anthem');
        expect(isLingeringCard(anthem.activeEffects![0])).toBe(true);
        expect(getEffectById(anthem.activeEffects![0].effectId)?.name).toBe('Courageous Anthem');
    });
});
