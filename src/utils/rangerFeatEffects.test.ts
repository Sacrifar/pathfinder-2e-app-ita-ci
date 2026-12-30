import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { getOptionalRollModifiers } from './situationalEffects';
import { getClassFeatureStrikeDamage, getStrikeMapModifiers } from './classFeatureStrikes';
import { persistentStrikeButtons, withoutPersistentRolls } from './persistentStrikeRolls';
import { getGrantedUnarmedStrikes } from './grantedUnarmedStrikes';
import { getMonsterHunterModifiers } from './rangerWeaponEffects';
import { initializeRangerCompanion } from './rangerAnimalCompanion';
import { createAnimalCompanion } from '../data/pets';
import { calculateCompanionStats, isAnimalCompanionPet } from './petStats';
import { getWeapons } from '../data/pf2e-loader';
import { resolveUnarmedRunes, HANDWRAPS_ID } from './fistStrike';
import { calculateWeaponDamage } from './pf2e-math';
import {
    getAnimalFeatureStrikes, getAnimalStrengthRunes, getAnimalStrengthRuneSources, setAnimalStrengthWeapon, getMasterfulCompanionBenefit, getCompanionHuntPreyBenefit, getPetPreyView, type CompanionRanks, getSnareDC, getRangerClassDC, setAnimalFeature, setManifoldEdge,
} from './rangerFeatEffects';

const ranger = classes.find(c => c.name === 'Ranger')!;
const feat = (slug: string, level: number) => ({ featId: slug, level, source: 'class', slotType: 'class' }) as unknown as Character['feats'][number];
const make = (level: number, slugs: Array<[string, number]>, edge = 'precision'): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: ranger.id, level, classSpecializationId: `edge_${edge}`, feats: slugs.map(([s, l]) => feat(s, l)) } as Character);
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const hunting = (c: Character): Character => recalculateCharacter(setSituationToggle(c, 'self:effect:hunt-prey', true));

