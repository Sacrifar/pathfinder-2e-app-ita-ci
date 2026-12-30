import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Buff, Character } from '../types/character';
import { getWeapons } from '../data/pf2e-loader';
import { calculateDamageBreakdown, formatDamageInline } from './damageBreakdown';
import { calculateWeaponAttack, calculateWeaponDamage, getWeaponDamageParts, getWeaponAttackAbility, getWeaponAttackBonus } from './pf2e-math';
import { getStrikeExistingBonuses } from './strikeData';
import { classes } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getStrikeDamageSources } from './strikeDamageSources';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getWeaponDamageDiceCount } from './fighterStrikeModifiers';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';

const buff = (id: string, selector: Buff['selector'], type: Buff['type'], bonus: number): Buff =>
    ({ id, name: id, selector, type, bonus } as Buff);

const mk = (conditions: { id: string; value?: number }[], buffs: Buff[] = []): Character => ({
    ...createEmptyCharacter(),
    level: 5,
    abilityScores: { str: 14, dex: 14, con: 10, int: 10, wis: 10, cha: 10 },
    conditions,
    buffs,
});

const longsword = getWeapons().find(w => w.name === 'Longsword')!;
const shortbow = getWeapons().find(w => w.name === 'Shortbow')!;
const javelin = getWeapons().find(w => w.name === 'Javelin')!;

/** Modificatore piatto dell'ultima formula "XdY + N" / "XdY - N" del totale. */
const flat = (total: string): number => {
    const m = total.match(/^\d+d\d+(?: ([+-]) (\d+))?$/);
    return m && m[1] ? (m[1] === '-' ? -1 : 1) * Number(m[2]) : 0;
};

