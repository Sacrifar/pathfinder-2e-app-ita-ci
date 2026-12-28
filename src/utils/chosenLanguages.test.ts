/** Rilievo L2 23: le lingue scelte restano nella loro casella, qualunque sia la sequenza di scelte, svuotamenti e cambi di livello o stirpe */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import investigator from './__fixtures__/char-investigator-L20.json';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import type { CustomEffect, CustomFeat } from '../types/customPack';
import { ancestries, classes } from '../data';
import { emptyCustomPack, resetCustomPackCache, setCustomPack } from './customPack';
import { buildLevelSections } from '../components/desktop/levelSections';
import { applyCharacterChoice, getChoiceSlots } from './choiceActions';
import { chooseLanguages, readLanguageSlots, rememberAutomaticLanguages } from './chosenLanguages';
import { recalculateCharacter } from './characterRecalculator';
import { applyLanguageSlot, buildLanguagePickerRows } from './languagePicker';
import { getLanguageChoices } from './recalcMovementSenses';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { decodeSharePayload, encodeSharePayload } from './shareLink';
import { buildPrintPage1 } from './printSheet';

const ancestryId = (name: string) => ancestries.find(a => a.name === name)!.id;
const multilingual = (level: number): CharacterFeat => ({ featId: 'multilingual', level, source: 'general', slotType: 'general' });
/** Umano: una casella al 1°, due in più da ogni Multilingual. Il livello sceglie quante sono attive: 1, 3 (dal 2°), 5 (dal 4°) */
const human = (level: number, chosenLanguages?: string[], patch: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), ancestryId: ancestryId('Human'), classId: classes.find(c => c.name === 'Fighter')!.id, level, chosenLanguages,
    feats: [multilingual(2), multilingual(4)], ...patch,
});
const at = (c: Character, level: number) => recalculateCharacter({ ...c, level });
const as = (c: Character, ancestry: string) => recalculateCharacter({ ...c, ancestryId: ancestryId(ancestry) });
const known = (c: Character) => [...(c.languages ?? [])].sort();
const values = (c: Character) => getChoiceSlots(c, 'languages').map(s => s.value);
const stays = (part: string[], whole: string[]) => part.every(l => whole.includes(l));
/** Numeri casuali ripetibili (mulberry32): il solito `seed * 1103515245` esce dai 53 bit e ricomincia da capo dopo diecimila numeri */
const generator = (seed: number) => (n: number) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % n;
};

/** Le due strade: la finestra con tutte le caselle e quella di una casella sola. Devono salvare la stessa cosa. */
const ways = {
    collettiva: (c: Character, index: number, value: string) => {
        const next = values(c);
        next[index] = value;
        return applyCharacterChoice(c, 'languages', undefined, next);
    },
    singola: (c: Character, index: number, value: string) =>
        recalculateCharacter({ ...c, chosenLanguages: applyLanguageSlot(c, getLanguageChoices(c), index, value) }),
};
const cards = (c: Character) => buildLevelSections({
    character: c, t: key => key, language: 'en', getName: e => e.name, choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null,
    backgroundName: '', heritageName: '', selectedAncestry: ancestries.find(a => a.id === c.ancestryId), selectedBackground: undefined,
    selectedClass: classes.find(x => x.id === c.classId), onOpenSelection: () => {}, openChoiceModal: () => {},
}).flatMap(s => s.choices.filter(x => x.id.startsWith('choice-languages-')).map(x => ({ level: s.level, value: x.value })));

describe.each(Object.entries(ways))('lingue, finestra %s', (_, pick) => {
    it('svuotare una casella non fa entrare la lingua conservata, che torna quando le caselle bastano', () => {
        const start = human(2, ['Draconic', 'Elven', 'Fey', 'Goblin', 'Jotun']);
        expect(known(start)).toEqual(['Common', 'Draconic', 'Elven', 'Fey']);
        for (const index of [0, 1, 2]) {
            const emptied = pick(start, index, '');
            const left = ['Draconic', 'Elven', 'Fey'].filter((_l, i) => i !== index);
            expect(known(emptied)).toEqual(['Common', ...left].sort());
            expect(emptied.unassignedLanguageSlots).toBe(1);
            expect(values(emptied).filter(v => !v)).toHaveLength(1);
            expect(cards(emptied).filter(x => x.level <= 2 && !x.value)).toHaveLength(1);
            const higher = at(emptied, 4);
            expect(known(higher)).toEqual(['Common', ...left, 'Goblin', 'Jotun'].sort());
            expect(higher.unassignedLanguageSlots).toBe(1);
            expect(known(at(higher, 2))).toEqual(known(emptied));
        }
    });

    it('la lingua conservata scelta adesso conta una volta sola', () => {
        const start = human(2, ['Draconic', 'Elven', 'Fey', 'Goblin', 'Jotun']);
        for (const from of [start, pick(start, 1, '')]) {
            const next = pick(from, 1, 'Goblin');
            expect(known(next)).toEqual(['Common', 'Draconic', 'Fey', 'Goblin']);
            expect(next.chosenLanguages!.filter(l => l === 'Goblin')).toHaveLength(1);
            const higher = at(next, 4);
            expect(known(higher)).toEqual(['Common', 'Draconic', 'Fey', 'Goblin', 'Jotun']);
            expect(higher.unassignedLanguageSlots).toBe(1);
        }
    });

    it('la lingua oggi automatica resta salvata, non occupa caselle e torna col cambio di stirpe', () => {
        const start = human(2, ['Elven', 'Draconic', 'Fey']);
        const elf = as(start, 'Elf');
        expect(known(elf)).toEqual(['Common', 'Draconic', 'Elven', 'Fey']);
        const changed = pick(elf, 0, 'Goblin');
        expect(changed.chosenLanguages).toContain('Elven');
        expect(known(changed)).toEqual(['Common', 'Elven', 'Fey', 'Goblin']);
        expect(known(as(changed, 'Human'))).toEqual(['Common', 'Elven', 'Fey', 'Goblin']);
    });

    it('una casella svuotata mentre una lingua è automatica la riceve quando torna, senza togliere le altre', () => {
        for (const saved of [['Elven', 'Draconic', 'Fey', 'Goblin', 'Jotun'], ['Draconic', 'Fey', 'Goblin', 'Elven', 'Jotun']]) {
            const elf = as(human(2, saved), 'Elf'); // tre caselle: Multilingual e l'Intelligenza della stirpe
            expect(values(elf)).toEqual(['Draconic', 'Fey', 'Goblin']);
            const emptied = pick(elf, 0, '');
            expect(known(emptied)).toEqual(['Common', 'Elven', 'Fey', 'Goblin']);
            expect(emptied.unassignedLanguageSlots).toBe(1);
            const back = as(emptied, 'Human');
            expect(known(back)).toEqual(['Common', 'Elven', 'Fey', 'Goblin']);
            expect(known(as(back, 'Elf'))).toEqual(known(emptied));
        }
        const alone = pick(as(human(2, ['Draconic', 'Elven']), 'Elf'), 0, '');
        expect(alone.chosenLanguages).toEqual(['∅1:Elven', 'Elven']);
        expect(values(alone).filter(Boolean)).toEqual([]);
        expect(values(as(alone, 'Human'))).toEqual(['Elven', '', '']);
    });

    it('una lingua diventata automatica dopo lo svuotamento torna nella casella vuota: chi è entrato intanto resta', () => {
        // Nano con due caselle; l'elfo ne ha tre (l'Intelligenza della stirpe)
        const dwarf = (list: string[]) => as(human(1, list, { feats: [], abilityBaseScores: { int: 14 } }), 'Dwarf');
        const settled = (c: Character) => { expect(recalculateCharacter(c).chosenLanguages).toEqual(c.chosenLanguages); return c; };
        for (const list of [['Draconic', 'Elven', 'Fey'], ['Elven', 'Draconic', 'Fey'], ['Draconic', 'Fey', 'Elven']]) {
            const start = dwarf(list);
            expect(start.unassignedLanguageSlots).toBe(0);
            const emptied = pick(start, list.indexOf('Draconic'), '');
            const elf = settled(as(emptied, 'Elf'));
            expect(known(elf)).toEqual(['Common', 'Elven', 'Fey']);
            for (const saved of [elf, prepareStoredCharacter(JSON.parse(JSON.stringify(elf)))]) {
                const back = settled(as(saved, 'Dwarf'));
                expect(known(back)).toEqual(['Common', 'Dwarven', 'Elven', 'Fey']);
                expect(values(back).sort()).toEqual(['Elven', 'Fey']);
                expect(cards(back).map(x => x.value).sort()).toEqual(['Elven', 'Fey']);
                // e così a ogni nuovo giro
                expect(known(as(as(back, 'Elf'), 'Dwarf'))).toEqual(known(back));
            }
        }
        // senza caselle svuotate il cambio di stirpe non riscrive la lista
        const plain = dwarf([' Elven', '', 'Fey', 'fey']);
        expect(as(plain, 'Elf').chosenLanguages).toBe(plain.chosenLanguages);
    });

    it('scegliere, svuotare e rimettere la stessa lingua riporta la scheda di prima, a ogni livello', () => {
        const start = human(2, ['Draconic', 'Elven', 'Fey', 'Goblin', 'Jotun']);
        for (const c of [start, as(start, 'Elf'), at(start, 1), at(start, 4)]) {
            const old = values(c)[0];
            const back = pick(pick(c, 0, ''), 0, old);
            expect(back.chosenLanguages).toEqual(c.chosenLanguages);
            const other = pick(pick(c, 0, 'Dwarven'), 0, old);
            expect(other.chosenLanguages).toEqual(c.chosenLanguages);
        }
    });

    it('vale dopo salvataggio, riapertura, importazione da collegamento e nella stampa', async () => {
        const emptied = pick(as(human(2, ['Elven', 'Draconic', 'Fey', 'Goblin', 'Jotun']), 'Elf'), 1, '');
        const reopened = prepareStoredCharacter(JSON.parse(JSON.stringify(emptied)));
        const shared = prepareStoredCharacter(await decodeSharePayload(await encodeSharePayload(emptied)));
        for (const c of [reopened, shared]) {
            expect(known(c)).toEqual(['Common', 'Draconic', 'Elven', 'Goblin']);
            expect(values(c).filter(v => !v)).toHaveLength(1);
            expect([...buildPrintPage1(c, 'en').languages].sort()).toEqual(['Common', 'Draconic', 'Elven', 'Goblin']);
            expect(known(at(c, 4))).toEqual(['Common', 'Draconic', 'Elven', 'Goblin', 'Jotun']);
        }
    });
});