describe('Animal Strength (Animal Feature)', () => {
    it('claws / jaws become unarmed Strikes only while toggled', () => {
        const c = make(6, [['animal-strength', 6]]);
        expect(getGrantedUnarmedStrikes(c).some(w => w.id === 'animal-feature-claw')).toBe(false);
        const on = setAnimalFeature(setAnimalFeature(c, 'claws', true), 'jaws', true);
        expect(getAnimalFeatureStrikes(on).map(w => w.damage)).toEqual(['1d6', '1d8']);
        expect(getGrantedUnarmedStrikes(on).map(w => w.id)).toEqual(expect.arrayContaining(['animal-feature-claw', 'animal-feature-jaws']));
        expect(getGrantedUnarmedStrikes(setAnimalFeature(on, 'claws', false)).some(w => w.id === 'animal-feature-claw')).toBe(false);
    });

    it('runes of a carried weapon replace the other unarmed runes on the claw / jaws only', () => {
        const sword = weapon('Longsword');
        const runes = { potencyRune: 2, strikingRune: 'striking' as const, propertyRunes: [] };
        const base = setAnimalFeature(make(6, [['animal-strength', 6]]), 'claws', true);
        const c: Character = {
            ...base,
            equipment: [
                { id: sword.id, instanceId: 'sw1', name: 'Longsword', bulk: 1, runes } as never,
                { id: HANDWRAPS_ID, instanceId: 'hw1', name: 'Handwraps', bulk: 0, invested: true, runes: { potencyRune: 1 } } as never,
            ],
        };
        const claw = getAnimalFeatureStrikes(c)[0];
        const fist = { category: 'unarmed', id: 'fist' };
        // no weapon chosen: the handwraps stay
        expect(resolveUnarmedRunes(c, claw, undefined)).toEqual({ potencyRune: 1 });
        expect(getAnimalStrengthRuneSources(c).map(s => s.key)).toEqual(['sw1']);
        const chosen = setAnimalStrengthWeapon(c, 'sw1');
        expect(getAnimalStrengthRunes(chosen)).toEqual(runes);
        expect(resolveUnarmedRunes(chosen, claw, undefined)).toEqual(runes);
        // the fist keeps the handwraps; without the feat nothing is borrowed
        expect(resolveUnarmedRunes(chosen, fist, undefined)).toEqual({ potencyRune: 1 });
        expect(getAnimalStrengthRunes({ ...chosen, feats: [] })).toBeUndefined();
        // striking adds dice to the claw damage
        expect(calculateWeaponDamage(chosen, claw, false, { runes: resolveUnarmedRunes(chosen, claw, undefined) })).toMatch(/^2d6/);
    });

    it('1d6 persistent bleed on a critical hit only for the Animal Feature Strikes, with the feat', () => {
        const c = setAnimalFeature(make(6, [['animal-strength', 6]]), 'claws', true);
        const claw = getAnimalFeatureStrikes(c)[0];
        const opt = getClassFeatureStrikeDamage(c, { name: claw.name, traits: claw.traits, range: null }).optional;
        const bleed = opt.filter(o => o.id === 'ranger:animal-strength:bleed');
        expect(bleed).toHaveLength(1);
        // Persistente: un tiro a sé, mai un dado del tiro dei danni né una spunta. Solo col critico, quindi non si raddoppia
        // (Player Core, «Doubling and Halving Damage»: «Benefits you gain specifically from a critical hit […] aren't doubled»)
        expect(bleed[0].dice).toBeUndefined();
        expect(withoutPersistentRolls(bleed)).toEqual([]);
        expect(persistentStrikeButtons(bleed)).toMatchObject([{ kind: 'criticalOnly', formula: '1d6', damageType: 'bleed', source: 'Animal Strength', sourceIt: 'Forza Animale' }]);
        expect(persistentStrikeButtons(bleed)[0].multiply).toBeUndefined();
        expect(getClassFeatureStrikeDamage(c, { name: 'Fist', traits: [], range: null }).optional.some(o => o.id === 'ranger:animal-strength:bleed')).toBe(false);
        const without = setAnimalFeature(make(6, []), 'claws', true);
        expect(getClassFeatureStrikeDamage(without, { name: claw.name, traits: claw.traits, range: null }).optional.some(o => o.id === 'ranger:animal-strength:bleed')).toBe(false);
    });
});

describe('Powerful Snares', () => {
    it('snare DC is the higher of the snare DC and the class DC, only with the feat at level 8', () => {
        const c = make(8, [['powerful-snares', 8]]);
        const dc = getRangerClassDC(c)!;
        expect(dc).toBeGreaterThanOrEqual(10);
        expect(getSnareDC(c, 5)).toBe(dc);
        expect(getSnareDC(c, 99)).toBe(99);
        expect(getSnareDC(c)).toBe(dc);
        expect(getSnareDC(make(8, []), 5)).toBe(5);
        expect(getSnareDC(make(7, [['powerful-snares', 8]]), 5)).toBe(5);
    });
});

describe('Master Monster Hunter', () => {
    it('Nature gets a reminder tick and the Monster Hunter benefit also works on a success', () => {
        const base = make(10, [['monster-hunter', 1]]);
        expect(getOptionalRollModifiers(base, 'skill-nature').some(m => m.id.includes('master-monster-hunter'))).toBe(false);
        expect(getMonsterHunterModifiers(base)[0].conditions).toEqual(['monster-hunter-benefit']);
        const master = make(10, [['monster-hunter', 1], ['master-monster-hunter', 10]]);
        expect(getOptionalRollModifiers(master, 'skill-nature').map(m => m.id)).toContain('ranger:master-monster-hunter:recall-knowledge');
        expect(getMonsterHunterModifiers(master)[0].conditions).toEqual(['monster-hunter-benefit-master']);
    });
});

