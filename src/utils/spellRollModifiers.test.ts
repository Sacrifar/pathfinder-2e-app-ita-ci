import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getSpellVariant } from './spellVariants';
import { applyArmedToFormula, clearArmedModifiers, getArmedModifiers, setArmedModifier } from './optionalRollStore';
import type { Buff, Character } from '../types/character';
import { ancestries, classes } from '../data';
import { getEffectByName } from '../data/effectLibrary';
import { getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';
import {
    applyCharacterSpellDamageBonus,
    applySpellDamageBonus,
    calculateSpellAttackModifier,
    calculateSpellDCValue,
    formatResolvedSpellDamage,
    getSpellAttackBuffBonus,
    getSpellDamageBuffBonus,
    getSpellDamageRank,
    getSpellPotencyModifiers,
    getSpellStatusDamageBonus,
    HEAL_OR_DAMAGE_SPELL_NAMES,
    reduceStatusOptionalDamage,
    resolveSpellDamage,
} from './spellRollModifiers';

const buff = (id: string, selector: Buff['selector'], type: Buff['type'], bonus: number): Buff =>
    ({ id, name: id, selector, type, bonus, enabled: true } as unknown as Buff);

// Caster a Int 18 (+4), Sag 10, Car 14 (+2); competenza 7 (livello 5 esperto: 5 + 4 = 9 -> usiamo 9)
const caster = (conditions: { id: string; value?: number }[] = [], buffs: Buff[] = []) => ({
    ...createEmptyCharacter(),
    level: 5,
    abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 14 },
    conditions,
    buffs,
});

const PROF = 9;

describe('attacco e CD degli incantesimi: condizioni', () => {
    it('senza condizioni: nessuna variazione', () => {
        const c = caster();
        expect(calculateSpellAttackModifier(c, 'int', 4 + PROF)).toBe(13);
        expect(calculateSpellDCValue(c, 'int', 10 + 4 + PROF)).toBe(23);
    });

    it('Spaventato 2: attacco e CD -2', () => {
        const c = caster([{ id: 'frightened', value: 2 }]);
        expect(calculateSpellAttackModifier(c, 'int', 4 + PROF)).toBe(11);
        expect(calculateSpellDCValue(c, 'int', 10 + 4 + PROF)).toBe(21);
    });

    it('Instupidito 1 con caratteristica Int/Sag/Car: -1', () => {
        const c = caster([{ id: 'stupefied', value: 1 }]);
        expect(calculateSpellAttackModifier(c, 'int', 4 + PROF)).toBe(12);
        expect(calculateSpellDCValue(c, 'cha', 10 + 2 + PROF)).toBe(20);
        expect(calculateSpellDCValue(c, 'wis', 10 + 0 + PROF)).toBe(18);
    });

    it('Maldestro 2: invariato (riguarda la Des)', () => {
        const c = caster([{ id: 'clumsy', value: 2 }]);
        expect(calculateSpellAttackModifier(c, 'int', 4 + PROF)).toBe(13);
        expect(calculateSpellDCValue(c, 'int', 10 + 4 + PROF)).toBe(23);
    });

    it('Spaventato 2 + Instupidito 1: vale la peggiore (-2), non -3', () => {
        const c = caster([{ id: 'frightened', value: 2 }, { id: 'stupefied', value: 1 }]);
        expect(calculateSpellAttackModifier(c, 'int', 4 + PROF)).toBe(11);
        expect(calculateSpellDCValue(c, 'int', 10 + 4 + PROF)).toBe(21);
    });

    it('Indebolito non tocca un incantatore a Int', () => {
        const c = caster([{ id: 'enfeebled', value: 2 }]);
        expect(calculateSpellAttackModifier(c, 'int', 4 + PROF)).toBe(13);
    });
});

