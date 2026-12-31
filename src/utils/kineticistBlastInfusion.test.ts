import { describe, it, expect } from 'vitest';
import {
    DEFAULT_BLAST_INFUSION,
    WEAPON_INFUSION_MELEE_TRAITS,
    WEAPON_INFUSION_RANGED_KEYS,
    getBlastFlatDamage,
    getBlastStrengthDamage,
    resolveBlastInfusion,
    type BlastInfusionState,
} from './kineticistBlast';

const st = (p: Partial<BlastInfusionState>): BlastInfusionState => ({ ...DEFAULT_BLAST_INFUSION, ...p });
const ctx = (p: Partial<Parameters<typeof resolveBlastInfusion>[1]> = {}) => ({
    hasWeaponInfusion: true, isMelee: true, element: 'fire', strMod: 3, diceCount: 2, ...p,
});

describe('getBlastStrengthDamage', () => {
    it('mischia e thrown: Forza piena; propulsive: meta\' per difetto, piena se negativa; altrimenti 0', () => {
        expect(getBlastStrengthDamage(3, true, '')).toBe(3);
        expect(getBlastStrengthDamage(3, false, 'thrown')).toBe(3);
        expect(getBlastStrengthDamage(3, false, 'propulsive')).toBe(1);
        expect(getBlastStrengthDamage(-2, false, 'propulsive')).toBe(-2);
        expect(getBlastStrengthDamage(3, false, 'volley-30')).toBe(0);
        expect(getBlastStrengthDamage(3, false, '')).toBe(0);
    });
});

describe('resolveBlastInfusion - mischia', () => {
    it.each(WEAPON_INFUSION_MELEE_TRAITS)('aggiunge il tratto %s', trait => {
        const r = resolveBlastInfusion(st({ meleeTrait: trait }), ctx());
        expect(r.traits).toEqual([trait]);
        expect(r.isAgile).toBe(trait === 'agile');
        expect(r.rangeFeet).toBe(trait === 'reach' ? 10 : 5);
        expect(r.strDamage).toBe(3);
    });
    it('nessuna scelta: nessun tratto, nessun effetto', () => {
        const r = resolveBlastInfusion(st({}), ctx());
        expect(r).toMatchObject({ traits: [], isAgile: false, attackModifier: 0, forcefulDamage: 0, rangeFeet: 5 });
    });
    it('backswing e sweep: +1 solo se l\'interruttore e\' attivo', () => {
        expect(resolveBlastInfusion(st({ meleeTrait: 'backswing' }), ctx()).attackModifier).toBe(0);
        expect(resolveBlastInfusion(st({ meleeTrait: 'backswing', situational: true }), ctx()).attackModifier).toBe(1);
        expect(resolveBlastInfusion(st({ meleeTrait: 'sweep', situational: true }), ctx()).attackModifier).toBe(1);
        expect(resolveBlastInfusion(st({ meleeTrait: 'agile', situational: true }), ctx()).attackModifier).toBe(0);
    });
    it('forceful: 1x dadi al secondo attacco, 2x al terzo, 0 al primo; altri tratti nulla', () => {
        expect(resolveBlastInfusion(st({ meleeTrait: 'forceful', forcefulStep: 0 }), ctx()).forcefulDamage).toBe(0);
        expect(resolveBlastInfusion(st({ meleeTrait: 'forceful', forcefulStep: 1 }), ctx()).forcefulDamage).toBe(2);
        expect(resolveBlastInfusion(st({ meleeTrait: 'forceful', forcefulStep: 2 }), ctx()).forcefulDamage).toBe(4);
        expect(resolveBlastInfusion(st({ meleeTrait: 'agile', forcefulStep: 2 }), ctx()).forcefulDamage).toBe(0);
    });
    it('le scelte a distanza non incidono in mischia', () => {
        const r = resolveBlastInfusion(st({ rangedOption: 'thrown' }), ctx());
        expect(r.traits).toEqual([]);
        expect(r.rangeFeet).toBe(5);
    });
});

