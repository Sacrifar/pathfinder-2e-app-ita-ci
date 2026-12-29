/**
 * sf2 bonus-fisso: UNA fonte del bonus fisso del danno. calculateWeaponDamage espone le sue parti (caratteristica, specializzazione, Furia, piatto delle
 * capacita' di classe, bonus e penalita', bonus personalizzato) in getWeaponDamageParts e ne formatta il testo; il riepilogo del danno
 * (calculateDamageBreakdown) legge le STESSE parti per i numeri e le mostra una per una.
 *  1) il testo del tiro e' fissato con valori letterali (verdi prima del refactor: deve restare identico);
 *  2) le parti del tiro, con valori letterali (rosse prima: la funzione non c'era);
 *  3) il riepilogo: `total` e le righe (la loro somma) coincidono con le parti, con valori letterali; il danno extra personalizzato sta fuori dal tiro
 *     e dentro il `total` del riepilogo (la finestra dadi lo aggiunge al tiro).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem, type WeaponCustomization } from '../types';
import { getFeats, getShields, getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { classes } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getClassIdByName as getSpecClassId } from '../data/classSpecializations';
import { recalculateCharacter } from './characterRecalculator';
import { calculateWeaponDamage, getWeaponDamageParts } from './pf2e-math';
import { calculateDamageBreakdown, formatDamageInline } from './damageBreakdown';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getStrikeTraits } from './championSanctification';
import { startRaging } from './barbarianRage';
import { getFistWeapon } from './fistStrike';

const weapon = (name: string): LoadedWeapon => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`weapon ${name} not found`);
    return w;
};
const feat = (name: string) => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class' as const, slotType: 'class' as const };
};
const build = (cls: string, level: number, over: Partial<Character> = {}, feats: string[] = []): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats: feats.map(feat), ...over } as Character);
/** I punteggi si impostano DOPO il ricalcolo (il ricalcolo li rifa' dalle scelte) */
const scores = (c: Character, over: Partial<Character['abilityScores']>): Character => ({ ...c, abilityScores: { ...c.abilityScores, ...over } }) as Character;
const shieldId = getShields()[0].id;
const magus = (): Character => ({ ...recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Magus')!.id, level: 5 } as Character), activeToggles: ['self:effect:arcane-cascade'] }) as Character;
const exemplar = (): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: getSpecClassId('Exemplar')!, level: 1 } as Character);
const withBuff = (c: Character, type: string, bonus: number): Character => ({ ...c, buffs: [{ id: 'b', name: 'B', type, bonus, selector: 'damage', source: 'x', active: true }] }) as unknown as Character;
const withCondition = (c: Character, id: string, value: number): Character => ({ ...c, conditions: [{ id, value }] }) as unknown as Character;

interface Case {
    label: string; character: Character; weapon: string; hands?: 1 | 2; custom?: WeaponCustomization;
    /** il testo del tiro (calculateWeaponDamage), prima e dopo il refactor */
    roll: string;
    /** le parti: caratteristica, specializzazione, Furia, piatto di classe (impilato), bonus e penalita', bonus personalizzato, totale fisso */
    parts: { ability: number; specialization: number; rage: number; classFeatures: number; buffs: number; custom: number; fixed: number; kind: string };
}
const P = (ability: number, specialization: number, rage: number, classFeatures: number, buffs: number, custom: number, kind: string) =>
    ({ ability, specialization, rage, classFeatures, buffs, custom, fixed: ability + specialization + rage + classFeatures + buffs + custom, kind });

