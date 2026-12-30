// Lotto 4c, gruppo evocatori: i rilevatori di Psichico, Evocatore, Cinetista, Negromante, Runesmith, Geomante, compagni e famigli
// non vedono i talenti INATTIVI (slot 'archetype' con Archetipo Gratuito spento) ne' quelli presi a un livello sopra quello del PG.
// Le voci restano in character.feats (invariante builder: mai cancellare).
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes, getFeats } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getClassFeatureByName } from '../data/classFeatures';
import { FEAT_GRAVE_SPELLS, GRIM_FASCINATIONS, NECROMANCER_FEAT_IDS } from '../data/necromancerData';
import { parseFeatChoices } from './featChoiceParsing';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';
import { hasPsychicFeat } from './psychicAmps';
import { getParallelBreakthroughCantrip, getParallelBreakthroughOptions } from './psychicConsciousMind';
import { getEvolutionFeatCount } from './summonerEidolon';
import { getEidolonDualStudiesSkill } from './summonerSpells';
import { hasEvolutionFeat } from './eidolonFeats';
import { getBlastFeatAccess, hasKineticistBlastFeat, hasSafeElementsFeat } from './kineticistBlast';
import { getImpulseElements, getKineticistDedicationElements } from './kineticistDedicationElements';
import { getKineticistReminders } from './kineticistReminders';
import { getGraveSpells, getWidespreadFascinations, hasNecromancerFeat } from './necromancerThralls';
import { hasEnhancedGlyphFamiliar, hasGlyphFamiliar } from './runesmithFamiliar';
import { getRunesmithInvocationInfo } from './runesmithInvocations';
import { hasRuneWard } from './runeWard';
import { getTerrainAttunement } from './geomancerAttunement';
import { getMindWeapon, getMindWeaponDamageType } from './mindSmithWeapon';
import { hasMegafaunaCompanionSource, hasTrainedAnimalSource } from './companionStage';
import { getCompanionAdvancement } from './animalCompanion';
import { hasLeshyFamiliar, hasLeshyFamiliarSecrets } from './leshyFamiliar';

const feat = (featId: string, slotType: CharacterFeat['slotType'], level = 1, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId, level, source: 'class', slotType, ...extra });
const rawOf = (name: string): string => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`talento non trovato: ${name}`);
    return f.rawId || f.id;
};
/** Personaggio con i talenti dati; `freeArchetype` assente/falso = spento. */
const mk = (feats: CharacterFeat[], opts: { level?: number; freeArchetype?: boolean; over?: Partial<Character> } = {}): Character => ({
    ...createEmptyCharacter(),
    level: opts.level ?? 20,
    variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: !!opts.freeArchetype },
    feats,
    ...opts.over,
} as Character);

/**
 * Prova a due facce per ogni lettore: (a) talento in slot 'archetype' = inattivo con Archetipo Gratuito spento, attivo con acceso;
 * (b) talento a livello 6 con PG a livello 4 = nessun effetto, a livello 6 = effetto, e la voce resta in feats.
 */
function checkBothFaces(name: string, make: (slot: CharacterFeat['slotType'], featLevel: number, opts: { level?: number; freeArchetype?: boolean }) => Character, read: (c: Character) => unknown, expectedOn: unknown, expectedOff: unknown) {
    describe(name, () => {
        it('slot archetype, Archetipo Gratuito spento: nessun effetto; acceso: effetto', () => {
            expect(read(make('archetype', 1, { freeArchetype: false }))).toEqual(expectedOff);
            expect(read(make('archetype', 1, { freeArchetype: true }))).toEqual(expectedOn);
            expect(read(make('class', 1, { freeArchetype: false }))).toEqual(expectedOn);
        });
        it('talento sopra il livello del PG: nessun effetto ma la voce resta; a livello pari: effetto', () => {
            const high = make('class', 6, { level: 4 });
            expect(read(high)).toEqual(expectedOff);
            expect(high.feats).toHaveLength(make('class', 6, { level: 6 }).feats.length);
            expect(read(make('class', 6, { level: 6 }))).toEqual(expectedOn);
        });
    });
}

