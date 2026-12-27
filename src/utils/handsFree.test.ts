import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { getFeats, getShields, getWeapons } from '../data/pf2e-loader';
import { HANDWRAPS_ITEM_ID, getHandsFree, getHandsFreeCounts } from './handsFree';
import { FIST_WEAPON_ID, HANDWRAPS_ID } from './fistStrike';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';
import { classifyAtom, getEffectiveToggles, setSituationToggle } from './situationalToggles';
import { classes, ancestries } from '../data';
import { getAncestries, getHeritages } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects } from './situationalEffects';
import { getClassFeatureStrikeDamage } from './classFeatureStrikes';
import { getEffectByName } from '../data/effectLibrary';
import { getAC } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const shield = (name: string) => getShields().find(s => s.name === name)!;
const held = (name: string, hands: 1 | 2, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const w = weapon(name);
    return { id: w.id, instanceId: `i-${w.id}-${hands}-${Math.random()}`, name: w.name, bulk: 1, wielded: { hands }, ...extra };
};
const build = (equipment: EquippedItem[] = [], extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), level: 5, equipment, ...extra } as Character);
const withShield = (name: string, equipment: EquippedItem[] = [], extra: Partial<Character> = {}) => build(equipment, { equippedShield: shield(name).id, ...extra });

/** The rules of a feat as the sheet reads them: the predicate of the rule at `index` (Foundry data, not a copy) */
const predicateOf = (featName: string, index: number): unknown => (getFeats().find(f => f.name === featName)!.rules as Array<{ predicate?: unknown }>)[index].predicate;
const outcome = (predicate: unknown, c: Character) => evaluateSheetPredicate(predicate, buildSheetFacts(c));

