/**
 * Library effects whose duration is the encounter, and the stances' effects on allies, which have no duration in the data, end when the
 * encounter does, with their temporary HP. Those of at most 1 minute (10 rounds) do too once a turn of yours has gone by with them on:
 * lit while preparing the next fight, they stay. Received ones follow the ally; the others stay.
 */
import { describe, expect, it } from 'vitest';
import { ancestries, classes } from '../data';
import { ALLY_BUFF_CATALOG } from '../data/allyBuffCatalog';
import { getEffectById, getEffectByName, getEffectLibrary, type EffectDef } from '../data/effectLibrary';
import { createEmptyCharacter, migrateCharacter, type Character } from '../types/character';
import { addManualAllyOffer } from './allyOffers';
import { recalculateCharacter } from './characterRecalculator';
import { activateLibraryEffect } from './compositionDuration';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';
import { claimTempHp } from './tempHpFromEffect';
import { applyCombatResetEffects, applyEncounterEndEffects, applyTurnStartEffects, tickTurnEffects } from './turnEffects';

const hero = (): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'pg', level: 8,
    classId: classes.find(c => c.name === 'Fighter')!.id, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
} as Character);
const on = (def: EffectDef, character: Character = hero()): Character =>
    recalculateCharacter(activateLibraryEffect(character, createActiveEffect(def, `card-${def.id}`, { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) })));
const cards = (c: Character) => (c.activeEffects ?? []).length;

describe('fine dello scontro: gli effetti «encounter» della libreria', () => {
    // The four of the library with that duration, then the stances' effects on allies
    it.each(['Inspiring Marshal Stance', 'Steam Knight', 'Masquerade of Seasons Stance', 'Curse Maelstrom State', 'Sea Glass Guardians',
        'Shattershields', 'Ghosts in the Storm', 'Kindle Inner Flames', 'Orchard\'s Endurance', 'Thermal Nimbus', 'Devrin\'s Cunning Stance',
        'Push Back the Dead!'])('%s: finisce con lo scontro, non al turno', name => {
        const def = getEffectByName(name)!;
        const lit = on(def);
        expect(cards(lit)).toBe(1);
        expect(cards(applyTurnStartEffects(lit))).toBe(1);
        for (const after of [applyCombatResetEffects(lit), applyEncounterEndEffects(lit)]) expect(cards(after), def.duration).toBe(0);
    });

    it('le offerte agli alleati delle posizioni sono ritirate con lo scontro, le altre restano', () => {
        const offers = ALLY_BUFF_CATALOG.flatMap(entry => (entry.source.type === 'library'
            ? [{ key: entry.key, name: getEffectById(entry.source.effectId)!.name }] : []));
        const stances = ['Shattershields', 'Kindle Inner Flames', 'Ghosts in the Storm', 'Sea Glass Guardians', 'Orchard\'s Endurance', 'Thermal Nimbus']
            .map(name => ({ key: offers.find(o => o.name === name)!.key }));
        // Resist Energy: 10 minuti
        const offering = { ...hero(), manualAllyOffers: [...stances, { key: 'spell:resist-energy', rounds: 100 }] };
        for (const after of [applyCombatResetEffects(offering), applyEncounterEndEffects(offering)]) {
            expect(after.manualAllyOffers?.map(o => o.key)).toEqual(['spell:resist-energy']);
        }
    });

    it('con la carta se ne vanno anche i suoi PF temporanei', () => {
        const lit = on(getEffectByName('Steam Knight')!);
        const withHp = claimTempHp({ ...lit, hitPoints: { ...lit.hitPoints, temporary: 9 } }, lit.activeEffects![0]);
        expect(applyCombatResetEffects(withHp).hitPoints.temporary).toBe(0);
    });

    it('restano gli effetti che non dipendono dallo scontro, e quelli ricevuti da un alleato', () => {
        // Heroism: 10 minuti
        const stays = on(getEffectByName('Throne Card')!, on(getEffectByName('Heroism')!, on(getEffectByName('Scout')!)));
        expect(cards(stays)).toBe(3);
        expect(cards(applyCombatResetEffects(stays))).toBe(3);
        for (const name of ['Steam Knight', 'Bless']) {
            const lit = on(getEffectByName(name)!);
            const received = { ...lit, activeEffects: lit.activeEffects!.map(e => ({ ...e, fromAlly: { name: 'Ally', key: 'k' } })) } as unknown as Character;
            expect(cards(applyCombatResetEffects(received)), name).toBe(1);
        }
    });
});

