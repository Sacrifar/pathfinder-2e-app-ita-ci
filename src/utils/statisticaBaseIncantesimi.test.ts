import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getFocusSpellStats } from './spellPanelStats';
import { getSpellSources } from './spellSources';
import { getSpellcastingStats } from './spellStats';
import { getSpellPrintData } from './printSpells';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { checkPrerequisites } from './prereqValidator';

/**
 * Modello «una statistica base unica» (decisione del coordinatore 2026-11-19, come Foundry): la competenza in attacco e CD degli incantesimi ha UNA statistica
 * base, pari al massimo tra il grado della classe, delle dediche, dell'apparizione, dell'innato (addestrato, esperto dal 12°, solo se ci sono innati:
 * creature/document.ts:435-437) e dei talenti con `subfeatures.proficiencies.spellcasting.rank` (Crimson Oath Devotion: 2). Ogni voce (classe, dedica,
 * apparizione, devozione, focus-feat, innato) prende il massimo tra il proprio grado e la base (spellcasting-entry/document.ts:167-171).
 * Perfect Ki (rank 2/2/3) segue lo stesso percorso (decisione 2026-11-19: «solo occulto», B092 / SR8b / SR21, superata dalla statistica unica).
 */
const byName = new Map(getFeats().map(f => [f.name, f]));
const spellId = (name: string): string => getSpells().find(s => s.name === name)!.id;
const ABILITIES = { str: 10, dex: 10, con: 10, int: 10, wis: 18, cha: 10 };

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
const entryOf = (n: string, level: number) => ({ featId: byName.get(n)!.rawId || byName.get(n)!.id, level: Math.min(level, byName.get(n)!.level), source: 'class' as const, slotType: 'class' as const, choices: [] });

/** Scheda di `cls` (blocco di classe creato dall'inizializzatore se e' un incantatore) con i talenti e le loro Dedizioni */
function sheet(cls: string, level: number, names: string[], over: Partial<Character> = {}): Character {
    const base = initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, abilityBaseScores: ABILITIES } as Character);
    const all = [...new Set(names.flatMap(n => chain(n)))];
    return recalculateCharacter({ ...base, feats: all.map(n => entryOf(n, level)), ...over } as unknown as Character);
}
const without = (c: Character, names: string[]): Character => recalculateCharacter(recalculateCharacter({ ...c, feats: c.feats.filter(f => !names.some(n => byName.get(n)!.rawId === f.featId || byName.get(n)!.id === f.featId)) } as Character));
const archetypeEntries = (c: Character) => getSpellSources(c).filter(s => s.kind === 'archetype');
const layOnHands = (c: Character) => getFocusSpellStats(c, spellId('Lay on Hands')).proficiency;

describe('Innato nella statistica base', () => {
    it('Guerriero 12° con un innato divino e Blessed One: Lay on Hands esperto (l\'innato e\' esperto dal 12°); senza innati addestrato', () => {
        const base = sheet('Fighter', 12, ['Blessed One Dedication']);
        expect(layOnHands(base)).toBe('trained'); // nessun innato: il pavimento dell'innato non c'e'
        const innate = { spellId: spellId('Bless'), tradition: 'divine', keyAbility: 'cha', frequency: 'once-per-day', uses: 0, maxUses: 1, source: 'test' };
        const c = { ...base, spellcasting: { ...base.spellcasting!, innateSpells: [innate] } } as unknown as Character;
        expect(layOnHands(c)).toBe('expert');
        expect(layOnHands({ ...c, level: 8 } as Character)).toBe('trained'); // l'innato e' addestrato sotto il 12°
    });
});

describe('Dediche e apparizione salgono alla base', () => {
    it('Mago 12° con Cleric Dedication: la dedica (divina) ha il grado del Mago (esperto), nelle fonti e nelle statistiche della voce', () => {
        const c = sheet('Wizard', 12, ['Cleric Dedication']);
        const entry = archetypeEntries(c).find(s => s.tradition === 'divine')!;
        expect(entry.proficiency).toBe('expert');
        const saved = c.spellcasting!.archetypeEntry ?? c.spellcasting!.archetypeEntries?.[0];
        expect(saved, 'la voce di dedica salvata').toBeDefined();
        expect(getSpellcastingStats(c, { kind: 'archetype', entry: saved! }).proficiency).toBe('expert');
    });
});

