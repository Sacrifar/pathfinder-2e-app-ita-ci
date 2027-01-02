// @vitest-environment happy-dom
import { afterAll, expect, it, vi } from 'vitest';
import * as stampa from '../../utils/printSheet';
import * as pagine from '../../utils/printPages';
import * as magie from '../../utils/printSpellPage';
import * as dati from '../../utils/printSpells';
import * as compagni from '../../utils/printCompanions';
import { getClassIdByName } from '../../data/classMetadata';
import { initializeSpellcastingForClass } from '../../utils/spellcastingInitializer';
import { getSignatureSpellState } from '../../utils/signatureSpellRules';
import { createEmptyCharacter, type Character } from '../../types/character';
import { _resetCharacterStorageForTests } from '../../utils/characterStorage';
import { loadSummonTexts } from '../../utils/summonTexts';
import { createAnimalCompanion, getActions, getFeatById, getSpells } from '../../data';
import { buildPrintPage1 } from '../../utils/printSheet';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import registro from '../eccezioni.json';
import { perPersonaggio } from '../parte';
import { progresso } from '../progresso';
import { righeMagie } from './paginaMagie';
import { azzeraLessico, campionePer, casiDelPiano, esiti, firmaVista, parte, pianoIntero, repertorioAtteso, verificaScheda, Verifica } from './scheda';

const archivio = Object.entries(localStorage);
afterAll(() => {
    _resetCharacterStorageForTests();
    localStorage.clear();
    for (const [k, valore] of archivio) localStorage.setItem(k, valore);
    vi.resetModules();
});

it('R22 rileva il ripiego su Fast Recovery senza nameIt', () => {
    const talento = getFeatById('fast-recovery')!;
    const traduzione = talento.nameIt;
    try {
        talento.nameIt = undefined;
        azzeraLessico();
        const v = new Verifica('it');
        v.testo('R22', talento.name);
        expect.soft(v.errori.size, 'R22 ripiego inglese').toBe(1);
    } finally { talento.nameIt = traduzione; azzeraLessico(); }
});

it('divide dopo il piano intero e rifiuta indici fuori intervallo', () => {
    expect(() => parte(Array.from({ length: 55 }), '55', '56')).toThrow();
    expect(parte([0, 1, 2, 3, 4], '1', '2')).toEqual([1, 3]);
    expect(() => parte([0], '1', '1')).toThrow();
    expect(() => parte([0], '-1', '2')).toThrow();
});

it('R3 rifiuta riferimenti grezzi per entrambe le scelte Viking su un altro Ladro', () => {
    for (const arma of ['battle-axe', 'longsword']) {
        const pg = createEmptyCharacter();
        pg.feats = [{ level: 1, source: 'ancestry', featId: 'viking-shieldbearer', choices: [arma] }];
        const caso = { id: 'rogue-02', classe: 'rogue' as const, livelli: [{ pg, azioni: [] }], costruzione: 0 };
        const v = new Verifica('it');
        v.testo('stampa 1', 'weapon-base-{item|flags.system.rulesSelections.weapon}');
        const esamina = () => esiti('scheda', caso, [{ livello: 1, v }], performance.now());
        expect(esamina()).toHaveLength(1);
        v.testo('stampa 1', 'weapon-base-{altra}');
        expect(esamina()).toHaveLength(2);
    }
});

