import { describe, it, expect } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { createEmptyCharacter } from '../types';
import type { ArchetypeSpellcastingEntry, Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getSpells } from '../data/pf2e-loader';
import { getSpellActionCost } from '../components/desktop/spellActionIcon';
import { getSpellPrintData } from './printSpells';
import { recalculateCharacter } from './characterRecalculator';
import {
    buildPrintPage4, buildSpellPageLines, flowSpellColumns, layoutSpellPage, spellLineMm, SPELL_COL_MM,
    type SpellPageLine,
} from './printSpellPage';

/**
 * Pagina 4 della stampa (L3c): le righe vengono dagli stessi dati del pannello (getSpellPrintData, già in parità con SpellsPanel
 * nei test di L2d); qui si prova che ogni nome e ogni slot di quei dati compare, che la pagina manca per chi non incanta e che
 * la capienza non toglie mai voci.
 */
// i nomi italiani arrivano dalle traduzioni: caricate prima che la lista degli incantesimi si metta in cache
await loadContentTranslations();

const base = (classId: string | undefined, level: number, scores: Partial<Character['abilityScores']>, over: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), classId: classId ?? '', level,
    abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10, ...scores },
    ...over,
});

const sc = (over: Partial<NonNullable<Character['spellcasting']>>): NonNullable<Character['spellcasting']> => ({
    tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained',
    spellSlots: {}, knownSpells: [], ...over,
});

const ID = {
    light: 'WBmvzNDfpwka3qT4', shield: 'TVKNbcgTee19PXZR', electricArc: 'kBhaPuzLUSwS6vVf', bless: 'XSujb7EsSwKl19Uu',
    heal: 'rfZpqmj0AIIdkVIs', spiritualWeapon: 'Fq9yCbqI2RDt6Orw', fear: '4koZzrnMXhhosn0D', forceBarrage: 'gKKqvLohtrSJj3BM',
    fireball: 'sxQZ6yqTn0czJxVd', mysticArmor: 'aAbfKn8maGjJjk2W',
};

type SpellLine = Extract<SpellPageLine, { kind: 'spell' }>;
const spellLines = (lines: SpellPageLine[]): SpellLine[] => lines.filter((l): l is SpellLine => l.kind === 'spell');
const named = (lines: SpellPageLine[]) => spellLines(lines).filter(l => !l.empty && !l.miraculous).map(l => l.name);
const kinds = (lines: SpellPageLine[]) => lines.map(l => l.kind);

// Chierico L5 preparato: 3 slot di rango 1 (Bless, Heal esaurito, vuoto), 3 di rango 2, 2 di rango 3; focus 2 punti
const cleric = base(getClassIdByName('Cleric'), 5, { wis: 16 }, {
    spellcasting: sc({
        spellSlots: { 1: { max: 3, used: 1 }, 2: { max: 3, used: 0 }, 3: { max: 2, used: 2 } },
        knownSpells: [ID.light, ID.shield, ID.bless, ID.heal, ID.spiritualWeapon],
        preparedSlots: { 1: [{ spellId: 'bless' }, { spellId: 'heal', expended: true }], 2: [{ spellId: 'spiritual-weapon' }] },
        focusPool: { current: 1, max: 2 },
        focusSpells: ['dazzling-flash'],
    }),
});

describe('buildSpellPageLines: slot ristretti (le etichette si risolvono qui, una volta sola)', () => {
    const restricted = base(getClassIdByName('Cleric'), 5, { wis: 16 }, {
        spellcasting: sc({
            spellSlots: { 1: { max: 3, used: 0 } },
            restrictedSlots: [
                { source: 'divine-font', rank: 3, max: 2, used: 1, allowed: ['heal', 'harm'] },
                { source: 'spell-mastery', rank: 1, max: 1, used: 0, allowed: [ID.bless] },
            ],
        }),
    });
    const restrictedLines = (language: 'it' | 'en') =>
        buildSpellPageLines(getSpellPrintData(restricted), language).filter((l): l is Extract<SpellPageLine, { kind: 'restricted' }> => l.kind === 'restricted');

    it('italiano: gli slug con chiave diventano i nomi tradotti e l\'ID Foundry il nome dell\'incantesimo', () => {
        const [font, mastery] = restrictedLines('it');
        expect(font.allowed).toEqual(['Guarire', 'Ferire']);
        expect(mastery.allowed).toHaveLength(1);
        expect(mastery.allowed[0]).not.toBe(ID.bless);
    });

    it('inglese: Heal / Harm e il nome inglese dell\'incantesimo', () => {
        const [font, mastery] = restrictedLines('en');
        expect(font.allowed).toEqual(['Heal', 'Harm']);
        expect(mastery.allowed).toEqual(['Bless']);
    });
});