describe('Crimson Oath Devotion: subfeatures.proficiencies.spellcasting.rank 2 = statistica base', () => {
    const NAMES = ['Cleric Dedication', 'Invoke the Crimson Oath', 'Crimson Oath Devotion'];

    it('Guerriero 14° con Cleric Dedication: la dedica e\' esperta nelle fonti, nella lettura del blocco, nella voce salvata e nella stampa', () => {
        const plain = sheet('Fighter', 14, ['Cleric Dedication', 'Invoke the Crimson Oath']);
        expect(archetypeEntries(plain).map(s => s.proficiency)).toEqual(['trained']);
        expect(plain.spellcasting?.proficiency).toBe('trained');
        const c = sheet('Fighter', 14, NAMES);
        expect(archetypeEntries(c).map(s => s.proficiency)).toEqual(['expert']);
        expect(c.spellcasting?.proficiency).toBe('trained'); // il blocco salvato non e' scritto con la base (appiccicoso): si legge il grado effettivo
        expect(getSpellcastingStats(c).proficiency).toBe('expert'); // intestazione / bollini / lettori diretti
        const saved = c.spellcasting!.archetypeEntry ?? c.spellcasting!.archetypeEntries?.[0];
        expect(getSpellcastingStats(c, { kind: 'archetype', entry: saved! }).proficiency).toBe('expert');
        const print = getSpellPrintData(c);
        expect(print.entries.every(e => e.proficiency === 'expert' && e.stats.proficiency === 'expert')).toBe(true);
        expect(print.focus.groups.every(g => g.stats.proficiency === 'expert')).toBe(true);
    });

    it('vale anche per le fonti non divine: una fonte occulta (Perfect Strike) sale a esperto (una statistica, come Foundry)', () => {
        const c = sheet('Fighter', 14, ['Invoke the Crimson Oath', 'Crimson Oath Devotion', 'Perfect Strike']);
        const ps = getFocusSpellStats(c, spellId('Perfect Strike'));
        expect([ps.source?.tradition, ps.proficiency]).toEqual(['occult', 'expert']);
    });

    // Il blocco salvato NON e' mai scritto con la base (decisione 2026-11-19: sarebbe appiccicoso e per i caster di classe viene ricostruito dopo); la base si applica
    // in lettura (getSpellcastingStats, getSpellSources) e i lettori diretti leggono il grado effettivo.
    const effective = (c: Character) => getSpellcastingStats(c).proficiency;

    it('non appiccicoso (blocco di dedica): togliendo il talento, o sotto il 14°, il grado torna com\'era dopo due ricalcoli', () => {
        const up = sheet('Fighter', 14, NAMES);
        expect(up.spellcasting?.proficiency).toBe('trained'); // salvato: il grado della voce
        expect(effective(up)).toBe('expert'); // letto: la base
        const removed = without(up, ['Crimson Oath Devotion']);
        expect(removed.spellcasting?.proficiency).toBe('trained');
        expect(effective(removed)).toBe('trained');
        expect(archetypeEntries(removed).map(s => s.proficiency)).toEqual(['trained']);
        const down = recalculateCharacter(recalculateCharacter({ ...up, level: 12 } as Character));
        expect(down.feats.length).toBe(up.feats.length);
        expect(effective(down)).toBe('trained');
        expect(effective(recalculateCharacter(recalculateCharacter({ ...down, level: 14 } as Character)))).toBe('expert');
    });

    // Lo scenario della revisione: il blocco segnaposto di un non incantatore NON resta alzato quando il ramo «blocco di chi non ha altro» smette di girare
    // (si aggiunge Blessed One, si toglie il talento che alza la base). Lo stesso per Perfect Ki e per Shadow Illusion.
    it.each([
        ['Crimson Oath Devotion', ['Invoke the Crimson Oath', 'Crimson Oath Devotion'], 14],
        ['Perfect Ki Expert', ['Perfect Ki Expert'], 10],
        ['Shadow Illusion', ['Shadow Illusion'], 12],
    ] as Array<[string, string[], number]>)('non appiccicoso (blocco segnaposto): %s, poi Blessed One e senza il talento: dopo due ricalcoli intestazione, innati e prerequisito tornano addestrati', (raising, names, level) => {
        const c = sheet('Fighter', level, names);
        expect(effective(c), `con ${raising} la base e' alta`).not.toBe('trained');
        // si aggiunge Blessed One (hasArchetypeDevotion diventa vero: il ramo del blocco smette di girare) e si toglie il talento che alza la base
        const blessedEntry = { featId: byName.get('Blessed One Dedication')!.rawId!, level: 2, source: 'class' as const, slotType: 'class' as const, choices: [] };
        const dropped = names.filter(n => ['Crimson Oath Devotion', 'Perfect Ki Expert', 'Shadow Illusion'].includes(n));
        const swapped = recalculateCharacter(recalculateCharacter({ ...c, feats: [...without(c, dropped).feats, blessedEntry] } as unknown as Character));
        expect(swapped.spellcasting?.proficiency).toBe('trained'); // il blocco salvato non e' rimasto alzato
        expect(effective(swapped)).toBe('trained'); // intestazione e bollini
        expect(layOnHands(swapped)).toBe('trained');
        expect(checkPrerequisites({ level: 1, prerequisites: ['expert in spell DCs'] }, swapped).met).toBe(false);
        // innato addestrato sotto il 12° (nessun innato qui: il grado delle fonti e' il solo da guardare)
        expect(getSpellSources(swapped).every(s => s.proficiency === 'trained')).toBe(true);
    });

    it('non appiccicoso (blocco neutro, solo devozione): Blessed One + Crimson Oath Devotion: Lay on Hands esperto, il blocco salvato resta neutro; tolto il talento torna addestrato', () => {
        const c = sheet('Fighter', 14, ['Blessed One Dedication', 'Invoke the Crimson Oath', 'Crimson Oath Devotion']);
        expect(layOnHands(c)).toBe('expert');
        expect(c.spellcasting?.proficiency).toBe('trained'); // il segnaposto neutro non viene scritto
        const removed = without(c, ['Crimson Oath Devotion']);
        expect(layOnHands(removed)).toBe('trained');
        expect(removed.spellcasting?.proficiency).toBe('trained');
    });

    it('scheda salvata con il vecchio codice di Perfect Ki (blocco occulto «expert» scritto) + Blessed One, senza Perfect Ki: dopo il ricalcolo intestazione e prerequisito sono addestrati', () => {
        const fresh = sheet('Fighter', 12, ['Blessed One Dedication']);
        const dirty = { ...fresh, spellcasting: { ...fresh.spellcasting!, tradition: 'occult' as const, keyAbility: 'wis' as const, proficiency: 'expert' as const } } as Character;
        const healed = recalculateCharacter(dirty);
        expect(healed.spellcasting?.proficiency).toBe('trained');
        // anche tradizione e caratteristica tornano ai valori del segnaposto (arcano / Carisma): l'intestazione non mostra Saggezza (+4) del vecchio blocco occulto
        expect([healed.spellcasting?.tradition, healed.spellcasting?.keyAbility]).toEqual([fresh.spellcasting?.tradition, fresh.spellcasting?.keyAbility]);
        expect(getSpellcastingStats(healed).keyAbility).toBe('cha');
        expect(getSpellcastingStats(healed).spellDC).toBe(getSpellcastingStats(fresh).spellDC);
        expect(effective(healed)).toBe('trained'); // intestazione
        expect(checkPrerequisites({ level: 1, prerequisites: ['expert in spell DCs'] }, healed).met).toBe(false);
        expect(layOnHands(healed)).toBe('trained');
        expect(recalculateCharacter(healed).spellcasting).toEqual(healed.spellcasting); // stabile
    });

    it('Chierico 15° (maestro) non scende: il blocco e la statistica restano maestro con Crimson Oath', () => {
        const c = sheet('Cleric', 15, ['Invoke the Crimson Oath', 'Crimson Oath Devotion']);
        expect(c.spellcasting?.proficiency).toBe('master');
        expect(effective(c)).toBe('master');
        expect(getFocusSpellStats(c, spellId('Invoke the Crimson Oath')).proficiency).toBe('master');
    });
});