describe('lingue: sequenze di gesti (casuali ma ripetibili)', () => {
    const names = ['Draconic', 'Elven', 'Fey', 'Goblin', 'Jotun', 'Dwarven', 'Aklo'];
    const active = (stored: string[], automatic: string[], total: number) => readLanguageSlots(stored, automatic, total).filter(Boolean);
    /** Una scelta fatta sulla scheda com'è: la conferma e poi il ricalcolo, che annota le lingue automatiche */
    const choose = (stored: string[], automatic: string[], total: number, values: Array<string | undefined>) =>
        rememberAutomaticLanguages(chooseLanguages(stored, automatic, total, values), automatic)!;

    it('la lingua che torna riempie il vuoto anche se le automatiche sono più di una: chi è attivo resta', () => {
        const list = ['Fey', 'Elven', 'Goblin', 'Draconic'];
        const next = choose(list, ['Elven', 'Goblin'], 2, ['']);
        expect(readLanguageSlots(next, ['Elven', 'Goblin'], 2)).toEqual(['', 'Draconic']);
        expect(active(next, ['Elven'], 2).sort()).toEqual(['Draconic', 'Goblin']);
        expect(active(next, ['Goblin'], 2).sort()).toEqual(['Draconic', 'Elven']);
        expect(active(next, [], 3).sort()).toEqual(['Draconic', 'Elven', 'Goblin']);
        // due vuoti: una casella per ciascuna
        const twice = choose(['Fey', 'Jotun', ...list.slice(1)], ['Elven', 'Goblin'], 3, ['', '']);
        expect(active(twice, ['Elven', 'Goblin'], 3)).toEqual(['Draconic']);
        expect(active(twice, ['Elven'], 3).sort()).toEqual(['Draconic', 'Goblin']);
        expect(active(twice, [], 3).sort()).toEqual(['Draconic', 'Elven', 'Goblin']);
    });

    it('una lingua diventata automatica dopo lo svuotamento e riscelta la sua casella trova posto quando torna', () => {
        // Draconic diventa automatica dopo: con la scelta fatta intanto (Jotun) le caselle bastano per entrambe
        const emptied = chooseLanguages(['Fey', 'Draconic', 'Goblin'], [], 2, ['']);
        const changed = choose(emptied, ['Draconic'], 2, [undefined, 'Jotun']);
        expect(readLanguageSlots(changed, ['Draconic'], 2)).toEqual(['', 'Jotun']);
        expect(active(changed, [], 2).sort()).toEqual(['Draconic', 'Jotun']);
    });

    it('svuotare la casella di un livello futuro, dove una lingua di oggi sarà automatica, non cambia le caselle di oggi', () => {
        const all = ['Elven', 'Draconic', 'Fey', 'Goblin', 'Jotun'];
        for (let turn = 0; turn < all.length; turn++) {
            const list = [...all.slice(turn), ...all.slice(0, turn)];
            for (const later of [['Elven'], ['Elven', 'Fey']]) for (let index = 0; index < 5 - later.length; index++) {
                const values: string[] = [];
                values[index] = '';
                const next = chooseLanguages(list, later, 5 - later.length, values);
                // le carte di quel livello hanno le caselle dopo quelle già aperte: oggi ce ne sono al massimo `index`
                for (let today = 0; today <= index; today++) {
                    expect(readLanguageSlots(next, [], today), JSON.stringify({ list, later, index, today, next })).toEqual(list.slice(0, today));
                }
            }
        }
    });

    it('una lingua inventata che torna nel vuoto tiene il suo nome', () => {
        const next = choose(['Fey', 'Alto Drow', 'Draconic'], ['Alto Drow'], 2, ['']);
        expect(readLanguageSlots(next, [], 2)).toEqual(['Alto Drow', 'Draconic']);
        expect(readLanguageSlots(chooseLanguages(next, [], 2, [undefined, 'Jotun']), [], 2)).toEqual(['Alto Drow', 'Jotun']);
    });

    it('scegliere non lascia mai un vuoto non chiesto: le altre conservate entrano nel loro ordine', () => {
        const next = chooseLanguages(['Draconic', 'Elven', 'Fey', 'Goblin', 'Jotun'], [], 2, ['Goblin']);
        expect(readLanguageSlots(next, [], 5)).toEqual(['Goblin', 'Elven', 'Fey', 'Jotun', '']);
        // la terza casella riempita prima della seconda: scendendo a due caselle la lingua c'è ancora
        const skipped = chooseLanguages(['Draconic'], [], 3, [undefined, undefined, 'Fey']);
        expect(active(skipped, [], 3)).toEqual(['Draconic', 'Fey']);
        expect(active(skipped, [], 2)).toEqual(['Draconic', 'Fey']);
    });

    it('una lista semplice con spazi, voci bianche o doppioni vale come nella base', () => {
        for (const list of [[' Elven', 'Draconic', 'Fey'], ['  ', 'Draconic', 'Fey'], ['', 'Elven', 'Draconic', '\t', 'Fey', ' Fey']]) {
            expect(readLanguageSlots(list, ['Elven'], 2), JSON.stringify(list)).toEqual(['Draconic', 'Fey']);
            expect(readLanguageSlots(list, ['Elven'], 3), JSON.stringify(list)).toEqual(['Draconic', 'Fey', '']);
            // riconfermare com'è non la cambia; svuotare e rimettere vale anche qui
            expect(chooseLanguages(list, ['Elven'], 2, ['Draconic', 'Fey'])).toEqual(list);
            const emptied = chooseLanguages(list, ['Elven'], 2, ['']);
            expect(readLanguageSlots(emptied, ['Elven'], 3)).toEqual(['', 'Fey', '']);
        }
        expect(readLanguageSlots([' Elven', '  ', 'Draconic', 'Fey'], [], 2)).toEqual(['Elven', 'Draconic']);
    });

    it('ogni gesto cambia solo la sua casella, a qualunque numero di caselle e con qualunque lingua automatica', () => {
        const random = generator(20261222);
        for (let run = 0; run < 1500; run++) {
            let stored = names.slice(0, random(6)).sort(() => random(3) - 1);
            for (let step = 0; step < 8; step++) {
                const automatic = [[], ['Elven'], ['Elven', 'Goblin']][random(3)];
                const total = 1 + random(5);
                const before = readLanguageSlots(stored, automatic, total);
                const index = random(total);
                const free = names.filter(l => !automatic.includes(l) && !before.some((x, i) => x === l && i !== index));
                const value = random(3) ? free[random(free.length)] : '';
                const single: Array<string | undefined> = [];
                single[index] = value;
                const next = choose(stored, automatic, total, single);
                const trace = JSON.stringify({ run, step, stored, automatic, total, index, value, next });

                // la finestra di una casella e quella con tutte salvano la stessa cosa
                expect(choose(stored, automatic, total, before.map((x, i) => (i === index ? value : x))), trace).toEqual(next);
                // cambia solo la casella toccata (oltre l'ultima lingua la scelta va nella prima libera); confermare di nuovo non cambia nulla
                const wanted = before.map((x, i) => (i === index ? value : x));
                const after = readLanguageSlots(next, automatic, total);
                if (before[index] || before.slice(index).some(Boolean)) expect(after, trace).toEqual(wanted);
                else expect(after.filter(Boolean), trace).toEqual(wanted.filter(Boolean));
                expect(chooseLanguages(next, automatic, total, after), trace).toEqual(next);
                // nessuna lingua salvata si perde, tranne quella tolta; nessuna conta due volte
                const saved = (list: string[]) => list.filter(l => names.includes(l)).sort();
                expect(saved(next), trace).toEqual([...new Set(saved([...stored.filter(l => l !== before[index]), value]))]);
                // torna chi smette di essere automatica: se le caselle bastano per tutte, nessuna delle attive esce
                const returning = automatic.filter(l => next.includes(l));
                for (const back of [returning, ...returning.map(l => [l])]) {
                    const still = automatic.filter(l => !back.includes(l));
                    const now = after.filter(Boolean);
                    if (now.length + back.length <= total) expect(stays([...now, ...back], active(next, still, total)), trace).toBe(true);
                }
                for (let slots = 0; slots <= 7; slots++) {
                    const known = active(next, automatic, slots);
                    expect(new Set(known).size, trace).toBe(known.length);
                    if (value) continue;
                    // svuotare non fa entrare altre lingue nemmeno a un altro livello
                    expect(stays(known, active(stored, automatic, slots)), trace).toBe(true);
                }
                // se una lingua smette di essere automatica torna lei, e non fa entrare nessuna lingua conservata per dopo
                if (!value) for (const other of [[], ...automatic.map(l => [l])]) {
                    expect(stays(active(next, other, total), [...active(stored, other, total), ...before, ...automatic]), trace).toBe(true);
                }
                stored = next;
            }
        }
    });

    it('cambi di stirpe e gesti in ogni ordine: chi torna trova posto e nessuna delle attive esce, se le caselle bastano', () => {
        const random = generator(77);
        const ancestriesOf = [[], ['Elven'], ['Goblin'], ['Elven', 'Goblin'], ['Fey', 'Jotun']];
        for (let run = 0; run < 3000; run++) {
            let stored = names.slice(0, 2 + random(5)).sort(() => random(3) - 1);
            let automatic: string[] = [];
            const total = 1 + random(5);
            const steps: unknown[] = [stored];
            for (let step = 0; step < 8; step++) {
                const before = readLanguageSlots(stored, automatic, total);
                if (random(2)) {
                    const values: Array<string | undefined> = [];
                    values[random(total)] = random(3) ? '' : names.find(l => !automatic.includes(l) && !before.includes(l)) ?? '';
                    stored = choose(stored, automatic, total, values);
                    steps.push(values, stored);
                } else {
                    const next = ancestriesOf[random(ancestriesOf.length)];
                    const trace = JSON.stringify([...steps, { automatic, next, total }]);
                    const returning = automatic.filter(l => stored.includes(l) && !next.includes(l));
                    const staying = before.filter(l => l && !next.includes(l));
                    const now = active(stored, next, total);
                    if (staying.length + returning.length <= total) {
                        expect(stays(staying, now), trace).toBe(true);
                        // se intanto un'altra diventa automatica, la casella che libera va alla prima lingua salvata in ordine
                        if (stays(next, automatic)) expect(stays(returning, now), trace).toBe(true);
                    }
                    const kept = rememberAutomaticLanguages(stored, next)!;
                    // annotare le automatiche non cambia le caselle di oggi, e una volta basta
                    for (let slots = 0; slots <= 7; slots++) expect(readLanguageSlots(kept, next, slots), trace).toEqual(readLanguageSlots(stored, next, slots));
                    expect(rememberAutomaticLanguages(kept, next), trace).toBe(kept);
                    if (!stored.some(l => l.startsWith('∅'))) expect(kept, trace).toBe(stored);
                    stored = kept;
                    automatic = next;
                    steps.push(automatic, stored);
                }
            }
        }
    });

    it('la lingua automatica torna nel posto lasciato vuoto intanto: nessuna delle attive deve uscire', () => {
        for (const saved of [['Elven', 'Draconic', 'Fey', 'Jotun'], ['Draconic', 'Elven', 'Fey', 'Jotun'], ['Draconic', 'Fey', 'Elven', 'Jotun'], ['Draconic', 'Fey', 'Jotun', 'Elven']]) {
            for (const index of [0, 1]) {
                const elf = readLanguageSlots(saved, ['Elven'], 2);
                const next = choose(saved, ['Elven'], 2, elf.map((_l, i) => (i === index ? '' : undefined)));
                expect(active(next, [], 2).sort()).toEqual(['Elven', elf[1 - index]].sort());
                expect(active(next, [], 3).sort()).toEqual(['Elven', elf[1 - index], 'Jotun'].sort());
            }
        }
    });

    it('cambiando stirpe una lingua torna nel buco e un\'altra libera la sua casella: solo lì entra quella conservata', () => {
        const next = choose(['Elven', 'Goblin', 'Fey', 'Draconic'], ['Elven'], 2, [undefined, '']);
        expect(readLanguageSlots(next, ['Elven'], 2)).toEqual(['Goblin', '']);
        expect(active(next, ['Goblin'], 2).sort()).toEqual(['Draconic', 'Elven']);
        expect(readLanguageSlots(next, ['Elven'], 2)).toEqual(['Goblin', '']);
    });
});

