import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { loadClassFeatures } from '../data/classFeatures';
import { recalculateCharacter } from './characterRecalculator';
import { EXEMPLAR_IKONS, getMaxIkons } from './exemplarIkons';
import { getWeapons } from '../data/pf2e-loader';
import {
    getActiveImbues, getEligibleImbueIkons, getExemplarStrikeTraits, getImbueDef, getImbuedIkonId, getOwnedImbueFeats,
    getSanctifiedSoulTrait, getEnergizedSparkTraits, getActiveEnergizedType, setEnergizedType, isSparkIn, setImbue, setIkonWeaponItem, setSparkCastOut, setTwinSplit, isTwinSplitWeapon, shiftImmanence,
} from './exemplarSpark';
import { getImmanentIkonId } from './exemplarImmanence';

// Spaccatore del Titano: ammette mazze e martelli (le armi di prova qui sotto)
const weaponIkon = EXEMPLAR_IKONS.find(i => i.name === "Titan's Breaker")!;
const bodyIkon = EXEMPLAR_IKONS.find(i => i.type === 'body')!;
const wornIkon = EXEMPLAR_IKONS.find(i => i.type === 'worn')!;

function exemplar(level: number, slugs: string[]): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Exemplar')!;
    c.level = level;
    // livello della voce = livello in cui il talento e' stato preso (di norma quello del talento stesso)
    c.feats = slugs.map(featId => ({ featId, level: getImbueDef(featId)?.level ?? 1, source: 'class' as const }));
    c.exemplarIkons = { selectedIkons: [weaponIkon.id, bodyIkon.id, wornIkon.id], activeIkon: weaponIkon.id };
    c.equipment = [owned('Club', 'club'), owned('Light Hammer', 'w1')];
    return c;
}
const owned = (name: string, instanceId: string) => ({ id: getWeapons().find(w => w.name === name)!.id, instanceId, name, bulk: 1, quantity: 1 });
const club = { id: 'club', instanceId: 'club', name: 'Club', category: 'simple', traits: ['thrown-10'], range: null };