const CASES: Case[] = [
    { label: 'Furia, spada lunga', character: startRaging(build('Barbarian', 5)), weapon: 'Longsword', roll: '1d8 + 3', parts: P(1, 0, 2, 0, 0, 0, 'strength') },
    { label: 'Furia, pugnale agile (meta\' bonus)', character: startRaging(build('Barbarian', 5)), weapon: 'Dagger', roll: '1d4 + 2', parts: P(1, 0, 1, 0, 0, 0, 'strength') },
    { label: 'Furia, giavellotto lanciato (Colpo a distanza: la Furia non si somma, la Forza si)', character: startRaging(build('Barbarian', 5)), weapon: 'Javelin', roll: '1d6 + 1', parts: P(1, 0, 0, 0, 0, 0, 'strength') },
    { label: 'giavellotto lanciato, Forza 18: la Forza intera (arma lanciata)', character: scores(build('Fighter', 3), { str: 18 }), weapon: 'Javelin', roll: '1d6 + 4', parts: P(4, 0, 0, 0, 0, 0, 'strength') },
    { label: 'specializzazione nelle armi (esperto)', character: build('Fighter', 7), weapon: 'Longsword', roll: '1d8 + 3', parts: P(1, 2, 0, 0, 0, 0, 'strength') },
    { label: 'specializzazione maggiore', character: build('Fighter', 15), weapon: 'Longsword', roll: '1d8 + 7', parts: P(1, 6, 0, 0, 0, 0, 'strength') },
    { label: 'arma propulsiva, Forza 18: meta\' del modificatore', character: scores(build('Fighter', 3), { str: 18 }), weapon: 'Composite Longbow', roll: '1d8 + 2', parts: P(2, 0, 0, 0, 0, 0, 'propulsive') },
    { label: 'arma propulsiva, Forza 8: la penalita\' intera', character: scores(build('Fighter', 3), { str: 8 }), weapon: 'Composite Longbow', roll: '1d8 - 1', parts: P(-1, 0, 0, 0, 0, 0, 'propulsive') },
    { label: 'arma a distanza non propulsiva: nessuna Forza', character: scores(build('Fighter', 3), { str: 18 }), weapon: 'Shortbow', roll: '1d6', parts: P(0, 0, 0, 0, 0, 0, 'none') },
    // Lotto H1 (old expectation: roll '1d8 + 2', classFeatures 1, fixed 2): la forza della cascata (+1) e' di un altro tipo, resta fuori dal totale e dalle parti (`typedOther`, vedi sotto)
    { label: 'Magus in Arcane Cascade: la forza della cascata e\' a parte', character: magus(), weapon: 'Longsword', roll: '1d8 + 1', parts: P(1, 0, 0, 0, 0, 0, 'strength') },
    { label: 'bonus personalizzato +3', character: build('Fighter', 3), weapon: 'Longsword', custom: { bonusDamage: 3 }, roll: '1d8 + 4', parts: P(1, 0, 0, 0, 0, 3, 'strength') },
    { label: 'bonus di stato +2', character: withBuff(build('Fighter', 3), 'status', 2), weapon: 'Longsword', roll: '1d8 + 3', parts: P(1, 0, 0, 0, 2, 0, 'strength') },
    { label: 'Spossato 2 con Forza 18: penalita\' di stato al danno di Forza', character: withCondition(scores(build('Fighter', 3), { str: 18 }), 'enfeebled', 2), weapon: 'Longsword', roll: '1d8 + 2', parts: P(4, 0, 0, 0, -2, 0, 'strength') },
    { label: 'Canaglia (Ladro): Destrezza al posto di Forza', character: scores(build('Rogue', 3, { classSpecializationId: 'racket_thief' }), { str: 10, dex: 18 }), weapon: 'Rapier', roll: '1d6 + 4', parts: P(4, 0, 0, 0, 0, 0, 'dexterity') },
    { label: 'Forza 18 in mischia', character: scores(build('Fighter', 3), { str: 18 }), weapon: 'Longsword', roll: '1d8 + 4', parts: P(4, 0, 0, 0, 0, 0, 'strength') },
    // Player Core, Increasing Die Size: «You can't increase your weapon damage die size more than once» (prima 1d10)
    { label: 'Boss dello scudo con Shield Warfare ed Everstand Stance', character: build('Fighter', 5, { equippedShield: shieldId, activeFighterStance: 'everstand-stance' }, ['Shield Warfare', 'Everstand Stance']), weapon: 'Shield Boss', roll: '1d8 + 1', parts: P(1, 0, 0, 0, 0, 0, 'strength') },
    { label: 'bastone con Humble Strikes a due mani', character: exemplar(), weapon: 'Staff', hands: 2, roll: '1d10 + 1', parts: P(1, 0, 0, 0, 0, 0, 'strength') },
];