describe('attacco degli incantesimi: buff ai tiri per colpire', () => {
    it('Eroismo (+1 stato attack): +1', () => {
        const c = caster([], [buff('heroism', 'attack', 'status', 1)]);
        expect(getSpellAttackBuffBonus(c.buffs)).toBe(1);
        expect(calculateSpellAttackModifier(c, 'int', 4 + PROF)).toBe(14);
    });

    it('Eroismo + Benedizione (due bonus di stato): +1, non +2', () => {
        const c = caster([], [buff('heroism', 'attack', 'status', 1), buff('bless', 'attack', 'status', 1)]);
        expect(getSpellAttackBuffBonus(c.buffs)).toBe(1);
    });

    it('bonus di stato su attack e su spell-attack condividono lo stesso tipo (vale il più alto)', () => {
        const c = caster([], [buff('a', 'attack', 'status', 1), buff('b', 'spell-attack', 'status', 2)]);
        expect(getSpellAttackBuffBonus(c.buffs)).toBe(2);
    });

    it('tipi diversi si sommano', () => {
        const c = caster([], [buff('a', 'attack', 'status', 1), buff('b', 'spell-attack', 'item', 1), buff('c', 'attack', 'circumstance', 1)]);
        expect(getSpellAttackBuffBonus(c.buffs)).toBe(3);
    });

    it('la CD non riceve i bonus ai tiri per colpire', () => {
        const c = caster([], [buff('heroism', 'attack', 'status', 1)]);
        expect(calculateSpellDCValue(c, 'int', 10 + 4 + PROF)).toBe(23);
    });

    it('i buff spell-dc entrano nella CD', () => {
        const c = caster([], [buff('x', 'spell-dc', 'item', 1)]);
        expect(calculateSpellDCValue(c, 'int', 10 + 4 + PROF)).toBe(24);
    });
});

describe('effetti reali della libreria (Eroismo, Benedizione) sull\'attacco con incantesimo', () => {
    const wizard = classes.find(c => c.name === 'Wizard')!;
    const build = (names: string[], extra: Partial<Character> = {}): Character =>
        recalculateCharacter({
            ...createEmptyCharacter(), classId: wizard.id, level: 5, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
            activeEffects: names.map(n => {
                const def = getEffectByName(n);
                if (!def) throw new Error(`effect ${n} missing`);
                return createActiveEffect(def, `inst-${def.id}`, { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) });
            }),
            ...extra,
        } as Character);

    it('Eroismo: +1 all\'attacco con incantesimo', () => {
        const c = build(['Heroism']);
        expect(getSpellAttackBuffBonus(c.buffs)).toBe(1);
        expect(calculateSpellAttackModifier(c, 'int', 10)).toBe(11);
    });

    it('Eroismo + Benedizione: +1, non +2', () => {
        const c = build(['Heroism', 'Bless']);
        expect(getSpellAttackBuffBonus(c.buffs)).toBe(1);
    });

    it('un buff personalizzato di stato +2 ai danni si somma una volta sola, anche con più bonus di stato', () => {
        const c = build([], { buffs: [buff('c1', 'damage', 'status', 1), buff('c2', 'damage', 'status', 2)] });
        expect(getSpellDamageBuffBonus(c.buffs)).toBe(2);
        expect(applySpellDamageBonus('2d6 fire', getSpellDamageBuffBonus(c.buffs))).toBe('2d6+2 fire');
    });
});

describe('dati reali: kinds dei danni degli incantesimi', () => {
    const byName = (n: string) => getSpells().find(s => s.name === n)!;
    const withBuff = caster([], [buff('dmg', 'damage', 'status', 1)]);

    it('Guarigione (kinds damage + healing): la parte di danno riceve +1', () => {
        const heal = byName('Heal');
        expect(heal.healingOnly).toBeUndefined();
        expect(applyCharacterSpellDamageBonus(withBuff, heal, heal.damage)).toMatch(/^1d8\+1 vitality/);
    });

    it('incantesimo di sola cura (Cornucopia, kinds healing): invariato', () => {
        const c = byName('Cornucopia');
        expect(c.healingOnly).toBe(true);
        expect(applyCharacterSpellDamageBonus(withBuff, c, c.damage)).toBe(c.damage);
    });

    it('un incantesimo di danno normale non è marcato come cura', () => {
        expect(byName('Fireball').healingOnly).toBeUndefined();
    });
});

