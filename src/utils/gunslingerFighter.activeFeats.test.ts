import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes, getFeats } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { computeGeneralFeatStats } from './generalFeatEffects';
import { hasSwordAndPistol, hasDeadeye } from './gunslingerWay';
import { hasUltimateFlexibility, canAddTemporaryFeat, getEligibleFlexibilityFeats, syncTemporaryFeats, COMBAT_FLEXIBILITY_SOURCE } from './fighterCombatFlexibility';
import { getFighterStanceFeats, hasFighterStance, getAvailableStances } from './fighterStanceSystem';
import { getFighterStrikeModifiers } from './fighterStrikeModifiers';
import { applyWarriorOfLegend } from './fighterWarriorOfLegend';
import { hasAdvancedWeaponTraining, getAdvancedWeaponTrainingGroup, getAdvancedWeaponGroups } from './fighterWeaponSpecialization';

const fighterId = classes.find(c => c.name === 'Fighter')!.id;

/** Un talento preso a mano in uno slot dato (come una Dedizione multiclasse in slot 'archetype'). */
const entry = (featId: string, level: number, slotType: CharacterFeat['slotType'], extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId, level, source: 'class', slotType, choices: [], ...extra });

const build = (level: number, feats: CharacterFeat[], freeArchetype = false, extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(),
    classId: fighterId,
    level,
    feats,
    variantRules: freeArchetype ? { freeArchetype: true } : undefined,
    ...extra,
} as Character);

describe('Pistolero (gunslingerWay): talenti inattivi o non ancora presi', () => {
    it('Sword and Pistol in slot archetype: falso con Archetipo Gratuito spento, vero con acceso', () => {
        const feats = [entry('sword-and-pistol', 1, 'archetype')];
        expect(hasSwordAndPistol(build(1, feats, false))).toBe(false);
        expect(hasSwordAndPistol(build(1, feats, true))).toBe(true);
    });

    it('Deadeye (livello 12) preso a livello 12: nessun effetto a livello 8, effetto a livello 12; la voce resta in feats', () => {
        const feats = [entry('deadeye', 12, 'class')];
        const low = build(8, feats);
        expect(hasDeadeye(low)).toBe(false);
        expect(low.feats).toHaveLength(1);
        expect(hasDeadeye(build(12, feats))).toBe(true);
    });
});