describe('Indebolito sui danni (damageBreakdown)', () => {
    it('arma da mischia con For: Indebolito 2 toglie 2 ai danni', () => {
        const base = calculateDamageBreakdown(mk([]), longsword);
        const weak = calculateDamageBreakdown(mk([{ id: 'enfeebled', value: 2 }]), longsword);
        expect(flat(weak.total)).toBe(flat(base.total) - 2);
        // la riga mostrata sulla scheda deve includere la penalità
        expect(formatDamageInline(weak)).toBe('1d8 slashing');
        expect(formatDamageInline(base)).toBe('1d8+2 slashing');
    });

    it('arma da mischia con For: stesso totale del calcolo del tiro (calculateWeaponDamage)', () => {
        const c = mk([{ id: 'enfeebled', value: 2 }]);
        expect(calculateDamageBreakdown(c, longsword).total.replace(/\s/g, '')).toBe(calculateWeaponDamage(c, longsword).replace(/\s/g, ''));
    });

    it('arma a distanza senza For (arco): Indebolito 2 non cambia i danni', () => {
        const base = calculateDamageBreakdown(mk([]), shortbow);
        const weak = calculateDamageBreakdown(mk([{ id: 'enfeebled', value: 2 }]), shortbow);
        expect(weak.total).toBe(base.total);
        expect(formatDamageInline(weak)).toBe(formatDamageInline(base));
    });

    it('arma da lancio (Forza ai danni): Indebolito 2 toglie 2', () => {
        const base = calculateDamageBreakdown(mk([]), javelin);
        const weak = calculateDamageBreakdown(mk([{ id: 'enfeebled', value: 2 }]), javelin);
        expect(flat(weak.total)).toBe(flat(base.total) - 2);
    });

    it('arma propulsiva: For −2 → −2 (intera), For +4 → +2 (metà), nella riga e nel tiro', () => {
        const sling = getWeapons().find(w => w.traits.includes('propulsive') && w.range !== null && w.range > 0)!;
        expect(sling).toBeTruthy();
        const withStr = (str: number): Character => ({ ...mk([]), abilityScores: { ...mk([]).abilityScores, str } });
        for (const [str, expected] of [[6, -2], [18, 2]] as const) {
            const c = withStr(str);
            const dice = calculateDamageBreakdown(withStr(10), sling).total;
            expect(flat(calculateDamageBreakdown(c, sling).total) - flat(dice)).toBe(expected);
            expect(calculateDamageBreakdown(c, sling).total.replace(/\s/g, '')).toBe(calculateWeaponDamage(c, sling).replace(/\s/g, ''));
        }
    });

    it('niente doppio conteggio: Indebolito 2 + buff -1 di stato ai danni vale -2, non -3', () => {
        const base = calculateDamageBreakdown(mk([]), longsword);
        const c = mk([{ id: 'enfeebled', value: 2 }], [buff('b', 'damage', 'status', -1)]);
        expect(flat(calculateDamageBreakdown(c, longsword).total)).toBe(flat(base.total) - 2);
    });

    describe('Ladro (Thief): Des al posto di For ai danni con arma finesse in mischia', () => {
        const rapier = getWeapons().find(w => w.name === 'Rapier')!;
        const thief = (conditions: { id: string; value?: number }[], scores: { str: number; dex: number }, racket = 'racket_thief'): Character => ({
            ...mk(conditions),
            classId: getClassIdByName('Rogue')!,
            classSpecializationId: racket,
            abilityScores: { ...mk([]).abilityScores, ...scores },
        });
        const same = (c: Character) => calculateDamageBreakdown(c, rapier).total.replace(/\s/g, '') === calculateWeaponDamage(c, rapier).replace(/\s/g, '');

        it('Maldestro e Ingombrato seguono il danno Des e tengono la peggiore penalità di stato', () => {
            const c = thief([{ id: 'clumsy', value: 2 }], { str: 10, dex: 18 });
            expect.soft(formatDamageInline(calculateDamageBreakdown(c, rapier))).toBe('1d6+2 piercing');
            expect.soft(getStrikeExistingBonuses(c, rapier).damage).toContainEqual({ type: 'status', bonus: -2, selector: 'damage' });
            expect.soft(calculateWeaponDamage({ ...c, conditions: [], encumberedByBulk: true }, rapier)).toBe('1d6 + 3');
            for (const n of [-1, -3]) {
                const pg = { ...c, buffs: [buff('b', 'damage', 'status', n)] };
                expect.soft(flat(calculateWeaponDamage(pg, rapier))).toBe(4 + Math.min(-2, n));
            }
            expect(calculateWeaponDamage(c, shortbow)).toBe(shortbow.damage);
        });

        it('accurata e Thief, la caratteristica migliore dopo le penalità per ciascun tiro', () => {
            const pg = thief([], { str: 20, dex: 18 }, 'racket_ruffian');
            const weak = { ...pg, conditions: [{ id: 'enfeebled', value: 2 }] };
            expect.soft(getWeaponAttackAbility(weak, rapier)).toBe('dex');
            expect.soft(getWeaponAttackBonus(weak, rapier)).toBe(getWeaponAttackBonus(pg, rapier) - 1);
            expect.soft(getStrikeExistingBonuses(weak, rapier).attack).toEqual([]);
            expect(getWeaponAttackAbility(weak, rapier, 'str')).toBe('str');
            expect(calculateWeaponDamage(weak, rapier)).toBe('1d6 + 3');
            const clumsy = thief([{ id: 'clumsy', value: 2 }], { str: 18, dex: 20 }, 'racket_ruffian');
            expect.soft(getWeaponAttackAbility(clumsy, rapier)).toBe('str');
            expect(getWeaponAttackAbility({ ...clumsy, conditions: [...clumsy.conditions, { id: 'frightened', value: 3 }] }, rapier)).toBe('dex');
            const ladro = thief(clumsy.conditions, { str: 16, dex: 18 });
            expect(getWeaponAttackAbility(ladro, rapier)).toBe('str');
            expect(calculateWeaponDamage(ladro, rapier)).toBe('1d6 + 3');
            expect(getStrikeExistingBonuses(ladro, rapier).damage).toEqual([]);
            const forte = thief([{ id: 'enfeebled', value: 2 }], { str: 18, dex: 16 });
            expect(calculateWeaponDamage(forte, rapier)).toBe('1d6 + 3');
        });

        it('stocco, il bonus di oggetto Des compete con la potenza e non modifica il danno', () => {
            const c = thief([{ id: 'clumsy', value: 2 }], { str: 16, dex: 18 });
            const pg = { ...c, buffs: [buff('argento', 'dex-attack', 'item', 2)] };
            expect.soft(getWeaponAttackAbility(pg, rapier)).toBe('dex');
            expect.soft(getWeaponAttackBonus(pg, rapier)).toBe(getWeaponAttackBonus(c, rapier) + 1);
            expect.soft(getStrikeExistingBonuses(pg, rapier).attack).toContainEqual({ type: 'item', bonus: 2, selector: 'attack' });
            expect(getStrikeExistingBonuses(pg, rapier, { potencyRune: 2 }).attack).toEqual([{ type: 'item', bonus: 2, selector: 'attack' }]);
            expect(calculateWeaponDamage(pg, rapier)).toBe('1d6 + 3');
        });

        it('Thief, il cumulo di stato e il bonus specifico entrano nel confronto dei danni', () => {
            const c = thief([{ id: 'clumsy', value: 2 }], { str: 16, dex: 18 });
            const pg = { ...c, buffs: [buff('specifico', 'dex-damage', 'item', 2)] };
            expect.soft(calculateWeaponDamage(pg, rapier)).toBe('1d6 + 4');
            expect.soft(formatDamageInline(calculateDamageBreakdown(pg, rapier))).toBe('1d6+4 piercing');
            expect.soft(getStrikeExistingBonuses(pg, rapier).damage).toContainEqual({ type: 'item', bonus: 2, selector: 'damage' });
            expect(getWeaponDamageParts({ ...c, buffs: [buff('stato', 'damage', 'status', -3)] }, rapier)?.abilityKind).toBe('dexterity');
        });

        it('stocco, For 10 / Des 18: il danno usa Des (+4) sia nella riga sia nel tiro', () => {
            const c = thief([], { str: 10, dex: 18 });
            expect(rapier.traits).toContain('finesse');
            expect(calculateDamageBreakdown(c, rapier).total).toBe('1d6 + 4');
            expect(calculateWeaponDamage(c, rapier)).toBe('1d6 + 4');
        });

        it('stocco, Indebolito 2: i danni NON perdono 2 (il modificatore è Des), riga e tiro', () => {
            const base = thief([], { str: 10, dex: 18 });
            const weak = thief([{ id: 'enfeebled', value: 2 }], { str: 10, dex: 18 });
            expect(calculateDamageBreakdown(weak, rapier).total).toBe(calculateDamageBreakdown(base, rapier).total);
            expect(calculateWeaponDamage(weak, rapier)).toBe(calculateWeaponDamage(base, rapier));
            expect(same(weak)).toBe(true);
        });

        it('Ladro con For migliore di Des: resta la Forza e Indebolito 2 toglie 2', () => {
            const base = thief([], { str: 18, dex: 14 });
            const weak = thief([{ id: 'enfeebled', value: 2 }], { str: 18, dex: 14 });
            expect(flat(calculateDamageBreakdown(weak, rapier).total)).toBe(flat(calculateDamageBreakdown(base, rapier).total) - 2);
            expect(same(weak)).toBe(true);
        });

        it('altro racket (Brutale): lo stocco usa la Forza, Indebolito 2 toglie 2', () => {
            const base = thief([], { str: 10, dex: 18 }, 'racket_ruffian');
            const weak = thief([{ id: 'enfeebled', value: 2 }], { str: 10, dex: 18 }, 'racket_ruffian');
            expect(calculateDamageBreakdown(base, rapier).total).toBe('1d6');
            expect(flat(calculateDamageBreakdown(weak, rapier).total)).toBe(-2);
            expect(same(weak)).toBe(true);
        });

        it('attacco accurato che usa Des: Indebolito non tocca l\'attacco, la penalità di Des sì', () => {
            const base = thief([], { str: 10, dex: 18 });
            const weak = thief([{ id: 'enfeebled', value: 2 }], { str: 10, dex: 18 });
            expect(calculateWeaponAttack(weak, rapier)[0]).toBe(calculateWeaponAttack(base, rapier)[0]);
            const clumsy = thief([{ id: 'clumsy', value: 2 }], { str: 10, dex: 18 });
            expect(calculateWeaponAttack(clumsy, rapier)[0]).toBe(calculateWeaponAttack(base, rapier)[0] - 2);
        });
    });

    it('arma a distanza: un buff -1 di stato ai danni resta, Indebolito no', () => {
        const base = calculateDamageBreakdown(mk([]), shortbow);
        const c = mk([{ id: 'enfeebled', value: 2 }], [buff('b', 'damage', 'status', -1)]);
        expect(flat(calculateDamageBreakdown(c, shortbow).total)).toBe(flat(base.total) - 1);
    });
});