/**
 * Terzo correttivo: la regola delle caselle scritta da capo, senza guardare chosenLanguages.ts. Le caselle sono celle numerate: una
 * svuotata resta vuota al suo posto, le altre prendono le lingue salvate in ordine. Vale finché le lingue automatiche non cambiano.
 */
class Caselle {
    vuote = new Set<number>();
    constructor(public lingue: string[]) {}
    mostra(quante: number): string[] {
        const coda = [...this.lingue];
        return Array.from({ length: quante }, (_, n) => (this.vuote.has(n) ? '' : coda.shift() ?? ''));
    }
    gesto(casella: number, lingua: string) {
        const prima = this.mostra(50)[casella];
        if (prima === lingua) return;
        const posto = this.mostra(casella).filter(Boolean).length;
        if (!lingua) {
            this.lingue.splice(posto, 1);
            this.vuote.add(casella);
            return;
        }
        const altrove = this.lingue.indexOf(lingua); // conservata più avanti: si sposta
        if (altrove >= 0) this.lingue.splice(altrove, 1);
        this.lingue.splice(posto, prima ? 1 : 0, lingua);
        this.vuote.delete(casella);
    }
}

describe.each(Object.entries(ways))('lingue: la casella svuotata resta al suo posto, finestra %s', (_, pick) => {
    const int = (...levels: number[]) => ({ ...createEmptyCharacter().abilityBoosts, levelUp: Object.fromEntries(levels.map(l => [l, ['int', 'str', 'dex', 'con']])) }) as Character['abilityBoosts'];

    it('è l\'ultima e si sceglie in quella dopo: resta vuota, anche scendendo', () => {
        const start = human(5, ['Draconic'], { feats: [], abilityBoosts: int(5) });
        expect(values(start)).toEqual(['Draconic', '']);
        const c = pick(pick(start, 0, ''), 1, 'Fey');
        expect(values(c)).toEqual(['', 'Fey']);
        expect(values(at(c, 4))).toEqual(['']);
        expect(known(at(c, 4))).toEqual(['Common']);
        expect(values(at(at(c, 4), 5))).toEqual(['', 'Fey']);
        expect(cards(at(c, 4))).toEqual([{ level: 1, value: '' }, { level: 5, value: 'Fey' }]);
    });

    it('scegliere una lingua conservata fa avanzare le altre nelle caselle mai svuotate, non in quella svuotata', () => {
        const start = human(10, ['Draconic', 'Elven', 'Fey', 'Goblin'], { feats: [], abilityBoosts: int(5, 10) });
        expect(values(start)).toEqual(['Draconic', 'Elven', 'Fey']);
        const c = pick(at(pick(start, 2, ''), 1), 0, 'Elven');
        expect(values(c)).toEqual(['Elven']);
        expect(values(at(c, 5))).toEqual(['Elven', 'Goblin']);
        expect(values(at(c, 10))).toEqual(['Elven', 'Goblin', '']);
    });
});

