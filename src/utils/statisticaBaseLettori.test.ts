import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getSpellSources } from './spellSources';
import { getSpellcastingStats } from './spellStats';
import { getEldritchShotOptions } from './eldritchShotStrike';
import { checkPrerequisites } from './prereqValidator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { readSheet } from './__reference__/readSheet';
import { getMagusSpellDC } from './magusSpellstrikeStrike';
import { getScrollAdeptCount } from './wizardBond';

/**
 * Lettori del grado che prima leggevano il campo SALVATO (blocco o voce) e ora leggono il grado effettivo (la statistica base unica, spellSources.ts
 * getSpellBaseProficiency; Foundry spellcasting-entry/document.ts:167-171): Eldritch Shot (eldritchShotStrike.ts), il grado dell'apparizione dell'Animista
 * (animistApparitionCasting.ts), il blocco di un Monaco / Ranger senza la loro fonte (recalcDefenses.ts), i prerequisiti (prereqValidator.ts) e il riferimento
 * dei test (__reference__/readSheet.ts). Il talento che alza la base e' Crimson Oath Devotion (`subfeatures` rank 2) o Expert Snowcasting (rank 2, senza fonti).
 */
const byName = new Map(getFeats().map(f => [f.name, f]));
const spell = (n: string) => getSpells().find(s => s.name === n)!;
function chain(name: string, acc: string[] = []): string[] {
    const f = byName.get(name);
    if (!f || acc.includes(name)) return acc;
    for (const p of f.prerequisites ?? []) {
        const pn = typeof p === 'string' ? p : (p as { value?: string }).value ?? '';
        if (byName.has(pn)) chain(pn, acc);
    }
    acc.push(name);
    return acc;
}
const featEntry = (n: string, level: number) => ({ featId: byName.get(n)!.rawId || byName.get(n)!.id, level: Math.min(level, byName.get(n)!.level), source: 'class' as const, slotType: 'class' as const, choices: [] });
const feats = (names: string[], level: number) => [...new Set(names.flatMap(n => chain(n)))].map(n => featEntry(n, level));
const CROWN = ['Cleric Dedication', 'Crimson Oath Devotion'];

describe('Eldritch Shot legge il grado effettivo', () => {
    // scheda a mano (come eldritchShotStrike.test.ts): blocco di dedica addestrato + il talento che alza la base
    const archer = (level: number, extra: string[]): Character => ({
        ...createEmptyCharacter(), level,
        feats: [{ featId: 'eldritch-archer-dedication', level: 6 }, ...feats(extra, level)],
        spellcasting: {
            tradition: 'arcane', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', archetypeCasting: 'Eldritch Archer Archetype',
            spellSlots: { 1: { max: 1, used: 0 }, 2: { max: 1, used: 0 } }, knownSpells: [spell('Ray of Frost').id, spell('Acid Arrow').id],
        },
    } as unknown as Character);

    it('CD della voce principale: addestrata senza il talento, esperta con Crimson Oath Devotion (+2)', () => {
        const dc = (c: Character) => getEldritchShotOptions(c).find(o => o.spell.name === 'Ray of Frost')!.dc;
        expect(dc(archer(14, []))).toBe(10 + 0 + 14 + 2);
        expect(dc(archer(14, ['Invoke the Crimson Oath', 'Crimson Oath Devotion']))).toBe(10 + 0 + 14 + 4);
    });

    it('CD di una voce di dedica salvata (Chierico addestrata): prende la base come il pannello', () => {
        const entry = { archetype: 'Cleric', archetypeSlug: 'cleric', tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained',
            spellSlots: { 2: { max: 1, used: 0 } }, knownSpells: [spell('Acid Arrow').id, spell('Ray of Frost').id], cantrips: 1 };
        const c = archer(14, ['Invoke the Crimson Oath', 'Crimson Oath Devotion']);
        const withEntry = { ...c, spellcasting: { ...c.spellcasting!, archetypeCasting: undefined, archetypeEntry: entry } } as unknown as Character;
        const opt = getEldritchShotOptions(withEntry).find(o => o.source === 'cleric');
        expect(opt, 'l\'opzione della voce di dedica').toBeDefined();
        expect(opt!.dc).toBe(10 + 0 + 14 + 4); // Sag 10 = +0, esperto al 14° (la voce salvata e' addestrata)
    });
});

describe('Apparizione dell\'Animista: grado effettivo', () => {
    it('la voce di apparizione salvata (addestrata, come il blocco) e\' esperta nelle fonti e nelle statistiche con il talento che alza la base', () => {
        const base = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 14, feats: feats(['Invoke the Crimson Oath', 'Crimson Oath Devotion'], 14) } as unknown as Character);
        const entry = { archetype: 'Apparition Spellcasting', archetypeSlug: 'apparition-spellcasting', tradition: 'divine', spellcastingType: 'spontaneous', keyAbility: 'wis',
            proficiency: 'trained', spellSlots: { 1: { max: 1, used: 0 } }, knownSpells: [], cantrips: 2, readOnly: true };
        const c = { ...base, spellcasting: { ...base.spellcasting!, apparitionEntry: entry } } as unknown as Character;
        expect(getSpellSources(c).find(s => s.kind === 'apparition')!.proficiency).toBe('expert');
        expect(getSpellcastingStats(c, { kind: 'archetype', entry: entry as never }).proficiency).toBe('expert');
        const without = { ...c, feats: [] } as unknown as Character;
        expect(getSpellSources(without).find(s => s.kind === 'apparition')!.proficiency).toBe('trained');
    });
});