describe('buildSpellPageLines: chierico preparato (divino) con focus', () => {
    const data = getSpellPrintData(cleric);
    const lines = buildSpellPageLines(data, 'en');

    it('una voce con tradizione, tipo, attacco e CD (stessi numeri del blocco di stampa)', () => {
        const entry = lines[0];
        expect(entry).toMatchObject({ kind: 'entry', entryKind: 'class', tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', attack: 10, dc: 20 });
    });

    it('un\'intestazione di grado per ogni grado con slot e una riga per ogni slot (3 + 3 + 2), nomi e caselle come nei dati', () => {
        const ranks = lines.filter(l => l.kind === 'rank');
        expect(ranks.map(r => (r as { rank: number }).rank)).toEqual([1, 2, 3]);
        const slotLines = spellLines(lines).filter(l => l.slotBox);
        expect(slotLines).toHaveLength(8);
        // rango 1: Bless, Heal (esaurito: casella piena), slot vuoto da compilare
        expect(slotLines.slice(0, 3).map(l => [l.name, l.slotBox!.spent, !!l.empty])).toEqual([['Bless', false, false], ['Heal', true, false], ['', false, true]]);
        expect(slotLines.slice(3, 6).map(l => l.name)).toEqual(['Spiritual Weapon', '', '']);
        // le liste del pannello (trucchetti, preparati) hanno tutte i loro nomi nella pagina
        const expected = [
            ...data.entries[0].cantrips.spells.map(r => r.spell.name),
            ...data.entries[0].ranks.flatMap(r => r.preparedSlots!.flatMap(s => (s.spell ? [s.spell.spell.name] : []))),
            ...data.focus.spells.map(s => s.name),
        ];
        expect(named(lines).sort()).toEqual(expected.sort());
    });

    it('trucchetti: numero conosciuto su limite del pannello, e le righe vuote da scrivere per quelli mancanti', () => {
        const heading = lines.find(l => l.kind === 'heading' && l.id === 'cantrips') as { count: string };
        expect(heading.count).toBe(`${data.entries[0].cantrips.spells.length}/${data.entries[0].cantrips.limit}`);
        const blanks = lines.filter(l => l.kind === 'blank').length;
        expect(blanks).toBe(Math.min(6, Math.max(0, data.entries[0].cantrips.limit - data.entries[0].cantrips.spells.length)));
    });

    it('focus: punti (spesi = massimo - attuali), numeri propri e incantesimo', () => {
        const heading = lines.find(l => l.kind === 'heading' && l.id === 'focus') as { points: { max: number; spent: number } };
        expect(heading.points).toEqual({ max: 2, spent: 1 });
        const at = lines.findIndex(l => l.kind === 'heading' && l.id === 'focus');
        expect(lines[at + 1]).toMatchObject({ kind: 'stats', attack: 10, dc: 20 });
        expect((lines[at + 2] as SpellLine).name).toBe('Dazzling Flash');
    });

    it('focus non trucchetto: il grado stampato e\' quello auto-potenziato dal livello del PG (metà, per eccesso), non il grado proprio', () => {
        const rankAt = (character: Character) => {
            const all = buildPrintPage4(character, 'en')!.columns.columns.flat();
            return (all.find(l => l.kind === 'spell' && l.name === 'Dazzling Flash') as SpellLine).rank;
        };
        expect(rankAt(cleric)).toBe(3); // L5 -> R3
        expect(rankAt({ ...cleric, level: 9 })).toBe(5); // L9 -> R5
        // senza il livello (chiamata diretta) resta il rango proprio dell'incantesimo
        const at = lines.findIndex(l => l.kind === 'heading' && l.id === 'focus');
        expect((lines[at + 2] as SpellLine).rank).toBe(data.focus.groups[0].spells[0].rank);
        expect((buildSpellPageLines(data, 'en', 5)[at + 2] as SpellLine).rank).toBe(3);
    });

    it('«Gratuita» e «Reazione» dei tempi di lancio vengono dal dizionario t() della stampa, in entrambe le lingue', () => {
        const free = getSpells().find(s => getSpellActionCost(s.castTime) === 'free')!;
        const reaction = getSpells().find(s => getSpellActionCost(s.castTime) === 'reaction')!;
        expect(free && reaction).toBeTruthy();
        const textOf = (spell: typeof free, lang: 'en' | 'it') => {
            const out = buildSpellPageLines({ ...data, rituals: [spell] }, lang);
            const at = out.findIndex(l => l.kind === 'heading' && l.id === 'rituals');
            return (out[at + 1] as SpellLine).castText;
        };
        expect(textOf(free, 'en')).toBe('Free');
        expect(textOf(free, 'it')).toBe('Gratuita');
        expect(textOf(reaction, 'en')).toBe('Reaction');
        expect(textOf(reaction, 'it')).toBe('Reazione');
    });

    it('in italiano i nomi sono quelli italiani degli incantesimi', () => {
        const it = buildSpellPageLines(data, 'it');
        const bless = getSpells().find(s => s.id === ID.bless)!;
        expect(bless.nameIt).toBeTruthy();
        expect(named(it)).toContain(bless.nameIt);
        expect(named(it)).not.toContain('Bless');
    });
});

describe('buildSpellPageLines: stregone spontaneo con potenziati e firma', () => {
    // Stregone L5, Car 18: attacco +11, CD 21
    const sorcerer = base(getClassIdByName('Sorcerer'), 5, { cha: 18 }, {
        spellcasting: sc({
            tradition: 'arcane', spellcastingType: 'spontaneous', keyAbility: 'cha',
            spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 1 }, 3: { max: 2, used: 0 } },
            knownSpells: [ID.electricArc, ID.shield, ID.forceBarrage, ID.fear, ID.fireball],
            signatureSpells: [ID.forceBarrage],
            heightenedSpells: [{ spellId: ID.fear, heightenedLevel: 2 }],
        }),
    });
    const data = getSpellPrintData(sorcerer);
    const lines = buildSpellPageLines(data, 'en');

    it('ogni incantesimo noto e potenziato del pannello compare sotto il suo grado, con caselle slot (spesi pieni) e repertorio', () => {
        const rank2 = lines.findIndex(l => l.kind === 'rank' && l.rank === 2);
        expect(lines[rank2]).toMatchObject({ boxes: { max: 3, spent: 1 } });
        const e = data.entries[0];
        for (const rb of e.ranks) {
            const at = lines.findIndex(l => l.kind === 'rank' && l.rank === rb.rank);
            const own = lines.slice(at + 1, at + 1 + rb.spells.length).map(l => (l as SpellLine).name);
            expect(own).toEqual(rb.spells.map(r => r.spell.name));
        }
        // Fear potenziato a rango 2: segnato col suo rango proprio; la firma ha il suo segno
        const fear2 = spellLines(lines).find(l => l.name === 'Fear' && l.heightenedFrom !== undefined);
        expect(fear2?.heightenedFrom).toBe(1);
        expect(spellLines(lines).some(l => l.signature)).toBe(true);
    });

    it('«Repertorio N/limite» e righe vuote contano solo chi occupa un posto: non le potenziate in automatico dei distintivi', () => {
        // rango 2: Force Barrage (distintivo, si potenzia da sé) e Fear imparato potenziato → 1 posto occupato
        // rango 3: solo Palla di Fuoco nota, più Force Barrage in automatico → 1 posto occupato
        const countsAt = (rank: number) => {
            const at = lines.findIndex(l => l.kind === 'rank' && l.rank === rank);
            const rb = data.entries[0].ranks.find(r => r.rank === rank)!;
            const after = lines.slice(at + 1 + rb.spells.length);
            const end = after.findIndex(l => l.kind !== 'blank');
            return { known: (lines[at] as { known: string }).known, blanks: end < 0 ? after.length : end, limit: rb.knownLimit!, printed: rb.spells.length };
        };
        for (const rank of [2, 3]) {
            const { known, blanks, limit, printed } = countsAt(rank);
            expect(printed).toBe(2);
            expect(known).toBe(`1/${limit}`);
            expect(blanks).toBe(limit - 1);
        }
    });

    it('L4.8 il grado compatto conta solo le formule che stampa qui', () => {
        const entry = data.entries[0];
        const first = entry.ranks[0].spells[0];
        const ranks = [
            { ...entry.ranks[0], spells: [first] },
            { ...entry.ranks[1], spells: [first, ...entry.ranks[1].spells, ...Array(155).fill(first)], knownCount: 4, knownLimit: 3 },
        ];
        const compact = buildSpellPageLines({ ...data, entries: [{ ...entry, ranks, allSignature: true }] }, 'en');
        const count = new Set(ranks[1].spells.map(r => r.spell.id).filter(id => id !== first.spell.id)).size;
        expect(compact.find(l => l.kind === 'rank' && l.rank === 2)).toMatchObject({ known: `${count}/3` });
    });

    it('il repertorio non pieno lascia righe vuote da scrivere; senza spazio sono le prime a saltare', () => {
        expect(lines.some(l => l.kind === 'blank')).toBe(true);
        const noBlanks = flowSpellColumns(lines.filter(l => l.kind !== 'blank'));
        expect(noBlanks.hidden).toBe(0);
    });
});

