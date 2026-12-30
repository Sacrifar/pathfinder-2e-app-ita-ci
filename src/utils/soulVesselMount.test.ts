/**
 * Soul Vessel Mount (Apocalypse Rider 18, War of Immortals): «Once per day, you can cast Seize Soul… The spell gains a cost of 1 Mythic Point…
 * you can Sustain the spell to allow your apocalypse mount to consume the soul. It regains a number of Hit Points equal to twice your level.
 * For the next minute, it also gains a +20-foot status bonus to its Speed and its unarmed attack Strikes are made at mythic proficiency.»
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type Pet } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getInnateSpellsFromSource } from '../data/innateSpellSources';
import { calculateCompanionStats, isAnimalCompanionPet } from './petStats';
import { classCompanionPets } from './classCompanionPets';
import { consumeSoul, endSoulSurge, endSoulSurgesOnRest } from './soulVesselMount';
import { hasSoulVesselMount } from './companionStage';
import { getConditionSlug } from './conditionModifiers';
import { healMountFromStealDeath, triggerStealDeath } from './stealDeath';

const SOUL_VESSEL = 'drcZf55HVsTnnTcF';
const feat = (featId: string, level: number) => ({ featId, level, source: 'class' as const, slotType: 'class' as const });
// Prerequisite of Soul Vessel Mount: it makes the companion with the mount ability the apocalypse mount
const DEDICATION = feat('apocalypse-rider-dedication', 12);
const mount = (data: Record<string, unknown> = {}): Pet => ({
    id: 'p1', name: 'Morte', type: 'animal-companion',
    data: { companionType: 'horse', level: 18, stage: 'young', hitPoints: { current: 10, max: 200 }, ...data },
} as unknown as Pet);
const rider = (extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 18, feats: [DEDICATION, feat(SOUL_VESSEL, 18)], pets: [mount()], ...extra,
});
const stats = (c: Character) => {
    const pet = (c.pets ?? [])[0];
    if (!isAnimalCompanionPet(pet)) throw new Error('no companion');
    return calculateCompanionStats(pet, c)!;
};

for (const current of [0, 4, 200]) {
    it.each(['Consuma anima', 'Ruba la Morte'])(`L7 correttivo: %s risveglia la cavalcatura manuale da ${current} PF`, azione => {
        const pet = mount({ hitPoints: { current, max: 200 } });
        const c = rider({
            feats: [DEDICATION, feat(SOUL_VESSEL, 18), feat('steal-death', 16)], pets: [pet],
            minionStates: { p1: { conditions: [
                { id: 'unconscious' }, { id: 'wounded', value: 1 }, { id: 'prone' },
                ...(current ? [] : [{ id: 'dying', value: 1 }]),
            ] } },
        });
        const soul = azione === 'Consuma anima';
        const healed = soul ? consumeSoul(c, pet) : healMountFromStealDeath(triggerStealDeath(c), pet);
        const hp = stats(c).hitPoints;
        expect(stats(healed).hitPoints.current).toBe(Math.min(hp.max, hp.current + (soul ? 36 : 5)));
        expect(healed.minionStates?.p1.conditions?.map(v => [getConditionSlug(v.id), v.value]).sort())
            .toEqual([['prone', undefined], ['wounded', current ? 1 : 2]]);
    });
}

it('competenza mitica senza livello sulla cavalcatura, cura invariata', () => {
    const c = consumeSoul(rider(), mount());
    const after = stats({ ...c, variantRules: { ...c.variantRules, proficiencyWithoutLevel: true } });
    expect(after.hitPoints.current).toBe(46);
    expect(after.attacks[0].attackBonus).toBe(stats(c).attacks[0].attackBonus - 18);
});

describe('Soul Vessel Mount: la cavalcatura consuma l\'anima', () => {
    it('recupera il doppio del livello in PF, corre 6 m in più e i Colpi usano la competenza mitica', () => {
        const before = stats(rider());
        const after = stats(consumeSoul(rider(), mount()));
        expect(after.hitPoints.current).toBe(10 + 36);
        expect(after.speed.land).toBe(before.speed.land + 20);
        // competenza mitica 10 + 18 = 28 al posto di addestrato (18 + 2 = 20)
        expect(after.attacks.map(a => a.attackBonus)).toEqual(before.attacks.map(a => a.attackBonus + 8));
        expect(after.attacks.map(a => a.damage)).toEqual(before.attacks.map(a => a.damage));
    });

    it('finito il minuto tornano Velocità e Colpi di prima; i PF recuperati restano', () => {
        const before = stats(rider());
        const ended = stats(endSoulSurge(consumeSoul(rider(), mount()), mount()));
        expect(ended.speed.land).toBe(before.speed.land);
        expect(ended.attacks).toEqual(before.attacks);
        expect(ended.hitPoints.current).toBe(46);
    });

    it('i PF non superano il massimo', () => {
        const full = rider({ pets: [mount({ hitPoints: { current: 200, max: 200 } })] });
        const max = stats(full).hitPoints.max;
        expect(stats(consumeSoul(full, full.pets![0])).hitPoints.current).toBe(max);
    });

    it('il +20 di stato non si somma al +10 di stato del Corridore', () => {
        const c = rider({ feats: [DEDICATION, feat(SOUL_VESSEL, 18), feat('cavalier-dedication', 2), feat('specialized-mount', 14)], pets: [mount({ specializations: ['racer'] })] });
        const base = stats(rider()).speed.land;
        expect(stats(c).speed.land).toBe(base + 10);
        expect(stats(consumeSoul(c, c.pets![0])).speed.land).toBe(base + 20);
    });

    it('senza il talento al livello attuale lo stato salvato non conta', () => {
        const below = rider({ level: 17, pets: [mount({ soulConsumed: true })] });
        const plain = rider({ level: 17 });
        expect(hasSoulVesselMount(below, { companionType: 'horse' })).toBe(false);
        expect(stats(below).speed.land).toBe(stats(plain).speed.land);
        expect(stats(below).attacks).toEqual(stats(plain).attacks);
    });

    it('vale anche per il compagno di classe, salvato nel campo della classe', () => {
        const c = rider({
            classId: getClassIdByName('Ranger')!, pets: [],
            feats: [DEDICATION, feat(SOUL_VESSEL, 18), feat('1JnERVwnPtX620f2', 1)], // animal-companion-ranger
            rangerCompanion: { companionTypeId: 'horse', hitPoints: { current: 10, max: 200 } },
        });
        const card = classCompanionPets(c)[0];
        const after = consumeSoul(c, card);
        expect(after.rangerCompanion?.soulConsumed).toBe(true);
        expect(after.pets ?? []).toEqual([]);
        const shown = classCompanionPets(after)[0];
        if (!isAnimalCompanionPet(shown)) throw new Error('no companion');
        expect(calculateCompanionStats(shown, after)!.hitPoints.current).toBe(46);
        expect(calculateCompanionStats(shown, after)!.speed.land).toBe(calculateCompanionStats(card as typeof shown, c)!.speed.land + 20);
        expect(endSoulSurge(after, shown).rangerCompanion?.soulConsumed).toBe(false);
    });

    it('il riposo chiude il minuto, sulla carta salvata e sul compagno di classe', () => {
        const c = rider({
            pets: [mount({ soulConsumed: true })],
            rangerCompanion: { companionTypeId: 'horse', soulConsumed: true, hitPoints: { current: 10, max: 200 } },
        });
        const rested = endSoulSurgesOnRest(c);
        expect(stats(rested).speed.land).toBe(stats(rider()).speed.land);
        expect(rested.rangerCompanion?.soulConsumed).toBe(false);
        expect(stats(rested).hitPoints.current).toBe(10);
    });

    it('Seize Soul costa 1 Punto Mitico', () => {
        const rows = getInnateSpellsFromSource(SOUL_VESSEL, 'feat', undefined, { level: 18 });
        expect(rows.map(r => [r.spellId, r.castCost])).toEqual([['GYmXvS9NJ7QwfWGg', 'mythicPoint']]);
    });
});