/** Quarto correttivo: il gesto fatto DOPO che una lingua è tornata non cambia le altre caselle, e nemmeno la scheda di prima del cambio */
describe.each(Object.entries(ways))('lingue: gesti dopo il ritorno di una lingua, finestra %s', (way, pick) => {
    const int = (...levels: number[]) => ({ ...createEmptyCharacter().abilityBoosts, levelUp: Object.fromEntries(levels.map(l => [l, ['int', 'str', 'dex', 'con']])) }) as Character['abilityBoosts'];
    const reopened = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));

    it('due caselle svuotate: cambiare la lingua accanto non fa usare alla lingua tornata anche l\'altra', () => {
        const elf = as(human(1, ['Elven', 'Orcish', 'Dwarven', 'Goblin', 'Draconic', 'Jotun'], { feats: [], abilityBaseScores: { int: 14 } }), 'Elf');
        expect(values(elf)).toEqual(['Orcish', 'Dwarven', 'Goblin']);
        const back = as(pick(pick(elf, 2, ''), 1, ''), 'Human');
        expect(values(back)).toEqual(['Elven', 'Orcish', '']);
        for (const c of [back, reopened(back)]) {
            const changed = pick(c, 1, 'Fey');
            for (const x of [changed, reopened(changed)]) {
                expect(values(x)).toEqual(['Elven', 'Fey', '']);
                expect(values(as(x, 'Elf'))).toEqual(['Fey', '', '']);
            }
            // svuotarla: le due vuote restano vuote qui e, tornando elfo, nessuna conservata entra al loro posto
            const emptied = pick(c, 1, '');
            expect(values(emptied)).toEqual(['Elven', '', '']);
            expect(known(as(emptied, 'Elf'))).toEqual(['Common', 'Elven']);
            expect(values(as(as(emptied, 'Elf'), 'Human'))).toEqual(['Elven', '', '']);
        }
    });

    it('riempire la casella prima della lingua tornata la lascia dov\'è, anche con una casella sola', () => {
        const elf = as(human(1, ['Draconic', 'Elven', 'Jotun'], { feats: [], abilityBaseScores: { int: 12 } }), 'Elf');
        expect(values(elf)).toEqual(['Draconic', 'Jotun']);
        const back = as(pick(elf, 1, ''), 'Human');
        expect(values(back)).toEqual(['Draconic', 'Elven']);
        const emptied = pick(back, 0, '');
        expect(values(emptied)).toEqual(['', 'Elven']);
        const c = pick(emptied, 0, 'Fey');
        expect(values(c)).toEqual(['Fey', 'Elven']);
        expect(values(recalculateCharacter({ ...c, abilityBaseScores: { ...c.abilityBaseScores, int: 10 } }))).toEqual(['Fey']);
    });

    it('più cambi di stirpe di seguito: chi ha trovato posto altrove può ancora usare la casella svuotata quando si libera', () => {
        const elf = as(human(1, ['Elven', 'Aklo', 'Goblin'], { feats: [], abilityBaseScores: { int: 12 } }), 'Elf');
        expect(values(elf)).toEqual(['Aklo', 'Goblin']);
        let c = pick(elf, 0, '');
        expect(values(c)).toEqual(['', 'Goblin']);
        for (const [ancestry, wanted] of [['Goblin', ['Elven']], ['Elf', ['Goblin', '']], ['Human', ['Goblin', 'Elven']], ['Goblin', ['Elven']], ['Human', ['Goblin', 'Elven']], ['Elf', ['Goblin', '']]] as const) {
            c = reopened(as(c, ancestry));
            expect(known(c).filter(l => ['Elven', 'Goblin'].includes(l)), ancestry).toEqual(['Elven', 'Goblin']);
            expect(values(c).filter(Boolean).sort(), ancestry).toEqual(wanted.filter(Boolean).sort());
        }
    });

    it('dal piano, dove torna automatica una lingua che oggi ha un posto suo: svuotare una casella non cambia oggi', () => {
        // oggi Goblin usa la casella 3, ancora chiusa, e Petran sta nella 2; al 5° Petran è automatica e Goblin sta nella 2
        const c = human(1, ['∅3:Goblin|Petran', 'Orcish', 'Petran', 'Goblin', 'Jotun'], { feats: [{ featId: 'stonebound-dedication', level: 2, source: 'class', slotType: 'class' }], abilityBoosts: int(5), abilityBaseScores: { int: 12 } });
        expect(values(c)).toEqual(['Orcish', 'Petran']);
        const fifth = getLanguageChoices(c, 5);
        expect(fifth.fixedLanguages).toContain('Petran');
        expect(fifth.languageSlots).toEqual(['Orcish', 'Goblin', 'Jotun']);
        const chosen = way === 'singola' ? recalculateCharacter({ ...c, chosenLanguages: applyLanguageSlot(c, fifth, 2, '') })
            : recalculateCharacter(applyCharacterChoice(c, 'languages', 5, ['Orcish', 'Goblin', '']));
        expect(getLanguageChoices(chosen, 5).languageSlots).toEqual(['Orcish', 'Goblin', '']);
        expect(values(chosen)).toEqual(['Orcish', 'Petran']);
    });

    it('talenti ufficiali che danno una lingua: dal piano e scendendo di livello', () => {
        const dedication = (featId: string, level: number): CharacterFeat => ({ featId, level, source: 'class', slotType: 'class' });
        const planned = pick(human(1, ['Draconic', 'Petran', 'Goblin'], { feats: [dedication('stonebound-dedication', 2)], abilityBoosts: int(5) }), 0, '');
        expect(getLanguageChoices(planned, 5).fixedLanguages).toContain('Petran');
        const fifth = getLanguageChoices(planned, 5);
        const c = recalculateCharacter({ ...planned, chosenLanguages: applyLanguageSlot(planned, fifth, 1, 'Aklo') });
        expect(values(c)).toEqual(['']);
        expect(values(at(c, 5))).toEqual(['', 'Aklo']);

        const hunter = human(8, ['Elven', 'Draconic', 'Goblin', 'Fey', 'Jotun'], { feats: [dedication('wild-hunter-dedication', 8)], abilityBoosts: int(5) });
        expect(values(hunter)).toEqual(['Elven', 'Draconic']);
        const seventh = at(pick(hunter, 1, ''), 7);
        expect(values(seventh)).toEqual(['Elven', 'Fey']);
        const orc = pick(seventh, 0, 'Orcish');
        expect(values(orc)).toEqual(['Orcish', 'Fey']);
        expect(values(at(orc, 8))).toEqual(['Orcish', '']);
    });
});