describe('mani libere: 2 meno le mani occupate', () => {
    it('nessuna arma: 2', () => {
        expect(getHandsFree(build())).toBe(2);
    });

    it('spada a una mano: 1; spada con presa a due mani: 0; arma a due mani: 0', () => {
        expect(getHandsFree(build([held('Longsword', 1)]))).toBe(1);
        expect(getHandsFree(build([held('Longsword', 2)]))).toBe(0);
        expect(getHandsFree(build([held('Greatsword', 2)]))).toBe(0);
    });

    it('spada + scudo: 0 (lo scudo equipaggiato occupa una mano, alzato o no)', () => {
        const c = withShield('Steel Shield', [held('Longsword', 1)]);
        expect(getHandsFree(c)).toBe(0);
        expect(getHandsFree({ ...c, shieldState: { currentHp: 20, raised: true } } as Character)).toBe(0);
        expect(getHandsFree(withShield('Steel Shield'))).toBe(1);
    });

    it('buckler e scudo temporaneo Hardlight non occupano la mano', () => {
        expect(getHandsFree(withShield('Buckler', [held('Longsword', 1)]))).toBe(1);
        expect(getHandsFree(withShield('Hardlight Barrier', [held('Longsword', 1)]))).toBe(1);
    });

    it('due armi a una mano: 0; mai sotto 0 (due armi + scudo)', () => {
        const twin = [held('Shortsword', 1), held('Dagger', 1)];
        expect(getHandsFree(build(twin))).toBe(0);
        expect(getHandsFree(withShield('Steel Shield', twin))).toBe(0);
    });

    it('tratto free-hand (gauntlet), fasce e pugno non occupano la mano', () => {
        expect(getHandsFree(build([held('Gauntlet', 1)]))).toBe(2);
        expect(getHandsFree(build([{ id: HANDWRAPS_ID, name: 'Handwraps', bulk: 0, wielded: { hands: 1 } }]))).toBe(2);
        expect(getHandsFree(build([{ id: FIST_WEAPON_ID, name: 'Fist', bulk: 0, wielded: { hands: 1 } }]))).toBe(2);
        // il gauntlet non conta, la spada accanto sì
        expect(getHandsFree(build([held('Gauntlet', 1), held('Longsword', 1)]))).toBe(1);
    });

    it('arma attaccata allo scudo (shield boss) non occupa una seconda mano', () => {
        expect(getHandsFree(withShield('Steel Shield', [held('Shield Boss', 1)]))).toBe(1);
    });

    it('voce concessa non attiva: non conta', () => {
        expect(getHandsFree(build([held('Greatsword', 2, { grantedInactive: true })]))).toBe(2);
    });

    it('la costante delle fasce del modulo foglia coincide con quella del colpo senz’armi', () => {
        expect(HANDWRAPS_ITEM_ID).toBe(HANDWRAPS_ID);
    });

    it('solo il buckler lascia la mano libera: baseItem buckler (Sapling Shield, War Mage’s Buckler), Gauntlet Buckler (foldaway); Klar, Dart Shield, Heavy Rondache e gli altri +1 la occupano', () => {
        for (const name of ['Buckler', 'Sapling Shield (Minor)', 'War Mage\'s Buckler', 'Gauntlet Buckler']) {
            expect(getHandsFree(withShield(name, [held('Longsword', 1)])), name).toBe(1);
        }
        for (const name of ['Klar', 'Dart Shield', 'Heavy Rondache', 'Caster\'s Targe', 'Razor Disc', 'Highhelm War Shield (Lesser)', 'Starfall Shield']) {
            expect(getHandsFree(withShield(name, [held('Longsword', 1)])), name).toBe(0);
        }
        // uno scudo senza baseItem e senza «buckler» nel nome occupa la mano
        const unique = getShields().find(s => !s.baseItem && !s.temporary && !/buckler/i.test(s.name))!;
        expect(getHandsFree(withShield(unique.name))).toBe(1);
    });

    it('hands-free:but-really conta anche le armi free-hand (Foundry reallyHeldCount); hands-free no: il resto è lo stesso numero', () => {
        const cases: Array<[string, Character, number, number]> = [
            ['nessuna arma', build(), 2, 2],
            ['gauntlet', build([held('Gauntlet', 1)]), 2, 1],
            ['stocco + gauntlet', build([held('Rapier', 1), held('Gauntlet', 1)]), 1, 0],
            ['spada + scudo', withShield('Steel Shield', [held('Longsword', 1)]), 0, 0],
            ['gauntlet + scudo', withShield('Steel Shield', [held('Gauntlet', 1)]), 1, 0],
        ];
        for (const [name, c, free, really] of cases) {
            expect(getHandsFreeCounts(c), name).toEqual({ free, really });
            const toggles = getEffectiveToggles(c);
            expect(toggles.has(`hands-free:${free}`) && toggles.has(`hands-free:but-really:${really}`), name).toBe(true);
        }
    });
});

