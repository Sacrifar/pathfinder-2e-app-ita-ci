// Gruppo Investigatore / Spadaccino / Inventore: i rilevatori e gli effetti dei talenti passano da getEffectiveFeats / getActiveFeats.
//  (a) un talento in slot 'archetype' (come una Dedizione multiclasse) e' INATTIVO con Archetipo Gratuito spento: nessun effetto;
//      con variantRules.freeArchetype:true l'effetto c'e'.
//  (b) una voce con livello SOPRA il livello del PG non ha effetto (resta in character.feats: invariante builder); a livello pari si'.
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import {
    getPursueALeadBonus, hasKnownWeaknesses, hasSharedStratagem, hasStrategicAssessment, hasCertainStratagem, hasExploitBlunder,
    detectivesReadinessApplies, getStratagemStrikeModifiers,
} from './investigatorDeviseStratagem';
import {
    hasOngoingInvestigation, hasThoroughResearch, hasConnectTheDots, hasClueThemAllIn, hasJustOneMoreThing,
    hasSuspectOfOpportunity, hasOngoingStrategy, hasStrategicRepose, getInvestigationBonusWithReadiness,
} from './investigatorPursueALead';
import { getVersatileVialsCount, getAlchemicalFormulasCount } from './investigatorMethodology';
import { hasAlchemicalDiscoveries, getAthleticStrategistBonus, getInvestigatorSituationalModifiers, getInvestigatorFormulaAllowance } from './investigatorVials';
import {
    hasFlashyDodge, hasExtravagantParry, hasStunningFinisher, hasBleedingFinisher, hasDualFinisher, hasVivaciousBravado,
    hasCheatDeath, hasPanacheParagon, hasIllimitableFinisher, hasPreciseFinisher,
} from './swashbucklerPanache';
import { getSwashbucklerStrikeModifiers, hasSwashbucklerFeat } from './swashbucklerStrike';
import { setSituationToggle } from './situationalToggles';
import { getInventorActionDamage } from './inventorActionDamage';
import { getActiveWeaponModifications, getSelectableBoostTypes, getPersistentBoost, getMegatonStrikeDice } from './inventorWeapon';

const feat = (featId: string, slotType: CharacterFeat['slotType'] = 'class', level = 1): CharacterFeat =>
    ({ featId, level, source: 'class', slotType });

/** Personaggio con le voci date; freeArchetype assente = spento. */
function withFeats(feats: CharacterFeat[], opts: { level?: number; freeArchetype?: boolean } & Partial<Character> = {}): Character {
    const { level = 20, freeArchetype, ...rest } = opts;
    return {
        ...createEmptyCharacter(), level, feats, ...rest,
        ...(freeArchetype === undefined ? {} : { variantRules: { freeArchetype } }),
    } as Character;
}

// Rilevatori booleani: [nome, funzione, slug del talento]
const DETECTORS: Array<[string, (c: Character) => boolean, string]> = [
    ['hasKnownWeaknesses', hasKnownWeaknesses, 'known-weaknesses'],
    ['hasSharedStratagem', hasSharedStratagem, 'shared-stratagem'],
    ['hasStrategicAssessment', hasStrategicAssessment, 'strategic-assessment'],
    ['hasCertainStratagem', hasCertainStratagem, 'certain-stratagem'],
    ['hasExploitBlunder', hasExploitBlunder, 'exploit-blunder'],
    ['detectivesReadinessApplies', detectivesReadinessApplies, 'detective\'s-readiness'],
    ['hasOngoingInvestigation', hasOngoingInvestigation, 'ongoing-investigation'],
    ['hasThoroughResearch', hasThoroughResearch, 'thorough-research'],
    ['hasConnectTheDots', hasConnectTheDots, 'connect-the-dots'],
    ['hasClueThemAllIn', hasClueThemAllIn, 'clue-them-all-in'],
    ['hasJustOneMoreThing', hasJustOneMoreThing, 'just-one-more-thing'],
    ['hasSuspectOfOpportunity', hasSuspectOfOpportunity, 'suspect-of-opportunity'],
    ['hasOngoingStrategy', hasOngoingStrategy, 'ongoing-strategy'],
    ['hasStrategicRepose', hasStrategicRepose, 'strategic-repose'],
    ['hasAlchemicalDiscoveries', hasAlchemicalDiscoveries, 'alchemical-discoveries'],
    ['hasFlashyDodge', hasFlashyDodge, 'flashy-dodge'],
    ['hasExtravagantParry', hasExtravagantParry, 'extravagant-parry'],
    ['hasStunningFinisher', hasStunningFinisher, 'stunning-finisher'],
    ['hasBleedingFinisher', hasBleedingFinisher, 'bleeding-finisher'],
    ['hasDualFinisher', hasDualFinisher, 'dual-finisher'],
    ['hasVivaciousBravado', hasVivaciousBravado, 'vivacious-bravado'],
    ['hasCheatDeath', hasCheatDeath, 'cheat-death'],
    ['hasPanacheParagon', hasPanacheParagon, 'panache-paragon'],
    ['hasIllimitableFinisher', hasIllimitableFinisher, 'illimitable-finisher'],
    ['hasPreciseFinisher', hasPreciseFinisher, 'precise-finisher'],
    ['hasSwashbucklerFeat', (c) => hasSwashbucklerFeat(c, 'flamboyant-cruelty'), 'flamboyant-cruelty'],
];