describe('Psichico', () => {
    checkBothFaces('hasPsychicFeat (Conservation of Energy)',
        (slot, lv, o) => mk([feat('conservation-of-energy', slot, lv)], o),
        c => hasPsychicFeat(c, 'conservation-of-energy'), true, false);

    describe('Parallel Breakthrough', () => {
        const withMind = (slot: CharacterFeat['slotType'], lv: number, o: { level?: number; freeArchetype?: boolean }) => {
            const base = mk([feat('parallel-breakthrough', slot, lv)], { ...o, over: { psychicConsciousMind: 'the-distant-grasp' } });
            return { ...base, psychicParallelBreakthrough: getParallelBreakthroughOptions(base)[0] } as Character;
        };
        const cantrip = withMind('class', 1, {}).psychicParallelBreakthrough!;
        checkBothFaces('getParallelBreakthroughCantrip', withMind, c => getParallelBreakthroughCantrip(c), cantrip, null);
    });
});

describe('Evocatore', () => {
    const evolution = getFeats().find(f => f.id.includes('evolution'));
    it('esiste un talento reale con «evolution» nello slug (per il contatore)', () => {
        expect(evolution).toBeDefined();
    });
    it('getEvolutionFeatCount: conta solo i talenti attivi (slot archetype con Archetipo Gratuito spento: 0, acceso: 1)', () => {
        const id = evolution!.id;
        expect(getEvolutionFeatCount(mk([feat(id, 'archetype')]))).toBe(0);
        expect(getEvolutionFeatCount(mk([feat(id, 'archetype')], { freeArchetype: true }))).toBe(1);
        expect(getEvolutionFeatCount(mk([feat(id, 'class')]))).toBe(1);
        expect(mk([feat(id, 'archetype')]).feats).toHaveLength(1);
    });

    checkBothFaces('hasEvolutionFeat (Link Focus)',
        (slot, lv, o) => mk([feat('link-focus', slot, lv)], o),
        c => hasEvolutionFeat(c, 'link-focus'), true, false);

    describe('Dual Studies', () => {
        const dual = getFeats().find(f => f.id === 'dual-studies')!;
        const lead = parseFeatChoices(dual).length;
        const choices = [...Array(lead).fill('Athletics'), 'Arcana', 'Stealth'];
        checkBothFaces('getEidolonDualStudiesSkill',
            (slot, lv, o) => mk([feat('dual-studies', slot, lv, { choices })], o),
            c => getEidolonDualStudiesSkill(c)?.skill, 'Stealth', undefined);
    });
});

describe('Cinetista', () => {
    checkBothFaces('hasSafeElementsFeat',
        (slot, lv, o) => mk([feat('safe-elements', slot, lv)], o),
        c => hasSafeElementsFeat(c), true, false);
    checkBothFaces('hasKineticistBlastFeat / getBlastFeatAccess (Weapon Infusion)',
        (slot, lv, o) => mk([feat('weapon-infusion', slot, lv)], o),
        c => [hasKineticistBlastFeat(c, 'weaponInfusion'), getBlastFeatAccess(c).weaponInfusion], [true, true], [false, false]);

    describe('Kineticist Dedication', () => {
        const fireGate = getClassFeatureByName('Fire Gate')!.id;
        const bardId = classes.find(c => c.name === 'Bard')!.id;
        checkBothFaces('getKineticistDedicationElements / getImpulseElements',
            (slot, lv, o) => mk([feat('kineticist-dedication', slot, lv, { choices: [fireGate] })], { ...o, over: { classId: bardId } }),
            c => [getKineticistDedicationElements(c), getImpulseElements(c)], [['fire'], ['fire']], [[], []]);
    });

    checkBothFaces('getKineticistReminders (Kinetic Activation)',
        (slot, lv, o) => mk([feat(rawOf('Kinetic Activation'), slot, lv)], { ...o, over: { classId: classes.find(c => c.name === 'Kineticist')!.id } }),
        c => getKineticistReminders(c).map(r => r.id), ['kineticActivation'], []);
});

describe('Negromante', () => {
    const deathlyScream = 'lCUHxfZsMo0z6Qn7';
    checkBothFaces('hasNecromancerFeat',
        (slot, lv, o) => mk([feat(deathlyScream, slot, lv)], o),
        c => hasNecromancerFeat(c, deathlyScream), true, false);
    checkBothFaces('getGraveSpells (Deathly Scream)',
        (slot, lv, o) => mk([feat(deathlyScream, slot, lv)], o),
        c => getGraveSpells(c).focus.includes(FEAT_GRAVE_SPELLS[deathlyScream].spellId), true, false);
    checkBothFaces('getWidespreadFascinations',
        (slot, lv, o) => mk([feat(NECROMANCER_FEAT_IDS.WIDESPREAD_FASCINATION, slot, lv, { choices: [GRIM_FASCINATIONS[0].key] })], o),
        c => getWidespreadFascinations(c), [GRIM_FASCINATIONS[0].key], []);
});

