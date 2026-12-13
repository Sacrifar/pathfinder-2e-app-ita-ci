import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Buff, Character } from '../types/character';
import { getWeapons } from '../data/pf2e-loader';
import { calculateDamageBreakdown, formatDamageInline } from './damageBreakdown';
import { calculateWeaponAttack, calculateWeaponDamage } from './pf2e-math';
import { classes } from '../data';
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
            classId: 'LO9STvskJemPkiAI',
            classSpecializationId: racket,
            abilityScores: { ...mk([]).abilityScores, ...scores },
        });
        const same = (c: Character) => calculateDamageBreakdown(c, rapier).total.replace(/\s/g, '') === calculateWeaponDamage(c, rapier).replace(/\s/g, '');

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