describe('Manifold Edge', () => {
    it('replaces the level 1 edge (and its Masterful Hunter) for the effects, only from level 18 with the feat', () => {
        // level 18 with a master weapon: Masterful Hunter (Flurry) gives -2
        const flurry = hunting(make(18, [['manifold-edge', 18]], 'flurry'));
        const maps = (c: Character) => getStrikeMapModifiers(c, weapon('Longsword')).map(m => m.mapPenalty);
        expect(maps(flurry)).toEqual([2]);
        const swapped = hunting(setManifoldEdge(flurry, 'outwit'));
        expect(maps(swapped)).toEqual([]);
        expect(getOptionalRollModifiers(swapped, 'skill-deception').map(m => m.bonus)).toEqual([2]);
        // Masterful Hunter (Outwit) is not given: master Deception stays +2
        const masterDeception = { ...swapped, skills: swapped.skills.map(s => (s.name.toLowerCase() === 'deception' ? { ...s, proficiency: 'master' as const } : s)) };
        expect(getOptionalRollModifiers(masterDeception, 'skill-deception').map(m => m.bonus)).toEqual([2]);
        // without the feat the stored choice is ignored
        const noFeat = hunting({ ...make(18, [], 'flurry'), rangerManifoldEdge: 'outwit' });
        expect(maps(noFeat)).toEqual([2]);
        // going back to the level 1 edge
        expect(maps(hunting(setManifoldEdge(swapped, undefined)))).toEqual([2]);
    });
});

describe('Masterful Companion', () => {
    const withCompanion = (edge: string, level: number): Character => {
        const c = make(level, [['animal-companion-ranger', 1], ['masterful-companion', 18]], edge);
        return recalculateCharacter({ ...c, ...initializeRangerCompanion(c, 'wolf') } as Character);
    };

    it('Precision: dice of the second / third hit by level', () => {
        expect(getMasterfulCompanionBenefit(withCompanion('precision', 18))?.precision).toEqual({ second: '1d8' });
        expect(getMasterfulCompanionBenefit(withCompanion('precision', 19))?.precision).toEqual({ second: '2d8', third: '1d8' });
    });

    it('Outwit: +2 skills / +1 AC without master ranks; Flurry not eligible with at most expert attacks', () => {
        const o = getMasterfulCompanionBenefit(withCompanion('outwit', 18))!.outwit!;
        expect(o.skills.map(s => s.bonus)).toEqual([2, 2, 2]);
        expect(o.ac).toBe(1);
        const f = getMasterfulCompanionBenefit(withCompanion('flurry', 18))!.flurry!;
        expect(f.eligible).toBe(false);
    });

    it('nothing without the feat or the companion', () => {
        expect(getMasterfulCompanionBenefit(make(18, [['animal-companion-ranger', 1]]))).toBeUndefined();
        expect(getMasterfulCompanionBenefit(make(18, [['masterful-companion', 18]]))).toBeUndefined();
    });
});