describe('fine dello scontro: le carte che durano al massimo 1 minuto', () => {
    const rounds = (c: Character, value: number): Character => ({ ...c, activeEffects: c.activeEffects!.map(e => ({ ...e, roundsRemaining: value })) });
    /** Un tuo turno è passato con quello che è acceso, poi lo scontro finisce */
    const reset = (c: Character) => [applyCombatResetEffects(tickTurnEffects(c)), applyEncounterEndEffects(tickTurnEffects(c))];

    it('Bless (1 minuto) finisce anche con round rimasti; una carta da 10 minuti o da 1 ora resta, anche con pochi round', () => {
        const bless = rounds(on(getEffectByName('Bless')!), 7);
        for (const after of reset(bless)) expect(cards(after)).toBe(0);
        for (const [name, duration] of [['Heroism', '10 minutes'], ['Tailwind', '1 hours']]) {
            const def = getEffectByName(name)!;
            expect(def.duration, name).toBe(duration);
            for (const after of reset(rounds(on(def), 8))) expect(cards(after), name).toBe(1);
        }
    });

    // Senza contatore (mantenuto, o 3 round che un grado più alto porta a 1 minuto) e a più round
    it.each(['Stoke the Heart', 'Angelic Wings', 'Life Boost', 'Untwisting Iron Pillar'])('%s: finisce', name => {
        const lit = on(getEffectByName(name)!);
        expect(cards(lit)).toBe(1);
        for (const after of reset(lit)) expect(cards(after)).toBe(0);
    });

    it('in tutta la libreria, tra le carte scritte «1 minuto» o meno restano solo quelle che possono durare di più', () => {
        const brief = getEffectLibrary().filter(def => /^(([1-9]|10) rounds?|1 minutes?)$/.test(def.duration ?? ''));
        expect(brief.length).toBeGreaterThan(200);
        const left = brief.filter(def => {
            const card = createActiveEffect(def, `card-${def.id}`, { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) });
            return cards(applyCombatResetEffects(tickTurnEffects({ ...createEmptyCharacter(), activeEffects: [card] }))) === 1;
        });
        // Albatross Curse: «Critical Failure As failure, but the duration is 1 hour»; Dragon Wings e Musical Accompaniment: 10 minuti a
        // un grado più alto; Eye of the Arclords: «2 minutes if you're a master in Arcana, or 5 minutes if you're legendary»
        expect(left.map(def => def.name).sort()).toEqual(['Albatross Curse (Failure)', 'Dragon Wings', 'Eye of the Arclords', 'Musical Accompaniment']);
    });

    it('le offerte da 1 minuto sono ritirate con la propria carta, anche quelle scritte a mano', () => {
        // Benediction («Benedizione Protettiva»): la sua carta non ha una durata, i round sono della voce del catalogo
        const offering = addManualAllyOffer(hero(), { key: 'spell:benediction' });
        expect(cards(offering)).toBe(1);
        const others = [{ key: 'spell:bless', rounds: 10 }, { key: 'ability:champion:security', rounds: 10 }, { key: 'spell:protection', rounds: 10 }];
        const all = { ...offering, manualAllyOffers: [...offering.manualAllyOffers!, ...others, { key: 'spell:entwined-roots', rounds: 8 }] };
        for (const after of reset(all)) {
            expect(after.manualAllyOffers?.map(o => o.key)).toEqual(['spell:entwined-roots']);
            expect(cards(after)).toBe(0);
        }
    });

    it('una composizione prolungata (4 round) finisce con la sua offerta', () => {
        // Con Composizione Prolungata (`sVjATEo8eqkAosNp`): senza, l'offerta si ferma a 1 round
        const bard = { ...hero(), feats: [{ featId: 'sVjATEo8eqkAosNp', level: 4, source: 'class' }] } as Character;
        const lit = addManualAllyOffer(bard, { key: 'composition:rallying-anthem', rounds: 4, rank: 2 });
        expect(lit.activeEffects?.map(e => e.roundsRemaining)).toEqual([4]);
        for (const after of reset(lit)) {
            expect(after.manualAllyOffers ?? []).toEqual([]);
            expect(cards(after)).toBe(0);
        }
    });

    it('con una carta da 1 minuto se ne vanno anche i suoi PF temporanei', () => {
        const lit = on(getEffectByName('Call to Arms')!);
        expect(lit.hitPoints.temporary).toBeGreaterThan(0);
        for (const after of reset(lit)) expect(after.hitPoints.temporary).toBe(0);
    });
});