it('D1 Viking richiede una voce della classe e del controllo corretti per entrambe le lingue', () => {
    const originali = registro.eccezioni;
    try {
        for (const classe of ['rogue', 'bard'] as const) {
            const pg = recalculateCharacter({
                ...createEmptyCharacter(), classId: getClassIdByName(classe === 'bard' ? 'Bard' : 'Rogue')!,
                feats: [{ level: 1, source: 'ancestry', featId: getFeatById('viking-shieldbearer')!.rawId!, choices: ['longsword'] }],
            });
            const caso = { id: classe + '-02', classe, livelli: [{ pg, azioni: [] }], costruzione: 0 };
            const viste = (['it', 'en'] as const).map(lingua => {
                const v = new Verifica(lingua);
                const categorie = buildPrintPage1(pg, lingua).weaponProficiencies.map(p => p.category);
                expect(categorie).toContain(lingua === 'it' ? "Spada d'Arme" : 'Longsword');
                for (const categoria of categorie) v.testo('stampa 1', categoria);
                return { livello: 1, v };
            });
            const esamina = () => esiti('scheda', caso, viste, performance.now());
            expect(esamina()).toEqual([]);
            for (const { v } of viste) v.testo('stampa 1', 'weapon-base-{item|flags.system.rulesSelections.weapon}');
            expect(esamina()).toHaveLength(2);
            const esempio = { ...originali[0], classe, controllo: 'scheda', voce: 'stampa 1 grezzo weapon-base-{item|flags.system.rulesSelections.weapon}' };
            registro.eccezioni = [esempio];
            expect(esamina()).toEqual([]);
            registro.eccezioni = [{ ...esempio, classe: classe === 'bard' ? 'rogue' : 'bard' }];
            expect.soft(esamina(), classe).toHaveLength(2);
            registro.eccezioni = [{ ...esempio, controllo: 'comandi' }];
            expect.soft(esamina(), classe).toHaveLength(2);
            registro.eccezioni = originali;
        }
    } finally { registro.eccezioni = originali; }
});

it('R3 il piano conserva entrambe le alternative di Viking Shieldbearer', () => {
    const tutti = pianoIntero();
    const armi = tutti.flatMap(({ p }) => p.scelte.filter(s => s.fonte === 'Viking Shieldbearer').map(s => s.valore));
    expect(new Set(armi)).toEqual(new Set(['longsword', 'battle-axe']));
});

it('Deep Lore non conta un potenziamento salvato nel posto riservato del piano', () => {
    const pg = initializeSpellcastingForClass({
        ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 18,
        feats: [{ source: 'class', featId: 'deep-lore', level: 18 }],
    });
    const base = getSpells().find(s => s.name === 'Soothe')!.id;
    const normali = getSpells().filter(s => s.rank === 2 && s.traditions.includes('occult') && !s.isRitual).slice(0, 3);
    pg.spellcasting!.knownSpells = [base, ...normali.map(s => s.id)];
    pg.spellcasting!.heightenedSpells = [{ spellId: base, heightenedLevel: 2 }];
    const secondo = () => repertorioAtteso(pg, 'en').filter(s => s.rango === 2).map(s => s.id);
    expect(secondo()).toEqual(normali.map(s => s.id));
    pg.spellcasting!.knownSpells.pop();
    expect(secondo()).toContain(base);
});

it('Ultimate Polymath firma anche la magia della musa aggiunta al repertorio', () => {
    const pg = initializeSpellcastingForClass({
        ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, classSpecializationId: 'muse_polymath', level: 20,
        feats: [{ source: 'class', featId: 'ultimate-polymath', level: 20 }],
    });
    const sc = pg.spellcasting!;
    const bardo = { ...pg, spellcasting: { ...sc, knownSpells: [] } };
    expect(getSignatureSpellState(bardo).all).toBe(true);
    const righe = righeMagie(magie.buildPrintPage4(bardo, 'en'));
    const magia = righe.find(r => r.kind === 'spell' && r.name === 'Phantasmal Minion');
    expect(magia?.kind === 'spell' && magia.signature).toBe(true);
    expect(getSignatureSpellState({ ...bardo, level: 19 }).all).toBe(false);
});