it('cerbottana e bomba da 4, un dado per i privilegi e per la spunta per dado, zero dadi tirati', () => {
    const c = mk([]);
    for (const name of ['Blowgun', 'Redpitch Bomb (Major)']) {
        const w = getWeapons().find(w => w.name === name)!;
        const arma = { ...w, traits: [...w.traits, 'forceful'] };
        const s = getStrikeDamageSources(c, arma, false, {});
        expect.soft(s.parts).toMatchObject({ diceCount: 0, die: 0, baseFixed: name === 'Blowgun' ? 1 : 4 });
        expect.soft(s.ruleDice.strikeWeapon.damageDice).toBe(1);
        expect.soft(getWeaponDamageDiceCount(c, arma)).toBe(1);
        const ginnasta = { ...c, classId: getClassIdByName('Swashbuckler')!, classSpecializationId: 'style_gymnast', level: 9 };
        const conPanache = setSituationToggle(ginnasta, 'self:effect:panache', true);
        const bonus = (a: typeof arma) => getWeaponOptionalModifiers(conPanache, a, undefined, undefined, w.id).find(m => m.id.includes('gymnast-exemplary-finisher'));
        expect.soft(bonus(arma)).toBeUndefined();
        // Keep the fixed-damage probe on a Strike eligible for a finisher.
        const finale = bonus({ ...arma, range: null, traits: [...arma.traits, 'agile'] });
        expect.soft(finale?.bonus).toBe(2);
        const taumaturgo = recalculateCharacter(setSituationToggle({ ...c, classId: getClassIdByName('Thaumaturge')! }, 'implement-held', true));
        expect.soft(calculateWeaponDamage(taumaturgo, arma)).toBe(String(s.parts!.baseFixed + 2));
        expect.soft(calculateDamageBreakdown(taumaturgo, arma).total).toBe(String(s.parts!.baseFixed + 2));
        const tick = getWeaponOptionalModifiers(c, arma, undefined, undefined, w.id).find(m => m.id.includes('trait-forceful-2'));
        expect.soft(tick?.bonus).toBe(1);
    }
});