describe('exemplar spark / imbue model', () => {
    it('le 21 icone hanno ciascuna il tipo del tag Foundry', () => {
        const foundry = [...new Set(loadClassFeatures().values())].filter(f => f.otherTags?.includes('exemplar-ikon'));
        expect(foundry).toHaveLength(21);
        expect(EXEMPLAR_IKONS.map(i => i.id).sort()).toEqual(foundry.map(f => f.id).sort());
        for (const ikon of EXEMPLAR_IKONS) {
            const tags = foundry.find(f => f.id === ikon.id)!.otherTags!;
            expect(tags.filter(t => /^exemplar-\w+-ikon$/.test(t)), ikon.name).toEqual([`exemplar-${ikon.type}-ikon`]);
        }
    });

    it('knows the usage restriction of each imbue feat', () => {
        expect(getImbueDef('hurl-at-the-horizon')?.types).toEqual(['weapon']);
        expect(getImbueDef('HMbpWNqksPhaxDHM')?.slug).toBe('compliant-gold');
        const c = exemplar(2, ['leap-the-falls']);
        expect(getEligibleImbueIkons(c, getImbueDef('leap-the-falls')!)).toEqual([bodyIkon.id]);
    });
    it('ignores feats above the current level (kept, not deleted)', () => {
        expect(getOwnedImbueFeats(exemplar(1, ['compliant-gold']))).toHaveLength(0);
        expect(getOwnedImbueFeats(exemplar(12, ['compliant-gold']))).toHaveLength(1);
    });
    it('uses the level of the feat entry, not the feat definition level (builder invariant)', () => {
        // Leap the Falls (def livello 2) presa al livello 8: sotto il livello 8 non e' attiva, e la scelta si conserva
        const def = getImbueDef('leap-the-falls')!;
        let c = exemplar(8, ['leap-the-falls']);
        c.feats = c.feats.map(f => ({ ...f, level: 8 }));
        c = setImbue(c, 'leap-the-falls', bodyIkon.id);
        c = { ...c, exemplarIkons: { ...c.exemplarIkons!, activeIkon: bodyIkon.id } };
        expect(getOwnedImbueFeats(c)).toHaveLength(1);
        expect(getActiveImbues(c).map(a => a.def.slug)).toEqual(['leap-the-falls']);
        const down = { ...c, level: 7 };
        expect(getOwnedImbueFeats(down)).toHaveLength(0);
        expect(getActiveImbues(down)).toHaveLength(0);
        // scelta conservata: risalendo a 8 torna tutto attivo
        expect(down.feats).toHaveLength(1);
        expect(down.exemplarIkons?.imbues?.['leap-the-falls']).toBe(bodyIkon.id);
        expect(getImbuedIkonId({ ...down, level: 8 }, def)).toBe(bodyIkon.id);
        expect(getActiveImbues({ ...down, level: 8 })).toHaveLength(1);
    });
    it('the imbue is valid only for an eligible selected ikon', () => {
        const def = getImbueDef('leap-the-falls')!;
        let c = exemplar(2, ['leap-the-falls']);
        c = setImbue(c, 'leap-the-falls', weaponIkon.id);
        expect(getImbuedIkonId(c, def)).toBeUndefined();
        c = setImbue(c, 'leap-the-falls', bodyIkon.id);
        expect(getImbuedIkonId(c, def)).toBe(bodyIkon.id);
        expect(getImbuedIkonId(setImbue(c, 'leap-the-falls', undefined), def)).toBeUndefined();
    });
    it('immanence needs the spark in the imbued ikon and not cast out', () => {
        let c = setImbue(exemplar(2, ['leap-the-falls']), 'leap-the-falls', bodyIkon.id);
        expect(getActiveImbues(c)).toHaveLength(0);
        c = { ...c, exemplarIkons: { ...c.exemplarIkons!, activeIkon: bodyIkon.id } };
        expect(isSparkIn(c, bodyIkon.id)).toBe(true);
        expect(getActiveImbues(c).map(a => a.def.slug)).toEqual(['leap-the-falls']);
        c = setSparkCastOut(c, true);
        expect(isSparkIn(c, bodyIkon.id)).toBe(false);
        expect(getActiveImbues(c)).toHaveLength(0);
    });
    it('Hurl at the Horizon / Compliant Gold change the linked weapon traits only while the spark is in the ikon', () => {
        let c = exemplar(12, ['hurl-at-the-horizon']);
        c = setImbue(setIkonWeaponItem(c, weaponIkon.id, 'club'), 'hurl-at-the-horizon', weaponIkon.id);
        expect(getExemplarStrikeTraits(['thrown-10'], c, club)).toEqual(['thrown-20']);
        expect(getExemplarStrikeTraits([], c, club)).toEqual(['thrown-15']);
        expect(getExemplarStrikeTraits([], c, { ...club, instanceId: 'other' })).toEqual([]);
        expect(getExemplarStrikeTraits([], setSparkCastOut(c, true), club)).toEqual([]);
        let g = exemplar(12, ['compliant-gold']);
        g = setImbue(setIkonWeaponItem(g, weaponIkon.id, 'club'), 'compliant-gold', weaponIkon.id);
        expect(getExemplarStrikeTraits([], g, club)).toEqual(['reach']);
        expect(getExemplarStrikeTraits(['reach'], g, club)).toEqual(['reach']);
    });
    it('Energized Spark: tipo scelto al tavolo cambia il tipo di danno spirito ed esclude Sanctified Soul', () => {
        const base = recalculateCharacter({ ...exemplar(7, []), level: 7 });
        const c: Character = {
            ...base,
            feats: [
                { featId: 'energized-spark', level: 1, source: 'class', choices: ['fire'] },
                { featId: 'sanctified-soul', level: 1, source: 'class', choices: ['holy'] },
            ],
        };
        expect(getEnergizedSparkTraits(c)).toEqual(['fire']);
        expect(getActiveEnergizedType(c)).toBeUndefined();
        const on = setEnergizedType(c, 'fire');
        expect(getActiveEnergizedType(on)).toEqual({ trait: 'fire', damageType: 'fire' });
        expect(getActiveEnergizedType(setEnergizedType(c, 'cold'))).toBeUndefined();
        expect(getExemplarStrikeTraits([], on, club)).toEqual([]);
        expect(getExemplarStrikeTraits([], c, club)).toEqual(['holy']);
    });
    it('Sanctified Soul adds the chosen trait to Spirit Striking strikes (level 7+)', () => {
        const base = recalculateCharacter({ ...exemplar(7, []), level: 7 });
        const withFeat: Character = { ...base, feats: [{ featId: 'sanctified-soul', level: 1, source: 'class', choices: ['unholy'] }] };
        expect(getSanctifiedSoulTrait(withFeat)).toBe('unholy');
        expect(getExemplarStrikeTraits([], withFeat, club)).toEqual(['unholy']);
        expect(getExemplarStrikeTraits([], base, club)).toEqual([]);
        // sotto il livello 7 Spirit Striking non c'e': nessun tratto
        expect(getExemplarStrikeTraits([], { ...withFeat, level: 6 }, club)).toEqual([]);
    });
});

