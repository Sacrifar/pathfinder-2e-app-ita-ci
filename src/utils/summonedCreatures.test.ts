import { describe, expect, it } from 'vitest';
import { loadCreature } from '../data/creatureIndex';
import { createGMMonster, type GMMonster } from '../data/gmMonsters';
import { migrateCharacter, type Character, type Pet } from '../types/character';
import { foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';
import {
    addSummon, applySummonDamage, applySummonHealing, countSummonRound, createSummonedPet, dismissSummonsOnRest, getSummons,
    getSummonStatus, grantSummonTempHp, isSummonPet, markSummonSustained, removeSummon, sanitizeSummonPets,
    SUMMON_DURATION_ROUNDS, setSummonHp, setSummonTempHp, tickSummonPet, tickSummons, toggleSummonSustained, updateSummon, type SummonPet,
} from './summonedCreatures';
import { applyTurnStartEffects, tickTurnEffects } from './turnEffects';

function rat(hp = 8): GMMonster {
    return { ...createGMMonster(), id: 'db:giant-rat', name: 'Giant Rat', level: -1, hp, ac: 15, traits: 'animal' };
}

function mk(pets: Pet[] = []): Character {
    return {
        id: 'c1', level: 5, abilityScores: { str: 10, dex: 10, con: 14, int: 10, wis: 10, cha: 10 },
        feats: [], conditions: [], buffs: [], hitPoints: { current: 40, max: 40, temporary: 0 }, pets,
    } as unknown as Character;
}

const summon = (over: Parameters<typeof createSummonedPet>[1] extends infer O ? Partial<O> : never = {}) =>
    createSummonedPet(rat(), { creatureId: 'giant-rat', sourceKind: 'spell', sourceId: 'summon-animal', castRank: 1, now: 1000, id: 's1', ...over });

const familiar: Pet = { id: 'f1', name: 'Fam', type: 'familiar', data: { abilities: [], selectedAbilities: [], masterAbilitiesCount: 2, familiarAbilitiesCount: 2 } };

describe('createSummonedPet', () => {
    it('Giant Rat (livello -1, 8 PF, CA 15) al rango 1: 8/8 PF, 10 round, mantenuta, tipo summon', async () => {
        const creature = await loadCreature('giant-rat');
        expect(creature).not.toBeNull();
        const monster = foundryCreatureToGMMonster(creature!, { id: 'db:giant-rat' });
        const pet = createSummonedPet(monster, { creatureId: 'giant-rat', sourceKind: 'spell', sourceId: 'summon-animal', sourceName: 'Summon Animal', castRank: 1, now: 5 });
        expect(pet.type).toBe('summon');
        expect(pet.name).toBe('Giant Rat');
        expect(pet.data.hp).toEqual({ current: 8, max: 8 });
        expect(pet.data.statblock.ac).toBe(15);
        expect(pet.data.statblock.level).toBe(-1);
        expect(pet.data.roundsRemaining).toBe(10);
        expect(pet.data.requiresSustain).toBe(true);
        expect(pet.data.sustained).toBe(true);
        expect(pet.data.castRank).toBe(1);
        expect(pet.data.summonedAt).toBe(5);
        expect(pet.data.tempHp).toBeUndefined();
        expect(isSummonPet(pet)).toBe(true);
    });
    it('lo statblock e\' una copia: modificare l\'originale non cambia la creatura evocata', () => {
        const monster = rat();
        const pet = summon();
        monster.hp = 99;
        monster.name = 'Altro';
        expect(pet.data.statblock.hp).toBe(8);
        expect(pet.data.statblock.name).toBe('Giant Rat');
        expect(pet.data.statblock).not.toBe(monster);
    });
    it('durata fissa senza Sostenere: nessun limite di round se `durationRounds` e\' null', () => {
        const pet = summon({ requiresSustain: false, durationRounds: null });
        expect(pet.data.roundsRemaining).toBeUndefined();
        expect(pet.data.requiresSustain).toBe(false);
        expect(summon({ requiresSustain: false }).data.roundsRemaining).toBeUndefined();
    });
    it('PF temporanei iniziali solo se positivi; PF minimo 1', () => {
        expect(summon({ tempHp: 3 }).data.tempHp).toBe(3);
        expect(summon({ tempHp: 0 }).data.tempHp).toBeUndefined();
        expect(summon({ tempHp: -2 }).data.tempHp).toBeUndefined();
        expect(createSummonedPet(rat(0), { creatureId: 'giant-rat', sourceKind: 'manual', castRank: 1 }).data.hp).toEqual({ current: 1, max: 1 });
    });
});

describe('danni, cure e PF temporanei', () => {
    it('3 danni con 2 PF temporanei: i temporanei si esauriscono e si perde 1 PF', () => {
        const hit = applySummonDamage(summon({ tempHp: 2 }), 3);
        expect(hit.data.tempHp).toBeUndefined();
        expect(hit.data.hp).toEqual({ current: 7, max: 8 });
    });
    it('danno minore dei PF temporanei: restano i temporanei, i PF non cambiano', () => {
        const hit = applySummonDamage(summon({ tempHp: 5 }), 2);
        expect(hit.data.tempHp).toBe(3);
        expect(hit.data.hp.current).toBe(8);
    });
    it('danno oltre i PF: mai sotto 0, poi risulta bandita', () => {
        const dead = applySummonDamage(summon(), 20);
        expect(dead.data.hp.current).toBe(0);
        expect(getSummonStatus(dead)).toBe('banished');
    });
    it('danno nullo, negativo o non valido: stesso oggetto', () => {
        const pet = summon();
        expect(applySummonDamage(pet, 0)).toBe(pet);
        expect(applySummonDamage(pet, -4)).toBe(pet);
        expect(applySummonDamage(pet, NaN)).toBe(pet);
    });
    it('cura fino al massimo; una creatura a 0 PF (bandita) non si cura', () => {
        const hurt = applySummonDamage(summon(), 5);
        expect(applySummonHealing(hurt, 2).data.hp.current).toBe(5);
        expect(applySummonHealing(hurt, 99).data.hp.current).toBe(8);
        const dead = applySummonDamage(summon(), 8);
        expect(applySummonHealing(dead, 4)).toBe(dead);
    });
    it('PF temporanei non si sommano: vale il valore piu\' alto', () => {
        const a = grantSummonTempHp(summon({ tempHp: 3 }), 5);
        expect(a.data.tempHp).toBe(5);
        const b = grantSummonTempHp(a, 2);
        expect(b).toBe(a);
        expect(grantSummonTempHp(summon(), 4).data.tempHp).toBe(4);
    });
});

/** A full turn boundary: the end of one turn (Sustain), then the start of the next (rounds) */
const turn = (pet: SummonPet): SummonPet => countSummonRound(tickSummonPet(pet));

describe('durata e Sostenere', () => {
    it('10 turni: 0 round e creatura scaduta', () => {
        let pet: SummonPet = summon();
        for (let i = 0; i < 9; i++) {
            pet = markSummonSustained(turn(pet));
            expect(getSummonStatus(pet)).toBe('active');
        }
        expect(pet.data.roundsRemaining).toBe(1);
        pet = turn(pet);
        expect(pet.data.roundsRemaining).toBe(0);
        expect(getSummonStatus(pet)).toBe('expired');
        // oltre lo 0 non scende
        expect(countSummonRound(pet).data.roundsRemaining).toBe(0);
    });
    it('il turno del lancio conta come mantenuto: al primo fine turno non e\' «finita» e i round restano 10', () => {
        const pet = tickSummonPet(summon());
        expect(pet.data.lapsed).toBeUndefined();
        expect(pet.data.sustained).toBe(false);
        expect(pet.data.roundsRemaining).toBe(10);
    });
    it('non mantenuta nel turno successivo: a fine turno risulta finita (avviso), ma resta in elenco', () => {
        const afterCast = tickSummonPet(summon());
        const lapsed = tickSummonPet(afterCast);
        expect(lapsed.data.lapsed).toBe(true);
        expect(getSummonStatus(lapsed)).toBe('lapsed');
        const character = tickSummons(addSummon(mk(), afterCast));
        expect(getSummons(character)).toHaveLength(1);
        // una volta finita, Sostenere non la riporta in vita
        expect(markSummonSustained(lapsed)).toBe(lapsed);
    });
    it('mantenuta ogni turno: non e\' mai «finita»', () => {
        let pet: SummonPet = summon();
        for (let i = 0; i < 5; i++) pet = markSummonSustained(turn(pet));
        expect(pet.data.lapsed).toBeUndefined();
        expect(pet.data.roundsRemaining).toBe(5);
    });
    it('senza Sostenere (oggetto) non c\'e\' avviso, e senza limite di round resta senza limite', () => {
        let pet = summon({ requiresSustain: false, durationRounds: null });
        for (let i = 0; i < 3; i++) pet = turn(pet);
        expect(pet.data.lapsed).toBeUndefined();
        expect(pet.data.roundsRemaining).toBeUndefined();
        expect(getSummonStatus(pet)).toBe('active');
    });
    it('priorita\' dello stato: bandita su scaduta su finita', () => {
        const base = summon();
        const both = { ...base, data: { ...base.data, roundsRemaining: 0, lapsed: true } };
        expect(getSummonStatus(both)).toBe('expired');
        expect(getSummonStatus(applySummonDamage(both, 99))).toBe('banished');
    });
    it('un tick senza novita\' restituisce lo stesso oggetto', () => {
        const pet = summon({ requiresSustain: false, durationRounds: null });
        const once = tickSummonPet(pet);
        expect(tickSummonPet(once)).toBe(once);
        expect(countSummonRound(once)).toBe(once);
    });
});

describe('catena dei turni (inizio e fine turno)', () => {
    it('a fine turno controlla Sostenere, a inizio turno toglie un round; famiglio e compagni non si toccano', () => {
        const c = mk([familiar, summon()]);
        const ended = tickTurnEffects(c);
        expect((ended.pets as [Pet, SummonPet])[1].data).toMatchObject({ roundsRemaining: 10, sustained: false });
        const [fam, sum] = applyTurnStartEffects(ended).pets as [Pet, SummonPet];
        expect(fam).toBe(familiar);
        expect(sum.data.roundsRemaining).toBe(9);
    });
    it('10 turni consecutivi (sostenendo ogni volta): scaduta', () => {
        let c = mk([summon()]);
        for (let i = 0; i < 10; i++) {
            c = applyTurnStartEffects(tickTurnEffects(c));
            if (i < 9) c = updateSummon(c, 's1', markSummonSustained);
        }
        const [sum] = getSummons(c);
        expect(sum.data.roundsRemaining).toBe(0);
        expect(getSummonStatus(sum)).toBe('expired');
    });
    it('senza evocazioni: stesso oggetto', () => {
        const c = mk([familiar]);
        expect(tickTurnEffects(c)).toBe(c);
        expect(tickSummons(c)).toBe(c);
        const noPets = mk();
        delete (noPets as { pets?: Pet[] }).pets;
        expect(tickSummons(noPets)).toBe(noPets);
    });
});

describe('elenco del personaggio', () => {
    it('addSummon / updateSummon / removeSummon', () => {
        let c = addSummon(mk([familiar]), summon());
        expect(c.pets).toHaveLength(2);
        c = updateSummon(c, 's1', pet => applySummonDamage(pet, 3));
        expect(getSummons(c)[0].data.hp.current).toBe(5);
        expect(updateSummon(c, 'f1', pet => ({ ...pet, name: 'x' }))).toBe(c); // non e' una evocazione
        expect(updateSummon(c, 'nope', pet => applySummonDamage(pet, 3))).toBe(c);
        expect(removeSummon(c, 'f1')).toBe(c); // il famiglio non si rimuove da qui
        c = removeSummon(c, 's1');
        expect(c.pets).toEqual([familiar]);
    });
    it('piu\' evocazioni insieme sono ammesse', () => {
        let c = addSummon(mk(), summon());
        c = addSummon(c, summon({ id: 's2' }));
        expect(getSummons(c).map(p => p.id)).toEqual(['s1', 's2']);
    });
});

describe('riposo lungo', () => {
    it('dismissSummonsOnRest toglie solo le evocazioni', () => {
        const eidolon: Pet = { id: 'e1', name: 'Eid', type: 'eidolon', data: {} as Pet['data'] };
        const c = mk([familiar, summon(), eidolon, summon({ id: 's2' })]);
        const rested = dismissSummonsOnRest(c);
        expect(rested.pets).toEqual([familiar, eidolon]);
        expect(c.pets).toHaveLength(4); // l'originale non cambia
    });
    it('senza evocazioni: stesso oggetto', () => {
        const c = mk([familiar]);
        expect(dismissSummonsOnRest(c)).toBe(c);
        const noPets = mk();
        delete (noPets as { pets?: Pet[] }).pets;
        expect(dismissSummonsOnRest(noPets)).toBe(noPets);
    });
});

describe('sanitizeSummonPets / migrateCharacter', () => {
    it('una evocazione valida non cambia (stesso array)', () => {
        const pets: Pet[] = [familiar, summon()];
        expect(sanitizeSummonPets(pets)).toBe(pets);
    });
    it('scarta le evocazioni senza statblock o PF e sistema i campi mancanti', () => {
        const good = summon();
        const noStatblock = { ...good, id: 'bad1', data: { ...good.data, statblock: undefined } } as unknown as Pet;
        const noHp = { ...good, id: 'bad2', data: { ...good.data, hp: undefined } } as unknown as Pet;
        const partial = { ...good, id: 'p1', data: { ...good.data, requiresSustain: undefined, sustained: undefined, castRank: 'x', hp: { current: 50, max: 8 } } } as unknown as Pet;
        const out = sanitizeSummonPets([familiar, noStatblock, noHp, partial]);
        expect(out.map(p => p.id)).toEqual(['f1', 'p1']);
        const fixed = out[1] as SummonPet;
        expect(fixed.data.hp).toEqual({ current: 8, max: 8 });
        expect(fixed.data.requiresSustain).toBe(true);
        expect(fixed.data.sustained).toBe(false);
        expect(fixed.data.castRank).toBe(1);
    });
    it('migrateCharacter applica la sanificazione ai Pet e lascia intatti gli altri', () => {
        const good = summon();
        const bad = { id: 'bad', name: 'x', type: 'summon', data: { creatureId: 1 } };
        const migrated = migrateCharacter({ id: 'm1', name: 'M', level: 3, pets: [familiar, good, bad] });
        expect(migrated.pets?.map(p => p.id)).toEqual(['f1', 's1']);
        expect(migrated.pets?.[0]).toEqual(familiar);
        expect(migrateCharacter({ id: 'm2', name: 'M' }).pets).toEqual([]);
    });
    it('hp senza current: parte al massimo dichiarato (8/8) ed e\' curabile, stato active', () => {
        const good = summon();
        const pet = { ...good, id: 'h1', data: { ...good.data, hp: { max: 8 } } } as unknown as Pet;
        const [fixed] = sanitizeSummonPets([pet]) as SummonPet[];
        expect(fixed.data.hp).toEqual({ current: 8, max: 8 });
        expect(getSummonStatus(fixed)).toBe('active');
        const hurt = applySummonDamage(fixed, 5);
        expect(applySummonHealing(hurt, 2).data.hp.current).toBe(5);
    });
    it('hp senza max valido: max dallo statblock (8), altrimenti 1', () => {
        const good = summon();
        const noMax = { ...good, id: 'h2', data: { ...good.data, hp: { current: 3 } } } as unknown as Pet;
        expect((sanitizeSummonPets([noMax])[0] as SummonPet).data.hp).toEqual({ current: 3, max: 8 });
        const noStatHp = { ...good, id: 'h3', data: { ...good.data, hp: { current: 3 }, statblock: { ...good.data.statblock, hp: undefined } } } as unknown as Pet;
        expect((sanitizeSummonPets([noStatHp])[0] as SummonPet).data.hp).toEqual({ current: 1, max: 1 });
    });
    it('lapsed vale solo se === true; roundsRemaining e tempHp sono interi >= 0; tempHp 0 si toglie', () => {
        const good = summon();
        const mk1 = (id: string, over: Record<string, unknown>) => ({ ...good, id, data: { ...good.data, ...over } }) as unknown as Pet;
        const [a, b, c, d, e] = sanitizeSummonPets([
            mk1('a', { lapsed: 'no' }),
            mk1('b', { lapsed: true }),
            mk1('c', { roundsRemaining: -3, tempHp: 2.7 }),
            mk1('d', { tempHp: 0 }),
            mk1('e', { roundsRemaining: 4.9 }),
        ]) as SummonPet[];
        expect(a.data.lapsed).toBeUndefined();
        expect(getSummonStatus(a)).toBe('active');
        expect(b.data.lapsed).toBe(true);
        expect(c.data.roundsRemaining).toBe(0);
        expect(c.data.tempHp).toBe(2);
        expect('tempHp' in d.data).toBe(false);
        expect(e.data.roundsRemaining).toBe(4);
    });
    it('senza id stringa la voce e\' scartata; senza name usa quello dello statblock', () => {
        const good = summon();
        const noId = { ...good, id: undefined } as unknown as Pet;
        const numId = { ...good, id: 7 } as unknown as Pet;
        const noName = { ...good, id: 'n1', name: undefined } as unknown as Pet;
        const out = sanitizeSummonPets([noId, numId, noName]);
        expect(out.map(p => p.id)).toEqual(['n1']);
        expect(out[0].name).toBe('Giant Rat');
    });
    it('durata predefinita (1 minuto = 10 round): dopo SUMMON_DURATION_ROUNDS tick la creatura risulta scaduta', () => {
        let pet = summon();
        for (let i = 0; i < SUMMON_DURATION_ROUNDS; i++) pet = markSummonSustained(countSummonRound(tickSummonPet(pet)));
        expect(getSummonStatus(pet)).toBe('expired');
    });
});

describe('Mantieni e PF a mano (scheda E4)', () => {
    it('Mantieni: la creatura appena evocata e\' gia\' comandata; spegnere e riaccendere corregge un clic; a fine turno senza Mantieni risulta finita', () => {
        const pet = summon();
        expect(pet.data.sustained).toBe(true);
        const off = toggleSummonSustained(pet);
        expect(off.data.sustained).toBe(false);
        expect(toggleSummonSustained(off).data.sustained).toBe(true);
        // non comandata: a fine turno l'incantesimo finisce (avviso, la creatura resta)
        const ticked = tickSummonPet(off);
        expect(getSummonStatus(ticked)).toBe('lapsed');
        expect(ticked.data.roundsRemaining).toBe(10);
    });
    it('Mantieni nel turno: a fine turno non e\' finita, il turno dopo parte da non comandata e i round calano al suo inizio', () => {
        const ticked = countSummonRound(tickSummonPet(toggleSummonSustained(toggleSummonSustained(summon()))));
        expect(getSummonStatus(ticked)).toBe('active');
        expect(ticked.data.roundsRemaining).toBe(9);
        expect(ticked.data.sustained).toBe(false);
        // il turno dopo: Mantieni la rinnova, al turno seguente ancora attiva
        const next = countSummonRound(tickSummonPet(toggleSummonSustained(ticked)));
        expect(getSummonStatus(next)).toBe('active');
        expect(next.data.roundsRemaining).toBe(8);
    });
    it('un clic dimenticato su una creatura finita toglie l\'avviso; scaduta o bandita: nessun effetto', () => {
        const lapsed = tickSummonPet(toggleSummonSustained(summon()));
        expect(getSummonStatus(lapsed)).toBe('lapsed');
        const fixed = toggleSummonSustained(lapsed);
        expect(getSummonStatus(fixed)).toBe('active');
        expect(fixed.data.sustained).toBe(true);
        const expired = summon({ durationRounds: 0 });
        expect(toggleSummonSustained(expired)).toBe(expired);
        const dead = applySummonDamage(summon(), 99);
        expect(toggleSummonSustained(dead)).toBe(dead);
    });
    it('PF a mano: tra 0 e il massimo; valori non numerici ignorati; PF temporanei anche al ribasso, 0 li toglie', () => {
        const pet = summon();
        expect(setSummonHp(pet, 3).data.hp.current).toBe(3);
        expect(setSummonHp(pet, 99).data.hp.current).toBe(8);
        expect(setSummonHp(pet, -4).data.hp.current).toBe(0);
        expect(setSummonHp(pet, Number.NaN)).toBe(pet);
        const withTemp = summon({ tempHp: 5 });
        expect(setSummonTempHp(withTemp, 2).data.tempHp).toBe(2);
        expect('tempHp' in setSummonTempHp(withTemp, 0).data).toBe(false);
        expect(setSummonTempHp(withTemp, 5)).toBe(withTemp);
        expect(setSummonTempHp(pet, Number.NaN)).toBe(pet);
        expect(setSummonTempHp(pet, 4).data.tempHp).toBe(4);
    });
});