/** Il Colpo come lo tira la finestra (stessi tratti, rune e opzioni della riga) e come lo mostra la riga */
function strike(c: Character, w: LoadedWeapon, hands: 1 | 2, customization?: WeaponCustomization) {
    const entry: EquippedItem = { id: w.id, name: w.name, bulk: 0, wielded: { hands }, ...(customization ? { customization } : {}) };
    const withItem = { ...c, equipment: [...c.equipment, entry] };
    const item = getEquippedStrikeItems(withItem, getWeapons()).find(i => (i as { id?: string }).id === w.id)!;
    const line = getStrikeLine(withItem, item, { language: 'en', t: k => k });
    const traits = getStrikeTraits(item.weaponData.traits, c, item.weaponData, { hands, improvised: customization?.improvised });
    const effective = { ...item.weaponData, traits };
    return { line, effective, item, runes: line.weaponRunes };
}

describe('1) il testo del tiro e\' fissato (identico prima e dopo il refactor)', () => {
    for (const k of CASES) {
        it(k.label, () => {
            const s = strike(k.character, weapon(k.weapon), k.hands ?? 1, k.custom);
            expect(calculateWeaponDamage(k.character, s.effective, (k.hands ?? 1) === 2, { runes: s.runes as never, customization: k.custom })).toBe(k.roll);
        });
    }
});