describe('lingue: il modello indipendente delle caselle', () => {
    const names = ['Draconic', 'Elven', 'Fey', 'Goblin', 'Jotun', 'Dwarven', 'Aklo'];

    it('un gesto dopo ogni cambio di lingue automatiche lascia le altre caselle com\'erano, anche tornando a prima del cambio', () => {
        const random = generator(34);
        const sets = [[], ['Elven'], ['Goblin'], ['Elven', 'Goblin'], ['Fey', 'Jotun'], ['Elven', 'Fey', 'Goblin']];
        for (let run = 0; run < 4000; run++) {
            let stored = names.slice(0, 1 + random(7)).sort(() => random(3) - 1);
            let automatic: string[] = sets[random(6)];
            let earlier = automatic;
            const steps: unknown[] = [automatic, stored];
            for (let step = 0; step < 12; step++) {
                if (random(3) === 0) {
                    earlier = automatic;
                    automatic = sets[random(6)];
                    stored = rememberAutomaticLanguages(stored, automatic)!;
                    steps.push({ automatic, stored });
                }
                const total = 1 + random(6);
                const index = random(total);
                const before = readLanguageSlots(stored, automatic, 14);
                const open = before.slice(0, total);
                const free = names.filter(l => !automatic.includes(l) && !open.includes(l));
                const value = random(2) || !free.length ? '' : free[random(free.length)];
                const next = rememberAutomaticLanguages(chooseLanguages(stored, automatic, total, single(index, value)), automatic)!;
                const after = readLanguageSlots(next, automatic, 14);
                steps.push({ total, index, value, next });
                const trace = JSON.stringify({ steps, before, after });
                if (!value || before[index] || before.slice(index).some(Boolean)) expect(after[index], trace).toBe(value);
                if (!stored.includes(value)) {
                    // casella svuotata, cambiata o riempita con una lingua nuova: tutte le altre sono quelle di prima
                    const touched = value ? after.indexOf(value) : index;
                    expect(after.filter((_l, i) => i !== touched), trace).toEqual(before.filter((_l, i) => i !== touched));
                } else {
                    // lingua conservata: si sposta qui, le altre aperte restano e nessuna si perde
                    expect(open.filter((l, i) => l && i !== index && !after.slice(0, total).includes(l)), trace).toEqual([]);
                    expect(after.filter(l => l && l !== value).sort(), trace).toEqual(before.filter((l, i) => l && l !== value && i !== index).sort());
                }
                // tornando a prima del cambio: le lingue non toccate restano, e non ne entra un'altra
                if (!stored.includes(value)) {
                    const old = active(stored, earlier, total);
                    const now = active(next, earlier, total);
                    const rest = old.filter(l => l !== before[index]);
                    // (la casella toccata è la stessa anche là: se teneva una lingua allora automatica, là ne teneva un'altra; e se la
                    // lingua tolta usava là una casella svuotata, quella torna vuota)
                    if (!earlier.includes(before[index])) expect(total - now.length, trace).toBeLessThanOrEqual(total - old.length + (value ? 1 : 2));
                    if (!earlier.includes(before[index]) && rest.length + (value ? 1 : 0) <= now.length) expect(stays(rest, now), JSON.stringify({ trace, earlier, old, now })).toBe(true);
                    // (una lingua che torna usa una casella svuotata e può lasciare la sua a una conservata)
                    if (!value && stays(automatic.filter(l => stored.includes(l)), earlier)) expect(stays(now, old), JSON.stringify({ trace, earlier, old, now })).toBe(true);
                }
                stored = next;
            }
        }
    });

    const active = (stored: string[], automatic: string[], total: number) => readLanguageSlots(stored, automatic, total).filter(Boolean);
    const single = (index: number, value: string) => { const list: Array<string | undefined> = []; list[index] = value; return list; };

    it('giri di 4-6 stirpi senza gesti: nessuna attiva esce con una casella libera', () => {
        const random = generator(35);
        // lingua automatica e caselle in più o in meno di ogni stirpe
        const ancestry = [{ gives: [], slots: 1 }, { gives: ['Elven'], slots: 1 }, { gives: ['Goblin'], slots: 0 }, { gives: ['Dwarven'], slots: 0 }];
        for (let run = 0; run < 12000; run++) {
            let stored = names.slice().sort(() => random(3) - 1).slice(0, 2 + random(6));
            const base = 1 + random(4);
            let now = ancestry[random(4)];
            const steps: unknown[] = [base, now, stored];
            for (let left = 1 + random(3); left > 0; left--) {
                const total = base + now.slots;
                const index = random(total);
                const open = readLanguageSlots(stored, now.gives, total);
                const free = names.filter(l => !now.gives.includes(l) && !open.includes(l));
                stored = rememberAutomaticLanguages(chooseLanguages(stored, now.gives, total, single(index, random(3) || !free.length ? '' : free[random(free.length)])), now.gives)!;
                steps.push(stored);
            }
            const since = new Set<string>(now.gives);
            for (let left = 4 + random(3); left > 0; left--) {
                const next = ancestry[random(4)];
                const before = active(stored, now.gives, base + now.slots);
                const total = base + next.slots;
                const kept = rememberAutomaticLanguages(stored, next.gives)!;
                const slots = readLanguageSlots(kept, next.gives, total);
                steps.push({ next, kept, slots });
                const staying = before.filter(l => !next.gives.includes(l));
                const returning = now.gives.filter(l => stored.includes(l) && !next.gives.includes(l));
                // una casella svuotata è un posto solo per chi è stato automatico da allora (limite ammesso)
                next.gives.forEach(l => since.add(l));
                const back = [...staying, ...returning].filter(l => since.has(l)).length;
                const emptied = kept.filter(l => l.startsWith('∅'));
                const open = emptied.filter(l => parseInt(l.slice(1), 10) <= total).length;
                const fits = staying.length + returning.length <= total - Math.max(0, open - back);
                // (con due svuotate e meno caselle di prima chi usava quella chiusa non passa all'altra: limite ammesso)
                if (fits && slots.includes('') && !(emptied.length > 1 && total < base + now.slots)) {
                    expect(stays(staying, slots), JSON.stringify(steps)).toBe(true);
                }
                stored = kept;
                now = next;
            }
        }
    });

    it('gesti e livelli in ogni ordine: le caselle sono quelle del modello, a ogni numero di caselle', () => {
        const random = generator(31);
        for (let run = 0; run < 3000; run++) {
            const automatic = [[], ['Elven'], ['Elven', 'Goblin']][random(3)];
            let stored = names.slice(0, random(7)).sort(() => random(3) - 1);
            const model = new Caselle(stored.filter(l => !automatic.includes(l)));
            const steps: unknown[] = [automatic, stored];
            for (let step = 0; step < 10; step++) {
                const total = 1 + random(6);
                const index = random(total);
                const before = model.mostra(total);
                const free = names.filter(l => !automatic.includes(l) && !before.includes(l));
                const value = random(5) < 2 || !free.length ? '' : free[random(free.length)];
                if (value || before[index]) model.gesto(index, value);
                const next = chooseLanguages(stored, automatic, total, single(index, value));
                steps.push({ total, index, value, next });
                const trace = JSON.stringify(steps);
                expect(chooseLanguages(stored, automatic, total, before.map((x, i) => (i === index ? value : x))), trace).toEqual(next);
                stored = random(2) ? next : rememberAutomaticLanguages(next, automatic)!;
                for (let slots = 0; slots <= 8; slots++) expect(readLanguageSlots(stored, automatic, slots), trace).toEqual(model.mostra(slots));
            }
        }
    });

    it('dal piano, dove altre lingue sono automatiche: le caselle di oggi prima di quella toccata non cambiano', () => {
        const random = generator(32);
        for (let run = 0; run < 3000; run++) {
            let stored = names.slice(0, 1 + random(6)).sort(() => random(3) - 1);
            const later = [['Elven'], ['Elven', 'Goblin']][random(2)];
            const steps: unknown[] = [later, stored];
            for (let step = 0; step < 8; step++) {
                const automatic = random(2) ? later : [];
                const total = 1 + random(5);
                const index = random(total);
                const before = readLanguageSlots(stored, automatic, total);
                const free = names.filter(l => !later.includes(l) && !before.includes(l));
                const value = random(2) || !free.length ? '' : free[random(free.length)];
                const next = chooseLanguages(stored, automatic, total, single(index, value));
                steps.push({ automatic, total, index, value, next });
                // oltre l'ultima lingua la scelta va nella prima casella mai svuotata: quella è la casella toccata
                const changed = value ? readLanguageSlots(next, automatic, total).indexOf(value) : index;
                for (const other of [[], later]) if (stays(other, automatic)) {
                    for (let today = 0; today <= changed; today++) {
                        expect(readLanguageSlots(next, other, today), JSON.stringify([...steps, { other, today }])).toEqual(readLanguageSlots(stored, other, today));
                    }
                }
                stored = random(2) ? next : rememberAutomaticLanguages(next, automatic)!;
            }
        }
    });

    it('cambi di stirpe: chi torna occupa un posto solo, le altre caselle svuotate restano e nessuna attiva esce', () => {
        const random = generator(33);
        const sets = [[], ['Elven'], ['Goblin'], ['Elven', 'Goblin'], ['Fey', 'Jotun']];
        for (let run = 0; run < 3000; run++) {
            let stored = names.slice(0, 2 + random(5)).sort(() => random(3) - 1);
            let automatic: string[] = [];
            const total = 1 + random(6);
            const steps: unknown[] = [total, stored];
            for (let step = 0; step < 10; step++) {
                const before = readLanguageSlots(stored, automatic, total);
                if (random(2)) {
                    const free = names.filter(l => !automatic.includes(l) && !before.includes(l));
                    stored = rememberAutomaticLanguages(chooseLanguages(stored, automatic, total, single(random(total), random(3) || !free.length ? '' : free[random(free.length)])), automatic)!;
                    steps.push({ automatic, stored });
                    continue;
                }
                const next = sets[random(sets.length)];
                const returning = automatic.filter(l => stored.includes(l) && !next.includes(l));
                const staying = before.filter(l => l && !next.includes(l));
                const kept = rememberAutomaticLanguages(stored, next)!;
                const after = readLanguageSlots(kept, next, 12);
                const trace = JSON.stringify([...steps, { next, kept, after }]);
                const leaving = next.filter(l => stored.includes(l) && !automatic.includes(l));
                if (staying.length + returning.length <= total) {
                    expect(stays(staying, after.slice(0, total)), trace).toBe(true);
                    if (!leaving.length) expect(stays(returning, after.slice(0, total)), trace).toBe(true);
                }
                // chi torna riempie al massimo una casella svuotata: i vuoti prima dell'ultima lingua calano al più di una per lingua
                const marks = stored.length - stored.filter(l => names.includes(l)).length;
                const stillEmptied = marks - returning.length;
                expect(after.length - after.filter(Boolean).length, trace).toBeGreaterThanOrEqual(stillEmptied);
                expect(new Set(active(kept, next, 12)).size, trace).toBe(kept.filter(l => names.includes(l) && !next.includes(l)).length);
                stored = kept;
                automatic = next;
                steps.push({ automatic, stored });
            }
        }
    });
});