describe('rilevatori Investigatore / Spadaccino: Archetipo Gratuito e livello', () => {
    it.each(DETECTORS)('%s: talento in slot archetype inattivo con Archetipo Gratuito spento, attivo con acceso', (_n, detect, slug) => {
        const feats = [feat(slug, 'archetype')];
        expect(detect(withFeats(feats))).toBe(false);
        expect(detect(withFeats(feats, { freeArchetype: false }))).toBe(false);
        expect(detect(withFeats(feats, { freeArchetype: true }))).toBe(true);
        expect(detect(withFeats([feat(slug, 'class')]))).toBe(true); // slot di classe: sempre attivo
    });

    it.each(DETECTORS)('%s: voce sopra il livello del PG senza effetto (resta nell\'elenco), a livello pari con effetto', (_n, detect, slug) => {
        const feats = [feat(slug, 'class', 6)];
        const low = withFeats(feats, { level: 4 });
        expect(detect(low)).toBe(false);
        expect(low.feats).toHaveLength(1); // invariante builder: non cancellata
        expect(detect(withFeats(feats, { level: 5 }))).toBe(false);
        expect(detect(withFeats(feats, { level: 6 }))).toBe(true);
    });
});

describe('Investigatore: effetti numerici', () => {
    const investigator = (feats: CharacterFeat[], opts: Parameters<typeof withFeats>[1] = {}) =>
        withFeats(feats, {
            classId: getClassIdByName('Investigator')!, investigatorMethodology: 'alchemical-sciences',
            abilityScores: { str: 10, dex: 14, con: 10, int: 18, wis: 10, cha: 10 }, level: 5, ...opts,
        });

    it('Investigator Expertise (privilegio di classe del 9°, non un talento): il bonus di Pursue a Lead passa da +1 a +2 al livello 9', () => {
        expect(getPursueALeadBonus(investigator([], { level: 1 }))).toBe(1);
        expect(getPursueALeadBonus(investigator([], { level: 8 }))).toBe(1);
        expect(getPursueALeadBonus(investigator([], { level: 9 }))).toBe(2);
        expect(getPursueALeadBonus(investigator([], { level: 20 }))).toBe(2);
        // nessun talento con questo nome: una voce salvata con lo slug non cambia nulla (la regola e' solo il livello)
        expect(getPursueALeadBonus(investigator([feat('investigator-expertise', 'class', 1)], { level: 5 }))).toBe(1);
        expect(getPursueALeadBonus(investigator([feat('investigator-expertise', 'class', 1)], { level: 9 }))).toBe(2);
    });

    it('Detective\'s Readiness: il bonus ai TS c\'e\' solo con il talento effettivo', () => {
        const readiness = (opts: Parameters<typeof withFeats>[1], slot: CharacterFeat['slotType'] = 'class', lvl = 1) =>
            investigator([feat('detective\'s-readiness', slot, lvl)], opts);
        expect(getInvestigationBonusWithReadiness(readiness({}), 'save')).toBe(1);
        expect(getInvestigationBonusWithReadiness(readiness({}, 'archetype'), 'save')).toBe(0);
        expect(getInvestigationBonusWithReadiness(readiness({ freeArchetype: true }, 'archetype'), 'save')).toBe(1);
        expect(getInvestigationBonusWithReadiness(readiness({ level: 4 }, 'class', 6), 'save')).toBe(0);
        expect(getInvestigationBonusWithReadiness(readiness({ level: 6 }, 'class', 6), 'save')).toBe(1);
    });

    it('Alchemical Discoveries: fiale e formule extra solo se attivo ed effettivo', () => {
        const disc = (slot: CharacterFeat['slotType'], lvl: number, opts: Parameters<typeof withFeats>[1] = {}) =>
            investigator([feat('alchemical-discoveries', slot, lvl)], {
                skills: [{ name: 'Crafting', proficiency: 'expert' }] as never, ...opts,
            });
        // Int +4; level 5 -> formule 2 + 4 * (1 o 2)
        expect(getVersatileVialsCount(disc('class', 1))).toBe(5);
        expect(getVersatileVialsCount(disc('archetype', 1))).toBe(4);
        expect(getVersatileVialsCount(disc('archetype', 1, { freeArchetype: true }))).toBe(5);
        expect(getVersatileVialsCount(disc('class', 7))).toBe(4);
        expect(getAlchemicalFormulasCount(disc('class', 1))).toBe(10);
        expect(getAlchemicalFormulasCount(disc('archetype', 1))).toBe(6);
        expect(getAlchemicalFormulasCount(disc('class', 7))).toBe(6);
        expect(getInvestigatorFormulaAllowance(disc('class', 1))).toBe(10);
        expect(getInvestigatorFormulaAllowance(disc('archetype', 1))).toBe(6);
        expect(getInvestigatorFormulaAllowance(disc('class', 7))).toBe(6);
    });

    it('Athletic Strategist: bonus Int al posto di Str solo con il talento effettivo', () => {
        expect(getAthleticStrategistBonus(investigator([feat('athletic-strategist', 'class')]))).toBe(4);
        expect(getAthleticStrategistBonus(investigator([feat('athletic-strategist', 'archetype')]))).toBe(0);
        expect(getAthleticStrategistBonus(investigator([feat('athletic-strategist', 'archetype')], { freeArchetype: true }))).toBe(4);
        expect(getAthleticStrategistBonus(investigator([feat('athletic-strategist', 'class', 7)]))).toBe(0);
    });

    it('modificatori situazionali: Takedown Expert e Just One More Thing (bonus 2 dal 9° livello: Investigator Expertise e\' un privilegio di classe)', () => {
        const ids = (c: Character) => getInvestigatorSituationalModifiers(c).map(m => m.id);
        expect(ids(investigator([feat('takedown-expert', 'class')]))).toEqual(['investigator:takedown-expert:nonlethal']);
        expect(ids(investigator([feat('takedown-expert', 'archetype')]))).toEqual([]);
        expect(ids(investigator([feat('takedown-expert', 'archetype')], { freeArchetype: true }))).toEqual(['investigator:takedown-expert:nonlethal']);
        expect(ids(investigator([feat('takedown-expert', 'class', 7)]))).toEqual([]);
        const jomt = (extra: CharacterFeat[], opts: Parameters<typeof withFeats>[1] = {}) =>
            getInvestigatorSituationalModifiers(investigator([feat('just-one-more-thing', 'class'), ...extra], opts)).find(m => m.id === 'investigator:just-one-more-thing')!;
        expect(jomt([]).bonus).toBe(1);
        expect(jomt([], { level: 8 }).bonus).toBe(1);
        expect(jomt([], { level: 9 }).bonus).toBe(2);
        // una voce salvata con lo slug del privilegio non cambia nulla: conta solo il livello
        expect(jomt([feat('investigator-expertise', 'class', 1)]).bonus).toBe(1);
        expect(jomt([feat('investigator-expertise', 'class', 1)], { level: 9 }).bonus).toBe(2);
        expect(getInvestigatorSituationalModifiers(investigator([feat('just-one-more-thing', 'class', 7)]))).toEqual([]);
    });

    it('Strategic Repose / Certain Stratagem / Ongoing Strategy: modificatori di Strike solo se effettivi', () => {
        const weapon = { traits: ['agile'], range: null };
        const ids = (c: Character) => getStratagemStrikeModifiers(c, weapon).map(m => m.id);
        const withFeat = (slug: string, slot: CharacterFeat['slotType'], lvl: number, opts: Parameters<typeof withFeats>[1] = {}) =>
            investigator([feat(slug, slot, lvl)], opts);
        for (const [slug, id] of [
            ['strategic-repose', 'investigator:strategic-repose'],
            ['certain-stratagem', 'investigator:certain-stratagem:damage'],
            ['ongoing-strategy', 'investigator:ongoing-strategy:damage'],
        ] as const) {
            expect(ids(withFeat(slug, 'class', 1))).toContain(id);
            expect(ids(withFeat(slug, 'archetype', 1))).not.toContain(id);
            expect(ids(withFeat(slug, 'archetype', 1, { freeArchetype: true }))).toContain(id);
            expect(ids(withFeat(slug, 'class', 7))).not.toContain(id);
        }
    });

    it('Takedown Expert: un\'arma del gruppo clava a una mano usa Int solo con il talento effettivo', () => {
        const club = { traits: [], range: null, group: 'club', hands: 1 };
        const has = (c: Character) => getStratagemStrikeModifiers(c, club).length > 0;
        expect(has(investigator([feat('takedown-expert', 'class')]))).toBe(true);
        expect(has(investigator([feat('takedown-expert', 'archetype')]))).toBe(false);
        expect(has(investigator([feat('takedown-expert', 'archetype')], { freeArchetype: true }))).toBe(true);
        expect(has(investigator([feat('takedown-expert', 'class', 7)]))).toBe(false);
    });
});