it('legge tutte le facciate degli incantesimi e la forma compatta del repertorio distintivo', async () => {
    await loadSummonTexts();
    const bardo = (level: number) => {
        const pg = initializeSpellcastingForClass({
            ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, classSpecializationId: 'muse_polymath', level,
            feats: [{ source: 'class', featId: 'ultimate-polymath', level: 20 }],
        });
        const occulti = (rango: number) => getSpells().filter(s => s.rank === rango && s.traditions.includes('occult') && !s.isRitual && s.name !== 'Phantasmal Minion');
        return recalculateCharacter({ ...pg, spellcasting: { ...pg.spellcasting!, knownSpells: [1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap(r => occulti(r).slice(0, 3).map(s => s.id)) } });
    };
    const errori = (pg: Character) => {
        const v = new Verifica('it');
        verificaScheda(v, pg, []);
        return v.errori;
    };
    // `altera` riceve le righe della prima facciata e rende la stampa da leggere
    function prova(pg: Character, altera: (righe: magie.SpellPageLine[], p: magie.PrintPage4) => magie.PrintPage4) {
        const prima = errori(pg);
        const p = magie.buildPrintPage4(pg, 'it')!;
        try {
            vi.spyOn(magie, 'buildPrintPage4').mockReturnValue(altera(righeMagie(p), p));
            return [...errori(pg)].filter(e => !prima.has(e));
        } finally { vi.restoreAllMocks(); }
    }
    const una = (righe: magie.SpellPageLine[]) => ({ columns: [righe, []], hidden: 0 }) as magie.SpellColumns;
    const pg = bardo(20);
    const righe = righeMagie(magie.buildPrintPage4(pg, 'it'));
    expect(righe.filter(r => r.kind === 'all-signature')).toHaveLength(1);
    expect([...errori(pg)].filter(e => /stampa incantesimi|tutto distintivo/.test(e))).toEqual([]);

    // Le stesse righe su due facciate: nessuna differenza. Senza la seconda mancano.
    const meta = Math.floor(righe.length / 2);
    expect.soft(prova(pg, (r, p) => ({ ...p, columns: una(r.slice(0, meta)), additionalPages: [una(r.slice(meta))] }))).toEqual([]);
    expect.soft(prova(pg, (r, p) => ({ ...p, columns: una(r.slice(0, meta)), additionalPages: [] })).length).toBeGreaterThan(5);
    // Un solo incantesimo perso, uno stampato due volte, la nota che manca e una stella che manca
    const ultimo = righe.findLastIndex(r => r.kind === 'spell' && r.signature);
    expect.soft(prova(pg, (r, p) => ({ ...p, columns: una(r.toSpliced(ultimo, 1)), additionalPages: [] }))).toHaveLength(1);
    expect.soft(prova(pg, (r, p) => ({ ...p, columns: una(r.toSpliced(ultimo, 0, r[ultimo])), additionalPages: [] }))).toHaveLength(1);
    expect.soft(prova(pg, (r, p) => ({ ...p, columns: una(r.filter(x => x.kind !== 'all-signature')), additionalPages: [] })).length).toBeGreaterThan(5);
    expect.soft(prova(pg, (r, p) => ({ ...p, columns: una(r.with(ultimo, { ...r[ultimo], signature: false } as magie.SpellPageLine)), additionalPages: [] }))).toHaveLength(2);
    // Al 19° Supremo Eclettismo non c'è ancora: la nota sarebbe falsa
    expect(prova(bardo(19), (r, p) => ({ ...p, columns: una([r[0], { kind: 'all-signature' }, ...r.slice(1)]), additionalPages: [] })))
        .toEqual(['nota tutto distintivo: true ≠ false']);
});

it('D1 la voce di stampa della musa da sola non giustifica il difetto nei pannelli', () => {
    const pg = initializeSpellcastingForClass({
        ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, classSpecializationId: 'muse_polymath', level: 20,
        feats: [{ source: 'class', featId: 'ultimate-polymath', level: 20 }],
    });
    pg.spellcasting!.knownSpells = [];
    const caso = { id: 'bard-06', classe: 'bard' as const, livelli: [{ pg, azioni: [] }], costruzione: 0 };
    const v = new Verifica('en');
    firmaVista(v, pg, 'Phantasmal Minion', 1, false);
    expect(v.errori.size).toBe(1);
    const esamina = () => esiti('pannelli', caso, [{ livello: 1, v }], performance.now());
    const originali = registro.eccezioni;
    try {
        expect(esamina()).toHaveLength(1);
        const esempio = { ...originali[0], classe: 'bard', controllo: 'comandi', voce: 'Ultimate Polymath | firma mancante sulla magia della musa aggiunta al repertorio' };
        registro.eccezioni = [esempio];
        expect(esamina()).toEqual([]);
        registro.eccezioni = [{ ...esempio, controllo: 'scheda' }];
        expect(esamina()).toHaveLength(1);
    } finally { registro.eccezioni = originali; }
});

it('le azioni di Stamina stampano una sola voce dal catalogo', () => {
    for (const slug of ['steel-your-resolve', 'encouraging-words']) {
        const talento = getFeatById(slug)!;
        const azione = getActions().find(a => a.name === talento.name)!;
        expect(azione.id).not.toBe(talento.rawId);
        for (const featId of [slug, talento.rawId!]) {
            const pg = createEmptyCharacter();
            pg.level = 3;
            pg.feats = [{ level: 3, source: 'general', featId }];
            for (const lingua of ['it', 'en'] as const) {
                const righe = pagine.buildPrintPage3(pg, lingua).actions.filter(a => a.id === azione.id || a.id === 'feat-' + slug);
                expect(righe.map(a => a.id)).toEqual([azione.id]);
                expect(righe.map(r => r.name)).toEqual(lingua === 'it'
                    ? [azione.nameIt] : [azione.name]);
                if (lingua === 'it' && slug === 'steel-your-resolve')
                    expect(righe[0].descriptionPlain).not.toMatch(/\. Steel Your Resolve$/);
            }
        }
    }
});

it('la Dedizione dell’Alchimista stampa il nome delle bombe in entrambe le lingue', () => {
    for (const featId of ['alchemist-dedication', getFeatById('alchemist-dedication')!.rawId!]) {
        const pg = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 2,
            feats: [{ level: 2, source: 'class', featId }],
        });
        for (const lingua of ['it', 'en'] as const) {
            const categorie = buildPrintPage1(pg, lingua).weaponProficiencies.map(p => p.category);
            const nome = lingua === 'it' ? 'Bomba Alchemica' : 'Alchemical Bomb';
            expect(categorie).toContain(nome);
            expect(categorie).not.toContain('weapon-base-alchemical-bomb');
            expect(buildPrintPage1(recalculateCharacter({ ...pg, level: 1 }), lingua).weaponProficiencies
                .map(p => p.category)).not.toContain(nome);
        }
    }
});

