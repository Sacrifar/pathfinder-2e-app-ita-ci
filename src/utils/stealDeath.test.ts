// Steal Death (Apocalypse Rider 16): «For the next minute, you and your apocalypse mount gain fast healing 5 as long as you are within
// 10 feet of each other. If you use this reaction again within that minute, you and your mount's fast healing increases by 1»
import { describe, expect, it } from 'vitest';
import { defenseSourceName } from './defenseTypeLabel';
import { createEmptyCharacter, migrateCharacter, type AnimalCompanionData, type Character, type Pet } from '../types/character';
import { createAnimalCompanion } from '../data/pets';
import { COMPANION_FEAT_IDS, resolveCompanion } from './animalCompanion';
import { classCompanionPets } from './classCompanionPets';
import { getConditionSlug } from './conditionModifiers';
import { hasStealDeath, hasStealDeathRider } from './companionStage';
import { endSoulSurgesOnRest } from './soulVesselMount';
import { endStealDeath, healMountFromStealDeath, healRiderFromStealDeath, riderFastHealing, stealDeathFastHealing, triggerStealDeath } from './stealDeath';
import { ancestries, classes } from '../data';
import { getEffectByName } from '../data/effectLibrary';
import { getConditions } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect, defaultEffectRank } from './effectInstances';

const STEAL_DEATH = ['steal-death', 'Kb28vpCQNvA6wS1O'];

const withFeats = (level: number, feats: [string, number][], extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), level,
    feats: feats.map(([featId, featLevel]) => ({ featId, level: featLevel, source: 'class' as const })),
    ...extra,
});

const horse = (data: Record<string, unknown> = {}): Pet => {
    const pet = createAnimalCompanion('Cavallo', 'horse', 16);
    return { ...pet, id: 'horse', data: { ...(pet.data as AnimalCompanionData), hitPoints: { current: 10, max: 168 }, ...data } };
};

const rider = (level = 16, featId = 'steal-death', extra: Partial<Character> = {}) =>
    withFeats(level, [['apocalypse-rider-dedication', 12], [featId, 16]], { pets: [horse()], hitPoints: { current: 20, max: 200, temporary: 3 }, ...extra });
const mountHp = (c: Character) => (c.pets![0].data as AnimalCompanionData).hitPoints.current;
const healMount = (c: Character) => healMountFromStealDeath(c, c.pets![0]);