describe('danni degli incantesimi: buff ai danni', () => {
    it('buff di stato +2 ai danni: 2d6 diventa 2d6+2', () => {
        const buffs = [buff('dmg', 'damage', 'status', 2)];
        expect(getSpellDamageBuffBonus(buffs)).toBe(2);
        expect(applySpellDamageBonus('2d6 fire', 2)).toBe('2d6+2 fire');
    });

    it('due buff di stato +1 e +2: vale +2', () => {
        const buffs = [buff('a', 'damage', 'status', 1), buff('b', 'damage', 'status', 2)];
        expect(getSpellDamageBuffBonus(buffs)).toBe(2);
    });

    it('buff di tipo diverso si sommano', () => {
        const buffs = [buff('a', 'damage', 'status', 1), buff('b', 'damage', 'circumstance', 2)];
        expect(getSpellDamageBuffBonus(buffs)).toBe(3);
    });

    it('nessun buff: formula invariata', () => {
        expect(getSpellDamageBuffBonus([])).toBe(0);
        expect(applySpellDamageBonus('2d6 fire', 0)).toBe('2d6 fire');
    });

    it('incantesimo senza danno: invariato', () => {
        expect(applySpellDamageBonus(undefined, 2)).toBeUndefined();
        expect(applySpellDamageBonus(null, 2)).toBeNull();
        expect(applySpellDamageBonus('', 2)).toBe('');
    });

    it('il bonus va sul primo danno diretto, non su persistente né splash', () => {
        expect(applySpellDamageBonus('2d6 fire + 1d4 persistent fire', 2)).toBe('2d6+2 fire + 1d4 persistent fire');
        expect(applySpellDamageBonus('1d4 persistent fire + 2d6 fire', 2)).toBe('1d4 persistent fire + 2d6+2 fire');
        expect(applySpellDamageBonus('1d4 persistent fire', 2)).toBe('1d4 persistent fire');
        expect(applySpellDamageBonus('2 splash fire', 2)).toBe('2 splash fire');
    });

    it('somma al piatto già presente e gestisce penalità e danno piatto', () => {
        expect(applySpellDamageBonus('2d6+3 fire', 2)).toBe('2d6+5 fire');
        expect(applySpellDamageBonus('2d6+3 fire', -3)).toBe('2d6 fire');
        expect(applySpellDamageBonus('2d6 fire', -1)).toBe('2d6-1 fire');
        expect(applySpellDamageBonus('4 fire', 2)).toBe('6 fire');
    });

    it('riga incantesimo: il buff del personaggio entra nella formula mostrata; la cura pura e i personaggi senza buff no', () => {
        const withBuff = caster([], [buff('dmg', 'damage', 'status', 1)]);
        expect(applyCharacterSpellDamageBonus(withBuff, {}, '2d6 fire')).toBe('2d6+1 fire');
        // Guarigione / Infliggere ferite (kinds damage + healing): la parte di danno riceve il bonus (healingOnly non è impostato)
        expect(applyCharacterSpellDamageBonus(withBuff, { healingOnly: undefined }, '1d8 vitality')).toBe('1d8+1 vitality');
        // incantesimo di sola cura (kinds healing): invariato
        expect(applyCharacterSpellDamageBonus(withBuff, { healingOnly: true }, '1d8 vitality')).toBe('1d8 vitality');
        expect(applyCharacterSpellDamageBonus(caster(), {}, '2d6 fire')).toBe('2d6 fire');
        expect(applyCharacterSpellDamageBonus(withBuff, {}, null)).toBeNull();
    });

    it('bonus di stato di fonti diverse non si sommano: Psiche scatenata (+6, rango 3) con Inno di stato +1 → +6, non +7', () => {
        const withInno = caster([], [buff('inno', 'damage', 'status', 1)]);
        expect(getSpellDamageBuffBonus(withInno.buffs, 6)).toBe(6);
        expect(applyCharacterSpellDamageBonus(withInno, {}, '4d6 fire', 6)).toBe('4d6+6 fire');
        // senza Inno la Psiche vale da sola; con un buff di stato più alto vale il buff
        expect(getSpellDamageBuffBonus([], 6)).toBe(6);
        expect(getSpellDamageBuffBonus([buff('big', 'damage', 'status', 8)], 6)).toBe(8);
    });

    it('la Psiche (stato) si somma a bonus di altro tipo (circostanza, oggetto)', () => {
        expect(getSpellDamageBuffBonus([buff('c', 'damage', 'circumstance', 1), buff('i', 'damage', 'item', 1)], 6)).toBe(8);
    });

    it('penalità di stato dei buff restano a parte', () => {
        expect(getSpellDamageBuffBonus([buff('s', 'damage', 'status', 1), buff('p', 'damage', 'status', -1)], 0)).toBe(0);
    });

    it('Potenza stregonesca (stato) con un buff di stato +1: si aggiunge solo la parte in più; con stato ≥ Potenza sparisce', () => {
        const potency = { bonus: 3, bonusType: 'status', id: 'sorcerous-potency' };
        const always = getSpellStatusDamageBonus([buff('inno', 'damage', 'status', 1)]);
        expect(always).toBe(1);
        expect(reduceStatusOptionalDamage(potency, always)).toMatchObject({ bonus: 2 }); // 1 (già nel tiro) + 2 = 3 = max
        expect(reduceStatusOptionalDamage(potency, 3)).toBeNull();
        expect(reduceStatusOptionalDamage(potency, 5)).toBeNull();
        expect(reduceStatusOptionalDamage(potency, 0)).toMatchObject({ bonus: 3 });
        // un modificatore non di stato non si tocca
        expect(reduceStatusOptionalDamage({ bonus: 2, bonusType: 'untyped' }, 5)).toMatchObject({ bonus: 2 });
    });

    it('la guarigione non riceve il bonus ai danni', () => {
        expect(applySpellDamageBonus('1d8 vitality', 2, { healing: true })).toBe('1d8 vitality');
    });
});