describe('lingue: sequenze sulla scheda intera', () => {
    it('gesti e livelli con la scheda vera: finestre, piano e scheda danno le caselle del modello', () => {
        const random = generator(9);
        const slotsAt: Record<number, number> = { 1: 1, 2: 3, 4: 5 };
        for (let run = 0; run < 10; run++) {
            const list = ['Draconic', 'Elven', 'Fey', 'Goblin', 'Jotun', 'Aklo'].slice(random(4));
            const model = new Caselle([...list]);
            let c = human(4, list);
            const steps: unknown[] = [list];
            for (let step = 0; step < 8; step++) {
                const level = [1, 2, 4][random(3)];
                c = at(c, level);
                const before = model.mostra(slotsAt[level]);
                const index = random(before.length);
                const free = ['Dwarven', 'Elven', 'Goblin', 'Jotun', 'Aklo'].filter(l => !before.includes(l));
                const value = random(2) || !free.length ? '' : free[random(free.length)];
                if (value || before[index]) model.gesto(index, value);
                const next = ways.singola(c, index, value);
                steps.push({ level, index, value, stored: next.chosenLanguages });
                const trace = JSON.stringify(steps);
                expect(ways.collettiva(c, index, value).chosenLanguages, trace).toEqual(next.chosenLanguages);
                c = prepareStoredCharacter(JSON.parse(JSON.stringify(next)));
                expect(values(c), trace).toEqual(model.mostra(slotsAt[level]));
                expect(cards(c).map(x => x.value ?? ''), trace).toEqual(model.mostra(5));
            }
        }
    });

    it('livello, stirpe e Intelligenza cambiati e rimessi: finestre, piano, scheda e salvataggio restano d\'accordo', () => {
        const random = generator(8);
        const levels = [1, 2, 4, 5];
        const agree = (c: Character, trace: string) => {
            const slots = values(c);
            expect(known(c), trace).toEqual([...new Set([...getLanguageChoices(c).fixedLanguages, ...slots.filter(Boolean)])].sort());
            expect(c.unassignedLanguageSlots, trace).toBe(slots.filter(l => !l).length);
            expect(cards(c).filter(x => x.level <= c.level).map(x => x.value ?? ''), trace).toEqual(slots);
            expect(known(prepareStoredCharacter(JSON.parse(JSON.stringify(c)))), trace).toEqual(known(c));
        };
        for (let run = 0; run < 12; run++) {
            let c = human(levels[random(4)], ['Draconic', 'Elven', 'Fey', 'Goblin', 'Jotun'].slice(random(3)));
            for (let step = 0; step < 6; step++) {
                const slots = values(c);
                if (slots.length) {
                    const index = random(slots.length);
                    const free = ['Aklo', 'Dwarven', 'Elven', 'Goblin', 'Jotun'].filter(l => !known(c).includes(l));
                    const value = random(2) ? '' : free[random(free.length)];
                    const next = ways.collettiva(c, index, value);
                    const trace = JSON.stringify({ run, step, level: c.level, stored: c.chosenLanguages, index, value, next: next.chosenLanguages });
                    expect(ways.singola(c, index, value).chosenLanguages, trace).toEqual(next.chosenLanguages);
                    expect(values(next).filter(Boolean), trace).toEqual(slots.map((l, i) => (i === index ? value : l)).filter(Boolean));
                    c = next;
                }
                const trace = JSON.stringify({ run, step, level: c.level, stored: c.chosenLanguages });
                agree(c, trace);
                const smarter = recalculateCharacter({ ...c, abilityBoosts: { ...c.abilityBoosts, free: c.abilityBoosts.free.includes('int') ? [] : ['int'] } });
                const moved = [at(c, levels[random(4)]), as(c, ['Human', 'Elf', 'Goblin'][random(3)]), smarter][random(3)];
                agree(moved, trace);
                const back = recalculateCharacter({ ...moved, level: c.level, ancestryId: c.ancestryId, abilityBoosts: c.abilityBoosts });
                // rimesso com'era: nessuna lingua di prima manca; ne entra un'altra solo nel posto svuotato che la lingua tornata usa
                const fixed = getLanguageChoices(c).fixedLanguages;
                const returned = getLanguageChoices(moved).fixedLanguages.filter(l => c.chosenLanguages!.includes(l) && !fixed.includes(l));
                const free = Math.min(returned.length, slots.length ? values(c).filter(l => !l).length : 0);
                expect(stays(known(c), known(back)), trace).toBe(true);
                expect(known(back).length - known(c).length, trace).toBeLessThanOrEqual(free);
                if (random(2)) c = moved;
            }
        }
    });
});