describe('Runesmith', () => {
    checkBothFaces('hasGlyphFamiliar',
        (slot, lv, o) => mk([feat('glyph-familiar', slot, lv)], o),
        c => [hasGlyphFamiliar(c), hasEnhancedGlyphFamiliar(c)], [true, false], [false, false]);
    checkBothFaces('getRunesmithInvocationInfo (Chain of Words)',
        (slot, lv, o) => mk([feat('chain-of-words', slot, lv)], { ...o, over: { classId: getClassIdByName('Runesmith') } }),
        c => getRunesmithInvocationInfo(c).map(i => i.id), ['chain-of-words'], []);
    checkBothFaces('hasRuneWard',
        (slot, lv, o) => mk([feat('rune-ward', slot, lv)], o),
        c => hasRuneWard(c), true, false);
});

describe('Geomante', () => {
    // La scelta del terreno si salva con il selettore giornaliero; poi si spegne Archetipo Gratuito (nessun ricalcolo: lettore puro).
    const dedicationId = rawOf('Geomancer Dedication');
    const withTerrain = (slot: CharacterFeat['slotType'], lv: number, o: { level?: number; freeArchetype?: boolean }): Character => {
        const on = mk([feat(dedicationId, slot, lv)], { ...o, freeArchetype: true, over: { classId: classes.find(c => c.name === 'Fighter')!.id } });
        const p = listFeatDailyPicks(on).find(x => x.featName === 'Geomancer Dedication');
        const picked = p ? setFeatDailyPick(on, p.featId, p.flag, 'mountain') : on;
        return { ...picked, variantRules: { ...picked.variantRules, freeArchetype: !!o.freeArchetype } } as Character;
    };
    it('prerequisito della prova: con la Dedizione a livello pari la scelta del terreno si legge', () => {
        expect(getTerrainAttunement(withTerrain('class', 2, { level: 6, freeArchetype: true }))).toMatchObject({ terrain: 'mountain', source: 'dedication' });
    });
    checkBothFaces('getTerrainAttunement',
        (slot, lv, o) => withTerrain(slot, lv === 1 ? 2 : lv, o),
        c => getTerrainAttunement(c)?.terrain, 'mountain', undefined);
});

describe('Mind Smith', () => {
    const dedicationId = rawOf('Mind Smith Dedication');
    checkBothFaces('getMindWeapon / getMindWeaponDamageType',
        (slot, lv, o) => mk([feat(dedicationId, slot, lv, { choices: ['d8', 'slashing'] })], o),
        c => [getMindWeapon(c)?.damage, getMindWeaponDamageType(c)], ['1d8', 'slashing'], [undefined, undefined]);
});

describe('Compagni e famigli', () => {
    checkBothFaces('hasMegafaunaCompanionSource (Mammoth Lord Dedication)',
        (slot, lv, o) => mk([feat('mammoth-lord-dedication', slot, lv)], o),
        c => hasMegafaunaCompanionSource(c), true, false);
    checkBothFaces('hasTrainedAnimalSource (Animal Trainer Dedication)',
        (slot, lv, o) => mk([feat('animal-trainer-dedication', slot, lv)], o),
        c => hasTrainedAnimalSource(c), true, false);
    checkBothFaces('getCompanionAdvancement (Mature Animal Companion, Ranger)',
        (slot, lv, o) => mk([feat('tpkJXDpSuGznfzGJ', slot, lv)], o),
        c => getCompanionAdvancement(c, 'ranger').stage, 'mature', 'young');
    checkBothFaces('hasLeshyFamiliar / hasLeshyFamiliarSecrets (Druid)',
        (slot, lv, o) => mk([feat('leshy-familiar', slot, lv), feat('leshy-familiar-secrets', slot, lv)], { ...o, over: { classId: getClassIdByName('Druid') } }),
        c => [hasLeshyFamiliar(c), hasLeshyFamiliarSecrets(c)], [true, true], [false, false]);
});