describe('lotto S punto 1: Psiche scatenata nella stessa funzione di riga, dettaglio e tiro', () => {
    const psychicId = getClassIdByName('Psychic');
    const psychic = (active: boolean, buffs: Buff[] = []): Character => ({
        ...caster([], buffs),
        classId: psychicId,
        level: 7,
        psychicUnleashPsyche: { isActive: active, roundsRemaining: active ? 2 : 0, roundsUntilRecover: 0 },
    } as unknown as Character);

    it('rango di lancio: trucchetto = metà livello arrotondata, altrimenti rango potenziato / base', () => {
        const c = psychic(true);
        expect(getSpellDamageRank(c, { rank: 0, traits: ['cantrip'] })).toBe(4);
        expect(getSpellDamageRank(c, { rank: 1, traits: [] })).toBe(1);
        expect(getSpellDamageRank(c, { rank: 1, traits: [] }, 3)).toBe(3);
        expect(getSpellDamageRank(c, { rank: 1, baseRank: 1, heightenedLevel: 2, traits: [] })).toBe(2);
        // un incantesimo di focalizzazione cresce col livello come un trucchetto
        expect(getSpellDamageRank(c, { rank: 1, traits: ['focus'] })).toBe(4);
    });

    it('incantesimo di danno innato/da oggetto (rango 3): +6 di stato nella formula, stesso valore del tiro', () => {
        const c = psychic(true);
        const r = resolveSpellDamage(c, {}, '4d6 fire', 3);
        expect(r.damage).toBe('4d6+6 fire');
        expect(r.unleash).toBe(6);
        expect(r.alwaysOnStatus).toBe(6);
    });

    it('innato di rango base 1 con rango della riga 4: riga e tiro usano lo stesso rango, quindi lo stesso +8', () => {
        const c = psychic(true);
        const spell = { rank: 1, traits: [] as string[] };
        const rowRank = getSpellDamageRank(c, spell, 4);
        const rollRank = getSpellDamageRank(c, spell, 4);
        expect(rowRank).toBe(4);
        expect(resolveSpellDamage(c, {}, '3d6 fire', rowRank).damage).toBe('3d6+8 fire');
        expect(resolveSpellDamage(c, {}, '3d6 fire', rowRank).damage).toBe(resolveSpellDamage(c, {}, '3d6 fire', rollRank).damage);
    });

    it('Psiche non attiva: formula invariata', () => {
        const r = resolveSpellDamage(psychic(false), {}, '4d6 fire', 3);
        expect(r.damage).toBe('4d6 fire');
        expect(r.unleash).toBe(0);
    });

    it('variante a più azioni: il danno della variante mostrato = quello del tiro (stessa funzione)', () => {
        const c = psychic(true);
        const variantDamage = '2d6 mental';
        // la riga passa il danno della variante a resolveSpellDamage, come fa il tiro con la formula che ha scelto
        expect(resolveSpellDamage(c, {}, variantDamage, 2).damage).toBe('2d6+4 mental');
        expect(resolveSpellDamage(c, {}, variantDamage, 2).damage).toBe(resolveSpellDamage(c, {}, variantDamage, getSpellDamageRank(c, { rank: 2, traits: [] })).damage);
    });

    it('Psiche (+4) con un buff di stato +1 ai danni: vale il più alto, non la somma', () => {
        const c = psychic(true, [buff('inno', 'damage', 'status', 1)]);
        expect(resolveSpellDamage(c, {}, '2d6 mental', 2).damage).toBe('2d6+4 mental');
    });

    it('una cura pura non riceve la Psiche scatenata', () => {
        const r = resolveSpellDamage(psychic(true), { healingOnly: true }, '1d8 vitality', 3);
        expect(r.damage).toBe('1d8 vitality');
        expect(r.unleash).toBe(0);
    });
});

