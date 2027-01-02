/**
 * Flying Blade e i finalizzatori dello Spadaccino sul Colpo lanciato. Regola (Player Core 2, il talento Flying Blade: la Precisione si applica ai Colpi a distanza
 * con un'arma da lancio entro il 1° incremento, e un'arma da lancio agile o finesse si puo' usare anche per Confident Finisher e per ogni altro finalizzatore che
 * contiene un Colpo che puo' giovarsene) e nei dati Foundry: ogni finalizzatore ha il ramo `item:melee` OR (`feat:flying-blade`, `item:thrown`, primo incremento).
 * Qui: Bleeding Finisher (a mano, prima solo in mischia) e Lethal Finisher (dalle regole, gia' con la condizione) valgono sul Colpo lanciato al 1° incremento,
 * mai oltre (anche con Twirling Throw: il manuale non allarga la Precisione, decisione gia' presa) e mai per un'arma che non e' agile o finesse, perforante o
 * tagliente. Retreating, Precise e Confident Finisher sono note sul tiro che la scheda non mostra ne' in mischia ne' lanciato (nessun effetto sul tiro).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { resolveWeaponStrike } from './thrownStrike';
import { settleSheetAtoms } from './situationalEffects';
import { ROGUE_RACKETS } from './rogueRacket';
import { buildSheetFacts } from './activeRules';
import { buildPredicateWeapon, getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { evaluateWeaponPredicate, weaponAtomOutcome, type PredicateWeapon } from './weaponPredicateFilter';
import { asThrownWeapon } from './weaponRange';
import type { WeaponRollData } from '../types/dice';

type Form = 'slug' | 'id';
const featEntry = (name: string, form: Form = 'slug'): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: form === 'slug' ? f.id : (f.rawId || f.id), level: Number(f.level) || 1, source: 'class', slotType: 'class' };
};
const weaponOf = (name: string) => getWeapons().find(w => w.name === name)!;
const swash = (level: number, names: string[], form: Form = 'slug'): Character =>
    recalculateCharacter(setSituationToggle(recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, level, feats: names.map(n => featEntry(n, form)) } as Character), 'self:effect:panache', true));

/** The roll data of a weapon as the panel builds it (the two Strikes and the range data) */
const dataOf = (c: Character, name: string): WeaponRollData => {
    const w = weaponOf(name);
    const item = { id: w.id, instanceId: `${w.id}-1`, quantity: 1, wielded: true } as unknown as EquippedItem;
    const v = buildWeaponStrikeViews(c, w, item, false, () => '');
    return { weaponId: w.id, scopeKey: 'k', weaponName: name, damageType: w.damageType, isTwoHanded: false, isAgile: true, ...v.view, range: v.range, ...(v.thrown ? { thrown: v.thrown } : {}) } as unknown as WeaponRollData;
};
const ticks = (d: WeaponRollData, n: number, prefix: string) => (resolveWeaponStrike(d, n).optionalModifiers ?? []).filter(m => m.name.startsWith(prefix));
const bleeding = (d: WeaponRollData, n: number) => ticks(d, n, 'Bleeding Finisher');
/** The Strike has Bleeding Finisher as two entries with the same conditions: the tick (which finisher the Strike is) and its persistent roll */
const BOTH = ['swashbuckler:bleeding-finisher', 'swashbuckler:bleeding-finisher:bleed'];
const expectBleeding = (d: WeaponRollData, n: number) => {
    expect(bleeding(d, n).map(m => m.id.slice(m.id.indexOf('|') + 1))).toEqual(BOTH);
    expect(bleeding(d, n).map(m => m.conditions)).toEqual([['finisher'], ['finisher']]);
};