describe('Spadaccino: modificatori di Strike', () => {
    const rapier = getWeapons().find(w => w.name === 'Rapier')!;
    const swash = (feats: CharacterFeat[], opts: Parameters<typeof withFeats>[1] = {}) =>
        withFeats(feats, { classId: getClassIdByName('Swashbuckler')!, level: 6, ...opts });
    const ids = (c: Character) => getSwashbucklerStrikeModifiers(c, rapier).map(m => m.id);

    it.each(['deadly-grace', 'flamboyant-cruelty'])(
        '%s: offerto solo con il talento attivo ed effettivo', (slug) => {
            const present = (c: Character) => getSwashbucklerStrikeModifiers(c, rapier).length > 0;
            expect(present(swash([feat(slug, 'class', 2)]))).toBe(true);
            expect(present(swash([feat(slug, 'archetype', 2)]))).toBe(false);
            expect(present(swash([feat(slug, 'archetype', 2)], { freeArchetype: true }))).toBe(true);
            expect(present(swash([feat(slug, 'class', 8)]))).toBe(false);
            expect(present(swash([feat(slug, 'class', 6)]))).toBe(true);
        },
    );

    it('Bleeding Finisher: il modificatore appare solo con il talento effettivo', () => {
        const bleeding = (c: Character) => ids(setSituationToggle(c, 'self:effect:panache', true))
            .filter(id => id.startsWith('swashbuckler:bleeding-finisher')).length;
        expect(bleeding(swash([feat('bleeding-finisher', 'class', 2)]))).toBe(2);
        expect(bleeding(swash([feat('bleeding-finisher', 'archetype', 2)]))).toBe(0);
        expect(bleeding(swash([feat('bleeding-finisher', 'class', 8)]))).toBe(0);
    });
});