describe('buildSpellPageLines: guerriero con Dedica da Mago, innati e rituali', () => {
    const entry: ArchetypeSpellcastingEntry = {
        archetype: 'Wizard', archetypeSlug: 'wizard', tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int',
        proficiency: 'trained', spellSlots: { 1: { max: 2, used: 1 }, 2: { max: 1, used: 0 } },
        knownSpells: [ID.shield, ID.forceBarrage, ID.mysticArmor], cantrips: 2, spellRanks: { [ID.forceBarrage]: 2 },
    };
    const ritual = getSpells().find(s => s.ritualInfo)!;
    const fighter = base(getClassIdByName('Fighter'), 6, { int: 14, cha: 12 }, {
        spellcasting: sc({
            tradition: 'arcane', keyAbility: 'int', archetypeEntry: entry, rituals: [ritual.id],
            innateSpells: [
                { spellId: 'light', uses: 1, maxUses: 1, source: 'Heritage', sourceType: 'heritage', tradition: 'arcane' },
                { spellId: 'darkness', uses: 0, maxUses: 1, source: 'Heritage', sourceType: 'heritage', tradition: 'arcane' },
            ],
        }),
    });
    const data = getSpellPrintData(fighter);
    const lines = buildSpellPageLines(data, 'en');

    it('voce di dedica come blocco a sé (nessuna voce di classe), innati con usi e rituali con grado', () => {
        const entries = lines.filter(l => l.kind === 'entry');
        expect(entries).toHaveLength(1);
        expect(entries[0]).toMatchObject({ entryKind: 'archetype', archetype: 'Wizard', keyAbility: 'int', attack: 10, dc: 20 });
        const innateAt = lines.findIndex(l => l.kind === 'heading' && l.id === 'innate');
        const innate = spellLines(lines.slice(innateAt));
        expect(innate.map(l => l.name).slice(0, 2)).toEqual(data.innate.rows.map(r => r.spell.name));
        // Light è un trucchetto (illimitato, senza rango scritto); Darkness ha un uso al giorno, già speso, e il suo rango
        expect(innate[0]).toMatchObject({ name: 'Light', usage: { mode: 'unlimited' } });
        expect(innate[0].rank).toBeUndefined();
        expect(innate[1]).toMatchObject({ name: 'Darkness', rank: 2, usage: { mode: 'counted', left: 0, max: 1 } });
    });

    it('innati: due fonti dello stesso incantesimo e l’uso condiviso scrivono la fonte (nota, o riga sua se è lunga)', () => {
        const row = { uses: 1, maxUses: 1, sourceType: 'feat' as const, tradition: 'primal' as const };
        const twoSources = base(getClassIdByName('Fighter'), 17, {}, { spellcasting: sc({ innateSpells: [
            { ...row, spellId: 'darkness', source: 'Stone Form', sourceKey: 'GYvaR6ZD8ZKdQWrF' },
            { ...row, spellId: 'darkness', source: 'Storm Form', sourceKey: 'FBhBnyGX0Uje0tbJ' },
            { ...row, spellId: 'calm', source: 'Empathic Calm', sourceKey: 'llWKddRiyUHouaZx', usesGroup: 'llWKddRiyUHouaZx' },
        ] }) });
        const printed = buildSpellPageLines(getSpellPrintData(twoSources), 'it');
        const innate = printed.slice(printed.findIndex(l => l.kind === 'heading' && l.id === 'innate'));
        expect(spellLines(innate).map(l => l.note)).toEqual(['Forma di Pietra', 'Forma di Tempesta', undefined]);
        const header = innate.findIndex(l => l.kind === 'item-name');
        expect(innate[header]).toMatchObject({ item: expect.stringContaining('· uso condiviso') });
        expect(innate.slice(header + 1).filter(l => l.kind === 'spell')).toHaveLength(1);
    });

    // dal talento alla pagina stampata: una volta le righe settimanali e orarie uscivano come giornaliere
    it('innati dei talenti: «2/settimana», «1/ora» e il giornaliero senza periodo', () => {
        const feats = ['azaersi\'s-roads', 'cloud-walk', 'stone-form'].map(featId => ({ featId, level: 17, source: 'ancestry', slotType: 'ancestry', choices: [] }));
        const sheet = recalculateCharacter(base(getClassIdByName('Fighter'), 17, {}, { feats } as Partial<Character>));
        const printed = spellLines(buildSpellPageLines(getSpellPrintData(sheet), 'it')).filter(l => !l.empty);
        const period = (name: string) => (printed.find(l => l.name.includes(name))!.usage as { period?: string }).period;
        expect([period('Teletrasporto'), period('Camminare'), period('Forma')]).toEqual(['2/settimana', '1/ora', undefined]);
        const english = spellLines(buildSpellPageLines(getSpellPrintData(sheet), 'en')).find(l => l.name === 'Interplanar Teleport')!;
        expect(english.usage).toEqual({ mode: 'counted', left: 2, max: 2, period: '2/week' });
    });

    it('innato una volta alla settimana: «1/settimana»', () => {
        const weekly = base(getClassIdByName('Fighter'), 9, {}, { spellcasting: sc({ innateSpells: [
            { spellId: 'calm', uses: 0, maxUses: 1, source: 'Zodiac Bound', sourceType: 'background', tradition: 'divine', period: 'week' },
        ] }) });
        const [line] = spellLines(buildSpellPageLines(getSpellPrintData(weekly), 'it')).filter(l => !l.empty);
        expect(line.usage).toEqual({ mode: 'counted', left: 0, max: 1, period: '1/settimana' });
    });

    it('innati «all’ora» e «ogni 10 minuti»: il periodo accanto alle caselle', () => {
        const row = { uses: 1, maxUses: 1, sourceType: 'feat' as const, tradition: 'primal' as const };
        const timed = base(getClassIdByName('Fighter'), 9, {}, { spellcasting: sc({ innateSpells: [
            { ...row, spellId: 'darkness', source: 'Cloud Walk', period: 'hour' },
            { ...row, spellId: 'calm', source: 'Strident Command', period: '10min' },
        ] }) });
        const printed = spellLines(buildSpellPageLines(getSpellPrintData(timed), 'it')).filter(l => !l.empty);
        expect(printed.map(l => l.usage)).toEqual([
            // in ordine di nome: Calm (ogni 10 minuti) prima di Darkness (all'ora)
            { mode: 'counted', left: 1, max: 1, period: '1/10 min' },
            { mode: 'counted', left: 1, max: 1, period: '1/ora' },
        ]);
    });

    it('SF2 QA1-E B19: in italiano il nome della classe dell\'archetipo è italiano («Mago», mai «Wizard»), in inglese resta «Wizard»', () => {
        const it = buildSpellPageLines(data, 'it').find(l => l.kind === 'entry');
        expect(it).toMatchObject({ archetype: 'Mago' });
        expect(buildSpellPageLines(data, 'en').find(l => l.kind === 'entry')).toMatchObject({ archetype: 'Wizard' });
    });

    it('rituali: una riga ciascuno con il suo nome', () => {
        const at = lines.findIndex(l => l.kind === 'heading' && l.id === 'rituals');
        expect(at).toBeGreaterThan(-1);
        expect((lines[at + 1] as SpellLine).name).toBe(ritual.name);
    });

    it('rituali: il costo (testo inglese grezzo) esce solo nella stampa in inglese, mai in italiano', () => {
        const costly = getSpells().find(s => s.ritualInfo?.cost)!;
        const noteOf = (lang: 'en' | 'it') => {
            const out = buildSpellPageLines({ ...data, rituals: [costly] }, lang);
            const at = out.findIndex(l => l.kind === 'heading' && l.id === 'rituals');
            return (out[at + 1] as SpellLine).note;
        };
        expect(noteOf('en')).toBe(costly.ritualInfo!.cost);
        expect(noteOf('it')).toBeUndefined();
    });
});