describe('Steal Death: guarigione rapida di cavaliere e cavalcatura', () => {
    it.each(STEAL_DEATH)('%s: dal 16°, solo con la Dedizione; sulla scheda del compagno solo se è la cavalcatura', featId => {
        expect(hasStealDeathRider(rider(16, featId))).toBe(true);
        expect(hasStealDeathRider(rider(15, featId))).toBe(false);
        expect(hasStealDeathRider(withFeats(16, [[featId, 16]]))).toBe(false);
        // il cavaliere ce l'ha anche senza la scheda della cavalcatura
        expect(hasStealDeathRider(rider(16, featId, { pets: [] }))).toBe(true);
        expect(hasStealDeath(rider(16, featId), { companionType: 'horse' })).toBe(true);
        expect(hasStealDeath(rider(15, featId), { companionType: 'horse' })).toBe(false);
        expect(hasStealDeath(rider(16, featId), { companionType: 'wolf' })).toBe(false);
    });

    it('5 al primo uso, 6 al secondo; finito il minuto si ricomincia da 5', () => {
        expect(stealDeathFastHealing(rider())).toBe(0);
        const once = triggerStealDeath(rider());
        expect(stealDeathFastHealing(once)).toBe(5);
        const twice = triggerStealDeath(once);
        expect(stealDeathFastHealing(twice)).toBe(6);
        const ended = endStealDeath(twice);
        expect(stealDeathFastHealing(ended)).toBe(0);
        expect(stealDeathFastHealing(triggerStealDeath(ended))).toBe(5);
    });

    it('l\'uso non cura da solo: ognuno si cura a inizio turno, mai oltre il massimo', () => {
        const once = triggerStealDeath(rider());
        expect([once.hitPoints.current, mountHp(once)]).toEqual([20, 10]);
        const mine = healRiderFromStealDeath(once);
        expect([mine.hitPoints.current, mine.hitPoints.temporary, mountHp(mine)]).toEqual([25, 3, 10]);
        const mount = healMount(once);
        expect([mount.hitPoints.current, mountHp(mount)]).toEqual([20, 15]);
        const full = triggerStealDeath(rider(16, 'steal-death', { hitPoints: { current: 198, max: 200, temporary: 0 }, pets: [horse({ hitPoints: { current: 166, max: 168 } })] }));
        expect(healRiderFromStealDeath(full).hitPoints.current).toBe(200);
        expect(mountHp(healMount(full))).toBe(168);
        // spento: nessuno si cura
        expect(healRiderFromStealDeath(rider()).hitPoints.current).toBe(20);
        expect(mountHp(healMount(rider()))).toBe(10);
    });

    it('il cavaliere a 0 PF perde Morente e Privo di Sensi e ottiene Ferito 1', () => {
        const dying = triggerStealDeath(rider(16, 'steal-death', {
            hitPoints: { current: 0, max: 200, temporary: 0 },
            conditions: [{ id: 'dying', value: 1 }, { id: 'unconscious' }],
        }));
        const healed = healRiderFromStealDeath(dying);
        expect(healed.hitPoints.current).toBe(5);
        // Ferito entra con il suo _id Foundry. Prono resta (Player Core p. 412: diventando Privo di Sensi si cade Proni, e la cura non fa rialzare)
        expect(healed.conditions.map(c => [getConditionSlug(c.id), c.value]).sort()).toEqual([['prone', undefined], ['wounded', 1]]);
        // le stesse condizioni aggiunte a mano (con il _id) danno lo stesso risultato
        const id = (name: string) => getConditions().find(x => x.name === name)!.id;
        const byId = healRiderFromStealDeath({ ...dying, conditions: [{ id: id('Dying'), value: 1 }, { id: id('Unconscious') }] });
        expect(byId.conditions.map(c => [getConditionSlug(c.id), c.value]).sort()).toEqual([['prone', undefined], ['wounded', 1]]);
    });

    it('sul compagno di classe la cura va nel campo di classe, senza copie in pets[]', () => {
        const champion = withFeats(16, [[COMPANION_FEAT_IDS.champion.companion, 1], ['apocalypse-rider-dedication', 12], ['steal-death', 16]], {
            championCompanion: { companionTypeId: 'horse', incredibleChoice: 'nimble', hitPoints: { current: 10, max: 168 } },
        });
        const used = triggerStealDeath(champion);
        const healed = healMountFromStealDeath(used, classCompanionPets(used)[0]);
        expect(healed.championCompanion!.hitPoints.current).toBe(15);
        expect(healed.pets ?? []).toEqual([]);
        expect(resolveCompanion(endStealDeath(used), 'champion')!.hitPoints.current).toBe(10);
    });

    // La guarigione rapida non si somma: vale la più alta, tra Rubare la Morte e le altre voci delle Difese
    const tonic = (grade: string) => {
        const def = getEffectByName('Soothing Tonic')!;  // 1 / 3 / 5 / 10 secondo la qualità
        return createActiveEffect(def, 'tonic', { rank: defaultEffectRank(def), choices: { 'soothing-tonic': `soothing-tonic-${grade}` } });
    };
    const healthy = (uses: number | undefined, grade?: string, level = 16) => {
        const sheet = recalculateCharacter({
            ...rider(level), classId: classes.find(c => c.name === 'Fighter')!.id, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
            activeEffects: grade ? [tonic(grade)] : [], stealDeathUses: uses,
        });
        return { ...sheet, hitPoints: { ...sheet.hitPoints, current: 20 } };
    };
    const listed = (c: Character) => (c.fastHealing ?? []).map(f => [f.value, f.source && defenseSourceName(f.source, 'it')]);
    const regained = (c: Character) => healRiderFromStealDeath(c).hitPoints.current - 20;

    it('senza altre fonti è nelle Difese; spento o sotto il 16° no', () => {
        expect(listed(healthy(1))).toEqual([[5, 'Rubare la Morte']]);
        expect(listed(healthy(undefined))).toEqual([]);
        expect(listed(healthy(1, undefined, 15))).toEqual([]);
    });

    it('una più bassa o uguale non si somma: resta Rubare la Morte (o una voce sola)', () => {
        expect(listed(healthy(1, 'moderate'))).toEqual([[5, 'Rubare la Morte']]);
        expect(regained(healthy(1, 'moderate'))).toBe(5);
        expect(listed(healthy(1, 'greater')).map(([value]) => value)).toEqual([5]);
        expect(regained(healthy(1, 'greater'))).toBe(5);
        expect(riderFastHealing(healthy(1, 'greater')).other).toBeUndefined();
    });

    it('una più alta vale al posto di Rubare la Morte, anche nella cura a inizio turno', () => {
        const major = healthy(1, 'major');
        expect(listed(major).map(([value]) => value)).toEqual([10]);
        expect(regained(major)).toBe(10);
        expect(riderFastHealing(major).other?.source?.kind).toBe('effect');
        // La cavalcatura non ha quella fonte: resta Rubare la Morte
        expect(mountHp(healMount(major))).toBe(15);
        // Spento Rubare la Morte il bottone non cura: l'altra resta solo nell'elenco
        expect(regained(healthy(undefined, 'major'))).toBe(0);
    });

    it('al secondo uso Rubare la Morte (6) supera il 5 dell\'altra; le voci situazionali non contano', () => {
        expect(listed(healthy(2, 'greater'))).toEqual([[6, 'Rubare la Morte']]);
        expect(regained(healthy(2, 'greater'))).toBe(6);
        const conditional = { ...healthy(1), fastHealing: [{ id: 'x', value: 20, conditional: true }] };
        expect(regained(conditional)).toBe(5);
    });

    it('il riposo lo spegne, il caricamento della scheda lo tiene', () => {
        const used = triggerStealDeath(triggerStealDeath(rider()));
        expect(stealDeathFastHealing(migrateCharacter(used))).toBe(6);
        expect(stealDeathFastHealing(endSoulSurgesOnRest(used))).toBe(0);
    });
});