describe('Bleeding Finisher sul Colpo lanciato di Flying Blade (Spadaccino 14°)', () => {
    for (const form of ['slug', 'id'] as Form[]) {
        it(`pugnale (talenti salvati come ${form}): in mischia c'e'; lanciato al 1° c'e' (la condizione del primo incremento e' la scelta); dal 2° al 6° no`, () => {
            const c = swash(14, ['Flying Blade', 'Bleeding Finisher', 'Combination Finisher'], form);
            const d = dataOf({ ...c, classSpecializationId: 'B7RMnrHwQHlezlJT' }, 'Dagger');
            for (const n of [0, 1, 2, 6]) {
                const mods = resolveWeaponStrike(d, n).optionalModifiers ?? [];
                expect(mods.some(m => m.id.includes('gymnast-exemplary'))).toBe(n <= 1);
                expect(mods.some(m => m.mapPenalty === 3)).toBe(n <= 1);
            }
            expectBleeding(d, 0);
            expectBleeding(d, 1);
            for (const n of [2, 3, 4, 5, 6]) expect(bleeding(d, n), `increment ${n}`).toHaveLength(0);
        });
    }

    it('anche con Twirling Throw: oltre il 1° incremento nessun Bleeding Finisher (il manuale non allarga la Precisione, come Flying Blade)', () => {
        const d = dataOf(swash(14, ['Flying Blade', 'Bleeding Finisher', 'Twirling Throw']), 'Dagger');
        expectBleeding(d, 1);
        for (const n of [2, 3]) expect(bleeding(d, n)).toHaveLength(0);
    });

    it('dardo (agile, lancio, perforante: a distanza e basta): c\'e\' al 1°, non al 2°', () => {
        const d = dataOf(swash(14, ['Flying Blade', 'Bleeding Finisher']), 'Dart');
        expectBleeding(d, 1);
        expect(bleeding(d, 2)).toHaveLength(0);
    });

    it('il tick del lanciato porta la condizione del primo incremento nei dati (come i dadi della Precisione), il filtro la toglie all\'uso', () => {
        const c = swash(14, ['Flying Blade', 'Bleeding Finisher']);
        const w = weaponOf('Dagger');
        const v = buildWeaponStrikeViews(c, w, { id: w.id, instanceId: 'd', quantity: 1 } as unknown as EquippedItem, false, () => '');
        const tick = v.thrown?.optionalModifiers?.find(m => m.name.startsWith('Bleeding Finisher'));
        expect(tick?.conditions).toEqual(['finisher', 'target:range-increment:1']);
    });

    it('senza Flying Blade: nessuno sul lanciato (in mischia si)', () => {
        const d = dataOf(swash(14, ['Bleeding Finisher']), 'Dagger');
        expectBleeding(d, 0);
        expect(bleeding(d, 1)).toHaveLength(0);
    });

    it('arco, giavellotto (ne\' agile ne\' finesse) e martello leggero (contundente): mai', () => {
        const c = swash(14, ['Flying Blade', 'Bleeding Finisher']);
        for (const name of ['Shortbow', 'Javelin', 'Light Hammer']) {
            const d = dataOf(c, name);
            for (const n of [0, 1, 2]) expect(bleeding(d, n), `${name} ${n}`).toHaveLength(0);
        }
    });
});

