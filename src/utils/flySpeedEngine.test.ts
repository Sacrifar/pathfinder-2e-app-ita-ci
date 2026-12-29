import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getHeritages } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classSpecializations';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';
import { getSpecializationsForClass, getKineticistElementFromGateId } from '../data/classSpecializations';
import { getClassFeatureByName } from '../data/classFeatures';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { hasConstantLevitation } from './psychicSimpleFeats';

// Lotto 4 (motore) di docs/report/analisi-volo-talenti.md: atomi kinetic-gate:<elemento>, Constant Levitation con _id,
// bonus di stato non contato due volte sul volo derivato dalla terra.
const kineticist = classes.find(c => c.name === 'Kineticist')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const gateId = (el: string): string => getSpecializationsForClass(kineticist.id)[0].options.find(g => getKineticistElementFromGateId(g.id) === el)!.id;
const build = (gates: string[], feats: CharacterFeat[], level: number, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: kineticist.id, level, feats, ancestryId: human,
        classSpecializationId: gates.length === 1 ? gateId(gates[0]) : gates.map(gateId),
        ...(gates.length > 1 ? { kineticistGateMode: 'dual' } : {}),
        ...extra,
    } as Partial<Character> as Character);
const apotheosis = (gates: string[]) => build(gates, [feat('Elemental Apotheosis', 18)], 18);
const sp = (c: Character) => c.speed as unknown as Record<string, number>;

describe('kinetic-gate:<elemento> non scelto = fail (niente velocita condizionali)', () => {
    it('Air Gate + Elemental Apotheosis: fly 80 e nessuna velocita da confermare', () => {
        const c = apotheosis(['air']);
        expect(c.conditionalSpeeds).toBeUndefined();
        expect(sp(c).fly).toBe(80);
    });
    it('Metal Gate: land 40 e fly 20, senza condizionali', () => {
        const c = apotheosis(['metal']);
        expect(sp(c)).toMatchObject({ land: 40, fly: 20 });
        expect(c.conditionalSpeeds).toBeUndefined();
    });
    it('Earth Gate: niente volo, burrow 20', () => {
        const c = apotheosis(['earth']);
        expect(sp(c).burrow).toBe(20);
        expect(sp(c)).not.toHaveProperty('fly');
        expect(c.conditionalSpeeds).toBeUndefined();
    });
    it('gate doppia aria + metallo: fly 80', () => {
        const c = apotheosis(['air', 'metal']);
        expect(sp(c).fly).toBe(80);
        expect(c.conditionalSpeeds).toBeUndefined();
    });
});

describe('kinetic-gate:<elemento> da Kineticist Dedication', () => {
    const dedication = getFeats().find(f => f.id === 'kineticist-dedication')!;
    const bard = classes.find(c => c.name === 'Bard')!.id;
    const withDedication = (gateName: string, level = 5): Character => ({
        ...createEmptyCharacter(), classId: bard, level,
        feats: [{ featId: dedication.rawId || dedication.id, level: 2, source: 'class', slotType: 'class', choices: [getClassFeatureByName(gateName)!.id] }],
    } as Character);
    it('con la sola dedica (fuoco): kinetic-gate:fire vero, kinetic-gate:air falso', () => {
        const facts = buildSheetFacts(withDedication('Fire Gate'));
        expect(evaluateSheetPredicate('kinetic-gate:fire', facts)).toBe('pass');
        expect(evaluateSheetPredicate('kinetic-gate:air', facts)).toBe('fail');
    });
    it('la dedica sopra il livello non conta (invariante builder)', () => {
        expect(evaluateSheetPredicate('kinetic-gate:fire', buildSheetFacts(withDedication('Fire Gate', 1)))).toBe('fail');
    });
});