describe('Monaco / Ranger senza la loro fonte: il grado di classe non arriva, la base si legge (il blocco salvato resta addestrato)', () => {
    const withCleric = (cls: string, level: number, names: string[]) => {
        const base = initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, abilityBaseScores: { str: 10, dex: 10, con: 10, int: 10, wis: 18, cha: 10 } } as Character);
        return recalculateCharacter({ ...base, feats: feats(names, level) } as unknown as Character);
    };
    it.each(['Monk', 'Ranger'])('%s 14° senza qi / warden spells con Cleric Dedication: addestrato; con Crimson Oath Devotion esperto (fonti e statistiche, la base si legge)', cls => {
        const plain = withCleric(cls, 14, ['Cleric Dedication']);
        expect(plain.spellcasting?.proficiency).toBe('trained'); // il grado di classe (esperto al 9°) non arriva senza la fonte
        expect(getSpellcastingStats(plain).proficiency).toBe('trained');
        const c = withCleric(cls, 14, ['Invoke the Crimson Oath', ...CROWN]);
        expect(c.spellcasting?.proficiency).toBe('trained'); // il blocco salvato non e' mai scritto con la base (appiccicoso): la base si applica in lettura
        expect(getSpellSources(c).every(s => s.proficiency === 'expert')).toBe(true);
        expect(getSpellcastingStats(c).proficiency).toBe('expert');
        // tolto il talento torna addestrato dopo due ricalcoli (non appiccicoso)
        const removed = recalculateCharacter(recalculateCharacter({ ...c, feats: feats(['Cleric Dedication', 'Invoke the Crimson Oath'], 14) } as unknown as Character));
        expect(removed.spellcasting?.proficiency).toBe('trained');
        expect(getSpellcastingStats(removed).proficiency).toBe('trained');
    });
});

describe('Lettori diretti del blocco: Magus Spellstrike e Wizard Bond leggono il grado effettivo', () => {
    const block = (over: Record<string, unknown> = {}) => ({ tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', spellSlots: {}, knownSpells: [], focusPool: { current: 0, max: 0 }, ...over });
    const hand = (level: number, names: string[]): Character => ({ ...createEmptyCharacter(), level, abilityScores: { ...createEmptyCharacter().abilityScores, int: 18 },
        feats: feats(names, level), spellcasting: block({ archetypeCasting: 'Cleric Archetype' }) } as unknown as Character);

    it('CD dello Spellstrike del Magus: 10 + Int + livello + grado; con Crimson Oath Devotion il grado e\' esperto (salvato addestrato)', () => {
        const without = getMagusSpellDC(hand(14, ['Cleric Dedication']))!;
        const withCrimson = getMagusSpellDC(hand(14, ['Cleric Dedication', 'Invoke the Crimson Oath', 'Crimson Oath Devotion']))!;
        expect(withCrimson - without).toBe(2); // addestrato (+2) -> esperto (+4)
    });

    it('Scroll Adept: 2 pergamene (addestrato / esperto), 3 con maestro: Perfect Ki Grandmaster alza la base a maestro (blocco salvato addestrato)', () => {
        // Student of Perfection Dedication (richiesta da Perfect Ki) c'e' in entrambe le schede: il maestro viene dal solo Grandmaster
        expect(getScrollAdeptCount(hand(18, ['Cleric Dedication', 'Student of Perfection Dedication']))).toBe(2);
        expect(getScrollAdeptCount(hand(18, ['Cleric Dedication', 'Student of Perfection Dedication', 'Perfect Ki Grandmaster']))).toBe(3);
    });
});

describe('Prerequisiti: «expert in spell DCs» legge la statistica base', () => {
    const check = (c: Character) => checkPrerequisites({ level: 1, prerequisites: ['expert in spell DCs'] }, c).met;
    const fighter = (names: string[]) => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 14, feats: feats(names, 14) } as unknown as Character);

    it('Guerriero 14° senza fonti ma con Expert Snowcasting (rank 2): soddisfatto; senza il talento no', () => {
        expect(getSpellSources(fighter(['Expert Snowcasting']))).toEqual([]); // nessuna fonte: il solo massimo delle fonti non basterebbe
        expect(check(fighter(['Expert Snowcasting']))).toBe(true);
        expect(check(fighter([]))).toBe(false);
    });
});

describe('Riferimento dei test (readSheet): il grado dell\'incantesimo e\' quello dei numeri', () => {
    it('Guerriero 14° con Cleric Dedication + Crimson Oath Devotion: rank E (come la CD mostrata); senza il talento T', () => {
        const mk = (names: string[]) => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 14, feats: feats(names, 14) } as unknown as Character);
        expect(readSheet(mk(['Invoke the Crimson Oath', ...CROWN])).spell?.rank).toBe('E');
        expect(readSheet(mk(['Cleric Dedication', 'Invoke the Crimson Oath'])).spell?.rank).toBe('T');
    });
});
