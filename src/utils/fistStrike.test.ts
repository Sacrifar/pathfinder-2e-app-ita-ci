import { describe, it, expect } from 'vitest';
import { getFistWeapon, hasPowerfulFist, HANDWRAPS_ID, getHandwrapsRunes, resolveUnarmedRunes } from './fistStrike';
import { calculateWeaponDamage } from './pf2e-math';
import { calculateDamageBreakdown } from './damageBreakdown';
import { calculateMAP } from './weaponCalculations';
import { getClassIdByName } from '../data/classMetadata';
import type { Character } from '../types/character';

const base = (classId: string, level: number, str = 16) => ({
    classId, level, abilityScores: { str, dex: 14, con: 10, int: 10, wis: 10, cha: 10 },
    feats: [], conditions: [], buffs: [],
    weaponProficiencies: [{ category: 'unarmed', proficiency: 'trained' }],
} as unknown as Character);

describe('Fist strike', () => {
    const fighter = getClassIdByName('Fighter')!;
    const monk = getClassIdByName('Monk')!;

    it('Monk Dedication grants Powerful Fist (d6, no nonlethal) once its level is reached', () => {
        const feat = [{ featId: 'monk-dedication', level: 4, source: 'class' }] as unknown as Character['feats'];
        expect(hasPowerfulFist({ classId: fighter, level: 6, feats: feat })).toBe(true);
        expect(hasPowerfulFist({ classId: fighter, level: 3, feats: feat })).toBe(false);
        expect(getFistWeapon({ classId: fighter, level: 6, feats: feat }).damage).toBe('1d6');
    });

    it.each(['spirit-warrior-dedication', 'arcane-fists', 'mummy-dedication', 'ferrousoul'])('%s gives a d6 lethal fist', slug => {
        const feats = [{ featId: slug, level: 1, source: 'class' }] as unknown as Character['feats'];
        const fist = getFistWeapon({ classId: fighter, level: 6, feats });
        expect(fist.damage).toBe('1d6');
        expect(fist.traits).not.toContain('nonlethal');
    });

    it.each(['iron-fists', 'zombie-dedication'])('%s only drops nonlethal', slug => {
        const feats = [{ featId: slug, level: 1, source: 'class' }] as unknown as Character['feats'];
        const fist = getFistWeapon({ classId: fighter, level: 6, feats });
        expect(fist.damage).toBe('1d4');
        expect(fist.traits).not.toContain('nonlethal');
    });

    it('is a d4 agile finesse nonlethal unarmed strike for everyone', () => {
        const fist = getFistWeapon({ classId: fighter });
        expect(fist.damage).toBe('1d4');
        expect(fist.category).toBe('unarmed');
        expect(fist.traits).toEqual(expect.arrayContaining(['agile', 'finesse', 'nonlethal', 'unarmed']));
        expect(hasPowerfulFist({ classId: fighter })).toBe(false);
    });
    it('Monk Powerful Fist makes it d6 without the nonlethal trait', () => {
        const fist = getFistWeapon({ classId: monk });
        expect(fist.damage).toBe('1d6');
        expect(fist.traits).not.toContain('nonlethal');
    });
    it('adds Strength to damage', () => {
        const c = base(fighter, 1, 16);
        expect(calculateWeaponDamage(c, getFistWeapon(c))).toBe('1d4 + 3');
        const m = base(monk, 1, 16);
        expect(calculateWeaponDamage(m, getFistWeapon(m))).toBe('1d6 + 3');
    });
    it('applies weapon specialization at expert (Fighter level 7)', () => {
        const c = base(fighter, 7, 10);
        c.weaponProficiencies = [{ category: 'unarmed', proficiency: 'expert' }] as never;
        expect(calculateWeaponDamage(c, getFistWeapon(c))).toBe('1d4 + 2');
    });
    it('uses the agile multiple attack penalty', () => {
        expect(calculateMAP(getFistWeapon({ classId: fighter }).traits.includes('agile'))).toEqual({ first: 0, second: -4, third: -8 });
    });

    describe('Handwraps of Mighty Blows', () => {
        it('07 le proprietà dei Bendaggi seguono ogni attacco senz’armi anche senza Furia', () => {
            const read = (damageType: string, range: number | null, propertyRunes: string[]) =>
                resolveUnarmedRunes({ equipment: [{ id: HANDWRAPS_ID, invested: true, runes: { propertyRunes } }] },
                    { category: 'unarmed', damageType, range, traits: ['unarmed'] })?.propertyRunes;
            const physical = ['keen', 'wounding', 'crushingGreater'];
            expect.soft(read('bludgeoning', null, physical)).toEqual(['crushingGreater']);
            expect.soft(read('slashing', null, physical)).toEqual(['keen', 'wounding']);
            expect.soft(read('piercing', 20, physical)).toEqual([]);
            expect.soft(read('piercing', 20, ['rooting', 'cunning', 'flaming'])).toEqual(['cunning', 'flaming']);
            expect.soft(read('slashing', null, ['vorpal', 'returning', 'flurrying', 'bolkasBlessing'])).toEqual(['vorpal']);
        });
        const runes = { potencyRune: 1, strikingRune: 'striking', propertyRunes: [] } as never;
        const withWraps = (invested: boolean) => ({
            ...base(fighter, 1, 16),
            equipment: [{ id: HANDWRAPS_ID, name: 'Handwraps', bulk: 0.1, invested, runes }],
        } as unknown as Character);

        it('only apply when invested', () => {
            expect(getHandwrapsRunes(withWraps(false))).toBeUndefined();
            expect(getHandwrapsRunes(withWraps(true))).toEqual(runes);
        });
        // QA giro F, riga 12 (GM Core, Handwraps of Mighty Blows: «give your unarmed attacks the benefits of those runes»; improvised weapon: «use the handwraps' item bonus if it's higher»)
        describe('con un\'arma senz\'armi che ha rune proprie (Bloodknuckles: +1 striking wounding)', () => {
            const own = { potencyRune: 1, strikingRune: 'striking', propertyRunes: ['wounding'] } as never;
            const wraps = (potencyRune: number, strikingRune: string, propertyRunes: string[] = []) => ({
                ...base(fighter, 1, 16),
                equipment: [{ id: HANDWRAPS_ID, name: 'Handwraps', bulk: 0.1, invested: true, runes: { potencyRune, strikingRune, propertyRunes } }],
            } as unknown as Character);
            // Due paia di guanti (entrambi `worngloves`, i Bloodknuckles sono essi stessi dei bendaggi): un solo set INTERO, mai una fusione
            it('Bendaggi con potenza migliore: vale il loro set intero, senza il wounding dei Bloodknuckles', () => {
                expect(resolveUnarmedRunes(wraps(2, 'greaterStriking', ['flaming']), { category: 'unarmed' }, own))
                    .toEqual({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming'] });
            });
            it('stessa potenza, striking migliore nei Bendaggi: set dei Bendaggi; potenza migliore alle proprie: restano le proprie', () => {
                expect(resolveUnarmedRunes(wraps(1, 'greaterStriking'), { category: 'unarmed' }, own)).toEqual({ potencyRune: 1, strikingRune: 'greaterStriking', propertyRunes: [] });
                expect(resolveUnarmedRunes(wraps(1, 'striking'), { category: 'unarmed' }, own)).toEqual(own);
                expect(resolveUnarmedRunes(wraps(0 as never, 'striking'), { category: 'unarmed' }, { potencyRune: 3, strikingRune: 'majorStriking' } as never))
                    .toEqual({ potencyRune: 3, strikingRune: 'majorStriking' });
            });
            // l'avviso «secondo paio di guanti» e' provato sulla riga del Colpo in strikeResolvedRunes.test.ts (due `worngloves` indossati dall'inventario)
            it('bendaggi non investiti o assenti: solo le rune proprie; un\'arma non senz\'armi non le prende', () => {
                const c = wraps(2, 'greaterStriking');
                (c.equipment as { invested?: boolean }[])[0].invested = false;
                expect(resolveUnarmedRunes(c, { category: 'unarmed' }, own)).toEqual(own);
                expect(resolveUnarmedRunes(base(fighter, 1) as Character, { category: 'unarmed' }, own)).toEqual(own);
                expect(resolveUnarmedRunes(wraps(2, 'greaterStriking'), { category: 'martial' }, own)).toEqual(own);
            });
        });
        it('add striking dice to the fist (2d4)', () => {
            const c = withWraps(true);
            const fist = getFistWeapon(c);
            const r = resolveUnarmedRunes(c, fist, undefined);
            expect(calculateWeaponDamage(c, fist, false, { runes: r })).toBe('2d4 + 3');
        });
        it('apply to other unarmed attacks but not to normal weapons', () => {
            const c = withWraps(true);
            expect(resolveUnarmedRunes(c, { category: 'unarmed' }, undefined)).toEqual(runes);
            expect(resolveUnarmedRunes(c, { category: 'martial' }, undefined)).toBeUndefined();
        });
        it('Monk fist scales with the striking tiers the editor stores (d6 -> 2d6/3d6/4d6)', () => {
            const tiers = [['striking', '2d6'], ['greaterStriking', '3d6'], ['majorStriking', '4d6']] as const;
            for (const [strikingRune, dice] of tiers) {
                const c = {
                    ...base(monk, 1, 16),
                    equipment: [{ id: HANDWRAPS_ID, name: 'Handwraps', bulk: 0.1, invested: true, runes: { potencyRune: undefined, strikingRune, propertyRunes: undefined } }],
                } as unknown as Character;
                const fist = getFistWeapon(c);
                const r = resolveUnarmedRunes(c, fist, undefined);
                expect(calculateWeaponDamage(c, fist, false, { runes: r })).toBe(`${dice} + 3`);
                // the sheet's damage display uses the same runes
                const bd = calculateDamageBreakdown(c, fist, false, { ...c.equipment![0], runes: r } as never, []);
                expect(bd.base[0].value).toBe('1d6');
                expect(bd.runes.find(x => x.type === 'rune-striking')?.value).toBe(`+${dice[0] === '2' ? 1 : dice[0] === '3' ? 2 : 3}d6`);
            }
        });
    });
});

describe('Arcane Fists (Magus)', () => {
    it('makes the fist a d6 without nonlethal and gives it the arcane trait', () => {
        const fighter = getClassIdByName('Fighter')!;
        const fist = getFistWeapon({ classId: fighter, level: 1, feats: [{ featId: 'arcane-fists', level: 1 }] as never });
        expect(fist.damage).toBe('1d6');
        expect(fist.traits).not.toContain('nonlethal');
        expect(fist.traits).toContain('arcane');
        // above the character level it gives nothing
        expect(getFistWeapon({ classId: fighter, level: 1, feats: [{ featId: 'arcane-fists', level: 3 }] as never }).damage).toBe('1d4');
    });
});