describe('Velocita derivata dalla terra: formula sulla terra FINALE + modificatori una volta sola', () => {
    const nymph = ancestries.find(a => a.name === 'Nymph')!.id;
    const oceanid = getHeritages().find(h => h.name === 'Oceanid Nymph')!.id;
    const oracle = (value: number): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Oracle'), classSpecializationId: 'mystery_tempest', level: 5,
        ancestryId: nymph, heritageId: oceanid, feats: [{ featId: 'swift-waters', level: 5, source: 'ancestry' }],
        oracleCurse: { curseboundValue: value, maxCurseboundValue: 4 },
    } as Character);
    it('Oracolo Ninfa Oceanide: nuoto max(25, terra), maledizione a cursebound 4 (-10 stato a tutte le Velocita) → 15', () => {
        expect(sp(oracle(0)).swim).toBe(25);
        const c = oracle(4);
        expect(c.speed.land).toBe(15);
        expect(sp(c).swim).toBe(15);
    });
});

describe('Kineticist Dedication: costanti di riconoscimento', () => {
    it('lo _id costante coincide con quello del dataset', () => {
        expect(getFeats().find(f => f.id === 'kineticist-dedication')?.rawId).toBe('CbfszeYw3cf99kdv');
    });
    it('uscita rapida: senza la dedica nessun elemento, anche con altri talenti', () => {
        const c = { ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Bard')!.id, level: 5, feats: [feat('Double Slice', 2)] } as Character;
        expect(buildSheetFacts(c).rollOptions.has('kinetic-gate:fire')).toBe(false);
    });
});

describe('Constant Levitation (Psichico L16), slug e _id', () => {
    const psychic = classes.find(c => c.name === 'Psychic')!;
    const levit = getFeats().find(x => x.name === 'Constant Levitation')!;
    const make = (level: number, featId: string): Character =>
        recalculateCharacter({
            ...createEmptyCharacter(), classId: psychic.id, level, ancestryId: human,
            feats: [{ featId, level: 16, source: 'class' } as CharacterFeat],
        } as Partial<Character> as Character);
    it('con l _id Foundry a L16: fly = max(terra, 20)', () => {
        expect(levit.rawId).toBeTruthy();
        const c = make(16, levit.rawId!);
        expect(hasConstantLevitation(c)).toBe(true);
        expect(sp(c).fly).toBe(Math.max(c.speed.land, 20));
    });
    it('con lo slug come prima', () => {
        expect(sp(make(16, 'constant-levitation')).fly).toBe(Math.max(make(16, 'constant-levitation').speed.land, 20));
    });
    it('a L15 niente volo (invariante builder)', () => {
        expect(make(15, levit.rawId!).speed).not.toHaveProperty('fly');
    });
});

describe('bonus di stato non contato due volte sul volo derivato dalla terra', () => {
    const AURA = 'self:effect:kinetic-aura';
    const withAura = (extra: Partial<Character> = {}) => {
        const c = build(['air'], [feat('Celestial Form', 18)], 18, {
            kineticistJunctions: { 5: { choice: 'expand_the_portal', junctionIds: ['air_gate_aura_junction'] } },
            ...extra,
        });
        return recalculateCharacter(setSituationToggle(c, AURA, true));
    };
    it('terra + giunzione d\'aura Aria (+10 stato) + Celestial Form: fly = terra', () => {
        const base = build(['air'], [feat('Celestial Form', 18)], 18);
        expect(sp(base).fly).toBe(base.speed.land);
        const c = withAura();
        expect(c.speed.land).toBe(base.speed.land + 10);
        expect(sp(c).fly).toBe(c.speed.land);
    });
    // Shory Aerialist (Umano L13): +5 di stato SOLO alla Velocita di volo. Nessuna fonte del dataset da un bonus di
    // circostanza solo-volo: il codice non distingue i tipi (unione e stack per tipo), quindi lo stato prova lo stesso percorso.
    it('un bonus solo-volo di tipo diverso da quello gia nella terra si somma', () => {
        const base = build(['air'], [feat('Celestial Form', 18)], 18);
        const c = build(['air'], [feat('Celestial Form', 18), feat('Shory Aerialist', 13)], 18);
        expect(sp(c).fly).toBe(base.speed.land + 5);
    });
    it('un bonus solo-volo dello stesso tipo e minore di quello della terra non si somma', () => {
        const c = withAura({ feats: [feat('Celestial Form', 18), feat('Shory Aerialist', 13)] });
        expect(sp(c).fly).toBe(c.speed.land);
    });
});