describe('Guerriero: Combat Flexibility e Ultimate Flexibility', () => {
    it('Ultimate Flexibility in slot archetype: inattivo senza Archetipo Gratuito, attivo con', () => {
        const feats = [entry('ultimate-flexibility', 20, 'archetype')];
        expect(hasUltimateFlexibility(build(20, feats, false))).toBe(false);
        expect(hasUltimateFlexibility(build(20, feats, true))).toBe(true);
    });

    it('Ultimate Flexibility preso a livello 20: nessun effetto a livello 19 (controllo di livello gia\' presente)', () => {
        const feats = [entry('ultimate-flexibility', 20, 'class')];
        expect(hasUltimateFlexibility(build(19, feats))).toBe(false);
        expect(hasUltimateFlexibility(build(20, feats))).toBe(true);
    });

    it('un talento posseduto solo in slot archetype inattivo non blocca la scelta come talento temporaneo', () => {
        const feats = [entry('power-attack', 1, 'archetype')];
        expect(canAddTemporaryFeat(build(9, feats, false), 'power-attack', 0)).toBe(true);
        expect(canAddTemporaryFeat(build(9, feats, true), 'power-attack', 0)).toBe(false);
    });

    // Exacting Strike: vero talento da guerriero di livello 1 (Power Attack non e' un talento di classe)
    const exactingStrike = [entry('exacting-strike', 1, 'archetype')];
    const withSlot = (featId: string): Partial<Character> => ({
        fighterFlexibility: { temporaryFeats: [{ featId, level: 1, sourceDate: '2026-01-01T00:00:00.000Z' }], lastUpdateDate: '2026-01-01T00:00:00.000Z' },
    } as Partial<Character>);
    const mirrored = (c: Character) => syncTemporaryFeats(c).feats.filter(f => f.grantedBy === COMBAT_FLEXIBILITY_SOURCE).map(f => f.featId);

    it('elenco dei talenti scegliibili: un talento posseduto solo in slot archetype inattivo e\' scegliibile, con Archetipo Gratuito acceso no', () => {
        const isExactingStrike = (f: { id: string }) => f.id === 'exacting-strike';
        expect(getEligibleFlexibilityFeats(build(9, exactingStrike, false), 0).some(isExactingStrike)).toBe(true);
        expect(getEligibleFlexibilityFeats(build(9, exactingStrike, true), 0).some(isExactingStrike)).toBe(false);
    });

    it('specchio dei talenti temporanei: lo stesso talento in slot archetype inattivo viene specchiato, con Archetipo Gratuito acceso no (niente doppione)', () => {
        expect(mirrored(build(9, exactingStrike, false, withSlot('exacting-strike')))).toEqual(['exacting-strike']);
        expect(mirrored(build(9, exactingStrike, true, withSlot('exacting-strike')))).toEqual([]);
    });

    describe('talento permanente preso a un livello superiore a quello del PG (possesso = voci effettive)', () => {
        // Exacting Strike e' temporaneo da Combat Flexibility (L9) e preso anche in modo permanente, ma a livello 10
        const lateOwned = [entry('exacting-strike', 10, 'class')];
        const isExactingStrike = (f: { id: string }) => f.id === 'exacting-strike';

        it('PG L9: il permanente (L10) non ha effetto, il temporaneo viene specchiato; PG L10: niente doppione', () => {
            expect(mirrored(build(9, lateOwned, false, withSlot('exacting-strike')))).toEqual(['exacting-strike']);
            expect(mirrored(build(10, lateOwned, false, withSlot('exacting-strike')))).toEqual([]);
        });

        it('canAddTemporaryFeat ed elenco dei scegliibili: scegliibile a L9, non piu\' a L10', () => {
            expect(canAddTemporaryFeat(build(9, lateOwned, false), 'exacting-strike', 0)).toBe(true);
            expect(canAddTemporaryFeat(build(10, lateOwned, false), 'exacting-strike', 0)).toBe(false);
            expect(getEligibleFlexibilityFeats(build(9, lateOwned, false), 0).some(isExactingStrike)).toBe(true);
            expect(getEligibleFlexibilityFeats(build(10, lateOwned, false), 0).some(isExactingStrike)).toBe(false);
        });

        it('slug e id Foundry: temporaneo salvato con il rawId e permanente con lo slug (e viceversa) → niente doppione, non scegliibile', () => {
            const rawId = getFeats().find(f => f.id === 'exacting-strike')!.rawId!;
            const permanentSlug = [entry('exacting-strike', 1, 'class')];
            const permanentRaw = [entry(rawId, 1, 'class')];
            expect(mirrored(build(9, permanentSlug, false, withSlot(rawId)))).toEqual([]);
            expect(mirrored(build(9, permanentRaw, false, withSlot('exacting-strike')))).toEqual([]);
            // Senza il permanente il temporaneo salvato con il rawId viene specchiato
            expect(mirrored(build(9, [], false, withSlot(rawId)))).toEqual([rawId]);
            // canAddTemporaryFeat: permanente con slug, richiesta con rawId (e viceversa); temporaneo gia' scelto con l'altra forma
            expect(canAddTemporaryFeat(build(9, permanentSlug, false), rawId, 0)).toBe(false);
            expect(canAddTemporaryFeat(build(9, permanentRaw, false), 'exacting-strike', 0)).toBe(false);
            expect(canAddTemporaryFeat(build(9, [], false, withSlot(rawId)), 'exacting-strike', 0)).toBe(false);
            expect(canAddTemporaryFeat(build(9, [], false, withSlot('exacting-strike')), rawId, 0)).toBe(false);
            expect(canAddTemporaryFeat(build(9, [], false), rawId, 0)).toBe(true);
        });

        it('la voce permanente resta in feats a L9 (nessuna cancellazione)', () => {
            const synced = syncTemporaryFeats(build(9, lateOwned, false, withSlot('exacting-strike')));
            expect(synced.feats.filter(f => !f.grantedBy)).toHaveLength(1);
        });
    });

    it('la voce inattiva resta in feats dopo lo specchio (nessuna cancellazione)', () => {
        const synced = syncTemporaryFeats(build(9, exactingStrike, false, withSlot('exacting-strike')));
        expect(synced.feats.filter(f => !f.grantedBy).map(f => f.slotType)).toEqual(['archetype']);
    });
});

