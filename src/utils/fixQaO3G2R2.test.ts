// Fix del QA ondata 3 giro 2 (gruppo B), area compagni ed eidolon: 3E7 e 3F3
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { migrateCharacter, type EquippedItem, type WeaponCustomization, type WeaponRunes } from '../types/character';
import type { WeaponRollData } from '../types/dice';
import { getWeapons } from '../data/pf2e-loader';
import { getEquippedStrikeItems } from './strikeData';
import { itemKey } from './equipmentInstance';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { startingStrikeTicks } from './thrownStrike';
import { beginWeaponWindow, clearArmedModifiers, getArmedModifiers, setArmedModifier } from './optionalRollStore';
import { getCharacterActions } from './characterActions';
import { recalculateCharacter } from './characterRecalculator';
import { classCompanionPets } from './classCompanionPets';
import { calculateCompanionStats, isAnimalCompanionPet } from './petStats';

const read = (path: string) => JSON.parse(readFileSync(join(process.cwd(), path), 'utf8'));

describe('3E7: Manifestare l\'Eidolon', () => {
    it('una sola carta, con i tratti dei dati più quello della tradizione', () => {
        const c = migrateCharacter(read('scripts/qa/fixtures/O3S2-evocatore-eidolon-L5.json'));
        const cards = getCharacterActions(c, 'it').filter(a => /Manifest/i.test(a.name) && /Eidolon/i.test(a.name));
        expect(cards).toHaveLength(1);
        expect(cards[0].traits).toEqual(['concentrate', 'manipulate', 'summoner', 'teleportation', 'primal']);
        expect(cards[0].cost).toBe('3');
        // la carta tenuta è quella del dato Foundry (testo completo), non la copia scritta a mano
        expect(cards[0].id).toBe('n5vwBnLSlIXL9ptp');
    });

    it('ogni azione dell\'eidolon compare una volta sola (Agire Insieme, Condividere i Sensi)', () => {
        const c = migrateCharacter(read('scripts/qa/fixtures/O3S2-evocatore-eidolon-L5.json'));
        const names = getCharacterActions(c, 'it').map(a => a.name);
        for (const n of ['Manifest Eidolon', 'Act Together', 'Share Senses']) {
            expect(names.filter(x => x === n).length, n).toBeLessThanOrEqual(1);
        }
        const share = getCharacterActions(c, 'it').find(a => a.name === 'Share Senses');
        if (share) expect(share.traits).toContain('primal');
    });

    it('al 19° livello (Manifestazione Istantanea) la carta costa 1 azione', () => {
        const c = migrateCharacter(read('scripts/qa/fixtures/O3S2-evocatore-eidolon-L5.json'));
        const cards = getCharacterActions({ ...c, level: 19 }, 'it').filter(a => a.name === 'Manifest Eidolon');
        expect(cards.map(a => a.cost)).toEqual(['1']);
    });
});

describe('FB3: spunta sotto la carta del Colpo → finestra dei dadi', () => {
    afterEach(() => clearArmedModifiers());
    // Nessun difetto di codice: il QA aveva spuntato la voce identica sotto la carta del Pugno (la prima). Il test fissa il percorso giusto.
    it('la spunta «Lama Scintillante» accesa sotto la carta resta accesa quando si apre la finestra dei dadi', () => {
        const c = recalculateCharacter(migrateCharacter(read('scripts/qa/fixtures/O3S2-esemplare-lama-L10.json')));
        const found = getEquippedStrikeItems(c, getWeapons()).find(i => i.weaponData.name === 'Longsword');
        if (!found) throw new Error('niente Spada Lunga');
        const scope = itemKey(found);
        // la carta della scheda (WeaponsPanel): stesse opzioni della resa
        const cardTicks = getWeaponOptionalModifiers(c, found.weaponData, found.runes as WeaponRunes | undefined, (found as { customization?: WeaponCustomization }).customization, scope, { excludeMap: true, hands: found.isTwoHanded ? 2 : 1 });
        const blade = cardTicks.find(m => m.sourceIt === 'Lama Scintillante: +2 spirituale');
        if (!blade) throw new Error('niente spunta: ' + cardTicks.map(m => m.source).join(', '));
        setArmedModifier(blade, true);
        // la finestra dei dadi (useDiceRoller): i dati del tiro della stessa carta
        const views = buildWeaponStrikeViews(c, found.weaponData, found as unknown as EquippedItem, found.isTwoHanded, () => '');
        const rollData = { ...views.view, scopeKey: scope } as unknown as WeaponRollData;
        beginWeaponWindow(rollData.scopeKey, startingStrikeTicks(rollData));
        expect(getArmedModifiers().map(m => m.sourceIt)).toContain('Lama Scintillante: +2 spirituale');
    });
});