describe('fine dello scontro: ciò che è acceso per prepararsi resta', () => {
    const keys = (c: Character) => ({ cards: (c.activeEffects ?? []).map(e => e.effectId), offers: (c.manualAllyOffers ?? []).map(o => o.key) });
    const id = (name: string) => getEffectByName(name)!.id;
    const resets = [applyCombatResetEffects, applyEncounterEndEffects];
    /** Benedizione (10 round), Stoke the Heart (mantenuta, senza contatore), Benedizione Protettiva (offerta con la sua carta) e un'offerta senza carta */
    const prepared = (): Character => {
        const lit = addManualAllyOffer(on(getEffectByName('Stoke the Heart')!, on(getEffectByName('Bless')!)), { key: 'spell:benediction' });
        return { ...lit, manualAllyOffers: [...lit.manualAllyOffers!, { key: 'spell:protection', rounds: 10 }] };
    };

    it('nessun tuo turno passato: lo scontro non le chiude', () => {
        const start = prepared();
        expect(cards(start)).toBe(3);
        for (const end of resets) expect(keys(end(start))).toEqual(keys(start));
    });

    it.each([['inizio', applyTurnStartEffects], ['fine', tickTurnEffects]] as const)('visto un %s del tuo turno: lo scontro le chiude', (_when, turn) => {
        for (const end of resets) expect(keys(end(turn(prepared())))).toEqual({ cards: [], offers: [] });
    });

    it('accesa dopo il tuo ultimo turno: resta, mentre se ne va quella di prima', () => {
        const later = on(getEffectByName('Heroism')!, on(getEffectByName('Protection')!, tickTurnEffects(on(getEffectByName('Bless')!))));
        for (const end of resets) expect(keys(end(later)).cards).toEqual([id('Protection'), id('Heroism')]);
    });

    it('il segno resta dopo aver salvato e ricaricato la scheda', () => {
        const stored = migrateCharacter(JSON.parse(JSON.stringify(tickTurnEffects(prepared()))));
        for (const end of resets) expect(keys(end(stored))).toEqual({ cards: [], offers: [] });
    });

    it('le carte ricevute non si segnano, e senza niente di nuovo il turno rende la stessa scheda', () => {
        const lit = on(getEffectByName('Bless')!);
        const received = { ...lit, activeEffects: lit.activeEffects!.map(e => ({ ...e, fromAlly: { uid: 'u', name: 'Ally', key: 'k' } })) };
        expect(tickTurnEffects(received)).toBe(received);
        const seen = tickTurnEffects(on(getEffectByName('Stoke the Heart')!));
        expect(tickTurnEffects(seen)).toBe(seen);
    });
});