it('senza danno diretto, nessuna base né bonus ai danni anche con Inno e personalizzazione', () => {
    const c = mk([], [buff('inno', 'damage', 'status', 1)]);
    for (const w of getWeapons().filter(w => /^0(null)?$/.test(w.damage))) {
        const s = getStrikeDamageSources(c, w, false, { customization: { bonusDamage: 2 } });
        expect.soft(s.parts, w.name).toBeNull();
        expect.soft(s.ruleDice.strikeWeapon.damageDice, w.name).toBe(0);
    }
    const colla = getWeapons().find(w => w.name === 'Glue Bomb (Lesser)')!;
    expect.soft(calculateDamageBreakdown(c, colla).base).toEqual([]);
    expect.soft(formatDamageInline(calculateDamageBreakdown(c, colla))).toBe('');
    expect.soft(getStrikeExistingBonuses(c, colla).damage).toEqual([]);
});

it('R14 il danno personalizzato a segno ha un tipo proprio e non dà dadi alla Bomba di Colla', () => {
    const c = mk([]);
    const w = getWeapons().find(w => w.name === 'Glue Bomb (Lesser)')!;
    const dettaglio = (amount: string, damageType = 'fire') => calculateDamageBreakdown(c, w, false, {
        id: w.id, name: w.name, bulk: 0, customization: { extraDamage: [{ id: 'x', amount, damageType }] },
    });
    expect.soft(formatDamageInline(dettaglio('1d4'))).toBe('1d4 fire');
    expect.soft(formatDamageInline(dettaglio('3'))).toBe('3 fire');
    expect.soft(formatDamageInline(dettaglio('1d4', 'precision'))).toBe('');
    for (const valore of ['0', '', '-1']) expect.soft(formatDamageInline(dettaglio(valore))).toBe('');
    expect(getWeaponDamageDiceCount(c, w)).toBe(0);
});

it('R17 solo una base personalizzata permette di aggiungere i dadi e i fissi delle regole', () => {
    const c = mk([]);
    const w = getWeapons().find(w => w.name === 'Glue Bomb (Lesser)')!;
    const item = { id: w.id, name: w.name, bulk: 0, ruleExtraDamage: [
        { id: 'a', amount: '1d6', damageType: 'spirit' }, { id: 'b', amount: '2', damageType: 'cold' },
    ] };
    expect(formatDamageInline(calculateDamageBreakdown(c, w, false, item))).toBe('');
    const customization = { extraDamage: [{ id: 'x', amount: '3', damageType: 'fire' },
        { id: 'y', amount: '1', damageType: 'precision' }] };
    const dettaglio = calculateDamageBreakdown(c, w, false, { ...item, customization });
    expect(formatDamageInline(dettaglio)).toBe('3 fire +1 precision +2 cold +1d6 spirit');
});