describe('resolveBlastInfusion - distanza', () => {
    it.each([
        ['volley-30', 100, 0],
        ['propulsive', 50, 1],
        ['thrown', 20, 3],
    ] as const)('%s: gittata %i, Forza %i', (opt, range, str) => {
        const r = resolveBlastInfusion(st({ rangedOption: opt }), ctx({ isMelee: false }));
        expect(r.traits).toEqual([opt]);
        expect(r.rangeFeet).toBe(range);
        expect(r.strDamage).toBe(str);
        expect(r.isAgile).toBe(false);
    });
    it('copre tutte le opzioni a distanza', () => {
        expect(WEAPON_INFUSION_RANGED_KEYS).toHaveLength(3);
    });
    it('nessuna opzione: gittata base dell\'elemento, nessuna Forza', () => {
        expect(resolveBlastInfusion(st({}), ctx({ isMelee: false, element: 'fire' }))).toMatchObject({ rangeFeet: 60, strDamage: 0, traits: [] });
        expect(resolveBlastInfusion(st({}), ctx({ isMelee: false, element: 'earth' })).rangeFeet).toBe(30);
    });
    it('volley: -2 solo con bersaglio entro 30 ft (interruttore)', () => {
        const opts = ctx({ isMelee: false });
        expect(resolveBlastInfusion(st({ rangedOption: 'volley-30' }), opts).attackModifier).toBe(0);
        expect(resolveBlastInfusion(st({ rangedOption: 'volley-30', situational: true }), opts).attackModifier).toBe(-2);
        expect(resolveBlastInfusion(st({ rangedOption: 'thrown', situational: true }), opts).attackModifier).toBe(0);
    });
    it('le scelte di mischia non incidono a distanza', () => {
        const r = resolveBlastInfusion(st({ meleeTrait: 'agile' }), ctx({ isMelee: false }));
        expect(r.isAgile).toBe(false);
        expect(r.traits).toEqual([]);
    });
});

describe('getBlastFlatDamage (1 e 2 azioni)', () => {
    it('1 azione: solo Forza/forceful; 2 azioni: aggiunge Costituzione', () => {
        const melee = resolveBlastInfusion(st({ meleeTrait: 'forceful', forcefulStep: 1 }), ctx());
        expect(getBlastFlatDamage(false, 4, melee)).toBe(3 + 2);
        expect(getBlastFlatDamage(true, 4, melee)).toBe(4 + 3 + 2);
        const thrown = resolveBlastInfusion(st({ rangedOption: 'thrown' }), ctx({ isMelee: false }));
        expect(getBlastFlatDamage(false, 4, thrown)).toBe(3);
        expect(getBlastFlatDamage(true, 4, thrown)).toBe(7);
        const prop = resolveBlastInfusion(st({ rangedOption: 'propulsive' }), ctx({ isMelee: false }));
        expect(getBlastFlatDamage(false, 4, prop)).toBe(1);
        expect(getBlastFlatDamage(true, 4, prop)).toBe(5);
        const volley = resolveBlastInfusion(st({ rangedOption: 'volley-30' }), ctx({ isMelee: false }));
        expect(getBlastFlatDamage(false, 4, volley)).toBe(0);
        expect(getBlastFlatDamage(true, 4, volley)).toBe(4);
    });
});

describe('resolveBlastInfusion - tipo di danno e talento', () => {
    it.each(['bludgeoning', 'piercing', 'slashing'] as const)('imposta %s', dt => {
        expect(resolveBlastInfusion(st({ damageType: dt }), ctx()).damageType).toBe(dt);
        expect(resolveBlastInfusion(st({ damageType: dt }), ctx({ isMelee: false })).damageType).toBe(dt);
    });
    it('senza scelta il tipo resta quello dell\'elemento', () => {
        expect(resolveBlastInfusion(st({}), ctx()).damageType).toBeUndefined();
    });
    it('senza il talento nessuna scelta ha effetto (mischia e distanza)', () => {
        const off = ctx({ hasWeaponInfusion: false });
        const all = st({ meleeTrait: 'agile', rangedOption: 'thrown', damageType: 'slashing', situational: true, forcefulStep: 2 });
        expect(resolveBlastInfusion(all, off)).toMatchObject({ traits: [], isAgile: false, damageType: undefined, attackModifier: 0, forcefulDamage: 0 });
        expect(resolveBlastInfusion(all, { ...off, isMelee: false })).toMatchObject({ traits: [], strDamage: 0, rangeFeet: 60 });
    });
});