describe('mani libere: il predicato si valuta col numero vero', () => {
    it('hands-free:N e hands-free:but-really:N decisi dall’equipaggiamento', () => {
        const none = build();
        const one = build([held('Longsword', 1)]);
        const zero = build([held('Greatsword', 2)]);
        expect(outcome('hands-free:2', none)).toBe('pass');
        expect(outcome('hands-free:2', one)).toBe('fail');
        expect(outcome('hands-free:1', one)).toBe('pass');
        expect(outcome('hands-free:0', zero)).toBe('pass');
        expect(outcome({ not: 'hands-free:0' }, zero)).toBe('fail');
        expect(outcome({ not: 'hands-free:0' }, one)).toBe('pass');
        expect(outcome('hands-free:but-really:1', one)).toBe('pass');
        expect(outcome({ gte: ['hands-free:but-really', 1] }, zero)).toBe('fail');
    });

    it('Dueling Parry: +2 solo con la mano libera (spada sola), non con spada + scudo né a due mani', () => {
        const upgrade = predicateOf('Dueling Parry', 0);
        const override = predicateOf('Dueling Parry', 1);
        expect(outcome(upgrade, build([held('Longsword', 1)]))).toBe('pass');
        expect(outcome(override, build([held('Longsword', 1)]))).toBe('fail');
        const sword = withShield('Steel Shield', [held('Longsword', 1)]);
        expect(outcome(upgrade, sword)).toBe('fail');
        expect(outcome(override, sword)).toBe('pass');
        expect(outcome(upgrade, build([held('Greatsword', 2)]))).toBe('fail');
        expect(outcome(override, build([held('Greatsword', 2)]))).toBe('pass');
    });

    it('Twin Parry: +2 con una mano libera, altrimenti solo con il tratto parry (parry-bonus-upgrade:yes)', () => {
        const upgrade = predicateOf('Twin Parry', 0);
        const twin = build([held('Shortsword', 1), held('Dagger', 1)]);
        expect(outcome(upgrade, twin)).not.toBe('pass');
        expect(outcome(upgrade, build([held('Shortsword', 1)]))).toBe('pass');
        // `parry-bonus-upgrade:yes` è una scelta dell'Effetto Parry: letta come scelta, l'upgrade passa
        const picked = { ...buildSheetFacts(twin), choiceOptions: { 'parry-bonus-upgrade': 'yes' } };
        expect(evaluateSheetPredicate(upgrade, picked)).toBe('pass');
    });

    it('Flowing Palm Deflection e Aldori Parry', () => {
        const palm = predicateOf('Flowing Palm Deflection', 0);
        expect(outcome(palm, build())).toBe('pass');
        expect(outcome(palm, build([held('Greatsword', 2)]))).toBe('fail');
        const aldori = predicateOf('Aldori Parry', 0);
        // hands-free:1 vero (una mano occupata), ma `aldori-dueling-sword` è una scelta dell'arma: resta condizionale
        expect(outcome(aldori, build([held('Longsword', 1)]))).toBe('conditional');
        expect(outcome(aldori, build([held('Greatsword', 2)]))).toBe('fail');
    });

    it('Laughing Shadow (privilegio): serve almeno una mano libera, mai con due mani occupate', () => {
        const rule = { gte: ['hands-free:but-really', 1] };
        expect(outcome(rule, build([held('Rapier', 1)]))).toBe('pass');
        expect(outcome(rule, build())).toBe('pass');
        expect(outcome(rule, withShield('Steel Shield', [held('Rapier', 1)]))).toBe('fail');
        // stocco + gauntlet (free-hand): la mano del gauntlet non è libera per `but-really`, mentre `hands-free` la conta libera
        const gauntlet = build([held('Rapier', 1), held('Gauntlet', 1)]);
        expect(outcome(rule, gauntlet)).toBe('fail');
        expect(outcome({ gte: ['hands-free', 1] }, gauntlet)).toBe('pass');
    });

    it('Laughing Shadow dal vivo: stocco + gauntlet, nessun +3 (la mano è presa dal tratto free-hand)', () => {
        const rapier = weapon('Rapier');
        const mage = (equipment: EquippedItem[]) => recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(k => k.name === 'Magus')!.id, level: 7, ancestryId: ancestries[0].id,
            classSpecializationId: 'study_laughing_shadow', activeToggles: ['self:effect:arcane-cascade'], equipment,
        } as Character);
        expect(getClassFeatureStrikeDamage(mage([held('Rapier', 1)]), rapier).optional.map(o => o.bonus)).toContain(3);
        expect(getClassFeatureStrikeDamage(mage([held('Rapier', 1), held('Gauntlet', 1)]), rapier).optional).toEqual([]);
    });
});