describe('Altri talenti con subfeatures.proficiencies.spellcasting', () => {
    it('Shadow Illusion (rank 2): la fonte occulta di Shadow Magic e il focus spell sono esperti, senza una voce dedicata nel registro', () => {
        const c = sheet('Fighter', 12, ['Shadow Illusion']);
        const st = getFocusSpellStats(c, spellId('Shadow Illusion'));
        expect(st.proficiency).toBe('expert');
        expect(getSpellSources(c).every(s => s.proficiency === 'expert')).toBe(true);
    });

    it('grado 1 (trained): nessuna fonte e nessun blocco nuovi su una scheda senza incantesimi (Cautious Delver, Scrollmaster)', () => {
        const none = sheet('Fighter', 12, []);
        const c = sheet('Fighter', 12, ['Cautious Delver']);
        expect(c.feats.some(f => f.featId === byName.get('Scrollmaster Dedication')!.rawId), 'la Scrollmaster Dedication e\' nella scheda').toBe(true);
        expect(getSpellSources(c)).toEqual([]);
        expect(c.spellcasting?.proficiency).toBe(none.spellcasting?.proficiency);
    });

    it('Perfect Ki (rank 2 / 2 / 3) alza la base come gli altri: Blessed One esperto con Perfect Ki Expert, maestro con il Grandmaster; la regola «solo occulto» (B092 / SR8b / SR21) e\' superata', () => {
        const c = sheet('Fighter', 10, ['Blessed One Dedication', 'Perfect Ki Expert'], {});
        expect(layOnHands(c)).toBe('expert');
        expect(layOnHands(sheet('Fighter', 18, ['Blessed One Dedication', 'Student of Perfection Dedication', 'Perfect Ki Grandmaster']))).toBe('master');
        // sotto il 10° il talento non agisce (resta nella scheda)
        expect(layOnHands(recalculateCharacter({ ...c, level: 8 } as Character))).toBe('trained');
    });
});