describe('lotto S punto 2: Guarigione usata come cura', () => {
    const byName = (n: string) => getSpells().find(s => s.name === n)!;
    const withBuff = caster([], [buff('dmg', 'damage', 'status', 1)]);

    it('buff +1 di stato ai danni, Guarigione rango 1: cura "1d8" senza +1, danno ai non morti "1d8+1"', () => {
        const heal = byName('Heal');
        const r = resolveSpellDamage(withBuff, heal, heal.damage, 1);
        expect(r.healing).toBe('1d8 vitality');
        expect(r.damage).toBe('1d8+1 vitality');
    });

    it('senza buff: cura e danno coincidono e la riga mostra una formula sola', () => {
        const heal = byName('Heal');
        const r = resolveSpellDamage(caster(), heal, heal.damage, 1);
        expect(r.damage).toBe(r.healing);
        expect(formatResolvedSpellDamage(r, f => f, 'Damage')).toBe('1d8 vitality');
    });

    it('con il buff la riga mostra cura (senza +1) e danno (con +1)', () => {
        const heal = byName('Heal');
        const r = resolveSpellDamage(withBuff, heal, heal.damage, 1);
        expect(formatResolvedSpellDamage(r, f => f, 'Damage')).toBe('1d8 vitality · Damage: 1d8+1 vitality');
    });

    it('Guarigione a 2 azioni rango 3: la Cura tira 3d8+24 (+8 per rango), il Danno ai non morti senza il +8', () => {
        const heal = byName('Heal');
        const v = getSpellVariant(heal, 2, 3);
        expect(v.damage).toBe('3d8 vitality');
        expect(v.extraHealing).toBe(24);
        const r = resolveSpellDamage(caster(), heal, v.damage, 3, v.extraHealing);
        expect(r.healing).toBe('3d8+24 vitality');
        expect(r.damage).toBe('3d8 vitality');
        // con un buff +1 di stato ai danni: il +1 solo sul danno
        const b = resolveSpellDamage(withBuff, heal, v.damage, 3, v.extraHealing);
        expect(b.healing).toBe('3d8+24 vitality');
        expect(b.damage).toBe('3d8+1 vitality');
        // a 1 azione nessun +8
        expect(resolveSpellDamage(caster(), heal, getSpellVariant(heal, 1, 3).damage, 3, getSpellVariant(heal, 1, 3).extraHealing ?? 0).healing).toBe('3d8 vitality');
    });

    it('la nota "+8 cura" sta accanto alla cura, non dopo il danno', () => {
        const heal = byName('Heal');
        const r = resolveSpellDamage(withBuff, heal, heal.damage, 1);
        expect(formatResolvedSpellDamage(r, f => f, 'Damage', ' (+8 healing)')).toBe('1d8 vitality (+8 healing) · Damage: 1d8+1 vitality');
        // senza bonus una formula sola con la nota
        const p = resolveSpellDamage(caster(), heal, heal.damage, 1);
        expect(formatResolvedSpellDamage(p, f => f, 'Damage', ' (+8 healing)')).toBe('1d8 vitality (+8 healing)');
    });

    it('un incantesimo di danno normale non ha ramo cura; una cura pura resta invariata', () => {
        const fb = byName('Fireball');
        expect(resolveSpellDamage(withBuff, fb, fb.damage, 3).healing).toBeUndefined();
        const c = byName('Cornucopia');
        const r = resolveSpellDamage(withBuff, c, c.damage, 1);
        expect(r.healing).toBeUndefined();
        expect(r.damage).toBe(c.damage);
    });

    it('l\'elenco degli incantesimi "danno + cura" coincide con i JSON (kinds damage e healing nella stessa voce)', () => {
        const root = join(process.cwd(), 'src/data/pf2e/spells');
        const found = new Set<string>();
        const walk = (dir: string) => {
            for (const e of readdirSync(dir, { withFileTypes: true })) {
                const p = join(dir, e.name);
                if (e.isDirectory()) { walk(p); continue; }
                if (!p.endsWith('.json')) continue;
                const j = JSON.parse(readFileSync(p, 'utf8'));
                if (j.type !== 'spell') continue;
                const dmg = Object.values((j.system?.damage ?? {}) as Record<string, { kinds?: string[] }>);
                if (dmg.some(d => (d.kinds ?? []).includes('damage') && (d.kinds ?? []).includes('healing'))) {
                    found.add(String(j.name));
                }
            }
        };
        walk(root);
        expect([...found].sort()).toEqual([...HEAL_OR_DAMAGE_SPELL_NAMES].sort());
        // e i nomi corrispondono a incantesimi caricati
        for (const n of HEAL_OR_DAMAGE_SPELL_NAMES) expect(getSpells().some(s => s.name === n), n).toBe(true);
    });
});