describe('livello della voce del talento (invariante builder)', () => {
    it('Sanctified Soul preso a 8: a livello 7 Spirit Striking non da tratto holy/unholy, a 8 si', () => {
        const base = recalculateCharacter({ ...exemplar(8, []), level: 8 });
        const c: Character = { ...base, feats: [{ featId: 'sanctified-soul', level: 8, source: 'class', choices: ['holy'] }] };
        expect(getSanctifiedSoulTrait(c)).toBe('holy');
        expect(getExemplarStrikeTraits([], c, club)).toEqual(['holy']);
        const down = { ...c, level: 7 };
        expect(getSanctifiedSoulTrait(down)).toBeUndefined();
        expect(getExemplarStrikeTraits([], down, club)).toEqual([]);
        expect(down.feats).toHaveLength(1);
        expect(getSanctifiedSoulTrait({ ...down, level: 8 })).toBe('holy');
    });
    it('Additional Ikon preso a 10: limite 3 a livello 9, 4 a livello 10', () => {
        const c = exemplar(10, []);
        c.feats = [{ featId: 'additional-ikon', level: 10, source: 'class' }];
        expect(getMaxIkons(c)).toBe(4);
        expect(getMaxIkons({ ...c, level: 9 })).toBe(3);
        expect(getMaxIkons({ ...c, level: 10 })).toBe(4);
        // anche con l'_id Foundry
        expect(getMaxIkons({ ...c, level: 9, feats: [{ featId: 'z8ZtBvlXQ4VGCpJr', level: 10, source: 'class' }] })).toBe(3);
    });
    it('Additional Ikon al 10 con 4 ikon scelti: a livello 9 il 4o non e\' idoneo ne\' attivo, a 10 torna (scelta conservata)', () => {
        const fourth = EXEMPLAR_IKONS.find(i => i.type === 'weapon' && i.id !== weaponIkon.id)!;
        const c = exemplar(10, ['hurl-at-the-horizon']);
        c.feats = [...c.feats, { featId: 'additional-ikon', level: 10, source: 'class' }];
        c.exemplarIkons = { selectedIkons: [weaponIkon.id, bodyIkon.id, wornIkon.id, fourth.id], activeIkon: bodyIkon.id };
        // Hurl at the Horizon (solo ikon d'arma) impresso nel 4o ikon
        const imbuedFourth = setImbue(c, 'hurl-at-the-horizon', fourth.id);
        const hurl = getImbueDef('hurl-at-the-horizon')!;
        const active = { ...imbuedFourth, exemplarIkons: { ...imbuedFourth.exemplarIkons!, activeIkon: fourth.id } };
        expect(getEligibleImbueIkons(active, hurl)).toContain(fourth.id);
        expect(getActiveImbues(active).some(a => a.def.slug === 'hurl-at-the-horizon')).toBe(true);
        const down = { ...active, level: 9 };
        expect(getEligibleImbueIkons(down, hurl)).not.toContain(fourth.id);
        expect(getImbuedIkonId(down, hurl)).toBeUndefined();
        expect(getActiveImbues(down).some(a => a.def.slug === 'hurl-at-the-horizon')).toBe(false);
        expect(getImmanentIkonId(down)).toBeUndefined();
        expect(shiftImmanence(down, fourth.id)).toBe(down);
        expect(down.exemplarIkons?.selectedIkons).toHaveLength(4);
        expect(getImmanentIkonId({ ...down, level: 10 })).toBe(fourth.id);
    });
    it('Energized Spark preso a 5: la copia non conta a livello 4', () => {
        const c = exemplar(5, []);
        c.feats = [{ featId: 'energized-spark', level: 5, source: 'class', choices: ['fire'] }];
        expect(getEnergizedSparkTraits(c)).toEqual(['fire']);
        expect(getEnergizedSparkTraits({ ...c, level: 4 })).toEqual([]);
    });
});

describe('Twin Stars: ikon diviso', () => {
    it("l'arma legata all'ikon impresso ottiene il tratto twin solo con la divisione attiva e a una mano", () => {
        const c = exemplar(1, ['twin-stars']);
        c.exemplarIkons = { selectedIkons: [weaponIkon.id], activeIkon: weaponIkon.id, weaponItems: { [weaponIkon.id]: 'w1' }, imbues: { 'twin-stars': weaponIkon.id } };
        c.equipment = [owned('Light Hammer', 'w1')];
        const w = { id: 'light-hammer', instanceId: 'w1', name: 'Light Hammer', traits: ['agile'], category: 'martial' } as never;
        expect(getExemplarStrikeTraits(['agile'], c, w)).not.toContain('twin');
        const split = setTwinSplit(c, true);
        expect(getExemplarStrikeTraits(['agile'], split, w)).toContain('twin');
        expect(isTwinSplitWeapon(split, 'w1', 2)).toBe(false);
        expect(isTwinSplitWeapon(split, 'other')).toBe(false);
    });
});