describe('2) le parti del tiro (getWeaponDamageParts)', () => {
    for (const k of CASES) {
        it(k.label, () => {
            const s = strike(k.character, weapon(k.weapon), k.hands ?? 1, k.custom);
            const parts = getWeaponDamageParts(k.character, s.effective, (k.hands ?? 1) === 2, { runes: s.runes as never, customization: k.custom })!;
            expect({
                ability: parts.ability, specialization: parts.specialization, rage: parts.rage, classFeatures: parts.classFeaturesTotal, buffs: parts.buffs,
                custom: parts.custom, fixed: parts.fixed, kind: parts.abilityKind,
            }).toEqual(k.parts);
        });
    }
    /** I dadi del Colpo: il dado proprio, il dado della presa, i dadi e il grado di striking, il totale dei dadi */
    const dice = (c: Character, w: LoadedWeapon, strikingRune?: string, hands = false) => {
        const p = getWeaponDamageParts(c, w, hands, strikingRune ? { runes: { strikingRune } } : undefined)!;
        return { ownDice: p.ownDice, die: p.die, strikingDice: p.strikingDice, strikingGrade: p.strikingGrade, diceCount: p.diceCount };
    };
    it('runa di striking: i dadi in piu\' e il grado (spada lunga 1d8: striking 2d8, maggiore 3d8, suprema 4d8)', () => {
        const c = build('Fighter', 3);
        expect(dice(c, weapon('Longsword'), 'striking')).toEqual({ ownDice: 1, die: 8, strikingDice: 1, strikingGrade: 1, diceCount: 2 });
        expect(dice(c, weapon('Longsword'), 'greaterStriking')).toEqual({ ownDice: 1, die: 8, strikingDice: 2, strikingGrade: 2, diceCount: 3 });
        expect(dice(c, weapon('Longsword'), 'majorStriking')).toEqual({ ownDice: 1, die: 8, strikingDice: 3, strikingGrade: 3, diceCount: 4 });
        expect(dice(c, weapon('Longsword'))).toEqual({ ownDice: 1, die: 8, strikingDice: 0, strikingGrade: 0, diceCount: 1 });
    });
    it('runa di striking su un\'arma con piu\' di un dado proprio: il grado resta, i dadi no (Foundry: solo l\'arma con un dado)', () => {
        // l'Ankylostar (3d6), non una bomba: una bomba non ha rune e il suo grado è 0 (Player Core / GM Core, «bombs can't have runes»; bombNoRunes.test.ts)
        const d = dice(build('Fighter', 3), weapon('Ankylostar'), 'greaterStriking');
        expect(d.ownDice).toBe(3);
        expect(d.strikingDice).toBe(0);
        expect(d.strikingGrade).toBe(2);
        expect(d.diceCount).toBe(3);
    });
    it('progressione automatica dei bonus: i dadi seguono il livello (2 dadi dal 4, 3 dal 12, 4 dal 19), senza runa', () => {
        const abp = (level: number) => build('Fighter', level, { variantRules: { automaticBonusProgression: true } } as Partial<Character>);
        expect(dice(abp(3), weapon('Longsword'))).toEqual({ ownDice: 1, die: 8, strikingDice: 0, strikingGrade: 0, diceCount: 1 });
        expect(dice(abp(4), weapon('Longsword'))).toEqual({ ownDice: 1, die: 8, strikingDice: 1, strikingGrade: 1, diceCount: 2 });
        expect(dice(abp(12), weapon('Longsword'))).toEqual({ ownDice: 1, die: 8, strikingDice: 2, strikingGrade: 2, diceCount: 3 });
        expect(dice(abp(19), weapon('Longsword'))).toEqual({ ownDice: 1, die: 8, strikingDice: 3, strikingGrade: 3, diceCount: 4 });
        // la progressione prende il posto della runa: la runa nello slot non si somma
        expect(dice(abp(4), weapon('Longsword'), 'majorStriking')).toEqual({ ownDice: 1, die: 8, strikingDice: 1, strikingGrade: 1, diceCount: 2 });
    });
    it('Colpo senz\'armi (Pugno): d4, nessuna Forza oltre la propria, nessun piatto; con la runa di striking 2d4', () => {
        const c = scores(build('Fighter', 3), { str: 18 });
        const fist = getFistWeapon(c);
        const p = getWeaponDamageParts(c, fist, false)!;
        expect({ ownDice: p.ownDice, die: p.die, diceCount: p.diceCount, ability: p.ability, abilityKind: p.abilityKind, rage: p.rage, classFeatures: p.classFeaturesTotal, fixed: p.fixed })
            .toEqual({ ownDice: 1, die: 4, diceCount: 1, ability: 4, abilityKind: 'strength', rage: 0, classFeatures: 0, fixed: 4 });
        expect(calculateWeaponDamage(c, fist, false)).toBe('1d4 + 4');
        expect(dice(c, fist, 'striking')).toEqual({ ownDice: 1, die: 4, strikingDice: 1, strikingGrade: 1, diceCount: 2 });
    });
    it('Spossato 2 su un Colpo che non usa la Forza: nessuna penalita\' (arco corto; Canaglia (Ladro) con Destrezza); sul Colpo di Forza si', () => {
        const buffsOf = (c: Character, w: string) => getWeaponDamageParts(withCondition(c, 'enfeebled', 2), weapon(w), false)!.buffs;
        expect(buffsOf(scores(build('Fighter', 3), { str: 18 }), 'Shortbow')).toBe(0);
        expect(buffsOf(scores(build('Rogue', 3, { classSpecializationId: 'racket_thief' }), { str: 10, dex: 18 }), 'Rapier')).toBe(0);
        expect(buffsOf(scores(build('Fighter', 3), { str: 18 }), 'Longsword')).toBe(-2);
        // il totale del tiro con Destrezza non cala: 1d6 + 4
        const thief = withCondition(scores(build('Rogue', 3, { classSpecializationId: 'racket_thief' }), { str: 10, dex: 18 }), 'enfeebled', 2);
        expect(calculateWeaponDamage(thief, weapon('Rapier'), false)).toBe('1d6 + 4');
    });
    it('un danno fisso ha una base e zero dadi, un dato illeggibile resta senza parti', () => {
        const blowgun = weapon('Blowgun');
        expect(getWeaponDamageParts(build('Fighter', 3), blowgun, false)).toMatchObject({ diceCount: 0, fixed: 1 });
        expect(getWeaponDamageParts(build('Fighter', 3), { ...blowgun, damage: '' })).toBeNull();
        expect(calculateWeaponDamage(build('Fighter', 3), blowgun, false)).toBe(blowgun.damage);
    });
});