describe('lotto S punto 3: Potenza stregonesca ridotta solo se il bonus di stato è nel tiro', () => {
    const potency = { bonus: 3, bonusType: 'status', id: 'sorcerous-potency' };
    const withInno = caster([], [buff('inno', 'damage', 'status', 1)]);

    it('incantesimo di danno con buff +1 di stato: il bonus è nel tiro e Potenza vale il più alto (3, non 4)', () => {
        const r = resolveSpellDamage(withInno, {}, '3d6 fire', 3);
        expect(r.damage).toBe('3d6+1 fire');
        expect(r.alwaysOnStatus).toBe(1);
        expect(reduceStatusOptionalDamage(potency, r.alwaysOnStatus)).toMatchObject({ bonus: 2 });
    });

    it('formula senza danno diretto (solo persistente): il buff non è entrato, Potenza resta intera', () => {
        const r = resolveSpellDamage(withInno, {}, '1d4 persistent fire', 3);
        expect(r.damage).toBe('1d4 persistent fire');
        expect(r.alwaysOnStatus).toBe(0);
        expect(reduceStatusOptionalDamage(potency, r.alwaysOnStatus)).toMatchObject({ bonus: 3 });
    });

    it('nessun danno valido (null) o cura pura: nessun bonus sempre attivo', () => {
        expect(resolveSpellDamage(withInno, {}, null, 3).alwaysOnStatus).toBe(0);
        expect(resolveSpellDamage(withInno, { healingOnly: true }, '1d8 vitality', 3).alwaysOnStatus).toBe(0);
    });

    it('senza bonus di Potenza il buff +1 vale pieno nel tiro', () => {
        expect(resolveSpellDamage(withInno, {}, '3d6 fire', 1).damage).toBe('3d6+1 fire');
    });

    const sorcerer = (buffs: Buff[] = []): Character => ({ ...caster([], buffs), classId: getClassIdByName('Sorcerer'), level: 5 } as unknown as Character);

    it('spunta di Potenza per il tiro: ridotta solo se il buff è nella formula', () => {
        const c = sorcerer([buff('inno', 'damage', 'status', 1)]);
        const dmg = getSpellPotencyModifiers(c, 3, resolveSpellDamage(c, {}, '3d6 fire', 3));
        expect(dmg).toHaveLength(1);
        expect(dmg[0].bonus).toBe(2);
        const persistentOnly = getSpellPotencyModifiers(c, 3, resolveSpellDamage(c, {}, '1d4 persistent fire', 3));
        expect(persistentOnly[0].bonus).toBe(3);
        // senza buff di stato: Potenza intera
        const plain = sorcerer();
        expect(getSpellPotencyModifiers(plain, 3, resolveSpellDamage(plain, {}, '3d6 fire', 3))[0].bonus).toBe(3);
        // non stregone: nessuna spunta
        expect(getSpellPotencyModifiers(caster(), 3, resolveSpellDamage(caster(), {}, '3d6 fire', 3))).toEqual([]);
    });

    it('Guarigione di uno stregone: la cura riceve Potenza intera, il danno ai non morti quella ridotta dal buff', () => {
        const heal = getSpells().find(s => s.name === 'Heal')!;
        const c = sorcerer([buff('inno', 'damage', 'status', 1)]);
        const mods = getSpellPotencyModifiers(c, 2, resolveSpellDamage(c, heal, heal.damage, 2));
        const dmgTick = mods.find(m => m.selectors.includes('spell-damage'))!;
        const healTick = mods.find(m => m.selectors.includes('spell-healing'))!;
        expect(dmgTick.bonus).toBe(1); // 2 (Potenza) - 1 (già nel tiro)
        expect(healTick.bonus).toBe(2);
        expect(healTick.selectors).not.toContain('spell-damage');
        // senza buff una spunta sola che vale per entrambi i tiri
        const plain = sorcerer();
        const one = getSpellPotencyModifiers(plain, 2, resolveSpellDamage(plain, heal, heal.damage, 2));
        expect(one).toHaveLength(1);
        expect(one[0].selectors).toEqual(expect.arrayContaining(['spell-damage', 'spell-healing']));
        // ...condivisa: cura e danno dello stesso lancio la ricevono entrambi, poi si consuma
        expect(one[0].sharedAcross).toEqual(['spell-damage', 'spell-healing']);
        clearArmedModifiers();
        setArmedModifier(one[0], true);
        expect(applyArmedToFormula('spell-healing', '2d8').formula).toBe('2d8+2');
        expect(getArmedModifiers()).toHaveLength(1);
        expect(applyArmedToFormula('spell-damage', '2d8').formula).toBe('2d8+2');
        expect(getArmedModifiers()).toHaveLength(0);
        // un incantesimo che non è "danno + cura" ha la spunta ordinaria (si consuma al primo tiro)
        const dmgOnly = getSpellPotencyModifiers(plain, 3, resolveSpellDamage(plain, {}, '3d6 fire', 3));
        expect(dmgOnly[0].sharedAcross).toBeUndefined();
        clearArmedModifiers();
    });
});