describe('settleSheetAtoms: gli atomi che la scheda decide gia\' si risolvono nel predicato dell\'arma; quelli aperti restano', () => {
    // The facts of the collection (`collect: true`), the only path the sheet takes (collectSituationalEffects): there an off toggle, a `disabledIf` and a
    // `self:condition:` that is not on are `conditional` (open), not `fail`
    const settled = (c: Character, predicate: unknown) => settleSheetAtoms(predicate, buildSheetFacts(c, { collect: true }));
    const dart = (): PredicateWeapon => ({ name: 'Dart', traits: ['agile', 'thrown'], range: 20, rangedThrownOnly: true });
    const verdict = (c: Character, predicate: unknown) => evaluateWeaponPredicate(settled(c, predicate), dart());

    it('un talento posseduto e attivo vale, uno assente no; {not: feat} il contrario', () => {
        const has = swash(18, ['Flying Blade']);
        const hasNot = swash(18, []);
        expect(verdict(has, 'feat:flying-blade')).toBe('pass');
        expect(verdict(hasNot, 'feat:flying-blade')).toBe('fail');
        expect(verdict(has, { not: 'feat:flying-blade' })).toBe('fail');
        expect(verdict(hasNot, { not: 'feat:flying-blade' })).toBe('pass');
    });

    it('un talento sopra il livello del personaggio (resta nella scheda, non da nulla) vale come assente', () => {
        const above = recalculateCharacter(setSituationToggle(recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, level: 10, feats: [{ ...featEntry('Flying Blade'), level: 14 }] } as Character), 'self:effect:panache', true));
        expect(above.feats.some(f => f.level === 14)).toBe(true);
        expect(verdict(above, 'feat:flying-blade')).toBe('fail');
    });

    it('un talento di una voce archetipo spenta (Archetipo Gratuito spento) non vale', () => {
        const off = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, level: 18, variantRules: { freeArchetype: false },
            feats: [{ ...featEntry('Flying Blade'), source: 'archetype', slotType: 'archetype' }] } as unknown as Character);
        expect(verdict(off, 'feat:flying-blade')).toBe('fail');
    });

    it('una spunta ACCESA dentro un or si risolve (vale); SPENTA resta aperta in raccolta (conditional: la scheda la rifa\' quando si accende)', () => {
        const on = swash(18, []); // panache acceso
        const off = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, level: 18 } as Character);
        const predicate = { or: ['self:effect:panache', 'item:melee'] };
        expect(verdict(on, predicate)).toBe('pass');
        expect(verdict(off, predicate)).toBe('unknown'); // il dardo non e' una mischia: l'or dipende ancora dalla spunta
        expect(JSON.stringify(settled(off, predicate))).toContain('self:effect:panache');
        expect(JSON.stringify(settled(on, predicate))).not.toContain('self:effect:panache');
    });

    it('una self:condition non attiva resta aperta; attiva si risolve', () => {
        const c = swash(18, []);
        const predicate = { or: ['self:condition:frightened', 'item:melee'] };
        expect(verdict(c, predicate)).toBe('unknown');
        const frightened = { ...c, conditions: [...(c.conditions ?? []), { id: 'frightened', name: 'Frightened', value: 1 }] } as unknown as Character;
        expect(verdict(frightened, predicate)).toBe('pass');
    });

    it('un atomo sul tiro o sul bersaglio (target:…, finisher:…, il primo incremento) resta aperto: la scheda non lo decide', () => {
        const c = swash(18, ['Flying Blade']);
        const predicate = { or: ['item:melee', { and: ['feat:flying-blade', 'item:thrown', 'target:range-increment:1'] }] };
        expect(verdict(c, predicate)).toBe('unknown');
        expect(JSON.stringify(settled(c, predicate))).toContain('target:range-increment:1');
        expect(JSON.stringify(settled(c, predicate))).not.toContain('feat:flying-blade');
        expect(JSON.stringify(settled(c, { and: ['finisher:twirling-throw', 'item:melee'] }))).toContain('finisher:twirling-throw');
    });

    it('un confronto numerico (gte sul livello) non e\' un atomo: resta com\'e\'; gli atomi item:* non si toccano', () => {
        const numeric = { gte: ['self:level', 5] };
        expect(settled(swash(18, []), numeric)).toEqual(numeric);
        expect(settled(swash(18, []), 'item:melee')).toBe('item:melee');
        expect(settled(swash(18, []), ['item:melee', { or: ['item:ranged'] }])).toEqual(['item:melee', { or: ['item:ranged'] }]);
    });
});

