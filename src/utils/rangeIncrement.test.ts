/**
 * Incrementi di gittata (Player Core, Range): «Attack rolls beyond a weapon's range increment take a –2 penalty for each additional multiple of that
 * increment between you and the target. Attacks beyond the sixth range increment are impossible.» Il giocatore dichiara l'incremento sul tiro; i talenti
 * cambiano la penalita' (Triangulate: nessuna al 2° con balestra o arma da fuoco, -3 al 3°, -5, -7, -9; Far Throw: -1 per incremento con un'arma da lancio;
 * Distant Archer: -1 in meno con un arco; Unerring Shot, Shootist's Edge, Hunt Prey / Masterful Hunter / Legendary Shot: ignorano fino a un certo incremento).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries } from '../data';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getWeaponProficiencyRankForWeapon } from './weaponFamiliarity';
import { getWeaponAttackBonus, isRangedWeapon } from './pf2e-math';
import {
    DEFAULT_RANGE_RULES, MAX_RANGE_INCREMENTS, asThrownWeapon, attackRangePenalty, buildWeaponRangeRoll, combineRangeRules, defaultRangeIncrement, getRangePenaltyRules, getWeaponRange, hasRangeIncrement, rangePenaltyFor, type RangePenaltyRules,
} from './weaponRange';

const penalties = (rules: RangePenaltyRules) => [1, 2, 3, 4, 5, 6].map(n => rangePenaltyFor(n, rules));
const featEntry = (name: string, level?: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: level ?? (Number(f.level) || 1), source: 'class', slotType: 'class' };
};
const weaponOf = (pick: (w: ReturnType<typeof getWeapons>[number]) => boolean) => getWeapons().find(pick)!;
const shortbow = () => weaponOf(w => w.name === 'Shortbow');
const crossbow = () => weaponOf(w => String(w.group).toLowerCase() === 'crossbow');
const firearm = () => weaponOf(w => String(w.group).toLowerCase() === 'firearm');
const dagger = () => weaponOf(w => w.name === 'Dagger');
const build = (cls: string, level: number, feats: CharacterFeat[] = [], over: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats, ...over } as Character);

describe('la penalita\' per incremento', () => {
    it('regola di base: 0, -2, -4, -6, -8, -10; oltre il sesto incremento il tiro e\' impossibile (null)', () => {
        expect(penalties(DEFAULT_RANGE_RULES)).toEqual([0, -2, -4, -6, -8, -10]);
        expect(MAX_RANGE_INCREMENTS).toBe(6);
        expect(rangePenaltyFor(7, DEFAULT_RANGE_RULES)).toBeNull();
        expect(rangePenaltyFor(0, DEFAULT_RANGE_RULES)).toBeNull();
    });

    it('«ignora fino al 2°» non sposta la scala: al 3° resta -4; non supera mai 0', () => {
        expect(penalties({ step: 2, plus: 0, ignoreUpTo: 2 })).toEqual([0, 0, -4, -6, -8, -10]);
        expect(penalties({ step: 2, plus: 0, ignoreUpTo: 99 })).toEqual([0, 0, 0, 0, 0, 0]);
        // una penalita' che sale sopra lo zero si ferma a 0 (+3: -2 → +1 → 0), il resto scende lungo la stessa scala
        expect(penalties({ step: 2, plus: 3, ignoreUpTo: 0 })).toEqual([0, 0, -1, -3, -5, -7]);
    });

    it('Triangulate (description): nessuna penalita\' al 2°, -3 al 3°, -5, -7, -9', () => {
        expect(penalties({ step: 2, plus: 1, ignoreUpTo: 2 })).toEqual([0, 0, -3, -5, -7, -9]);
    });

    it('Far Throw: -1 per incremento (-1, -2, -3...) invece di -2', () => {
        expect(penalties({ step: 1, plus: 0, ignoreUpTo: 0 })).toEqual([0, -1, -2, -3, -4, -5]);
    });

    it('un\'arma da lancio usabile in mischia (canMelee): incremento 0 = Colpo in mischia, nessuna penalita\'; senza canMelee lo 0 non e\' valido', () => {
        const melee = { incrementFt: 10, rules: DEFAULT_RANGE_RULES, canMelee: true };
        expect(defaultRangeIncrement(melee)).toBe(0);
        expect(attackRangePenalty(melee, 0)).toBe(0);
        expect(attackRangePenalty(melee, 3)).toBe(-4);
        expect(defaultRangeIncrement({ incrementFt: 60, rules: DEFAULT_RANGE_RULES })).toBe(1);
        expect(attackRangePenalty({ incrementFt: 60, rules: DEFAULT_RANGE_RULES }, 0)).toBeNull();
    });

    it('combineRangeRules: il piu\' alto, mai la somma', () => {
        const a: RangePenaltyRules = { step: 2, plus: 1, ignoreUpTo: 2 };
        expect(combineRangeRules(a, [{ ignoreUpTo: 2, plus: 1 }, { ignoreUpTo: 3 }])).toEqual({ step: 2, plus: 1, ignoreUpTo: 3 });
        expect(combineRangeRules(DEFAULT_RANGE_RULES, [])).toEqual(DEFAULT_RANGE_RULES);
    });
});

describe('regole di gittata del personaggio (sempre vere)', () => {
    it('senza talenti: la regola di base per ogni arma', () => {
        const c = build('Fighter', 5);
        for (const w of [shortbow(), crossbow(), firearm(), dagger()]) expect(getRangePenaltyRules(c, w)).toEqual(DEFAULT_RANGE_RULES);
    });

    it('Far Throw (Ladro 6): solo per le armi da lancio', () => {
        const c = build('Rogue', 6, [featEntry('Far Throw')]);
        expect(penalties(getRangePenaltyRules(c, dagger()))).toEqual([0, -1, -2, -3, -4, -5]);
        expect(penalties(getRangePenaltyRules(c, shortbow()))).toEqual([0, -2, -4, -6, -8, -10]);
    });

    it('Distant Archer (Centauro 5): -1 in meno con un arco (-1, -3, -5...), non con una balestra', () => {
        const c = build('Fighter', 5, [featEntry('Distant Archer')], { ancestryId: ancestries.find(a => a.name === 'Centaur')?.id });
        expect(penalties(getRangePenaltyRules(c, shortbow()))).toEqual([0, -1, -3, -5, -7, -9]);
        expect(penalties(getRangePenaltyRules(c, crossbow()))).toEqual([0, -2, -4, -6, -8, -10]);
    });

    it('Unerring Shot (Pistolero 18, maestria con l\'arma): nessuna penalita\' di incremento; senza maestria nulla', () => {
        const c = build('Gunslinger', 18, [featEntry('Unerring Shot')]);
        expect(penalties(getRangePenaltyRules(c, firearm()))).toEqual([0, 0, 0, 0, 0, 0]);
        // senza la maestria con l'arma (un Mago con lo stesso talento): la regola di base
        const wizard = build('Wizard', 18, [featEntry('Unerring Shot')]);
        expect(getWeaponProficiencyRankForWeapon(wizard, shortbow())).toBeLessThan(6);
        expect(penalties(getRangePenaltyRules(wizard, shortbow()))).toEqual([0, -2, -4, -6, -8, -10]);
    });

    it('Shootist\'s Edge (Pistolero 17, maestria): ignora il 2° e il 3° incremento; sotto il 17 no', () => {
        expect(penalties(getRangePenaltyRules(build('Gunslinger', 17), firearm()))).toEqual([0, 0, 0, -6, -8, -10]);
        expect(penalties(getRangePenaltyRules(build('Gunslinger', 16), firearm()))).toEqual([0, -2, -4, -6, -8, -10]);
    });

    it('Hunt Prey (Ranger), Masterful Hunter (17) e Legendary Shot (20) con la spunta sulla preda: 2°, 3°, 5° incremento', () => {
        const prey = (c: Character) => recalculateCharacter(setSituationToggle(c, 'self:effect:hunt-prey', true));
        expect(penalties(getRangePenaltyRules(prey(build('Ranger', 5)), shortbow()))).toEqual([0, 0, -4, -6, -8, -10]);
        // senza la spunta nessuna penalita' ignorata
        expect(penalties(getRangePenaltyRules(build('Ranger', 5), shortbow()))).toEqual([0, -2, -4, -6, -8, -10]);
        expect(penalties(getRangePenaltyRules(prey(build('Ranger', 20, [featEntry('Legendary Shot')])), shortbow()))).toEqual([0, 0, 0, 0, 0, -10]);
    });
});

describe('armi da lancio e archi: l\'incremento e il massimo', () => {
    it('un pugnale (thrown-10) ha un incremento di 10 ft e un massimo di 60 ft; Far Throw non lo cambia (cambia la penalita\')', () => {
        const c = build('Rogue', 6, [featEntry('Far Throw')]);
        expect(hasRangeIncrement(dagger())).toBe(true);
        expect(getWeaponRange(c, dagger())).toMatchObject({ increment: 10, max: 60 });
    });

    it('Far Shot raddoppia l\'incremento (e il massimo), la scala delle penalita\' resta quella di base', () => {
        const c = build('Ranger', 4, [featEntry('Far Shot')]);
        const bow = shortbow();
        expect(getWeaponRange(c, bow).increment).toBe((bow.range ?? 0) * 2);
        expect(penalties(getRangePenaltyRules(c, bow))).toEqual([0, -2, -4, -6, -8, -10]);
    });
});

describe('buildWeaponRangeRoll (i dati di gittata della finestra, dati veri): canMelee solo per le armi da mischia che si possono lanciare', () => {
    const c = build('Fighter', 5);
    it('pugnale (mischia + lanciata): canMelee; arco, balestra, arma da fuoco, giavellotto, dardo: no', () => {
        expect(buildWeaponRangeRoll(c, dagger())?.canMelee).toBe(true);
        expect(buildWeaponRangeRoll(c, dagger())?.incrementFt).toBe(10);
        for (const w of [shortbow(), crossbow(), firearm(), weaponOf(x => x.name === 'Javelin'), weaponOf(x => x.name === 'Dart')]) {
            const r = buildWeaponRangeRoll(c, w);
            expect(r, w.name).toBeDefined();
            expect(r!.canMelee, w.name).toBeUndefined();
        }
    });

    it('ogni arma con incremento che isRangedWeapon dice a distanza non ha canMelee; una spada (senza incremento) non ha dati di gittata', () => {
        const withIncrement = getWeapons().filter(x => hasRangeIncrement(x));
        expect(withIncrement.some(x => isRangedWeapon(x))).toBe(true);
        for (const w of withIncrement.filter(x => isRangedWeapon(x))) expect(buildWeaponRangeRoll(c, w)?.canMelee, w.name).toBeUndefined();
        expect(buildWeaponRangeRoll(c, weaponOf(x => x.name === 'Longsword'))).toBeUndefined();
    });

    it('casi positivi: le armi da mischia lanciabili (Light Hammer, Spear, Trident, Starknife, Dagger) hanno canMelee e l\'incremento del lancio', () => {
        for (const name of ['Light Hammer', 'Spear', 'Trident', 'Starknife', 'Dagger']) {
            const w = weaponOf(x => x.name === name);
            expect(isRangedWeapon(w), name).toBe(false);
            const r = buildWeaponRangeRoll(c, w);
            expect(r?.canMelee, name).toBe(true);
            expect(r?.incrementFt, name).toBeGreaterThan(0);
        }
    });

    it('un\'arma con la sola gittata della tabella di ripiego (Hardened Harrow Deck: lanciata come un dardo) non e\' un\'arma da mischia', () => {
        const deck = weaponOf(x => x.name === 'Hardened Harrow Deck');
        expect(isRangedWeapon(deck)).toBe(false);
        const r = buildWeaponRangeRoll(c, deck);
        expect(r).toBeDefined();
        expect(r!.canMelee).toBeUndefined();
    });

    it('un\'arma da mischia lanciata e\' un Colpo a distanza: Destrezza (non Forza); con Forza alta e Destrezza bassa il bonus differisce, e con i dati veri l\'arma lanciata e\' a distanza', () => {
        const hammer = weaponOf(x => x.name === 'Light Hammer');
        // i punteggi si fissano dopo il ricalcolo (che li ricostruisce dagli aumenti): il bonus legge solo `abilityScores`
        const withScores = (str: number, dex: number): Character => ({ ...build('Fighter', 5), abilityScores: { str, dex, con: 10, int: 10, wis: 10, cha: 10 } as Character['abilityScores'] });
        const strong = withScores(18, 10);
        const thrown = asThrownWeapon(hammer);
        expect(isRangedWeapon(thrown)).toBe(true);
        expect(isRangedWeapon(hammer)).toBe(false);
        expect(getWeaponAttackBonus(strong, hammer)).toBeGreaterThan(getWeaponAttackBonus(strong, thrown));
        expect(getWeaponAttackBonus(strong, hammer) - getWeaponAttackBonus(strong, thrown)).toBe(4 - 0); // For +4, Des +0
        const nimble = withScores(10, 18);
        expect(getWeaponAttackBonus(nimble, thrown) - getWeaponAttackBonus(nimble, hammer)).toBe(4); // Des +4 contro For +0 (Light Hammer non e' finesse)
    });
});

describe('Triangulate: una spunta sul tiro, solo con balestra o arma da fuoco', () => {
    const feat = [featEntry('Sniping Duo Dedication'), featEntry('Triangulate')];
    const ticks = (c: Character, w: ReturnType<typeof getWeapons>[number]) => getWeaponOptionalModifiers(c, w, undefined, undefined, 'k').filter(m => m.rangeRule);

    it('con il talento: la spunta compare su balestra e arma da fuoco, con la regola 2° incremento libero e +1', () => {
        const c = build('Fighter', 8, feat);
        for (const w of [crossbow(), firearm()]) {
            const [m, ...rest] = ticks(c, w);
            expect(rest).toHaveLength(0);
            expect(m.rangeRule).toEqual({ ignoreUpTo: 2, plus: 1 });
            expect(m.name).toBe('Triangulate');
            expect(m.bonus).toBe(0);
        }
    });

    it('mai su un arco, un\'arma da lancio o in mischia; senza il talento nessuna spunta', () => {
        const c = build('Fighter', 8, feat);
        expect(ticks(c, shortbow())).toHaveLength(0);
        expect(ticks(c, dagger())).toHaveLength(0);
        expect(ticks(build('Fighter', 8), crossbow())).toHaveLength(0);
    });

    it('il talento sopra il livello del personaggio non da nulla (resta nella scheda)', () => {
        const c = build('Fighter', 3, [featEntry('Sniping Duo Dedication', 2), featEntry('Triangulate', 4)]);
        expect(c.feats?.some(f => f.level === 4)).toBe(true);
        expect(ticks(c, crossbow())).toHaveLength(0);
    });

    it('armata, la spunta porta la scala di Triangulate (con la penalita\' di base ignorata fino al 2°)', () => {
        const c = build('Fighter', 8, feat);
        const [m] = ticks(c, crossbow());
        expect(penalties(combineRangeRules(getRangePenaltyRules(c, crossbow()), [m.rangeRule!]))).toEqual([0, 0, -3, -5, -7, -9]);
    });
});
