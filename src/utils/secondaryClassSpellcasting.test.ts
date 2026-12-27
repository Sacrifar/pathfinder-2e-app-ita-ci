/**
 * Dual Class (Gamemastery Guide pp. 192-193): la seconda classe incantatrice ha incantesimi propri, del tutto separati da quelli della
 * prima («They keep these spells entirely separate [...] even if both classes use the same tradition»), e una sola Riserva di
 * Focalizzazione condivisa con il tetto di 3 punti.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { classes } from '../data';
import { getSpells } from '../data/pf2e-loader';
import { getSpellcasterConfig } from '../data/spellSlotProgression';
import { calculateClassDC } from './classProficiency';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass, characterHasAnySpells, resetSpellSlotUsage } from './spellcastingInitializer';
import { getSpellSources, getFocusSpellSource } from './spellSources';
import { getSpellcastingStats } from './spellStats';
import { getCasterTraditions } from './casterFacts';
import { applySecondaryClassViewUpdate, mergeSecondaryClassView, secondaryClassView } from './secondaryClassView';

const COUNTER_PERFORMANCE = 'WILXkjU5Yq3yw10r';
const COURAGEOUS_ANTHEM = 'IAjvwqgiDr3qGYxY';

function dual(first: string, second: string | undefined, level: number, extra: Partial<Character> = {}): Character {
    const c = createEmptyCharacter();
    c.level = level;
    c.classId = getClassIdByName(first)!;
    c.secondaryClassId = second ? getClassIdByName(second) : undefined;
    c.variantRules = { ...c.variantRules, dualClass: !!second };
    return recalculateCharacter(initializeSpellcastingForClass({ ...c, ...extra }));
}

const second = (c: Character) => c.secondarySpellcasting!;
const spend = (c: Character, rank: number, used: number): Character => ({
    ...c, secondarySpellcasting: { ...second(c), spellSlots: { ...second(c).spellSlots, [rank]: { ...second(c).spellSlots[rank], used } } },
});

describe('Dual Class: due incantatori diversi', () => {
    it('Mago + Chierico: due blocchi separati, ognuno con tradizione, caratteristica, tipo e slot propri', () => {
        const c = dual('Wizard', 'Cleric', 5);
        expect(c.spellcasting).toMatchObject({ tradition: 'arcane', keyAbility: 'int', spellcastingType: 'prepared' });
        expect(second(c)).toMatchObject({ tradition: 'divine', keyAbility: 'wis', spellcastingType: 'prepared', builtForClassId: getClassIdByName('Cleric') });
        expect(second(c).spellSlots[3]?.max).toBe(2);
        expect(second(c).spellSlots[1]?.max).toBe(3);
        // le fonti: la classe principale e la seconda, ognuna con i suoi numeri
        const sources = getSpellSources(c);
        expect(sources.find(s => s.id === 'class')).toMatchObject({ tradition: 'arcane', keyAbility: 'int' });
        expect(sources.find(s => s.id === 'secondary-class')).toMatchObject({ kind: 'secondary-class', tradition: 'divine', keyAbility: 'wis', proficiency: 'trained' });
        expect([...getCasterTraditions(c)].sort()).toEqual(['arcane', 'divine']);
    });

    it('Animista + Stregone: la stirpe della seconda classe ne decide la tradizione (specializzazione propria, non quella della prima)', () => {
        const c = dual('Animist', 'Sorcerer', 3, { secondaryClassSpecializationId: 'bloodline_aberrant' });
        expect(c.spellcasting?.tradition).toBe('divine');
        expect(second(c)).toMatchObject({ tradition: 'occult', keyAbility: 'cha', spellcastingType: 'spontaneous' });
        expect(second(c).spellSlots[2]?.max).toBe(3);
    });

    it('stessa tradizione: Mago + Magus restano due blocchi distinti (niente slot fusi)', () => {
        const c = dual('Wizard', 'Magus', 3);
        expect(c.spellcasting?.tradition).toBe('arcane');
        expect(second(c).tradition).toBe('arcane');
        expect(c.spellcasting?.spellSlots[1]?.max).toBeGreaterThan(0);
        expect(second(c).spellSlots).not.toBe(c.spellcasting?.spellSlots);
    });

    it('CD e attacco della seconda classe: la sua caratteristica, il grado più alto tra le due classi (statistica unica)', () => {
        const c = dual('Wizard', 'Cleric', 7);
        const view = secondaryClassView(c)!;
        const stats = getSpellcastingStats(view);
        expect(stats.keyAbility).toBe('wis');
        // Mago 7: esperto (Expert Spellcaster); il Chierico al 7 è esperto anch'esso: il grado è il più alto
        expect(stats.proficiency).toBe('expert');
        expect(stats.spellDC).toBe(10 + stats.keyMod + 7 + 4);
    });

    it('Psichico (mente con Intelligenza) + Druido: la mente decide solo lo Psichico, il Druido resta su Saggezza', () => {
        const c = dual('Psychic', 'Druid', 5, { psychicSubconsciousMind: 'gathered-lore' });
        expect(c.spellcasting?.keyAbility).toBe('int');
        expect(second(c).keyAbility).toBe('wis');
        expect(getSpellcastingStats(secondaryClassView(c)!).keyAbility).toBe('wis');
        // la fonte della seconda classe (incantesimi di focalizzazione del Druido) usa Saggezza
        expect(getSpellSources(c).find(s => s.kind === 'secondary-class')?.keyAbility).toBe('wis');
    });

    it('Mago + Psichico (mente con Carisma): la mente decide solo lo Psichico; incantesimi e CD di classe del Mago restano su Intelligenza', () => {
        const c = dual('Wizard', 'Psychic', 5, { psychicSubconsciousMind: 'emotional-acceptance' });
        expect(c.spellcasting?.keyAbility).toBe('int');
        expect(getSpellcastingStats(c).keyAbility).toBe('int');
        expect(calculateClassDC(c, ['int'])?.keyAbility).toBe('int');
        expect(second(c).keyAbility).toBe('cha');
        expect(getSpellcastingStats(secondaryClassView(c)!).keyAbility).toBe('cha');
        expect(recalculateCharacter(c)).toEqual(c);
    });
});

describe('Dual Class: non incantatore + incantatore', () => {
    it('Guerriero + Mago: il blocco principale resta senza slot, la seconda classe ha slot, trucchetti e la sua fonte', () => {
        const c = dual('Fighter', 'Wizard', 3);
        expect(Object.keys(c.spellcasting?.spellSlots ?? {})).toHaveLength(0);
        expect(second(c)).toMatchObject({ tradition: 'arcane', keyAbility: 'int', spellcastingType: 'prepared' });
        expect(second(c).spellSlots[2]?.max).toBeGreaterThan(0);
        expect(getSpellSources(c).some(s => s.id === 'class')).toBe(false);
        expect(getSpellSources(c).find(s => s.id === 'secondary-class')?.tradition).toBe('arcane');
        expect(characterHasAnySpells(c)).toBe(true);
    });

    it('senza Dual Class nessun blocco nuovo e nessuna fonte in più', () => {
        const c = dual('Fighter', undefined, 3);
        expect(c.secondarySpellcasting).toBeUndefined();
        expect(getSpellSources(c).some(s => s.id === 'secondary-class')).toBe(false);
        expect(characterHasAnySpells(c)).toBe(false);
    });
});

describe('Dual Class: incantesimi di focalizzazione, una Riserva condivisa (tetto 3)', () => {
    it('Mago (scuola) + Bardo: gli incantesimi del Bardo entrano nella lista condivisa e usano Carisma e tradizione occulta', () => {
        const c = dual('Wizard', 'Bard', 1);
        expect(c.spellcasting?.focusSpells).toEqual(expect.arrayContaining([COUNTER_PERFORMANCE, COURAGEOUS_ANTHEM]));
        expect(second(c).classFocusSpells).toEqual(expect.arrayContaining([COUNTER_PERFORMANCE, COURAGEOUS_ANTHEM]));
        expect(getFocusSpellSource(c, COURAGEOUS_ANTHEM)).toMatchObject({ id: 'secondary-class', keyAbility: 'cha', tradition: 'occult' });
        // il Bardo dà 1 punto, il Mago senza scuola nessuno
        expect(c.spellcasting?.focusPool?.max).toBe(1);
    });

    it('Strega + Bardo: un punto da ciascuna classe, una sola Riserva', () => {
        const c = dual('Witch', 'Bard', 1);
        expect(c.spellcasting?.focusPool).toMatchObject({ max: 2 });
    });

    it('Psichico 5 (3 punti) + Bardo (1): tetto di 3', () => {
        const c = dual('Psychic', 'Bard', 5);
        expect(c.spellcasting?.focusPool?.max).toBe(3);
    });

    it('Dual Class spento: gli incantesimi di focalizzazione del Bardo e il suo punto escono; riacceso tornano', () => {
        const on = dual('Witch', 'Bard', 1);
        const off = recalculateCharacter({ ...on, variantRules: { ...on.variantRules, dualClass: false } });
        expect(off.spellcasting?.focusSpells ?? []).not.toContain(COURAGEOUS_ANTHEM);
        expect(off.spellcasting?.focusPool?.max).toBe(1);
        expect(off.secondarySpellcasting?.classFocusSpells).toBeUndefined();
        const back = recalculateCharacter({ ...off, variantRules: { ...off.variantRules, dualClass: true } });
        expect(back.spellcasting?.focusSpells).toContain(COURAGEOUS_ANTHEM);
        expect(back.spellcasting?.focusPool?.max).toBe(2);
    });
});

describe('Dual Class: invariante del builder', () => {
    it('livello giù e su: lo slot speso di un rango che sparisce resta speso quando torna', () => {
        const c5 = dual('Fighter', 'Wizard', 5);
        const spent = recalculateCharacter(spend(c5, 3, 1));
        expect(second(spent).spellSlots[3]?.used).toBe(1);
        const c4 = recalculateCharacter({ ...spent, level: 4 });
        expect(second(c4).spellSlots[3]).toBeUndefined();
        const back = recalculateCharacter({ ...c4, level: 5 });
        expect(second(back).spellSlots[3]?.used).toBe(1);
    });

    it('Dual Class spento e riacceso: incantesimi conosciuti e slot spesi restano', () => {
        const c = dual('Fighter', 'Sorcerer', 3);
        const learned = recalculateCharacter(spend({ ...c, secondarySpellcasting: { ...second(c), knownSpells: [...second(c).knownSpells, 'magic-missile'] } }, 1, 2));
        const off = recalculateCharacter({ ...learned, variantRules: { ...learned.variantRules, dualClass: false } });
        expect(off.secondarySpellcasting?.knownSpells).toContain('magic-missile');
        expect(characterHasAnySpells(off)).toBe(false);
        const on = recalculateCharacter({ ...off, variantRules: { ...off.variantRules, dualClass: true } });
        expect(second(on).knownSpells).toContain('magic-missile');
        expect(second(on).spellSlots[1]?.used).toBe(2);
    });

    it('cambio della seconda classe: il blocco riparte per la classe nuova', () => {
        const c = dual('Fighter', 'Wizard', 3);
        const swapped = recalculateCharacter({ ...c, secondaryClassId: getClassIdByName('Druid') });
        expect(second(swapped)).toMatchObject({ tradition: 'primal', keyAbility: 'wis', builtForClassId: getClassIdByName('Druid') });
    });

    it('il ricalcolo è stabile: due passate danno lo stesso personaggio', () => {
        for (const [a, b] of [['Wizard', 'Bard'], ['Fighter', 'Cleric'], ['Animist', 'Sorcerer']] as const) {
            const once = dual(a, b, 6);
            expect(recalculateCharacter(once)).toEqual(once);
        }
    });

    it('un personaggio salvato si ricarica identico: migrateCharacter non cambia il blocco della seconda classe', () => {
        // come lo salva l'app: caricato (migrateCharacter) e ricalcolato; poi ricaricarlo non deve cambiare niente (nemmeno fuori dal blocco)
        for (const [a, b] of [['Wizard', 'Cleric'], ['Fighter', 'Wizard'], ['Wizard', 'Bard'], ['Animist', 'Sorcerer']] as const) {
            const saved = JSON.parse(JSON.stringify(recalculateCharacter(migrateCharacter(dual(a, b, 5)))));
            expect(saved.secondarySpellcasting, `${a} + ${b}`).toBeDefined();
            expect(migrateCharacter(JSON.parse(JSON.stringify(saved))), `${a} + ${b}`).toEqual(saved);
        }
    });

    it('ogni classe incantatrice come seconda classe (sotto un Guerriero): il blocco salvato subito dopo il ricalcolo si ricarica identico', () => {
        // confronto diretto (senza passare prima da migrateCharacter, che riempirebbe le liste e nasconderebbe il difetto)
        const casters = classes.filter(cls => getSpellcasterConfig(cls.id) && cls.name !== 'Fighter');
        expect(casters.length).toBeGreaterThan(10);
        for (const cls of casters) {
            const saved = JSON.parse(JSON.stringify(dual('Fighter', cls.name, 5)));
            expect(saved.secondarySpellcasting, cls.name).toBeDefined();
            expect(migrateCharacter(JSON.parse(JSON.stringify(saved))).secondarySpellcasting, cls.name).toEqual(saved.secondarySpellcasting);
        }
    });

    it('Negromante come seconda classe: il rituale di Undead Creator va e viene con livello e variante, i rituali del giocatore restano', () => {
        const ritual = getSpells().find(sp => sp.isRitual && sp.name === 'Create Undead')!.id;
        const own = getSpells().find(sp => sp.isRitual && sp.name !== 'Create Undead')!.id;
        const base = dual('Fighter', 'Necromancer', 4);
        const c = recalculateCharacter({
            ...base,
            feats: [...base.feats, { featId: 'RDVkxam8T6khP1XX', level: 2, source: 'class' } as Character['feats'][number]],
            spellcasting: { ...base.spellcasting!, rituals: [own] },
        });
        expect(c.spellcasting?.rituals).toEqual([own, ritual]);
        expect(second(c).classRituals).toEqual([ritual]);
        expect(second(c).rituals).toBeUndefined();

        const low = recalculateCharacter({ ...c, level: 1 });
        expect(low.spellcasting?.rituals).toEqual([own]);
        expect(low.secondarySpellcasting?.classRituals).toBeUndefined();
        expect(recalculateCharacter({ ...low, level: 4 }).spellcasting?.rituals).toEqual([own, ritual]);

        const off = recalculateCharacter({ ...c, variantRules: { ...c.variantRules, dualClass: false } });
        expect(off.spellcasting?.rituals).toEqual([own]);
        expect(off.secondarySpellcasting?.classRituals).toBeUndefined();

        // cambio della seconda classe (incantatrice o no): il rituale del Negromante esce
        for (const other of ['Druid', 'Monk']) {
            const swapped = recalculateCharacter({ ...c, secondaryClassId: getClassIdByName(other) });
            expect(swapped.spellcasting?.rituals, other).toEqual([own]);
            expect(swapped.secondarySpellcasting?.classRituals, other).toBeUndefined();
        }

        expect(recalculateCharacter(c)).toEqual(c);
        const saved = JSON.parse(JSON.stringify(c));
        expect(migrateCharacter(JSON.parse(JSON.stringify(saved))).secondarySpellcasting).toEqual(saved.secondarySpellcasting);
    });

    it('riposo: tornano gli slot della seconda classe', () => {
        const c = recalculateCharacter(spend(dual('Fighter', 'Wizard', 3), 1, 2));
        expect(second(resetSpellSlotUsage(c)).spellSlots[1]?.used).toBe(0);
    });
});

describe('Dual Class: proiezione e salvataggi', () => {
    it('la proiezione rimette le chiavi al blocco giusto', () => {
        const c = dual('Wizard', 'Bard', 1);
        const view = secondaryClassView(c)!;
        expect(view.classId).toBe(getClassIdByName('Bard'));
        expect(view.spellcasting?.tradition).toBe('occult');
        const changed = mergeSecondaryClassView(c, { ...view, spellcasting: { ...view.spellcasting!, knownSpells: ['x'], focusPool: { current: 0, max: 1 } } });
        expect(second(changed).knownSpells).toEqual(['x']);
        expect(changed.spellcasting?.focusPool?.current).toBe(0);
        expect(changed.spellcasting?.tradition).toBe('arcane');
        expect(changed.spellcasting?.knownSpells).toEqual(c.spellcasting?.knownSpells);
    });

    it('un cambiamento fatto dal pannello della seconda classe torna intero, ma classi e specializzazioni restano quelle del personaggio', () => {
        const c = dual('Wizard', 'Bard', 1, { classSpecializationId: 'school-x', secondaryClassSpecializationId: 'muse-y' });
        const view = secondaryClassView(c)!;
        expect(view.classSpecializationId).toBe('muse-y');
        const changed = applySecondaryClassViewUpdate(c, { ...view, toggles: { 'prova-toggle': true }, spellcasting: { ...view.spellcasting!, signatureSpells: ['s'] } } as Character);
        expect(changed.classId).toBe(getClassIdByName('Wizard'));
        expect(changed.secondaryClassId).toBe(getClassIdByName('Bard'));
        expect(changed.classSpecializationId).toBe('school-x');
        expect(changed.secondaryClassSpecializationId).toBe('muse-y');
        expect((changed as unknown as { toggles: Record<string, boolean> }).toggles['prova-toggle']).toBe(true);
        expect(second(changed).signatureSpells).toEqual(['s']);
        expect(changed.spellcasting?.signatureSpells ?? []).not.toContain('s');
    });

    it('personaggio vecchio senza dati nuovi: migrateCharacter lo accetta e il ricalcolo crea il blocco', () => {
        const old = { ...createEmptyCharacter(), level: 3, classId: getClassIdByName('Fighter')!, secondaryClassId: getClassIdByName('Wizard'),
            variantRules: { ...createEmptyCharacter().variantRules, dualClass: true } } as Character;
        delete (old as Partial<Character>).secondarySpellcasting;
        const loaded = recalculateCharacter(initializeSpellcastingForClass(migrateCharacter(JSON.parse(JSON.stringify(old)))));
        expect(second(loaded).tradition).toBe('arcane');
    });

    it('migrateCharacter ripulisce un blocco della seconda classe rovinato e toglie le liste condivise', () => {
        const raw = JSON.parse(JSON.stringify({
            ...createEmptyCharacter(), secondaryClassSpecializationId: 42,
            secondarySpellcasting: { tradition: 'divine', knownSpells: ['a', 3], spellSlots: { 1: { max: '2', used: null } }, focusSpells: ['f'], focusPool: { current: 1, max: 1 } },
        }));
        const m = migrateCharacter(raw);
        expect(m.secondarySpellcasting?.knownSpells).toEqual(['a']);
        expect(m.secondarySpellcasting?.spellSlots[1]).toMatchObject({ max: 2, used: 0 });
        expect(m.secondarySpellcasting?.focusSpells).toBeUndefined();
        expect(m.secondarySpellcasting?.focusPool).toBeUndefined();
        expect(m.secondaryClassSpecializationId).toBeUndefined();
        const bad = migrateCharacter(JSON.parse(JSON.stringify({ ...createEmptyCharacter(), secondarySpellcasting: 'x' })));
        expect(bad.secondarySpellcasting).toBeUndefined();
    });
});