describe('fix-investiti-2: periodi degli oggetti accanto alle caselle', () => {
    const lightSpell = getSpells().find(s => s.id === 'light' || s.name === 'Light')!;
    const usageOf = (frequency: string, language: 'it' | 'en', extra: { rankPool?: boolean; max?: number } = {}) => {
        const max = extra.max ?? 1;
        const lines = buildSpellPageLines({
            ...getSpellPrintData(cleric),
            itemSpells: [{ spell: lightSpell, rank: 1, itemName: 'Ring', isUnlimited: false, left: max, castsLeft: max, maxCasts: max, frequency, ...(extra.rankPool ? { rankPool: true } : {}) }],
        }, language);
        return (lines.find(l => l.kind === 'spell' && l.note === 'Ring') as SpellLine).usage;
    };

    it.each([
        ['minute', 'it', '1/min'], ['round', 'it', '1/round'], ['30min', 'it', '1/30 min'], ['once', 'it', 'una volta sola'], ['once', 'en', 'once only'],
    ] as const)('%s (%s): «%s»', (frequency, language, period) => {
        expect(usageOf(frequency, language)).toEqual({ mode: 'counted', left: 1, max: 1, period });
    });

    it('riserva di gradi: nove caselle di gradi al giorno, non lanci', () => {
        expect(usageOf('daily', 'it', { rankPool: true, max: 9 })).toEqual({ mode: 'counted', left: 9, max: 9, period: 'gradi/giorno' });
        expect(usageOf('daily', 'en', { rankPool: true, max: 9 })).toEqual({ mode: 'counted', left: 9, max: 9, period: 'ranks/day' });
        // un giornaliero normale resta senza periodo
        expect(usageOf('daily', 'it')).toEqual({ mode: 'counted', left: 1, max: 1 });
    });

    it('effetto costante (Terzo Occhio: Individuazione del Magico): «Costante», nessuna casella', () => {
        const lines = buildSpellPageLines({
            ...getSpellPrintData(cleric),
            itemSpells: [{ spell: lightSpell, rank: 1, itemName: 'Ring', isUnlimited: true, left: 999, castsLeft: 999, maxCasts: 999, frequency: 'constant' }],
        }, 'it');
        expect((lines.find(l => l.kind === 'spell' && l.note === 'Ring') as SpellLine).usage).toEqual({ mode: 'constant' });
    });
});