describe('effetti fuori dai finalizzatori che cambiano con rangedThrownOnly (Giavellotto, Dardo, Shuriken, Chakram, Arpione, Bola): cambi verificati', () => {
    const plain = (className: string, level: number): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level } as Character);
    const list = (c: Character, name: string) => getWeaponOptionalModifiers(c, weaponOf(name), undefined, undefined, 'k');

    it('Devise a Stratagem (Investigatore, spunta accesa): lo Strategic Strike non e\' offerto sul Giavellotto (a distanza, lancio, non agile) e lo e\' sul Dardo (agile)', () => {
        const c = recalculateCharacter(setSituationToggle(plain('Investigator', 3), 'devise-a-stratagem', true));
        const has = (name: string) => list(c, name).some(m => m.source === 'Strategic Strike');
        expect(has('Dart')).toBe(true);
        expect(has('Javelin')).toBe(false);
    });

    it('Sneak Attack (Ladro con racket) sul Giavellotto e sul Dardo vale senza una condizione sull\'arma (item:ranged / item:thrown / item:melee non restano da confermare)', () => {
        const c = recalculateCharacter({ ...plain('Rogue', 1), classSpecializationId: ROGUE_RACKETS.thief.id } as Character);
        for (const name of ['Javelin', 'Dart']) {
            const tick = list(c, name).find(m => m.source === 'Sneak Attack');
            expect(tick, name).toBeDefined();
            expect(tick!.conditions.filter(x => x.startsWith('item:')), name).toEqual([]);
        }
    });
});

describe('Dardo: il tratto thrown con un raggio proprio e\' a distanza e lanciato, mai una mischia lanciata', () => {
    it('item:melee e item:thrown-melee falliscono, item:ranged e item:thrown reggono; senza il campo il caso resta ambiguo', () => {
        const dart: PredicateWeapon = { name: 'Dart', traits: ['agile', 'thrown'], range: 20, rangedThrownOnly: true };
        expect([dart, { ...dart, rangedThrownOnly: undefined }].map(w => ['item:melee', 'item:ranged', 'item:thrown', 'item:thrown-melee'].map(a => weaponAtomOutcome(a, w))))
            .toEqual([['fail', 'pass', 'pass', 'fail'], ['unknown', 'unknown', 'unknown', 'unknown']]);
    });

    it('buildPredicateWeapon lo mette per il dardo e il giavellotto, non per il pugnale (ne\' in mischia ne\' lanciato) ne\' per l\'arco', () => {
        const c = swash(14, []);
        const flag = (w: ReturnType<typeof weaponOf>) => buildPredicateWeapon(c, w, undefined).rangedThrownOnly;
        expect(flag(weaponOf('Dart'))).toBe(true);
        expect(flag(weaponOf('Javelin'))).toBe(true);
        expect(flag(weaponOf('Dagger'))).toBeUndefined();
        expect(flag(asThrownWeapon(weaponOf('Dagger')))).toBeUndefined();
        expect(flag(weaponOf('Shortbow'))).toBeUndefined();
    });
});