/** La somma dei valori numerici delle righe del riepilogo che portano un piatto (modificatore, specializzazione, Furia, capacita', bonus...) */
const sumLines = (bd: ReturnType<typeof calculateDamageBreakdown>) =>
    [...bd.modifier, ...bd.buffs].reduce((s, c) => s + (/^[+-]\d+$/.test(c.value) ? Number(c.value) : 0), 0);

describe('3) il riepilogo (calculateDamageBreakdown) legge le stesse parti', () => {
    for (const k of CASES) {
        it(k.label, () => {
            const w = weapon(k.weapon);
            const s = strike(k.character, w, k.hands ?? 1, k.custom);
            const bd = s.line.damageBreakdown;
            expect(bd.total, '`total` = il testo del tiro (nessun extra personalizzato)').toBe(k.roll);
            // Lotto H1: il piatto di un ALTRO tipo (la forza della cascata) e' elencato dal riepilogo e dalla riga ma sta a parte dal tiro (`typedOther`): righe e riga = bonus fisso + valori a parte
            const apart = getWeaponDamageParts(k.character, s.effective, (k.hands ?? 1) === 2, { runes: s.runes as never, customization: k.custom })!.typedOther.reduce((n, o) => n + o.value, 0);
            expect(sumLines(bd), 'la somma delle righe = il bonus fisso del tiro piu\' i valori a parte').toBe(k.parts.fixed + apart);
            // la riga della scheda mostra gli stessi dadi e lo stesso piatto: tolti i dadi, i numeri con segno (anche quello di un tipo a parte) sommano al bonus fisso e ai valori a parte
            const text = s.line.damageText;
            expect(/^(\d+d\d+)/.exec(text)![1]).toBe(k.roll.split(' ')[0]);
            const flat = [...text.replace(/^\d+d\d+/, '').matchAll(/[+-]\d+/g)].reduce((sum, m) => sum + Number(m[0]), 0);
            expect(flat, 'i numeri della riga della scheda = il bonus fisso delle parti piu\' i valori a parte').toBe(k.parts.fixed + apart);
        });
    }
    it('l\'etichetta della Forza viene dalla stessa decisione del valore: propulsiva, Destrezza del Ladro, Forza', () => {
        const label = (name: string) => {
            const k = CASES.find(c => c.label.startsWith(name))!;
            const s = strike(k.character, weapon(k.weapon), k.hands ?? 1, k.custom);
            return s.line.damageBreakdown.modifier.find(m => m.type === 'ability' && m.label !== 'Weapon Specialization')?.label;
        };
        expect(label('arma propulsiva, Forza 18')).toBe('Propulsive (Half STR)');
        expect(label('arma propulsiva, Forza 8')).toBe('Propulsive (STR penalty)');
        expect(label('Canaglia (Ladro)')).toBe('Dexterity (Thief)');
        expect(label('Forza 18 in mischia')).toBe('Strength');
        expect(label('arma a distanza non propulsiva')).toBeUndefined();
    });
});

/** Le righe del riepilogo che portano un piatto: «etichetta:valore:tipo di danno» (modificatore, poi bonus) */
const linesOf = (bd: ReturnType<typeof calculateDamageBreakdown>) => [...bd.modifier, ...bd.buffs].map(c => `${c.label}:${c.value}:${c.damageType}`);