describe('Guerriero: posizioni (fighterStanceSystem)', () => {
    it('Disarming Stance in slot archetype: non e\' una posizione disponibile con Archetipo Gratuito spento', () => {
        const feats = [entry('disarming-stance', 2, 'archetype')];
        const off = build(4, feats, false);
        const on = build(4, feats, true);
        expect(hasFighterStance(off, 'disarming-stance')).toBe(false);
        expect(getFighterStanceFeats(off)).toEqual([]);
        expect(getAvailableStances(off)).toEqual([]);
        expect(hasFighterStance(on, 'disarming-stance')).toBe(true);
        expect(getFighterStanceFeats(on)).toEqual(['disarming-stance']);
    });

    it('Disarming Stance preso a livello 6: nessun effetto a livello 4, effetto a livello 6; la voce resta', () => {
        const feats = [entry('disarming-stance', 6, 'class')];
        const low = build(4, feats);
        expect(hasFighterStance(low, 'disarming-stance')).toBe(false);
        expect(low.feats).toHaveLength(1);
        expect(hasFighterStance(build(6, feats), 'disarming-stance')).toBe(true);
    });
});

describe('Guerriero: modificatori del Colpo (fighterStrikeModifiers)', () => {
    const weapon: Parameters<typeof getFighterStrikeModifiers>[1] = { damage: '1d8', traits: [], range: null };
    const ids = (c: Character) => getFighterStrikeModifiers(c, weapon).map(m => m.id);

    it('Advantageous Assault in slot archetype: nessun modificatore senza Archetipo Gratuito, presente con', () => {
        const feats = [entry('advantageous-assault', 2, 'archetype')];
        expect(ids(build(4, feats, false)).some(i => i.startsWith('fighter:advantageous-assault'))).toBe(false);
        expect(ids(build(4, feats, true)).some(i => i.startsWith('fighter:advantageous-assault'))).toBe(true);
    });

    it('Advantageous Assault preso a livello 6: nessun modificatore a livello 4, presente a livello 6', () => {
        const feats = [entry('advantageous-assault', 6, 'class')];
        expect(ids(build(4, feats)).some(i => i.startsWith('fighter:advantageous-assault'))).toBe(false);
        expect(ids(build(6, feats)).some(i => i.startsWith('fighter:advantageous-assault'))).toBe(true);
    });
});