it('R16 la bomba con danno a segno cumula stato, circostanza e precisione, senza dadi di arma', () => {
    const w = getWeapons().find(w => w.name === 'Glue Bomb (Lesser)')!;
    const c = mk([], [buff('inno', 'damage', 'status', 1), buff('paura', 'damage', 'status', -1),
        buff('malus', 'damage', 'status', -2), buff('manomessa', 'damage', 'circumstance', -2)]);
    const customization = { extraDamage: [{ id: 'p', amount: '2', damageType: 'precision' }, { id: 'x', amount: '3', damageType: 'fire' }] };
    const s = getStrikeDamageSources(c, w, false, { customization });
    expect.soft(s.parts?.buffs).toBe(-3);
    expect.soft(s.ruleDice.strikeWeapon.damageDice).toBe(0);
    expect.soft(getStrikeExistingBonuses(c, w, undefined, customization).damage).toContainEqual(expect.objectContaining({ type: 'status', bonus: 1 }));
    const dettaglio = calculateDamageBreakdown(c, w, false, { id: w.id, name: w.name, bulk: 0, customization });
    expect.soft(dettaglio.base).toMatchObject([{ value: '3', damageType: 'fire', source: 'Custom' }]);
    expect.soft(formatDamageInline(dettaglio)).toBe('0 fire +2 precision');
    expect.soft(dettaglio.total).toBe('0+2');
});

it('cerbottana, bonus e penalità anche sulla base fissa e nessun dado da striking', () => {
    const weapon = getWeapons().find(w => w.name === 'Blowgun')!;
    const c = mk([], [buff('inno', 'damage', 'status', 1), buff('altro', 'damage', 'status', 1)]);
    expect.soft(calculateWeaponDamage(c, weapon, false, { runes: { strikingRune: 'striking' } })).toBe('2');
    expect.soft(formatDamageInline(calculateDamageBreakdown(c, weapon))).toBe('2 piercing');
    const debole = mk([], [buff('malus', 'damage', 'status', -2)]);
    expect.soft(calculateWeaponDamage(debole, weapon)).toBe('1');
    expect.soft(formatDamageInline(calculateDamageBreakdown(debole, weapon))).toBe('1 piercing');
    expect.soft(calculateWeaponDamage(c, weapon, false, { customization: { bonusDamage: -2 } })).toBe('1');
    expect(calculateWeaponDamage(debole, weapon, false, { customization: { bonusDamage: 4 } })).toBe('-1 + 4');
});

describe('B408: bomba alchemica con danno piatto (Fiala di Acido) sulla card arma', () => {
    const acidFlask = getWeapons().find(w => w.name === 'Acid Flask (Lesser)')!;

    it('Acid Flask (Lesser): la riga mostra il danno piatto da acido, mai 0d0', () => {
        expect(acidFlask).toBeTruthy();
        expect(acidFlask.damageType).toBe('acid');
        const inline = formatDamageInline(calculateDamageBreakdown(mk([]), acidFlask));
        expect(inline).not.toContain('0d0');
        expect(inline).toContain('acid');
        expect(inline).toBe('1 acid');
    });

    it('Longsword resta invariata', () => {
        expect(formatDamageInline(calculateDamageBreakdown(mk([]), longsword))).toBe('1d8+2 slashing');
    });
});

describe('nomi delle funzioni di classe nel dettaglio del danno', () => {
    it('Colpo Preciso dello Schermidore ha il nome italiano (label inglese invariata)', () => {
        const swashbuckler = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Swashbuckler')!.id, level: 1 } as Character);
        const withPanache = recalculateCharacter(setSituationToggle(swashbuckler, 'self:effect:panache', true));
        const rapier = getWeapons().find(w => w.name === 'Rapier')!;
        const precise = calculateDamageBreakdown(withPanache, rapier).buffs.find(b => b.source === 'Precise Strike');
        expect(precise).toBeTruthy();
        expect(precise!.label).toBe('Precise Strike');
        expect(precise!.labelIt).toBe('Colpo Preciso');
    });
});