describe('3b) le righe del riepilogo una per una (valori letterali)', () => {
    const linesFor = (label: string, extra?: WeaponCustomization) => {
        const k = CASES.find(c => c.label.startsWith(label))!;
        return linesOf(strike(k.character, weapon(k.weapon), k.hands ?? 1, extra ?? k.custom).line.damageBreakdown);
    };
    it('Furia: spada lunga +2, pugnale agile +1 (dimezzata), giavellotto lanciato nessuna Furia (Colpo a distanza)', () => {
        expect(linesFor('Furia, spada lunga')).toEqual(['Strength:+1:slashing', 'Rage:+2:slashing']);
        expect(linesFor('Furia, pugnale agile')).toEqual(['Strength:+1:piercing', 'Rage:+1:piercing']);
        expect(linesFor('Furia, giavellotto')).toEqual(['Strength:+1:piercing']);
    });
    it('specializzazione: esperto +2, maggiore +6', () => {
        expect(linesFor('specializzazione nelle armi')).toEqual(['Strength:+1:slashing', 'Weapon Specialization:+2:slashing']);
        expect(linesFor('specializzazione maggiore')).toEqual(['Strength:+1:slashing', 'Weapon Specialization:+6:slashing']);
    });
    it('arma propulsiva: +2 (mezza Forza 18) e -1 (Forza 8); la lanciata con Forza 18 ha la Forza intera', () => {
        expect(linesFor('arma propulsiva, Forza 18')).toEqual(['Propulsive (Half STR):+2:piercing']);
        expect(linesFor('arma propulsiva, Forza 8')).toEqual(['Propulsive (STR penalty):-1:piercing']);
        expect(linesFor('giavellotto lanciato, Forza 18')).toEqual(['Strength:+4:piercing']);
        expect(linesFor('arma a distanza non propulsiva')).toEqual([]);
    });
    it('Arcane Cascade: la riga della capacita\' +1 con il suo tipo di danno (forza)', () => {
        const lines = linesFor('Magus in Arcane Cascade');
        expect(lines[0]).toBe('Strength:+1:slashing');
        expect(lines).toHaveLength(2);
        expect(lines[1]).toMatch(/^Arcane Cascade:\+1:force$/);
    });
    it('bonus personalizzato +3 e danno extra +2 con il suo tipo', () => {
        expect(linesFor('bonus personalizzato')).toEqual(['Strength:+1:slashing', 'Custom Bonus:+3:slashing']);
        const extra = { extraDamage: [{ amount: '+2', damageType: 'fire' }] } as WeaponCustomization;
        expect(linesOf(strike(build('Fighter', 3), weapon('Longsword'), 1, extra).line.damageBreakdown)).toEqual(['Strength:+1:slashing', 'Extra damage:+2:fire']);
    });
    it('bonus di stato +2 e penalita\' di Spossato: righe del bonus netto', () => {
        expect(linesFor('bonus di stato')).toEqual(['Strength:+1:slashing', 'Status Bonus:+2:slashing']);
        expect(linesFor('Spossato 2')).toEqual(['Strength:+4:slashing', 'Penalties:-2:slashing']);
    });
});

describe('4) righe intere della scheda (getStrikeLine, letterali)', () => {
    const textOf = (label: string) => {
        const k = CASES.find(c => c.label.startsWith(label))!;
        return strike(k.character, weapon(k.weapon), k.hands ?? 1, k.custom).line.damageText;
    };
    it('Magus in Arcane Cascade: il piatto di forza a parte', () => {
        expect(textOf('Magus in Arcane Cascade')).toBe('1d8+1 slashing +1 force');
    });
    it('arco propulsivo Forza 18 e spada lunga in Furia', () => {
        expect(textOf('arma propulsiva, Forza 18')).toBe('1d8+2 piercing');
        expect(textOf('Furia, spada lunga')).toBe('1d8+3 slashing');
    });
});