// Le due coppie per nome, non dalla parte: ognuna è una prova, e se ne manca una prove.json dà rosso
it.each([['rogue-01', 'bard-02'], ['rogue-02', 'bard-01']])('R14–21 rifiuta singole omissioni e scambi nelle cinque pagine di %s e %s', async (...coppia) => {
    await loadSummonTexts();
    const casi = casiDelPiano(...coppia);
    expect(casi.map(c => c.id)).toEqual(coppia);
    const [ladro, bardo] = casi.map(c => c.livelli[5]);
    function prova(n: string, caso: typeof ladro, altera: () => void) {
        const leggi = () => {
            const v = new Verifica('it');
            verificaScheda(v, caso.pg, caso.azioni);
            return v.errori;
        };
        const prima = leggi();
        try {
            altera();
            expect.soft([...leggi()].filter(e => !prima.has(e)), n).not.toEqual([]);
        } finally { vi.restoreAllMocks(); }
    }
    const uno = () => stampa.buildPrintPage1(ladro.pg, 'it');
    prova('R18 Volontà', ladro, () => {
        const p = uno();
        vi.spyOn(stampa, 'buildPrintPage1').mockReturnValue({ ...p, saves: p.saves.filter(s => s.key !== 'will') });
    });
    const lore = { ...ladro, pg: { ...ladro.pg, skills: [...ladro.pg.skills, { name: 'Undead Lore', ability: 'int' as const, proficiency: 'trained' as const }] } };
    prova('R19 Sapienza', lore, () => {
        const p = stampa.buildPrintPage1(lore.pg, 'it');
        expect(p.skills.some(s => s.isLore)).toBe(true);
        vi.spyOn(stampa, 'buildPrintPage1').mockReturnValue({ ...p, skills: p.skills.filter(s => !s.isLore) });
    });
    for (const scambio of [false, true]) prova(scambio ? 'R20 posti' : 'R20 aumento', ladro, () => {
        const p = pagine.buildPrintPage2(ladro.pg, 'it');
        const livello = p.levels.find(l => l.slots.some(s => s.type === 'class' && s.name) && l.slots.some(s => s.type === 'skill' && s.name))!;
        if (scambio) {
            const a = livello.slots.find(s => s.type === 'class')!;
            const b = livello.slots.find(s => s.type === 'skill')!;
            [a.name, b.name] = [b.name, a.name];
        } else delete p.levels.find(l => l.skillIncrease)!.skillIncrease;
        vi.spyOn(pagine, 'buildPrintPage2').mockReturnValue(p);
    });
    prova('R21 azione rinominata', ladro, () => {
        const p = pagine.buildPrintPage3(ladro.pg, 'it');
        p.actions[0].name = 'Nome errato';
        vi.spyOn(pagine, 'buildPrintPage3').mockReturnValue(p);
    });
    prova('R15 focus perso dal produttore', bardo, () => {
        const d = dati.getSpellPrintDataOrNull(bardo.pg)!;
        expect(d.focus.groups.length).toBeGreaterThan(0);
        vi.spyOn(dati, 'getSpellPrintDataOrNull').mockReturnValue({ ...d, focus: { ...d.focus, groups: [] } });
    });
    prova('R16 rango errato', bardo, () => {
        const p = magie.buildPrintPage4(bardo.pg, 'it')!;
        const r = righeMagie(p).find(x => x.kind === 'rank' && x.rank === 1);
        if (r?.kind === 'rank') r.rank = 8;
        vi.spyOn(magie, 'buildPrintPage4').mockReturnValue(p);
    });
    prova('R14 firma indebita', bardo, () => {
        const p = magie.buildPrintPage4(bardo.pg, 'it')!;
        const r = righeMagie(p).find(x => x.kind === 'spell' && !x.signature);
        if (r?.kind === 'spell') r.signature = true;
        vi.spyOn(magie, 'buildPrintPage4').mockReturnValue(p);
    });
    const conPet = { ...bardo, pg: { ...bardo.pg, pets: [createAnimalCompanion('Lupo', 'wolf', 6)] } };
    prova('R17 pagina 5 assente', conPet, () => {
        vi.spyOn(compagni, 'buildPrintPage5').mockReturnValue(null);
    });
}, 600_000);