describe('Inventore', () => {
    const inventor = (feats: CharacterFeat[], opts: Parameters<typeof withFeats>[1] = {}) =>
        withFeats(feats, { classId: getClassIdByName('Inventor')!, level: 18, ...opts });

    it('Megaton Strike: dadi extra solo con il talento attivo ed effettivo', () => {
        expect(getMegatonStrikeDice(inventor([feat('megaton-strike', 'class', 4)]), '1d8', false)).toBe('3d8');
        expect(getMegatonStrikeDice(inventor([feat('megaton-strike', 'archetype', 4)]), '1d8', false)).toBeUndefined();
        expect(getMegatonStrikeDice(inventor([feat('megaton-strike', 'archetype', 4)], { freeArchetype: true }), '1d8', false)).toBe('3d8');
        expect(getMegatonStrikeDice(inventor([feat('megaton-strike', 'class', 20)]), '1d8', false)).toBeUndefined();
        expect(getMegatonStrikeDice(inventor([feat('megaton-strike', 'class', 18)]), '1d8', false)).toBe('3d8');
    });

    it('Boost Modulation e Persistent Boost: solo se attivi ed effettivi', () => {
        const choices = { offensiveBoost: 'fire', boostModulation: ['cold', 'acid'] };
        const boost = (slug: string, slot: CharacterFeat['slotType'], lvl: number, opts: Parameters<typeof withFeats>[1] = {}) =>
            inventor([feat(slug, slot, lvl)], { inventorWeaponChoices: choices, ...opts });
        expect(getSelectableBoostTypes(boost('boost-modulation', 'class', 12))).toEqual(['fire', 'cold', 'acid']);
        expect(getSelectableBoostTypes(boost('boost-modulation', 'archetype', 12))).toEqual(['fire']);
        expect(getSelectableBoostTypes(boost('boost-modulation', 'archetype', 12, { freeArchetype: true }))).toEqual(['fire', 'cold', 'acid']);
        expect(getSelectableBoostTypes(boost('boost-modulation', 'class', 19))).toEqual(['fire']);
        expect(getPersistentBoost(boost('persistent-boost', 'class', 16))).toEqual({ dice: '1d8', damageType: 'fire' });
        expect(getPersistentBoost(boost('persistent-boost', 'archetype', 16))).toBeUndefined();
        expect(getPersistentBoost(boost('persistent-boost', 'archetype', 16, { freeArchetype: true }))).toEqual({ dice: '1d8', damageType: 'fire' });
        expect(getPersistentBoost(boost('persistent-boost', 'class', 19))).toBeUndefined();
    });

    it('Manifold Modifications: la modifica di livello 8 e\' attiva solo con il talento effettivo', () => {
        const mods = [{ name: 'Overdrive Mod', level: 8 }, { name: 'Initial Mod', level: 1 }];
        const manifold = (slot: CharacterFeat['slotType'], lvl: number, opts: Parameters<typeof withFeats>[1] = {}) =>
            inventor([feat('manifold-modifications', slot, lvl)], { inventorModifications: mods as never, ...opts });
        expect(getActiveWeaponModifications(manifold('class', 8))).toEqual(['Overdrive Mod', 'Initial Mod']);
        expect(getActiveWeaponModifications(manifold('archetype', 8))).toEqual(['Initial Mod']);
        expect(getActiveWeaponModifications(manifold('archetype', 8, { freeArchetype: true }))).toEqual(['Overdrive Mod', 'Initial Mod']);
        expect(getActiveWeaponModifications(manifold('class', 19))).toEqual(['Initial Mod']);
    });

    it('azioni con danno (Megavolt): elencate solo se il talento e\' attivo (il livello lo controlla la funzione stessa)', () => {
        const megavolt = getFeats().find(f => f.name === 'Megavolt')!;
        const id = megavolt.rawId || megavolt.id;
        const names = (c: Character) => getInventorActionDamage(c).map(a => a.feat);
        expect(names(inventor([feat(id, 'class', 2)]))).toEqual(['Megavolt']);
        expect(names(inventor([feat(id, 'archetype', 2)]))).toEqual([]);
        expect(names(inventor([feat(id, 'archetype', 2)], { freeArchetype: true }))).toEqual(['Megavolt']);
        expect(names(inventor([feat(id, 'class', 19)]))).toEqual([]);
    });
});