describe('Animal Companion (Ranger): i benefici di Hunt Prey e del vantaggio sulla preda del compagno', () => {
    const withCompanion = (edge: string, level: number, extra: Array<[string, number]> = []): Character => {
        const c = make(level, [['animal-companion-ranger', 1], ...extra], edge);
        return recalculateCharacter({ ...c, ...initializeRangerCompanion(c, 'wolf') } as Character);
    };

    it('Hunt Prey: Seek e Track +2 per ogni vantaggio', () => {
        for (const edge of ['flurry', 'outwit', 'precision']) expect(getCompanionHuntPreyBenefit(withCompanion(edge, 6))?.seekTrack, edge).toBe(2);
    });

    it('Fitta: PAM -3 (-2 agile) e -6 (-4 agile), mai il Masterful', () => {
        expect(getCompanionHuntPreyBenefit(withCompanion('flurry', 14))).toMatchObject({ edge: 'flurry', flurry: { second: 3, secondAgile: 2, third: 6, thirdAgile: 4 } });
    });

    it('Superare in Astuzia: +2 alle abilita\' e +1 alla CA, qualunque siano i gradi del compagno', () => {
        expect(getCompanionHuntPreyBenefit(withCompanion('outwit', 14))).toMatchObject({ edge: 'outwit', outwit: { skillBonus: 2, ac: 1 } });
    });

    it('Precisione: 1d8 fino al 10°, 2d8 dall\'11°, 3d8 dal 19° del Ranger', () => {
        const dice = (level: number) => getCompanionHuntPreyBenefit(withCompanion('precision', level))?.precision?.first;
        expect([4, 10, 11, 18, 19, 20].map(dice)).toEqual(['1d8', '1d8', '2d8', '2d8', '3d8', '3d8']);
    });

    it('Giustiziere: solo i tiri con incantesimo, niente per il compagno oltre a Hunt Prey', () => {
        const b = getCompanionHuntPreyBenefit(withCompanion('vindication', 14))!;
        expect(b.edge).toBe('vindication');
        expect(b.flurry ?? b.outwit ?? b.precision).toBeUndefined();
        expect(b.seekTrack).toBe(2);
    });

    it('con Molteplici Vantaggi vale il vantaggio scelto per questa caccia, non quello del 1° livello', () => {
        const c = withCompanion('flurry', 18, [['manifold-edge', 18]]);
        expect(getCompanionHuntPreyBenefit(c)?.edge).toBe('flurry');
        expect(getCompanionHuntPreyBenefit(recalculateCharacter(setManifoldEdge(c, 'precision')))?.edge).toBe('precision');
    });

    it('niente senza il talento del compagno; sotto il livello del talento niente (builder-mode); il beneficio base non chiede il compagno scelto', () => {
        expect(getCompanionHuntPreyBenefit(make(6, [], 'precision'))).toBeUndefined();
        expect(getCompanionHuntPreyBenefit(make(6, [['animal-companion-ranger', 1]], 'precision'))?.edge).toBe('precision');
        expect(getCompanionHuntPreyBenefit(recalculateCharacter({ ...withCompanion('precision', 6), feats: [feat('animal-companion-ranger', 8)] } as Character))).toBeUndefined();
    });

    // Lo stato di classe del compagno (blocco del RangerModal) per lo stesso Ranger
    const withCompanionManifold = (c: Character): Character => recalculateCharacter({ ...c, ...initializeRangerCompanion(c, 'wolf') } as Character);

    // La carta del compagno e' la scheda «Pet» (PetsPanel): le statistiche vengono da calculateCompanionStats, non dallo stato di classe del Ranger
    describe('carta del Pet', () => {
        const petRanger = (edge: string, level: number, extra: Array<[string, number]> = []): { c: Character; ranks: CompanionRanks } => {
            const c = make(level, [['animal-companion-ranger', 1], ...extra], edge);
            const pet = createAnimalCompanion('Lupo', 'wolf', level);
            if (!isAnimalCompanionPet(pet)) throw new Error('companion');
            const stats = calculateCompanionStats(pet, c)!;
            return { c, ranks: stats };
        };

        it('base: Seek/Track +2 e il vantaggio, solo contro la preda (nessun MAP/dado nelle statistiche)', () => {
            const { c, ranks } = petRanger('flurry', 8);
            expect(getPetPreyView(c, ranks)).toEqual({ edge: 'flurry', seekTrack: 2, masterful: false, flurry: { second: 3, secondAgile: 2, third: 6, thirdAgile: 4, masterful: false } });
            expect(getPetPreyView(...Object.values(petRanger('outwit', 8)) as [Character, CompanionRanks])?.outwit).toMatchObject({ ac: 1, masterful: false });
            expect(getPetPreyView(...Object.values(petRanger('precision', 11)) as [Character, CompanionRanks])?.precision).toEqual({ first: '2d8' });
        });

        it('Masterful Companion (18): Fitta ridotta solo con competenza maestra nell\'arma (il compagno ha al massimo esperto: resta la base)', () => {
            const { c, ranks } = petRanger('flurry', 18, [['masterful-companion', 18]]);
            expect(getPetPreyView(c, ranks)).toMatchObject({ masterful: true, flurry: { second: 3, masterful: false } });
            expect(getPetPreyView(c, { ...ranks, attackRank: 'master' })?.flurry).toEqual({ second: 2, secondAgile: 1, third: 4, thirdAgile: 2, masterful: true });
        });

        it('Masterful Companion: Superare in Astuzia +4 alle abilita\' con competenza maestra, +2 alla CA con la difesa maestra', () => {
            const { c, ranks } = petRanger('outwit', 18, [['masterful-companion', 18]]);
            const view = getPetPreyView(c, { attackRank: ranks.attackRank, defenseRank: 'master', skills: [{ id: 'stealth', rank: 'master' }, { id: 'deception', rank: 'trained' }] })!;
            expect(view.outwit).toEqual({ skills: [{ id: 'deception', bonus: 2 }, { id: 'intimidation', bonus: 2 }, { id: 'stealth', bonus: 4 }], ac: 2, masterful: true });
        });

        it('Masterful Companion: Precisione aggiunge la seconda (e, dal 19°, la terza) botta', () => {
            const at = (level: number) => { const { c, ranks } = petRanger('precision', level, [['masterful-companion', 18]]); return getPetPreyView(c, ranks)?.precision; };
            expect(at(18)).toEqual({ first: '2d8', second: '1d8' });
            expect(at(19)).toEqual({ first: '3d8', second: '2d8', third: '1d8' });
        });

        it('Molteplici Vantaggi attivo: nessun beneficio maestro (il talento lo esclude), ne\' sulla carta ne\' nel blocco del Ranger; senza scelta torna', () => {
            const feats: Array<[string, number]> = [['masterful-companion', 18], ['manifold-edge', 18]];
            const { c, ranks } = petRanger('flurry', 18, feats);
            const swapped = recalculateCharacter(setManifoldEdge(c, 'precision'));
            const view = getPetPreyView(swapped, ranks)!;
            expect(view).toMatchObject({ edge: 'precision', masterful: false, precision: { first: '2d8' } });
            expect(view.precision?.second).toBeUndefined();
            // Il blocco del Ranger (RangerModal) legge getMasterfulCompanionBenefit: lo stesso verdetto
            expect(getMasterfulCompanionBenefit(withCompanionManifold(swapped))).toBeUndefined();
            // Con il vantaggio del 1° livello (nessuna scelta) il Masterful vale
            const base = recalculateCharacter(setManifoldEdge(swapped, undefined));
            expect(getPetPreyView(base, ranks)).toMatchObject({ edge: 'flurry', masterful: true });
            expect(getMasterfulCompanionBenefit(withCompanionManifold(base))?.edge).toBe('flurry');
        });

        it('Giustiziere: solo Hunt Prey; senza il talento niente', () => {
            const { c, ranks } = petRanger('vindication', 14);
            expect(getPetPreyView(c, ranks)).toEqual({ edge: 'vindication', seekTrack: 2, masterful: false });
            expect(getPetPreyView(make(14, [], 'precision'), ranks)).toBeUndefined();
        });
    });

    it('con Masterful Companion il beneficio base resta e il Masterful e\' la sua aggiunta (due funzioni, due blocchi)', () => {
        const c = withCompanion('precision', 19, [['masterful-companion', 18]]);
        expect(getCompanionHuntPreyBenefit(c)?.precision?.first).toBe('3d8');
        expect(getMasterfulCompanionBenefit(c)?.precision).toEqual({ second: '2d8', third: '1d8' });
    });
});
