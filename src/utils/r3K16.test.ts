import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeats, getHeritages, getSpells, getWeapons } from '../data/pf2e-loader';
import { ancestries } from '../data';
import { getCharacterActions } from './characterActions';
import { energyEmanationDice } from './dwarfEnergyEmanation';
import { getElementalWrathElement } from './elementalWrath';
import { collectSituationalEffects } from './situationalEffects';
import { getInnateSpellList } from './spellListData';
import { getHeightenedSpellData } from './spellHeightening';
import { getClassIdByName } from '../data/classMetadata';
import { getAllInnateSpellsForCharacter } from '../data/innateSpellSources';
import { recalculateCharacter } from './characterRecalculator';
import { descriptionWithEffectiveFrequency } from './featFrequency';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';

/**
 * Lotto R3b (K16): Elemental Wrath concede Acid Splash, On Borrowed Time legge i dadi per valore di Cursebound, Artokus's Fire è una spunta sulla bomba.
 */
const feat = (name: string, level: number, source = 'class'): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat not found: ${name}`);
    return { featId: f.rawId || f.id, level, source, slotType: source } as CharacterFeat;
};

describe('Elemental Wrath (Elfo 1): concede Acid Splash innato primevo a volontà', () => {
    it('il trucchetto è nelle sorgenti innate, a volontà, primevo', () => {
        const spell = getSpells().find(s => s.name === 'Acid Splash')!;
        const out = getAllInnateSpellsForCharacter({ level: 1, feats: [{ featId: 'yMfZulJcoSomQ6dO', level: 1 }] } as Parameters<typeof getAllInnateSpellsForCharacter>[0]);
        expect(out.map(s => `${s.spellId}|${s.maxUses}|${s.tradition}`)).toEqual([`${spell.id}|999|primal`]);
        // anche con lo slug del talento (la scheda lo riscrive in slug aprendola)
        const bySlug = getAllInnateSpellsForCharacter({ level: 1, feats: [{ featId: 'elemental-wrath', level: 1 }] } as Parameters<typeof getAllInnateSpellsForCharacter>[0]);
        expect(bySlug.map(s => s.spellId)).toEqual([spell.id]);
    });
});

describe('Energy Emanation (azione del retaggio Elemental Heart Dwarf) con Energy Blessed (Nano 9)', () => {
    const dwarf = (level: number, withBlessed: boolean): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
        ancestryId: ancestries.find(a => a.name === 'Dwarf')!.id, heritageId: getHeritages().find(h => h.name === 'Elemental Heart Dwarf')!.id,
        heritageChoices: { elementalHeartDwarf: 'fire' },
        feats: withBlessed ? [feat('Energy Blessed', 9, 'ancestry')] : [],
    } as unknown as Character);
    const damage = (c: Character, language = 'en') => {
        const a = getCharacterActions(c, language).find(x => x.name === 'Energy Emanation');
        return /@Damage\[([^\]]*\][^\]]*)\]/.exec(a?.rawDescription ?? '')?.[1];
    };
    it('il retaggio concede l\'azione e il tiro dice i dadi al livello e il tipo scelto', () => {
        expect(damage(dwarf(5, false))).toMatch(/^3d6\[fire\]/);
        expect(damage(dwarf(11, false))).toMatch(/^6d6\[fire\]/);
    });
    it('con Energy Blessed: 6d6 al 9°, 8d6 all\'11°, ceil(livello/2) senza il talento', () => {
        expect(damage(dwarf(9, true))).toMatch(/^6d6\[fire\]/);
        expect(damage(dwarf(11, true))).toMatch(/^8d6\[fire\]/);
        expect(damage(dwarf(9, false))).toMatch(/^5d6\[fire\]/);
        expect(damage(dwarf(11, false))).toMatch(/^6d6\[fire\]/);
        expect(energyEmanationDice(dwarf(9, true))).toBe(6);
        expect(energyEmanationDice(dwarf(11, true))).toBe(8);
        expect(energyEmanationDice(dwarf(11, false))).toBe(6);
    });
    it('anche in italiano', () => {
        expect(damage(dwarf(11, true), 'it')).toMatch(/^8d6\[fire\]/);
    });
});

describe('Elemental Wrath: Acid Splash con il tipo scelto', () => {
    const elf = (element: string): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1, ancestryId: ancestries.find(a => a.name === 'Elf')!.id,
        feats: [{ ...feat('Elemental Wrath', 1, 'ancestry'), choices: [element] }],
    } as unknown as Character);
    const row = (c: Character) => getInnateSpellList(c, id => getSpells().find(s => s.id === id)).find(r => r.spell.name === 'Acid Splash');
    it('l’elemento scelto si applica al trucchetto senza conferme in Difesa', () => {
        for (const element of ['acid', 'cold', 'electricity', 'fire']) {
            const c = elf(element);
            expect(row(c)?.spell.traits).toContain(element);
            const { groups, unresolved, rollModifiers } = collectSituationalEffects(c);
            expect([...groups.flatMap(g => g.effects), ...unresolved, ...rollModifiers]
                .filter(e => e.source.slug === 'elemental-wrath')).toEqual([]);
        }
    });
    it('con «fuoco» il danno e il tratto sono di fuoco, non di acido', () => {
        const r = row(elf('fire'))!;
        expect(r).toBeDefined();
        expect(r.spell.damage).toMatch(/fire/i);
        expect(r.spell.damage).not.toMatch(/acid/i);
        expect(r.spell.traits).toContain('fire');
        expect(r.spell.traits).not.toContain('acid');
        expect(getElementalWrathElement(elf('fire'))).toBe('fire');
    });
    it('ai livelli 5 e 9 il danno del potenziamento è dell\'elemento scelto: «2d6 fuoco», «3d6 fuoco», mai acido', () => {
        for (const [level, dice] of [[5, '2d6'], [9, '3d6']] as const) {
            const c = { ...elf('fire'), level } as Character;
            const r = row(c)!;
            const data = getHeightenedSpellData(r.spell, Math.ceil(level / 2));
            expect(data.damage, `livello ${level}`).toContain(`${dice} fire`);
            expect(data.damage).not.toMatch(/acid/i);
        }
        // l'incantesimo originale non è toccato (copia profonda)
        const original = getSpells().find(s => s.name === 'Acid Splash')!;
        expect(JSON.stringify(original.heightening)).toMatch(/acid/);
        expect(JSON.stringify(original.heightening)).not.toMatch(/fire/);
    });
    it('con «acido» resta com\'è; con un altro tipo scelto cambia solo la riga del talento', () => {
        const r = row(elf('acid'))!;
        expect(r.spell.traits).toContain('acid');
        expect(row(elf('cold'))!.spell.traits).toContain('cold');
    });
});

describe('On Borrowed Time (Oracolo 10): i dadi del persistente crescono con Cursebound', () => {
    const oracle = (cursebound: number): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Oracle')!, level: 10,
        feats: [feat('On Borrowed Time', 10)], oracleCurse: { curseboundValue: cursebound, maxCurseboundValue: 4 },
    } as unknown as Character);
    const dice = (c: Character) => {
        const f = getFeats().find(x => x.name === 'On Borrowed Time')!;
        return /@Damage\[\s*(\d+d\d+)/i.exec(descriptionWithEffectiveFrequency(f.rawDescription ?? '', c, { featId: f.rawId || f.id }))?.[1];
    };
    it('Cursebound 0 e 1: 3d6; 2: 4d6; 3: 5d6; 4: 5d6 (clamp a 5)', () => {
        expect(dice(oracle(0))).toBe('3d6');
        expect(dice(oracle(1))).toBe('3d6');
        expect(dice(oracle(2))).toBe('4d6');
        expect(dice(oracle(3))).toBe('5d6');
        expect(dice(oracle(4))).toBe('5d6');
    });
});

describe('Artokus\'s Fire (Alchimista 6): +1d4 fuoco persistente sul fuoco dell\'alchimista, mai sempre attivo', () => {
    const alchemist = (withFeat: boolean): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Alchemist')!, level: 6, feats: withFeat ? [feat("Artokus's Fire", 6)] : [],
    } as unknown as Character);
    const fire = getWeapons().find(w => w.name === "Alchemist's Fire (Lesser)")!;
    const mods = (c: Character, weapon = fire) => getWeaponOptionalModifiers(c, weapon, undefined, undefined, 'bomb-1');
    it('con il talento c\'è il tiro persistente della bomba più 1d4 («1d4+1» al grado inferiore), un tiro a parte, non nel totale', () => {
        const m = mods(alchemist(true)).find(x => x.id.endsWith('alchemist:artokuss-fire'));
        expect(m).toBeDefined();
        expect(m!.bonus).toBe(0);
        expect(m!.persistentRoll).toMatchObject({ base: '1d4+1', damageType: 'fire' });
    });
    it('senza il talento o su un\'altra arma nessuna voce', () => {
        expect(mods(alchemist(false)).some(x => x.id.endsWith('alchemist:artokuss-fire'))).toBe(false);
        const other = getWeapons().find(w => w.name === 'Dagger')!;
        expect(mods(alchemist(true), other).some(x => x.id.endsWith('alchemist:artokuss-fire'))).toBe(false);
    });
});