describe('FB3 fuori lista: Lama Scintillante non legata solo sui Colpi che possono essere la lama', () => {
    // War of Immortals, Gleaming Blade: «Usage a weapon in the sword or knife group, or a melee unarmed attack that deals slashing damage»;
    // «Strikes with the gleaming blade deal 2 additional spirit damage per weapon damage die»
    it('il Pugno (contundente) non ha la spunta; la Spada Lunga sì', () => {
        const c = recalculateCharacter(migrateCharacter(read('scripts/qa/fixtures/O3S2-esemplare-lama-L10.json')));
        const items = getEquippedStrikeItems(c, getWeapons());
        const ticksOf = (pred: (i: typeof items[number]) => boolean) => {
            const found = items.find(pred);
            if (!found) throw new Error('niente carta: ' + items.map(i => i.weaponData.name).join(', '));
            return getWeaponOptionalModifiers(c, found.weaponData, found.runes as WeaponRunes | undefined, (found as { customization?: WeaponCustomization }).customization, itemKey(found), { excludeMap: true, hands: 1 })
                .filter(m => m.sourceIt === 'Lama Scintillante: +2 spirituale');
        };
        expect(ticksOf(i => i.isFist)).toHaveLength(0);
        expect(ticksOf(i => i.weaponData.name === 'Longsword')).toHaveLength(1);
    });
});

describe('3F3: compagno del Ranger nei due posti', () => {
    // I PF massimi del compagno vengono dalla regola, non dalla voce salvata (Player Core, Animal Companions:
    // PF dell'ascendenza + (6 + mod. Cos) per livello del padrone). Lupo giovane (6 PF, Cos +2) all'8°: 6 + 8×8 = 70.
    // La voce vecchia era a pieni PF (20/20, numeri del 1° livello): resta a pieni PF, quindi 70/70.
    it('dopo migrazione e ricalcolo: una carta, nome «Fenrir», PF 70/70 per regola', () => {
        const raw = read('scripts/qa/salvataggi-vecchi/O3S2-3F3-ranger-compagno-doppio-L8.json');
        const c = recalculateCharacter(migrateCharacter(raw));
        const cards = classCompanionPets(c);
        expect(cards).toHaveLength(1);
        const card = cards[0];
        if (!isAnimalCompanionPet(card)) throw new Error('niente carta');
        const stats = calculateCompanionStats(card, c)!;
        expect(card.name).toBe('Fenrir');
        expect(stats.hitPoints).toEqual({ current: 70, max: 70 });
    });

    it('una voce ferita tiene i PF attuali sotto il nuovo massimo', () => {
        const raw = read('scripts/qa/salvataggi-vecchi/O3S2-3F3-ranger-compagno-doppio-L8.json');
        raw.pets[0].data.hitPoints = { current: 12, max: 20 };
        const c = recalculateCharacter(migrateCharacter(raw));
        const card = classCompanionPets(c)[0];
        if (!isAnimalCompanionPet(card)) throw new Error('niente carta');
        expect(calculateCompanionStats(card, c)!.hitPoints).toEqual({ current: 12, max: 70 });
    });
});