describe('Lethal Finisher (Spadaccino 18°, scelta del risultato): gia\' dalle regole, ora provato sul lanciato e senza la condizione spuria in mischia', () => {
    const lethal = (): Character => {
        let c = swash(18, ['Flying Blade', 'Lethal Finisher']);
        const pick = listFeatDailyPicks(c)[0];
        c = recalculateCharacter(setFeatDailyPick(c, pick.featId, pick.flag, 'critical-success'));
        return c;
    };

    it('RK-46, percorso della card dell\'arma: la spunta di Danno porta i dadi della description (successo 6d6, fallimento 12d6, fallimento critico 18d6; critico-successo 6 fissi)', () => {
        const pickedAs = (value: string): Character => {
            const c = swash(18, ['Flying Blade', 'Lethal Finisher']);
            const pick = listFeatDailyPicks(c)[0];
            return recalculateCharacter(setFeatDailyPick(c, pick.featId, pick.flag, value));
        };
        const lethalTick = (value: string) => ticks(dataOf(pickedAs(value), 'Rapier'), 0, 'Lethal Finisher')[0];
        // Rapier already includes 6 precision damage. The ranged Strike has none in its base.
        expect(lethalTick('critical-success')).toMatchObject({ bonus: 0 });
        expect(ticks(dataOf(pickedAs('critical-success'), 'Dart'), 1, 'Lethal Finisher')[0].bonus).toBe(6);
        expect(lethalTick('critical-success').dice).toBeUndefined();
        expect(lethalTick('success').dice).toBe('6d6');
        expect(lethalTick('failure').dice).toBe('12d6');
        expect(lethalTick('critical-failure').dice).toBe('18d6');
    });

    it('pugnale lanciato: la spunta c\'e\' al 1° (senza la condizione) e non dal 2° al 6°', () => {
        const d = dataOf(lethal(), 'Dagger');
        expect(ticks(d, 1, 'Lethal Finisher')).toHaveLength(1);
        expect(ticks(d, 1, 'Lethal Finisher')[0].conditions).toEqual([]);
        for (const n of [2, 3, 6]) expect(ticks(d, n, 'Lethal Finisher'), `increment ${n}`).toHaveLength(0);
    });

    it('senza Flying Blade il lanciato non ha Lethal Finisher (in mischia si), e il giavellotto (ne\' agile ne\' finesse) non l\'ha mai', () => {
        let c = swash(18, ['Lethal Finisher']);
        const pick = listFeatDailyPicks(c)[0];
        c = recalculateCharacter(setFeatDailyPick(c, pick.featId, pick.flag, 'critical-success'));
        const dagger = dataOf(c, 'Dagger');
        expect(ticks(dagger, 0, 'Lethal Finisher')).toHaveLength(1);
        for (const n of [1, 2]) expect(ticks(dagger, n, 'Lethal Finisher'), `no Flying Blade, increment ${n}`).toHaveLength(0);
        const withBlade = lethal();
        const javelin = dataOf(withBlade, 'Javelin');
        for (const n of [0, 1, 2]) expect(ticks(javelin, n, 'Lethal Finisher'), `javelin ${n}`).toHaveLength(0);
    });

    it('dardo (a distanza con il tratto thrown, senza lanciare una mischia): senza Flying Blade nessun Lethal Finisher a nessun incremento; con Flying Blade al 1° senza condizioni da confermare, dal 2° no', () => {
        const pickLethal = (c0: Character): Character => {
            const pick = listFeatDailyPicks(c0)[0];
            return recalculateCharacter(setFeatDailyPick(c0, pick.featId, pick.flag, 'critical-success'));
        };
        const without = dataOf(pickLethal(swash(18, ['Lethal Finisher'])), 'Dart');
        for (const n of [1, 2, 6]) expect(ticks(without, n, 'Lethal Finisher'), `senza Flying Blade, incremento ${n}`).toHaveLength(0);
        const withBlade = dataOf(lethal(), 'Dart');
        expect(ticks(withBlade, 1, 'Lethal Finisher')).toHaveLength(1);
        expect(ticks(withBlade, 1, 'Lethal Finisher')[0].conditions).toEqual([]); // né item:melee né item:thrown da confermare: l'arma li decide
        for (const n of [2, 6]) expect(ticks(withBlade, n, 'Lethal Finisher'), `con Flying Blade, incremento ${n}`).toHaveLength(0);
    });

    it('in mischia (pugnale a incremento 0, e un\'arma solo da mischia) la spunta non porta la condizione del primo incremento (viene dal ramo `item:melee` e dal ramo lanciato mescolati)', () => {
        const c = lethal();
        const dagger = dataOf(c, 'Dagger');
        expect(ticks(dagger, 0, 'Lethal Finisher')[0].conditions).toEqual([]);
        const rapier = dataOf(c, 'Rapier');
        expect(ticks(rapier, 0, 'Lethal Finisher').length).toBeGreaterThan(0);
        for (const m of ticks(rapier, 0, 'Lethal Finisher')) expect(m.conditions).not.toContain('target:range-increment:1');
    });
});