describe('FL-8: il nome lungo dell\'oggetto non resta una nota troncata a 30 mm', () => {
    const lightSpell = getSpells().find(s => s.id === 'light' || s.name === 'Light')!;
    const itemData = (itemName: string, itemNameIt?: string) => ({
        ...getSpellPrintData(cleric),
        itemSpells: [{ spell: lightSpell, rank: 1, itemName, ...(itemNameIt ? { itemNameIt } : {}), isUnlimited: false, left: 1, castsLeft: 1, maxCasts: 1 }],
    });
    const itemLines = (lines: SpellPageLine[]) => {
        const at = lines.findIndex(l => l.kind === 'heading' && l.id === 'items');
        return lines.slice(at + 1, at + 4);
    };

    it('nome corto («Anello»): resta la nota accanto al nome dell\'incantesimo', () => {
        const [first] = itemLines(buildSpellPageLines(itemData('Ring'), 'en'));
        expect(first).toMatchObject({ kind: 'spell', note: 'Ring' });
    });

    it('uno stesso oggetto a nome lungo con più incantesimi: il nome sta su una riga sola sopra la serie', () => {
        const [a, b] = getSpells().filter(s => s.rank === 1).slice(0, 2);
        const row = (spell: typeof a) => ({ spell, rank: 1, itemName: 'Staff of Many Things and Great Names', isUnlimited: false, left: 1, castsLeft: 1, maxCasts: 1 });
        const out = buildSpellPageLines({ ...getSpellPrintData(cleric), itemSpells: [row(a), row(b)] }, 'en');
        const rows = itemLines(out);
        expect(kinds(rows)).toEqual(['item-name', 'spell', 'spell']);
        expect(rows.filter(l => l.kind === 'item-name')).toHaveLength(1);
    });

    it('nome lungo («Bacchetta Magica (Incantesimo di 1° Grado)»): ha una riga intera sopra l\'incantesimo e nessuna nota da troncare', () => {
        const long = 'Bacchetta Magica (Incantesimo di 1° Grado)';
        const rows = itemLines(buildSpellPageLines(itemData('Magic Wand (1st-rank Spell)', long), 'it'));
        expect(rows[0]).toEqual({ kind: 'item-name', item: long }); // non è una riga «item-stats»: quella è degli oggetti con numeri propri
        expect(rows[1]).toMatchObject({ kind: 'spell' });
        expect((rows[1] as SpellLine).note).toBeUndefined();
    });
});