describe('lingue: schede salvate e piano', () => {
    it('una lista semplice vale come prima: doppioni e lingue automatiche non occupano caselle', () => {
        const c = human(1, ['common', 'Draconic', 'draconic', 'Elven']);
        expect(known(c)).toEqual(['Common', 'Draconic']);
        expect(known(at(c, 2))).toEqual(['Common', 'Draconic', 'Elven']);
        expect(at(c, 2).unassignedLanguageSlots).toBe(1);
    });

    it('riconfermare senza cambiare nulla non tocca le lingue salvate', () => {
        const c = as(human(2, ['Elven', 'Draconic', 'Fey', 'Goblin', 'Jotun']), 'Elf');
        for (const x of [c, ways.singola(c, 1, '')]) {
            expect(applyCharacterChoice(x, 'languages', undefined, values(x)).chosenLanguages).toEqual(x.chosenLanguages);
        }
    });

    it('una lista importata con spazi o voci bianche vale come nella base anche sulla scheda', () => {
        for (const first of [' Elven', '  ', '']) {
            const c = as(human(2, [first, 'Draconic', 'Fey']), 'Elf');
            expect(values(c)).toEqual(['Draconic', 'Fey', '']);
            expect(values(prepareStoredCharacter(JSON.parse(JSON.stringify(c))))).toEqual(['Draconic', 'Fey', '']);
        }
    });

    it('scambiare due caselle nella finestra collettiva conserva entrambe', () => {
        const c = human(2, ['Draconic', 'Elven', 'Fey', 'Goblin']);
        expect(applyCharacterChoice(c, 'languages', undefined, ['Elven', 'Draconic', 'Fey']).chosenLanguages).toEqual(['Elven', 'Draconic', 'Fey', 'Goblin']);
    });

    it('il piano mostra le lingue della scheda ai livelli raggiunti e quelle conservate ai livelli dopo', () => {
        const c = human(2, ['Draconic', 'Elven', 'Fey', 'Goblin', 'Jotun']);
        const emptied = ways.singola(c, 1, '');
        expect(cards(emptied)).toEqual([
            { level: 1, value: 'Draconic' }, { level: 2, value: '' }, { level: 2, value: 'Fey' }, { level: 4, value: 'Goblin' }, { level: 4, value: 'Jotun' },
        ]);
    });

    it('una lingua data da un talento di livello più alto non sposta le caselle: il piano dice quello che dice la scheda', () => {
        // Wildsong viene dal talento Druidic Dedication (2°): al 2° è automatica e non occupa la casella del 1°
        const feats: CharacterFeat[] = [{ featId: 'druid-dedication', level: 2, source: 'class', slotType: 'class' }, multilingual(4)];
        const c = human(4, ['Wildsong', 'Draconic', 'Fey'], { feats });
        expect(getLanguageChoices(c).fixedLanguages).toContain('Wildsong');
        const shown = cards(c).map(x => x.value).filter(Boolean);
        expect(shown).toEqual(values(c).filter(Boolean));
        expect(known(at(c, 1))).toEqual(['Common', 'Wildsong']);
    });
});