describe('Guerriero Leggendario: Diehard concesso', () => {
    const wol = (feats: CharacterFeat[], freeArchetype: boolean) => applyWarriorOfLegend(build(2, feats, freeArchetype, { fighterWarriorOfLegend: 'slashing' } as Partial<Character>));

    it('un Diehard solo in slot archetype inattivo non impedisce la concessione del Diehard bonus', () => {
        const feats = [entry('diehard', 1, 'archetype')];
        const off = wol(feats, false);
        expect(off.feats?.filter(f => f.featId === 'diehard')).toHaveLength(2);
        expect(off.feats?.some(f => f.featId === 'diehard' && f.grantedBy)).toBe(true);
        // Con Archetipo Gratuito il Diehard preso a mano e' attivo: niente doppione concesso
        const on = wol(feats, true);
        expect(on.feats?.filter(f => f.featId === 'diehard')).toHaveLength(1);
        expect(on.feats?.some(f => f.featId === 'diehard' && f.grantedBy)).toBe(false);
    });

    it('riaccendendo Archetipo Gratuito il Diehard concesso sparisce (niente due Diehard); rispegnendo torna; quello a mano resta sempre', () => {
        const feats = [entry('diehard', 1, 'archetype')];
        const manual = (c: Character) => c.feats.filter(f => f.featId === 'diehard' && !f.grantedBy);
        const granted = (c: Character) => c.feats.filter(f => f.featId === 'diehard' && f.grantedBy);
        const off = wol(feats, false);
        expect(granted(off)).toHaveLength(1);
        // Dalla scheda che ha gia' la concessione: la variante si accende, il Diehard a mano diventa attivo
        const turnedOn = applyWarriorOfLegend({ ...off, variantRules: { freeArchetype: true } } as Character);
        expect(granted(turnedOn)).toHaveLength(0);
        expect(manual(turnedOn)).toHaveLength(1);
        expect(turnedOn.feats.filter(f => f.featId === 'diehard')).toHaveLength(1);
        // E si rispegne: la concessione torna, la voce a mano non e' stata cancellata
        const turnedOff = applyWarriorOfLegend({ ...turnedOn, variantRules: { freeArchetype: false } } as Character);
        expect(granted(turnedOff)).toHaveLength(1);
        expect(manual(turnedOff)).toHaveLength(1);
        // Idempotente: un secondo passaggio non cambia i talenti (l'oggetto e' nuovo per via della debolezza ricalcolata)
        expect(applyWarriorOfLegend(turnedOff).feats).toEqual(turnedOff.feats);
        expect(applyWarriorOfLegend(turnedOn).feats).toEqual(turnedOn.feats);
    });

    describe('Diehard a mano sopra il livello del PG e id Foundry', () => {
        const diehardRawId = getFeats().find(f => f.id === 'diehard')!.rawId!;
        const granted = (c: Character) => c.feats.filter(f => f.featId === 'diehard' && f.grantedBy);

        it('regole: il limite di morte (dying max) letto dalle regole filtra per livello della voce: Diehard a L3, PG L2 → 4; PG L3 → 5', () => {
            // Nessun Warrior of Legend, quindi nessuna concessione: conta solo la voce a mano
            const manual = [entry('diehard', 3, 'general', { source: 'general' })];
            expect(computeGeneralFeatStats(build(2, manual, true)).dyingMax).toBe(4);
            expect(computeGeneralFeatStats(build(3, manual, true)).dyingMax).toBe(5);
        });

        it('Diehard a mano a L3, PG sceso a L2: la concessione c\'e\' (morente max 5 dal ricalcolo); a L3 sparisce e il limite resta 5 dalla voce a mano', () => {
            const manual = [entry('diehard', 3, 'general', { source: 'general' })];
            // Due ricalcoli di fila: nel PRIMO passaggio il limite di morte (applyGeneralFeatEffects, prima di applyWarriorOfLegend nel ricalcolo)
            // non vede ancora la voce concessa appena aggiunta (o ancora quella appena tolta); si assesta al ricalcolo seguente.
            const settle = (c: Character) => recalculateCharacter(recalculateCharacter(c));
            const l2 = settle(build(2, manual, true, { fighterWarriorOfLegend: 'slashing' } as Partial<Character>));
            expect(granted(l2)).toHaveLength(1);
            expect(l2.generalStats?.dyingMax).toBe(5);
            expect(l2.feats.filter(f => f.featId === 'diehard' && !f.grantedBy)).toHaveLength(1); // la voce a mano non si cancella
            const l3 = settle({ ...l2, level: 3 } as Character);
            expect(granted(l3)).toHaveLength(0);
            expect(l3.generalStats?.dyingMax).toBe(5);
            const back = settle({ ...l3, level: 2 } as Character);
            expect(granted(back)).toHaveLength(1);
            expect(back.generalStats?.dyingMax).toBe(5);
        });

        it('Diehard a mano salvato con l\'id Foundry (attivo): nessuna concessione; salvato con l\'id e inattivo: concessione', () => {
            const manual = [entry(diehardRawId, 1, 'general', { source: 'general' })];
            expect(granted(wol(manual, false))).toHaveLength(0);
            const inArchetype = [entry(diehardRawId, 1, 'archetype')];
            expect(granted(wol(inArchetype, false))).toHaveLength(1);
            expect(granted(wol(inArchetype, true))).toHaveLength(0);
        });
    });

    it('senza Warrior of Legend la concessione sparisce comunque (comportamento invariato)', () => {
        const off = wol([entry('diehard', 1, 'archetype')], false);
        const notWol = applyWarriorOfLegend({ ...off, fighterWarriorOfLegend: undefined } as Character);
        expect(notWol.feats.some(f => f.grantedBy)).toBe(false);
    });
});

describe('Guerriero: Advanced Weapon Training (fighterWeaponSpecialization)', () => {
    it('in slot archetype: inattivo senza Archetipo Gratuito (rilevatore, gruppo scelto, gruppi), attivo con', () => {
        const feats = [entry('advanced-weapon-training', 6, 'archetype', { choices: ['sword'] })];
        const off = build(8, feats, false);
        const on = build(8, feats, true);
        expect(hasAdvancedWeaponTraining(off)).toBe(false);
        expect(getAdvancedWeaponTrainingGroup(off)).toBeNull();
        expect(getAdvancedWeaponGroups(off)).toEqual([]);
        expect(hasAdvancedWeaponTraining(on)).toBe(true);
        expect(getAdvancedWeaponTrainingGroup(on)).toBe('sword');
        expect(getAdvancedWeaponGroups(on)).toEqual(['sword']);
    });

    it('preso a livello 8: nessun effetto a livello 6, effetto a livello 8; la voce resta', () => {
        const feats = [entry('advanced-weapon-training', 8, 'class', { choices: ['sword'] })];
        const low = build(6, feats);
        expect(hasAdvancedWeaponTraining(low)).toBe(false);
        expect(getAdvancedWeaponGroups(low)).toEqual([]);
        expect(low.feats).toHaveLength(1);
        expect(hasAdvancedWeaponTraining(build(8, feats))).toBe(true);
    });
});