it('riconosce segnaposto, slug, inglese e nomi discordanti o ambigui', () => {
    const v = new Verifica('it');
    for (const testo of ['{count}', '@UUID', 'a-new-feat', 'Scelto double-slice', 'You gain a bonus', 'Sneak Attack', 'builder.chiaveMancante']) {
        const prima = v.errori.size;
        v.testo('prova', testo);
        expect(v.errori.size, testo).toBeGreaterThan(prima);
    }
    const prima = v.errori.size;
    // Parole italiane che si scrivono come in inglese: dentro una frase non sono un rilievo
    for (const testo of ['una mente piena di opzioni alternative.', 'nemmeno dalle creature designate.']) v.testo('prova', testo);
    expect(v.errori.size).toBe(prima);
    v.nome('talento', 'a', 'Uno');
    v.nome('talento', 'b', 'Uno');
    v.nome('talento', 'a', 'Due');
    expect(v.errori.size).toBe(prima + 2);
    v.uguale('CA', 22, 23);
    expect(v.errori.size).toBe(prima + 3);
});

it('verifica la scelta di Viking Shieldbearer e il nome nelle competenze stampate oltre a nomi e numeri di ogni livello', async () => {
    await loadSummonTexts();
    const risultati: string[][] = [];
    const casi = campionePer('scheda');
    const finito = progresso('scheda', casi.length);
    const interrotti = await perPersonaggio(casi, x => x.id, (caso) => {
        if ('errore' in caso) throw caso.errore;
        const inizio = performance.now();
        const voci = [];
        for (const { pg, azioni } of caso.livelli) {
            for (const lingua of ['it', 'en'] as const) {
                const v = new Verifica(lingua);
                verificaScheda(v, pg, azioni);
                {
                    const voce = pg.feats.find(f => getFeatById(f.featId)?.id === 'viking-shieldbearer');
                    expect(!!voce).toBe(azioni.some(a => (a.a === 'talento' || a.a === 'concessione') && a.nome === 'Viking Shieldbearer'));
                    if (voce) expect(['longsword', 'battle-axe']).toContain(voce.choices?.[0]);
                    const categorie = buildPrintPage1(pg, lingua).weaponProficiencies.map(p => p.category);
                    expect(categorie).not.toContain('weapon-base-{item|flags.system.rulesSelections.weapon}');
                    if (voce) expect(categorie).toContain(voce.choices?.[0] === 'longsword'
                        ? (lingua === 'it' ? "Spada d'Arme" : 'Longsword')
                        : (lingua === 'it' ? 'Ascia da Battaglia' : 'Battle Axe'));
                }
                voci.push({ livello: pg.level, v });
            }
        }
        expect(voci).toHaveLength(40);
        const scarti = esiti('scheda', caso, voci, inizio);
        risultati.push(scarti);
        finito(caso.id, scarti.length);
    });
    expect.soft(interrotti).toEqual([]);
    expect(risultati.flat()).toEqual([]);
});