/** Rilievo R2: ogni livello del piano, anche sopra quello attuale, ha le caselle che la scheda avrà a quel livello */
describe('lingue: caselle dei livelli futuri', () => {
    const int = (...levels: number[]) => ({ ...createEmptyCharacter().abilityBoosts, levelUp: Object.fromEntries(levels.map(l => [l, ['int', 'str', 'dex', 'con']])) }) as Character['abilityBoosts'];
    /** Il piano di `c` a ogni livello contro la scheda portata davvero a quel livello */
    const agreesAtEveryLevel = (c: Character, note = '', seenFrom = [1, 4, 9, 20]) => {
        const later = Array.from({ length: 20 }, (_, i) => at(c, i + 1));
        const totals = later.map(x => getLanguageChoices(x).totalSlots);
        for (const from of seenFrom) {
            const seen = later[from - 1];
            expect(Array.from({ length: 20 }, (_, i) => getLanguageChoices(seen, i + 1).totalSlots), `${note} visto dal ${from}°`).toEqual(totals);
            const shown = cards(seen);
            for (let level = 1; level <= 20; level++) {
                expect(shown.filter(x => x.level <= level), `${note} carte fino al ${level}°, viste dal ${from}°`).toHaveLength(totals[level - 1]);
                if (level >= from) expect(getLanguageChoices(seen, level).languageSlots, `${note} ${level}°`).toEqual(getLanguageChoices(later[level - 1]).languageSlots);
            }
        }
        return totals;
    };

    it('un aumento di Intelligenza salvato al 5° apre la sua casella anche scesi al 4°', () => {
        const c = human(5, ['Draconic', 'Elven', 'Fey', 'Goblin'], { feats: [multilingual(2)], abilityBoosts: int(5) });
        expect(values(c)).toEqual(['Draconic', 'Elven', 'Fey', 'Goblin']);
        expect(cards(at(c, 4))).toContainEqual({ level: 5, value: 'Goblin' });
        agreesAtEveryLevel(c);
    });

    it('la Società maestra e leggendaria di domani apre le caselle di Multilingual al suo livello', () => {
        const c = human(1, ['Draconic', 'Elven', 'Fey', 'Goblin', 'Jotun'], {
            classId: classes.find(x => x.name === 'Investigator')!.id, feats: [multilingual(2)], skillIncreases: { 3: 'society', 7: 'society', 15: 'society' },
        });
        const totals = agreesAtEveryLevel(c);
        expect([1, 2, 6, 7, 14, 15].map(l => totals[l - 1] - totals[0])).toEqual([0, 2, 2, 3, 3, 4]);
        expect(cards(c).filter(x => x.level === 7 || x.level === 15)).toHaveLength(2);
    });

    it('Intelligenza al 5° e Multilingual all\'8°: ogni lingua sotto il livello che apre la sua casella', () => {
        const c = human(1, ['Draconic', 'Jotun', 'Fey', 'Elven'], { feats: [multilingual(8)], abilityBoosts: int(5) });
        expect(cards(c)).toEqual([{ level: 1, value: 'Draconic' }, { level: 5, value: 'Jotun' }, { level: 8, value: 'Fey' }, { level: 8, value: 'Elven' }]);
        agreesAtEveryLevel(c);
    });

    it('aumenti oltre 18, aumenti manuali e una scheda di 20° vista da ogni livello', () => {
        agreesAtEveryLevel(human(20, ['Draconic', 'Elven'], { feats: [], abilityBaseScores: { int: 16 }, abilityBoosts: int(5, 10, 15, 20) }), 'oltre 18');
        agreesAtEveryLevel(human(1, ['Draconic'], { feats: [], extraAbilityIncreases: { 3: { int: 1 }, 6: { int: 1 } } } as Partial<Character>), 'manuali');
        agreesAtEveryLevel(migrateCharacter(structuredClone(investigator) as unknown as Parameters<typeof migrateCharacter>[0]), 'investigatore', [1]);
    });
});

/** Rilievo R1: le lingue di un pacchetto personalizzato sono automatiche come le altre */
describe('lingue: pacchetto personalizzato', () => {
    const feat = (effects: CustomEffect[]): CustomFeat => ({ id: 'custom:lingua', name: 'Lingua', description: '', traits: ['general'], effects, actionType: 'passive', level: 3, timesTakable: 1, requirements: [] });
    beforeEach(() => {
        const store = new Map<string, string>();
        vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
        resetCustomPackCache();
    });
    afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });
    const pack = (...effects: CustomEffect[]) => setCustomPack({ ...emptyCustomPack(), feats: [feat(effects)] });
    const dwarf = (level: number, patch: Partial<Character> = {}) => as(human(level, ['Elven', 'Draconic', 'Fey'], {
        abilityBaseScores: { int: 14 }, feats: [{ featId: 'custom:lingua', level: 3, source: 'general', slotType: 'general' }], ...patch,
    }), 'Dwarf');

    it.each(['Elven', 'elven', ' ELVEN '])('la lingua data da un talento (%j) non occupa caselle, il selettore non la offre e scendendo torna una scelta', language => {
        pack({ kind: 'language', language });
        const c = dwarf(3);
        expect(c.languages).toEqual(['Common', 'Dwarven', 'Elven', 'Draconic', 'Fey']);
        expect(c.unassignedLanguageSlots).toBe(0);
        expect(values(c)).toEqual(['Draconic', 'Fey']);
        const { fixedLanguages, chosenLanguages } = getLanguageChoices(c);
        expect(fixedLanguages).toContain('Elven');
        const row = buildLanguagePickerRows({ fixed: fixedLanguages, takenElsewhere: chosenLanguages.slice(1), current: chosenLanguages[0], language: 'en' }).find(r => r.value === 'Elven');
        expect(row?.state).toBe('fixed');
        expect(getChoiceSlots(c, 'languages')[0].options).not.toContain('Elven');
        expect(values(at(c, 2))).toEqual(['Elven', 'Draconic']);
        expect(at(c, 2).languages).toEqual(['Common', 'Dwarven', 'Elven', 'Draconic']);
        expect(at(at(c, 2), 3).languages).toEqual(c.languages);
        for (const pick of Object.values(ways)) expect(pick(c, 0, 'Goblin').chosenLanguages).toEqual(['Elven', 'Goblin', 'Fey']);
    });

    it.each(Object.entries(ways))('scegliere dal piano al livello in cui una lingua è automatica non la rimette oggi, finestra %s', (way, pick) => {
        pack({ kind: 'language', language: 'Elven' });
        const abilityBoosts = { ...createEmptyCharacter().abilityBoosts, levelUp: { 5: ['int', 'str', 'dex', 'con'] } } as Character['abilityBoosts'];
        const start = human(1, ['Draconic', 'Elven', 'Fey'], { abilityBoosts, feats: [{ featId: 'custom:lingua', level: 5, source: 'general', slotType: 'general' }] });
        const emptied = pick(start, 0, '');
        expect(values(emptied)).toEqual(['']);
        const planned = getLanguageChoices(emptied, 5);
        expect(planned.fixedLanguages).toContain('Elven');
        expect(planned.languageSlots).toEqual(['', 'Fey']);
        const c = way === 'singola' ? recalculateCharacter({ ...emptied, chosenLanguages: applyLanguageSlot(emptied, planned, 1, 'Aklo') })
            : applyCharacterChoice(emptied, 'languages', 5, ['', 'Aklo']);
        expect(values(c)).toEqual(['']);
        expect(known(c)).toEqual(['Common']);
        expect(cards(c)).toEqual([{ level: 1, value: '' }, { level: 5, value: 'Aklo' }]);
        expect(values(at(c, 5))).toEqual(['', 'Aklo']);
    });

    it('caselle future: Intelligenza e Società di un pacchetto contano al loro livello', () => {
        pack({ kind: 'ability-modifier', ability: 'int', value: 1 } as CustomEffect, { kind: 'set-proficiency', category: 'skill', name: 'Society', rank: 'master' } as CustomEffect);
        const feats: CharacterFeat[] = [multilingual(2), { featId: 'custom:lingua', level: 3, source: 'general', slotType: 'general' }];
        for (const from of [1, 5]) {
            const c = dwarf(from, { feats });
            for (let level = 1; level <= 5; level++) expect(getLanguageChoices(c, level).totalSlots, `${level}° visto dal ${from}°`).toBe(getLanguageChoices(at(c, level)).totalSlots);
        }
    });
});
