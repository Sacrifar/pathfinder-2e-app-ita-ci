import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { localizeSourceName } from './sourceNameLabel';
import { getDebilitatingStrikeModifiers, getRogueClassDC, toggleDebilitation } from './rogueDebilitations';
import { getWeapons } from '../data';
import { generalPanelModifiers, getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { listOptionalRollModifiers, type OptionalRollModifier } from './situationalEffects';
import { buildWeaponStrikeView } from './weaponStrikeView';
import { applyArmedModifiers, applyArmedToFormula, clearArmedModifiers, setArmedModifier, syncWeaponScope } from './optionalRollStore';
import { resetArmedTickSync, syncArmedTicks } from './armedTickSync';

/** QA-insieme F-8: la spunta sull'arma mostra il nome della debilitazione (e la CD) anche in inglese, come in italiano. */
const rogue = (deb: string[], featIds: string[] = []): Character => ({
    ...createEmptyCharacter(), level: 12, classId: getClassIdByName('Rogue')!,
    classSpecializationId: 'racket_thief', rogueDebilitations: deb,
    feats: featIds.map(featId => ({ featId, level: 10, source: 'class' as const, slotType: 'class' as const })),
});

const reset = () => { resetArmedTickSync(); clearArmedModifiers(); };
beforeEach(reset);
afterEach(() => { reset(); vi.unstubAllGlobals(); });

describe('Debilitazioni Precise contro un bersaglio già marcato', () => {
    const precise = (m: OptionalRollModifier) => m.source === 'Precise Debilitations' || m.id.endsWith('rogue:debilitating-strike:precision-damage');
    const carta = (c: Character) => getWeaponOptionalModifiers(c, getWeapons().find(w => w.name === 'Rapier')!, undefined, undefined, 'arma');
    const finestra = (c: Character) => buildWeaponStrikeView(c, getWeapons().find(w => w.name === 'Rapier')!, c.equipment[0], false, () => '').view.optionalModifiers ?? [];
    const ladro = (featId: string): Character => {
        const w = getWeapons().find(w => w.name === 'Rapier')!;
        return { ...rogue(['precision-damage'], [featId]), level: 10,
            equipment: [{ id: w.id, instanceId: 'arma', name: w.name, bulk: 0, wielded: { hands: 1 } }] };
    };

    it('cambiando scelta per B la spunta armata per A resta e aggiunge 2d6 una volta sola', () => {
        const a = ladro('precise-debilitations');
        syncArmedTicks(a);
        const tick = carta(a).find(precise)!;
        setArmedModifier(tick, true);
        const vuoto = { ...a, rogueDebilitations: toggleDebilitation(a, 'precision-damage') };
        syncArmedTicks(vuoto);
        const b = { ...vuoto, rogueDebilitations: toggleDebilitation(vuoto, 'enfeebled') };
        syncArmedTicks(b);
        syncWeaponScope('arma', finestra(b));
        expect.soft(carta(b).filter(precise)).toEqual([tick]);
        expect(applyArmedToFormula('damage', '1d6', [], 'arma').formula).toBe('1d6+2d6');
        expect(applyArmedToFormula('damage', '1d6', [], 'arma').formula).toBe('1d6');
    });

    it('carta e finestra al 10° e al 15°, anche in seconda classe, mai nel pannello', () => {
        const c = ladro('wvJBIzgS298ZRp6w');
        const dual = { ...c, classId: getClassIdByName('Fighter')!, secondaryClassId: c.classId,
            secondaryClassSpecializationId: c.classSpecializationId, classSpecializationId: undefined,
            variantRules: { ...c.variantRules, dualClass: true } };
        for (const pg of [c, dual]) {
            for (const [level, rogueDebilitations] of [[10, []], [15, ['enfeebled', 'speed-penalty']], [15, ['enfeebled', 'precision-damage']]] as const) {
                const next = { ...pg, level, rogueDebilitations: [...rogueDebilitations] };
                const mods = carta(next).filter(precise);
                expect.soft(mods).toMatchObject([{ dice: '2d6', conditions: ['target:mark:precise-debilitations'] }]);
                expect(finestra(next).filter(precise)).toEqual(mods);
                expect(generalPanelModifiers(listOptionalRollModifiers(next)).filter(precise)).toEqual([]);
            }
        }
        for (const pg of [{ ...c, feats: [] }, { ...c, level: 9 }, { ...c, level: 9, feats: [{ ...c.feats[0], level: 8 }] },
            { ...dual, variantRules: { ...dual.variantRules, dualClass: false } }]) {
            expect.soft(carta(pg).filter(precise)).toEqual([]);
            expect.soft(finestra(pg).filter(precise)).toEqual([]);
        }
        expect(carta(c).filter(precise)).toHaveLength(1);
    });
});

describe('F-8: etichetta di Colpo Debilitante sull\'arma', () => {
    it('critico e copertura hanno etichette brevi sul tiro, anche insieme', () => {
        const c = { ...rogue(['critical', 'reduce-cover'], ['critical-debilitation', 'methodical-debilitations']), level: 15 };
        const mods = getDebilitatingStrikeModifiers(c);
        const dc = getRogueClassDC(c);
        for (const language of ['it', 'en']) {
            vi.stubGlobal('localStorage', { getItem: () => language });
            expect.soft(applyArmedModifiers('damage', 0, [], undefined, undefined, false, mods).labelSuffix).toBe(language === 'it'
                ? ` (Debilitazione Critica – Tempra CD ${dc}, Rallentato 1/2 o Paralizzato, Debilitazioni Metodiche – scudo e copertura)`
                : ` (Critical Debilitation – Fortitude DC ${dc}, Slowed 1/2 or Paralyzed, Methodical Debilitations – shield and cover)`);
        }
    });

    it('inglese: il nome mostrato (source) porta la debilitazione, non solo «Debilitating Strike»', () => {
        const [m] = getDebilitatingStrikeModifiers(rogue(['enfeebled']));
        expect(localizeSourceName(m.source, 'en')).toBe('Debilitating Strike: Enfeebled 1');
        expect(m.sourceIt).toBe('Colpo Debilitante: Indebolito 1');
    });

    it('inglese: Critical Debilitation mostra anche la CD di classe', () => {
        const c = rogue(['critical'], ['critical-debilitation']);
        const [m] = getDebilitatingStrikeModifiers(c);
        const dc = getRogueClassDC(c);
        expect(dc).toBeGreaterThan(0);
        // inglese «DC», italiano «CD»
        expect(localizeSourceName(m.source, 'en')).toContain(`Critical Debilitation – Fortitude DC ${dc}`);
        expect(localizeSourceName(m.source, 'en')).not.toContain('CD ');
        expect(localizeSourceName(m.source, 'en')).toContain('Slowed 1');
        expect(m.sourceIt).toContain(`Debilitazione Critica – Tempra CD ${dc}`);
        expect(m.sourceIt).not.toContain('DC ');
    });
});
