import { describe, it, expect } from 'vitest';
import { getSpells } from '../data/pf2e-loader';
import { getHeightenedSpellData, getAutoHeightenedSpellData, heightenDamageString } from './spellHeightening';
import { applySpellcastingModifier, localizeSpellDamage } from './spellText';
import { getSpellPersistentRolls } from './spellFailurePersistent';

/** Il persistente a quel rango dei soli incantesimi con persistente su fallimento, `null` se non ne hanno uno. */
const getFailurePersistentDamage = (s: Parameters<typeof getSpellPersistentRolls>[0], rank: number): string | null =>
    getSpellPersistentRolls(s, rank).find(r => r.on === 'failure')?.damage ?? null;

const spell = (name: string) => {
    const s = getSpells().find(x => x.name === name);
    if (!s) throw new Error(`${name} not found`);
    return s;
};

describe('E15 M-2: Polvere Antica, iniziale = dado + modificatore a ogni rango', () => {
    it('al rango base resta "0" (= solo modificatore)', () => {
        expect(applySpellcastingModifier(spell('Ancient Dust').damage, 2)).toBe('2 void + 1 persistent void');
    });
    it('potenziata: 1d6 + modificatore, persistente separato', () => {
        const dmg = getAutoHeightenedSpellData(spell('Ancient Dust'), 5).damage; // rango 3
        expect(applySpellcastingModifier(dmg, 1)).toBe('1d6+1 void + 2 persistent void');
        expect(localizeSpellDamage(applySpellcastingModifier(dmg, 1), 'it')).toBe('1d6+1 vuoto + 2 vuoto persistente');
        const dmg9 = getAutoHeightenedSpellData(spell('Ancient Dust'), 9).damage; // rango 5
        expect(applySpellcastingModifier(dmg9, 3)).toBe('2d6+3 void + 3 persistent void');
    });
    it('modificatore 0 e negativo', () => {
        const dmg = getAutoHeightenedSpellData(spell('Ancient Dust'), 5).damage;
        expect(applySpellcastingModifier(dmg, 0)).toBe('1d6 void + 2 persistent void');
        expect(applySpellcastingModifier(dmg, -1)).toBe('1d6-1 void + 2 persistent void');
    });
    it('non tocca incantesimi senza applyMod (Gouging Claw, Heat Metal)', () => {
        for (const name of ['Gouging Claw', 'Heat Metal', 'Acid Splash']) {
            const s = spell(name);
            for (const lvl of [1, 5, 9, 13]) {
                const d = getAutoHeightenedSpellData(s, lvl).damage;
                expect(applySpellcastingModifier(d, 3)).toBe(d);
            }
        }
    });
    it('il segnaposto +0 non scatta sui persistenti', () => {
        expect(applySpellcastingModifier('1d6 fire + 2d6+0 persistent fire', 3)).toBe('1d6 fire + 2d6+0 persistent fire');
        expect(heightenDamageString('0 void + 1 persistent void', { '0': '1d6', '1': '1' }, 2)).toBe('2d6+0 void + 3 persistent void');
    });
});

describe('E15 M-4: heightening "fixed" propaga ai ranghi intermedi', () => {
    it('Acid Splash (trucchetto): i livelli fixed restano validi finche\' un rango piu\' alto li sostituisce', () => {
        const damageAt = (level: number) => getAutoHeightenedSpellData(spell('Acid Splash'), level).damage;
        expect(damageAt(1)).toBe('1d6 acid + 1 splash acid');
        expect(damageAt(3)).toBe('1d6 acid + 1 splash acid'); // rango 2
        expect(damageAt(5)).toBe('2d6 acid + 1 splash acid'); // rango 3
        expect(damageAt(7)).toBe('2d6 acid + 1 splash acid'); // rango 4
        expect(damageAt(9)).toBe('3d6 acid + 2 splash acid'); // rango 5
        expect(damageAt(11)).toBe('3d6 acid + 2 splash acid'); // rango 6
        expect(damageAt(13)).toBe('4d6 acid + 3 splash acid'); // rango 7
        expect(damageAt(15)).toBe('4d6 acid + 3 splash acid'); // rango 8
        expect(damageAt(17)).toBe('5d6 acid + 4 splash acid'); // rango 9
    });
    it('incantesimo con rango: rango intermedio usa l\'ultimo livello fixed <= rango; livelli senza danno non azzerano', () => {
        const base = spell('Scouring Pulse');
        const fixed = Object.keys(base.heightening?.levels ?? {}).map(Number).sort((a, b) => a - b);
        expect(base.heightening?.type).toBe('fixed');
        const withDamage = fixed.filter(l => base.heightening!.levels![String(l)].damage);
        const first = withDamage[0];
        expect(first).toBeGreaterThan(base.rank);
        const atFirst = getHeightenedSpellData(base, first).damage;
        const next = withDamage[1] ?? 10;
        for (let r = first; r < next && r <= 10; r++) expect(getHeightenedSpellData(base, r).damage).toBe(atFirst);
        // Dehydrate: livelli 2/4/6/8 senza danno non riportano al base
        const dehydrate = spell('Dehydrate');
        expect(getHeightenedSpellData(dehydrate, 4).damage).toBe(getHeightenedSpellData(dehydrate, 3).damage);
        expect(getHeightenedSpellData(dehydrate, 3).damage).not.toBe(dehydrate.damage);
    });
});

describe('E15 M-3: persistente presente solo nella descrizione Foundry', () => {
    it('Acid Arrow: 1d6 persistent acid al rango 2, +1d6 ogni 2 ranghi', () => {
        const s = spell('Acid Arrow');
        expect(s.damage).toBe('3d8 acid + 1d6 persistent acid');
        expect(getHeightenedSpellData(s, 3).damage).toBe('3d8 acid + 1d6 persistent acid');
        expect(getHeightenedSpellData(s, 4).damage).toBe('5d8 acid + 2d6 persistent acid');
        expect(getHeightenedSpellData(s, 6).damage).toBe('7d8 acid + 3d6 persistent acid');
        expect(localizeSpellDamage(getHeightenedSpellData(s, 4).damage, 'it')).toBe('5d8 acido + 2d6 acido persistente');
    });
    it('Acid Grip, Phantom Pain, Worm\'s Repast', () => {
        // Persistente solo su fallimento (B6): non è più nella formula del danno base, sta in `failurePersistent` (spellFailurePersistent.ts)
        expect(spell('Acid Grip').damage).toBe('2d8 acid');
        expect(getHeightenedSpellData(spell('Acid Grip'), 4).damage).toBe('4d8 acid');
        expect(getFailurePersistentDamage(spell('Acid Grip'), 2)).toBe('1d6 persistent acid');
        expect(getFailurePersistentDamage(spell('Acid Grip'), 4)).toBe('2d6 persistent acid');
        expect(spell('Phantom Pain').damage).toBe('2d4 mental');
        expect(getHeightenedSpellData(spell('Phantom Pain'), 3).damage).toBe('6d4 mental');
        expect(getFailurePersistentDamage(spell('Phantom Pain'), 3)).toBe('3d4 persistent mental');
        expect(spell("Worm's Repast").damage).toBe('4d6 piercing');
        expect(getHeightenedSpellData(spell("Worm's Repast"), 4).damage).toBe('6d6 piercing');
        expect(getFailurePersistentDamage(spell("Worm's Repast"), 4)).toBe('2d6 persistent piercing');
    });
});