describe('mani libere: la spunta «oggetto in mano» toglie una mano', () => {
    it('gli atomi hands-free:N sono «gear»: decisi dalla scheda, mai chiesti', () => {
        for (const atom of ['hands-free:0', 'hands-free:1', 'hands-free:2', 'hands-free:but-really:1']) expect(classifyAtom(atom), atom).toBe('gear');
        expect(classifyAtom('held-object')).toBe('toggle');
    });

    it('additiva: mani vuote 2 → 1, spada 1 → 0, spada + scudo resta 0 (mai sotto 0); tolta, torna il numero dell’equipaggiamento', () => {
        const free = (c: Character) => [...getEffectiveToggles(c)].find(t => /^hands-free:\d$/.test(t));
        expect(free(build())).toBe('hands-free:2');
        expect(free(setSituationToggle(build(), 'held-object', true))).toBe('hands-free:1');
        const sword = build([held('Longsword', 1)]);
        expect(free(sword)).toBe('hands-free:1');
        const holding = setSituationToggle(sword, 'held-object', true);
        expect(free(holding)).toBe('hands-free:0');
        expect(outcome('hands-free:0', holding)).toBe('pass');
        expect(outcome({ gte: ['hands-free', 1] }, holding)).toBe('fail');
        expect(free(setSituationToggle(withShield('Steel Shield', [held('Longsword', 1)]), 'held-object', true))).toBe('hands-free:0');
        expect(free(setSituationToggle(holding, 'held-object', false))).toBe('hands-free:1');
    });

    it('le spunte hands-free:K salvate prima del cambio sono ignorate (nessuna migrazione)', () => {
        const stale = getEffectiveToggles({ ...build([held('Longsword', 1)]), activeToggles: ['hands-free:0', 'hands-free:2'] } as Character);
        expect([...stale].filter(t => /^hands-free:\d$/.test(t))).toEqual(['hands-free:1']);
        expect(outcome('hands-free:1', { ...build([held('Longsword', 1)]), activeToggles: ['hands-free:2'] } as Character)).toBe('pass');
    });
});

/**
 * La riga fissa «Oggetto in mano (non arma)» del pannello situazionale: compare solo quando una regola effettiva del personaggio legge le
 * mani libere (Desert Rat, Parata da Duello, Laughing Shadow...), toglie 1 mano libera, e nessun atomo hands-free:K viene mai chiesto.
 */