describe('buildPrintPage4: pagina omessa e presente', () => {
    it('un PG senza incantesimi, focus, innati, oggetti o rituali non ha la pagina 4', () => {
        expect(buildPrintPage4(base(getClassIdByName('Fighter'), 3, {}), 'en')).toBeNull();
        expect(buildPrintPage4(createEmptyCharacter(), 'it')).toBeNull();
    });

    it('il chierico ha la pagina, col nome del PG e due colonne', () => {
        const page = buildPrintPage4({ ...cleric, name: 'Bruna' }, 'en')!;
        expect(page.name).toBe('Bruna');
        expect(page.columns.columns).toHaveLength(2);
        expect(page.columns.hidden).toBe(0);
        expect(page.blanksDropped).toBe(false);
    });
});

describe('capienza: due colonne a altezza fissa', () => {
    const spell = (i: number): SpellPageLine => ({ kind: 'spell', name: `Incantesimo ${i}` });
    const colHeight = (col: SpellPageLine[]) => col.reduce((s, l) => s + spellLineMm(l), 0);

    it('quel che sta non viene toccato: tutte le righe, in ordine, nessun «+N altri»', () => {
        const lines: SpellPageLine[] = [{ kind: 'heading', id: 'rituals' }, ...Array.from({ length: 10 }, (_, i) => spell(i))];
        const { columns, hidden } = flowSpellColumns(lines);
        expect(hidden).toBe(0);
        expect([...columns[0], ...columns[1]]).toEqual(lines);
    });

    it('se tutto sta in una colonna le due si equilibrano, di preferenza all\'inizio di un grado; nessuna riga persa o spostata', () => {
        const rank = (n: number): SpellPageLine => ({ kind: 'rank', rank: n });
        const lines: SpellPageLine[] = [
            { kind: 'entry', entryKind: 'class', tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained', attack: 5, dc: 15 },
            rank(1), ...Array.from({ length: 5 }, (_, i) => spell(i)),
            rank(2), ...Array.from({ length: 5 }, (_, i) => spell(10 + i)),
            rank(3), ...Array.from({ length: 5 }, (_, i) => spell(20 + i)),
            rank(4), ...Array.from({ length: 5 }, (_, i) => spell(30 + i)),
        ];
        const { columns, hidden } = flowSpellColumns(lines);
        expect(hidden).toBe(0);
        expect([...columns[0], ...columns[1]]).toEqual(lines);
        expect(columns[0].length).toBeGreaterThan(0);
        expect(columns[1][0].kind).toBe('rank'); // la seconda colonna comincia da un rango
        const [h0, h1] = [colHeight(columns[0]), colHeight(columns[1])];
        expect(Math.abs(h0 - h1)).toBeLessThanOrEqual((h0 + h1) * 0.25);
        // poche righe restano in una colonna sola
        const few = flowSpellColumns([rank(1), spell(1), spell(2)]);
        expect(few.columns[1]).toEqual([]);
    });

    it('la prima colonna si riempie fino a SPELL_COL_MM, il resto va nella seconda', () => {
        const lines = Array.from({ length: 100 }, (_, i) => spell(i));
        const { columns, hidden } = flowSpellColumns(lines);
        expect(hidden).toBe(0);
        expect(colHeight(columns[0])).toBeLessThanOrEqual(SPELL_COL_MM);
        expect(columns[0].length).toBe(Math.floor(SPELL_COL_MM / 3.5));
        expect(columns[0].length + columns[1].length).toBe(100);
    });

    it('un\'intestazione non resta sola in fondo alla colonna: passa con le sue righe nella seconda', () => {
        const fill = Math.floor((SPELL_COL_MM - 5.4) / 3.5); // dopo `fill` righe resta posto solo per l'intestazione
        const lines: SpellPageLine[] = [...Array.from({ length: fill }, (_, i) => spell(i)), { kind: 'heading', id: 'focus' }, spell(900), spell(901)];
        const { columns } = flowSpellColumns(lines);
        expect(kinds(columns[0]).includes('heading')).toBe(false);
        expect(columns[1][0].kind).toBe('heading');
    });

    it('L4.7 prosegue sulla facciata successiva con il titolo senza ripetere risorse', () => {
        for (const header of [{ kind: 'heading', id: 'rituals' }, { kind: 'rank', rank: 5, boxes: { max: 2, spent: 1 } }] as const) {
            const page = layoutSpellPage([header, ...Array.from({ length: 170 }, (_, i) => spell(i))]);
            expect(page.additionalPages[0].columns[0][0]).toEqual(header.kind === 'rank' ? { kind: 'rank', rank: 5 } : header);
        }
    });

    it('prosegue per più facciate senza perdere righe né lasciare titoli a fondo colonna', () => {
        const stats: SpellPageLine = { kind: 'stats', keyAbility: 'cha', proficiency: 'expert', attack: 12, dc: 22 };
        const fill = (n: number) => Array.from({ length: n }, (_, i) => spell(i));
        const lines: SpellPageLine[] = [
            ...fill(75), { kind: 'rank', rank: 10, boxes: { max: 1, spent: 0 } }, ...fill(73),
            { kind: 'heading', id: 'focus', points: { max: 2, spent: 1 } }, stats, ...fill(73),
            { kind: 'heading', id: 'innate' }, stats, { kind: 'item-name', item: 'Fonte' }, ...fill(160),
        ];
        const page = layoutSpellPage(lines);
        expect(page.columns.hidden).toBe(0);
        expect(page.additionalPages).toHaveLength(2);
        const cols = [page.columns, ...page.additionalPages].flatMap(p => p.columns);
        // Only the continuation title can be new. Every original line keeps its position.
        expect(cols.flat().filter(l => lines.includes(l))).toEqual(lines);
        expect(cols.flat().filter(l => !lines.includes(l))).toEqual([{ kind: 'heading', id: 'innate' }]);
        for (const col of cols) {
            expect(colHeight(col)).toBeLessThanOrEqual(SPELL_COL_MM);
            if (col.length) expect(col[col.length - 1].kind).toBe('spell');
        }
    });

    it('layoutSpellPage: le righe vuote da scrivere sono le prime a saltare, mai un incantesimo, e lo dice', () => {
        const blanks = (n: number): SpellPageLine[] => Array.from({ length: n }, () => ({ kind: 'blank' as const }));
        // Se a sforare è solo lo spazio a penna finale, restano le due righe vuote che entravano già.
        const tight = layoutSpellPage([...Array.from({ length: 150 }, (_, i) => spell(i)), ...blanks(6)]);
        expect(tight.blanksDropped).toBe(true);
        expect(tight.columns.hidden).toBe(0);
        expect(spellLines(tight.columns.columns.flat())).toHaveLength(150);
        expect(tight.columns.columns[1].slice(-2)).toEqual(blanks(2));
        expect(tight.additionalPages).toEqual([]);
        // 153 incantesimi non stanno comunque: il 153° passa alla facciata successiva
        const over = layoutSpellPage([...Array.from({ length: 153 }, (_, i) => spell(i)), ...blanks(3)]);
        expect(over.columns.columns.flat().some(l => l.kind === 'blank')).toBe(false);
        expect(over.columns.hidden).toBe(0);
        expect(spellLines(over.columns.columns.flat())).toHaveLength(152);
        expect(over.additionalPages[0].columns.flat()).toEqual([spell(152)]);
        // con posto per tutto le righe vuote restano
        const roomy = layoutSpellPage([spell(1), { kind: 'blank' }]);
        expect(roomy.blanksDropped).toBe(false);
        expect(roomy.columns.columns.flat().filter(l => l.kind === 'blank')).toHaveLength(1);
    });
});