describe('danno extra personalizzato: fuori dal tiro, dentro il `total` del riepilogo (la finestra dadi lo aggiunge al tiro)', () => {
    const extra = (...entries: Array<{ amount: string; damageType: string }>): WeaponCustomization => ({ extraDamage: entries } as WeaponCustomization);
    it('piatto dello stesso tipo dell\'arma: il tiro 1d8 + 1, il riepilogo 1d8 + 3 (e la riga 1d8+3)', () => {
        const c = build('Fighter', 3);
        const s = strike(c, weapon('Longsword'), 1, extra({ amount: '+2', damageType: 'slashing' }));
        expect(calculateWeaponDamage(c, s.effective, false, { runes: s.runes as never })).toBe('1d8 + 1');
        expect(s.line.damageBreakdown.total).toBe('1d8 + 3');
        expect(s.line.damageText).toMatch(/^1d8\+3 slashing/);
        expect(sumLines(s.line.damageBreakdown)).toBe(3);
    });
    it('piatto di un altro tipo e dadi extra: il riepilogo 1d8 + 1 (il +2 fire e\' a parte, non nel totale), la riga li mostra a parte', () => {
        const c = build('Fighter', 3);
        const s = strike(c, weapon('Longsword'), 1, extra({ amount: '+2', damageType: 'fire' }, { amount: '1d6', damageType: 'cold' }));
        // Lotto H1 (old expectation: '1d8 + 3', the +2 fire flat summed into the total): the flat damage of another type than the Strike's is a value of its own with its type
        expect(s.line.damageBreakdown.total).toBe('1d8 + 1');
        expect(s.line.damageText).toContain('+2 fire');
        expect(s.line.damageText).toContain('+1d6 cold');
        expect(sumLines(s.line.damageBreakdown)).toBe(3);
    });
    it('con la Furia e il bonus personalizzato insieme: tiro 1d8 + 6 (1 + 2 + 3), riepilogo 1d8 + 6 con l\'extra +2 fire a parte', () => {
        const c = startRaging(build('Barbarian', 5));
        const custom = { ...extra({ amount: '+2', damageType: 'fire' }), bonusDamage: 3 } as WeaponCustomization;
        const s = strike(c, weapon('Longsword'), 1, custom);
        expect(calculateWeaponDamage(c, s.effective, false, { runes: s.runes as never, customization: custom })).toBe('1d8 + 6');
        // Lotto H1 (old expectation: '1d8 + 8'): the +2 fire is apart from the total, in the roll as in the summary
        expect(s.line.damageBreakdown.total).toBe('1d8 + 6');
    });
});

describe('la riga della scheda mostra il piatto delle parti anche per i tipi a parte', () => {
    it('Arcane Cascade (forza) e il resto: la somma dei piatti della riga = le parti', () => {
        const c = magus();
        const s = strike(c, weapon('Longsword'), 1);
        const parts = getWeaponDamageParts(c, s.effective, false, { runes: s.runes as never })!;
        const text = formatDamageInline(calculateDamageBreakdown(c, s.effective, false, { id: s.item.id, name: s.effective.name, bulk: 0 } as EquippedItem));
        const first = /^\d+d\d+([+-]\d+)?/.exec(text)!;
        const flats = [...text.slice(first[0].length).matchAll(/\s([+-]\d+)(?![\dd])\s+[a-z]/g)].reduce((n, m) => n + Number(m[1]), 0);
        // Lotto H1 (old expectation: the line's flats = `fixed` = 2): the +1 force is listed by the line but is not in `fixed` (Strength 1), it is `typedOther`
        expect((first[1] ? Number(first[1]) : 0) + flats).toBe(parts.fixed + 1);
        expect(parts.fixed).toBe(1);
        expect(parts.typedOther).toEqual([{ damageType: 'force', value: 1 }]);
    });
});