describe('mani libere: la riga «Oggetto in mano» del pannello', () => {
    const desertRat = (extra: Partial<Character> = {}) => {
        const h = getHeritages().find(x => x.name === 'Desert Rat')!;
        const ancestry = getAncestries().find(a => a.name === 'Ratfolk')!;
        return recalculateCharacter({ ...createEmptyCharacter(), level: 1, ancestryId: ancestry.id, heritageId: h.id, ...extra } as Character);
    };
    const groups = (c: Character) => collectSituationalEffects(c).groups;
    const handRows = (c: Character) => groups(c).filter(g => g.toggle === 'held-object' || /^hands-free:/.test(g.toggle));
    const magus = (extra: Partial<Character> = {}) => recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(k => k.name === 'Magus')!.id, level: 7, ancestryId: ancestries[0].id,
        classSpecializationId: 'study_laughing_shadow', activeToggles: ['self:effect:arcane-cascade'], ...extra,
    } as Character);

    it('Desert Rat: una sola riga «held-object», spenta a mani vuote (30 ft); accesa: 25 ft; nessuna riga hands-free:K', () => {
        const c = desertRat();
        expect(handRows(c).map(g => [g.toggle, g.on])).toEqual([['held-object', false]]);
        expect(c.speed.land).toBe(30);
        const holding = recalculateCharacter(setSituationToggle(c, 'held-object', true));
        expect(handRows(holding).map(g => [g.toggle, g.on])).toEqual([['held-object', true]]);
        expect(holding.speed.land).toBe(25);
        // tolta la spunta torna 30
        expect(recalculateCharacter(setSituationToggle(holding, 'held-object', false)).speed.land).toBe(30);
    });

    it('Magus Laughing Shadow: la riga c’è; con una spada a una mano e l’oggetto in mano non resta nessuna mano libera e il +3 non è offerto', () => {
        const rapier = getWeapons().find(w => w.name === 'Rapier')!;
        const armed = magus({ equipment: [{ id: rapier.id, instanceId: 'rp', name: rapier.name, bulk: 1, wielded: { hands: 1 } }] });
        expect(handRows(armed).map(g => g.toggle)).toEqual(['held-object']);
        expect(getClassFeatureStrikeDamage(armed, rapier).optional.map(o => o.bonus)).toContain(3);
        const holding = recalculateCharacter(setSituationToggle(armed, 'held-object', true));
        expect(getClassFeatureStrikeDamage(holding, rapier).optional).toEqual([]);
    });

    it('chi non ha nessuna regola che legge le mani libere non vede la riga', () => {
        expect(handRows(recalculateCharacter(build()))).toEqual([]);
        expect(handRows(recalculateCharacter({ ...build([held('Longsword', 1)]), classId: classes.find(k => k.name === 'Fighter')!.id } as Character))).toEqual([]);
    });

    it('spunte hands-free:K salvate prima del cambio: ignorate (Desert Rat con arma a due mani resta a 25 ft); con le mani già occupate la riga non cambierebbe nulla e non compare', () => {
        const stale = desertRat({ equipment: [{ ...held('Greatsword', 2) }], activeToggles: ['hands-free:2'] });
        expect(stale.speed.land).toBe(25);
        expect(handRows(stale)).toEqual([]);
    });

    describe('compare solo quando può cambiare qualcosa adesso', () => {
        const parryId = () => getEffectByName('Parry')!.id;
        const fighter = (featNames: Array<[string, number]>, parry: boolean, equipment: EquippedItem[] = [], extra: Partial<Character> = {}) => recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(k => k.name === 'Fighter')!.id, level: 8, ancestryId: ancestries.find(a => a.name === 'Dwarf')!.id,
            feats: featNames.map(([name, level]) => { const f = getFeats().find(x => x.name === name)!; return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class' }; }),
            activeEffects: parry ? [{ id: 'e', effectId: parryId() }] : [], equipment, ...extra,
        } as Character);

        it('Parata da Duello: la riga solo con l’effetto Parata acceso e la spada sola (la mano può cambiare il bonus)', () => {
            expect(handRows(fighter([['Dueling Parry', 2]], true, [held('Longsword', 1)])).map(g => g.toggle)).toEqual(['held-object']);
            expect(handRows(fighter([['Dueling Parry', 2]], false, [held('Longsword', 1)]))).toEqual([]);
        });

        it('B01: con l’effetto «Parata da Duello» (dal catalogo +Bonus) acceso la riga «Oggetto in mano» compare e, accesa, toglie il +2 alla CA', () => {
            const duelingId = getEffectByName('Dueling Parry')!.id;
            const withEffect = fighter([['Dueling Parry', 2]], false, [held('Longsword', 1)], { activeEffects: [{ id: 'd', effectId: duelingId }] });
            expect(handRows(withEffect).map(g => g.toggle)).toEqual(['held-object']);
            const holding = recalculateCharacter(setSituationToggle(withEffect, 'held-object', true));
            expect(getAC(holding, calculateConditionPenalties([]))).toBe(getAC(withEffect, calculateConditionPenalties([])) - 2);
        });

        it('Parata da Duello con spada + scudo o a due mani: nessuna mano libera in ogni caso, nessuna riga', () => {
            expect(handRows(fighter([['Dueling Parry', 2]], true, [held('Longsword', 1)], { equippedShield: shield('Steel Shield').id }))).toEqual([]);
            expect(handRows(fighter([['Dueling Parry', 2]], true, [held('Greatsword', 2)]))).toEqual([]);
        });

        it('Parata Aldori resta senza riga (aspetta `aldori-dueling-sword`, un fatto dell’arma che la scheda non decide)', () => {
            expect(handRows(fighter([['Aldori Parry', 4]], true, [held('Longsword', 1)]))).toEqual([]);
            expect(handRows(fighter([['Aldori Parry', 4]], true))).toEqual([]);
        });
    });
});
