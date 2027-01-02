// @vitest-environment happy-dom
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { createAnimalCompanion } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import * as apertura from '../../utils/prepareStoredCharacter';
import { createEmptyCharacter } from '../../types/character';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import { progresso } from '../progresso';
import { copione, type Azione } from '../banco/azioni';
import { comandiBrowser } from '../banco/copioneBrowser';
import { gestiBrowser } from '../banco/gestiBrowser';
import { Sessione } from '../banco/sessione';
import { parte, pianoIntero } from './scheda';
import { schemaSalvataggio, certifica, preparaParte, verificaApertura } from './salvataggio';

const scriviParte = preparaParte();
const risultati: Awaited<ReturnType<typeof certifica>>[] = [];

function pulisci() {
    _resetCharacterStorageForTests();
    localStorage.removeItem(CHARACTERS_STORAGE_KEY);
}
beforeEach(pulisci);
afterEach(pulisci);

function chiudi() {
    pulisci();
    vi.resetModules();
}
afterAll(suite => {
    chiudi();
    if (risultati.length && suite.tasks.every(t => t.result?.state === 'pass')) {
        scriviParte?.(tutti.map(x => x.p.id), risultati);
    }
});

it('rifiuta solo classSource su un compagno completo', () => {
    const pg = JSON.parse(JSON.stringify(createEmptyCharacter()));
    pg.pets.push(createAnimalCompanion('Lupo', 'wolf', 6));
    expect(schemaSalvataggio(pg)).toEqual([]);
    pg.pets[0].data.classSource = 'ranger';
    expect(schemaSalvataggio(pg)).toEqual(['pets.0.data.classSource']);
});

it('rifiuta dati della vista, anche annidati, prima della migrazione', () => {
    const pg = JSON.parse(JSON.stringify(createEmptyCharacter()));
    expect(schemaSalvataggio(pg)).toEqual([]);
    pg.equipment.push({ id: 'a', name: 'Arma', bulk: 1, ruleExtraDamage: [], customization: { virtualRunes: [], strikeDamage: 9 } });
    pg.feats.push({ featId: 'test', level: 1, source: 'class', rules: [] });
    pg.skills.push({ name: 'Arcana', proficiency: 'trained', ability: 'int', modifier: 3 });
    pg.sheetStats = {};
    expect(schemaSalvataggio(pg)).toEqual(expect.arrayContaining([
        'equipment.0.ruleExtraDamage', 'equipment.0.customization.virtualRunes', 'equipment.0.customization.strikeDamage',
        'feats.0.rules', 'skills.0.modifier', 'sheetStats',
    ]));
});

it('rifiuta campi mancanti e tipi sbagliati anche se la migrazione li riparerebbe', () => {
    const pg = JSON.parse(JSON.stringify(createEmptyCharacter()));
    delete pg.abilityScores.str;
    pg.feats = {};
    pg.level = '20';
    pg.perception = 'massimo';
    expect(schemaSalvataggio(pg).sort()).toEqual(['abilityScores.str', 'feats', 'level', 'perception']);
    // slotType «bonus» solo insieme a source «bonus» (B723); ogni altro valore fuori dal tipo resta un errore
    const conTalento = (source: string, slotType: string) => schemaSalvataggio(
        { ...JSON.parse(JSON.stringify(createEmptyCharacter())), feats: [{ featId: 'test', level: 1, source, slotType }] });
    expect(conTalento('bonus', 'bonus')).toEqual([]);
    expect(conTalento('class', 'bonus')).toEqual(['feats.0.slotType']);
    expect(conTalento('bonus', 'background')).toEqual(['feats.0.slotType']);
});

it('controlla accessi indicizzati, Partial, import, template e tipi sconosciuti', () => {
    const pg = JSON.parse(JSON.stringify(createEmptyCharacter()));
    pg.abilityBaseScores = { dex: 12 };
    pg.inventorConstruct = { size: 'small' };
    pg.inventorWeaponChoices = { deadlyStrike: 'deadly-d8' };
    pg.buffs = [{ id: 'a', name: 'A', bonus: 1, type: 'status', selector: 'skill-arcana' }];
    pg.dailyFeatUses = { studiousCapacity: { used: true } };
    pg.secondarySpellcasting = {
        tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained',
        knownSpells: [], spellSlots: { 1: { max: 2, used: 0 } },
        innateSpells: [{ spellId: 'test', uses: 1, maxUses: 1, source: 'Test', sourceType: 'item', period: 'hour' }],
    };
    expect(schemaSalvataggio(pg)).toEqual([]);
    pg.secondarySpellcasting.innateSpells[0].period = 'daily';
    pg.secondarySpellcasting.spellSlots.errore = { max: 3, used: 1 };
    expect(schemaSalvataggio(pg).sort()).toEqual(['secondarySpellcasting.innateSpells.0.period', 'secondarySpellcasting.spellSlots.errore']);
    pg.secondarySpellcasting = 42;
    pg.extraAbilityIncreases = { 7: { dex: 'due' } };
    pg.abilityBaseScores = { forza: 1 };
    pg.inventorConstruct = { size: 'tiny' };
    pg.inventorWeaponChoices = { deadlyStrike: 2 };
    pg.dailyFeatUses = { mistero: 5 };
    pg.buffs[0].selector = 42;
    expect(schemaSalvataggio(pg).sort()).toEqual([
        'secondarySpellcasting', 'extraAbilityIncreases.7.dex', 'abilityBaseScores.forza',
        'inventorConstruct.size', 'inventorWeaponChoices.deadlyStrike', 'dailyFeatUses.mistero', 'buffs.0.selector',
    ].sort());
});

it('controlla le chiavi numeriche di indici e Record rispettando le proprietà nominate', () => {
    const pg = JSON.parse(JSON.stringify(createEmptyCharacter()));
    pg.skillIncreases = { 7: 'Arcana' };
    pg.abpSkillChoices = { 3: ['Arcana'] };
    pg.kineticistJunctions = { baseJunctions: [], 5: { choice: 'expand_the_portal' } };
    expect(schemaSalvataggio(pg)).toEqual([]);
    pg.skillIncreases.errore = 'Arcana';
    pg.abpSkillChoices['03'] = [];
    pg.kineticistJunctions.no = { choice: 'fork_the_path' };
    expect(schemaSalvataggio(pg).sort()).toEqual(['abpSkillChoices.03', 'kineticistJunctions.no', 'skillIncreases.errore']);
});

it('verifica la dedizione già concessa e ripete solo le risposte necessarie, in ordine', () => {
    const pg = createEmptyCharacter();
    const talento = { a: 'talento', posto: 'class', livello: 2, nome: 'Avenger Dedication' } as const;
    expect(comandiBrowser(talento, pg, pg, [])).toEqual([
        { a: 'concessione', livello: 2, nome: talento.nome, id: 'avenger-dedication', copia: 0 },
    ]);
    const sostituzioni: Azione = { a: 'sostituzioni', livello: 2, nome: talento.nome, copia: 0, minime: 1, riservate: [] };
    const caselle = [{ id: 'prima', valore: 'Arcana' }, { id: 'seconda', valore: 'Nature' }];
    expect(comandiBrowser(sostituzioni, pg, pg, [])).toEqual([]);
    expect(comandiBrowser(sostituzioni, pg, pg, caselle)).toEqual([
        { a: 'sostituzioni', livello: 2, ...caselle[0] },
        { a: 'sostituzioni', livello: 2, ...caselle[1] },
    ]);
});

const tutti = pianoIntero();

it('certifica rileva la perdita stabile di un aumento alla prima apertura del 7° livello', async () => {
    const { piano, p } = tutti[0];
    const reale = apertura.prepareStoredCharacter;
    const spia = vi.spyOn(apertura, 'prepareStoredCharacter').mockImplementation(pg => {
        if (pg.level === 7) delete pg.skillIncreases[7];
        return reale(pg);
    });
    try {
        await expect(certifica(piano.classe, p).then(r => r.id)).rejects.toThrow(/Prima apertura L7 .*skillIncreases\.7/);
    } finally { spia.mockRestore(); }
});

it('rifiuta PF massimi errati anche se scheda, JSON e prima apertura concordano', () => {
    const pg = apertura.prepareStoredCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')! });
    pg.hitPoints.max += 100;
    const spia = vi.spyOn(apertura, 'prepareStoredCharacter').mockImplementation(c => c);
    try {
        expect(() => verificaApertura(pg, JSON.parse(JSON.stringify(pg)))).toThrow(/Ricalcolo L1 .*hitPoints\.max/);
    } finally { spia.mockRestore(); }
});

it('invalida la parte verde precedente prima di eseguire un nuovo giro', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cert-browser-'));
    try {
        vi.stubEnv('CERT_BROWSER', dir);
        vi.stubEnv('CERT_PARTE', '1');
        vi.stubEnv('CERT_PARTI', '2');
        const leggi = () => JSON.parse(readFileSync(join(dir, 'browser-1-di-2.json'), 'utf8'));
        const pubblica = preparaParte()!;
        pubblica(['a', 'b'], []);
        expect(leggi()).toMatchObject({ esito: 'verde', punta: expect.stringMatching(/^[0-9a-f]{40}$/) });
        preparaParte();
        expect(leggi()).toEqual({ esito: 'rosso', parte: 1, parti: 2 });
    } finally {
        vi.unstubAllEnvs();
        rmSync(dir, { recursive: true, force: true });
    }
});

// «spendi» è del solo contratto K5, «equipaggia» del solo K7: nessun copione del piano le contiene.
const tipi: Record<Exclude<Azione['a'], 'spendi' | 'equipaggia'>, true> = {
    nuovo: true, stirpe: true, background: true, classe: true, retaggio: true, origine: true, 'talento retaggio': true,
    specializzazione: true, 'aumenti iniziali': true, aumenti: true, addestramento: true, abilità: true,
    talento: true, concessione: true, sostituzioni: true, scelta: true, intelligenza: true, lingue: true,
    repertorio: true, livello: true, salva: true, firma: true, incantesimo: true,
    divinità: true, santità: true, preparati: true, privilegio: true, 'scelta classe': true, 'abilità extra': true,
};

it('copre tutte le azioni dei due piani compresa la scelta del singolo incantesimo', () => {
    const coperti = new Set<string>();
    for (const { piano, p } of tutti) {
        const azioni = copione(piano.classe, p);
        expect(azioni.filter(x => x.a === 'salva').map(x => x.livello), p.id).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
        for (const x of azioni) coperti.add(x.a);
    }
    // Il piano ordina il repertorio in blocco. Conta il singolo gesto solo
    // se è stato realmente prodotto per il primo Bardo.
    const bardo = tutti.find(x => x.classe === 'bard')!;
    const sessione = new Sessione();
    for (const azione of copione(bardo.piano.classe, bardo.p)) {
        const prima = azione.a === 'nuovo' ? undefined : sessione.personaggio;
        const pg = sessione.esegui(azione);
        if (azione.a !== 'repertorio') continue;
        const gesti = comandiBrowser(azione, prima, pg, []);
        for (const g of gesti) if (g.a === 'incantesimo' && g.nome && g.id) coperti.add(g.a);
        break;
    }
    expect([...coperti].sort()).toEqual(Object.keys(tipi).sort());
});

it('certifica i salvataggi del piano dal 1° al 20° e scrive i copioni della parte', async () => {
    const scelti = parte(tutti);
    const segnala = progresso('salvataggio', scelti.length);
    const errori: string[] = [];
    for (const { p, piano } of scelti) {
        pulisci();
        try {
            const risultato = await certifica(piano.classe, p);
            risultati.push(risultato);
            segnala(p.id, 0, [...new Set(risultato.comandi.map(c => c.a))]);
        } catch (e) {
            segnala(p.id, 1);
            errori.push(p.id + ' ' + String(e));
        }
    }
    expect(errori).toEqual([]);
    if (scelti.length === tutti.length) {
        const gesti = new Set<string>(risultati.flatMap(r => r.comandi.map(c => c.a)));
        expect(gestiBrowser.filter(a => !gesti.has(a))).toEqual([]);
    }
});

it('registra gli ascoltatori nella finestra successiva nello stesso worker', async () => {
    const precedente = await import('../../utils/characterStorage');
    precedente.loadCharacters();
    chiudi();
    const finestra = new Window();
    vi.stubGlobal('window', finestra);
    vi.stubGlobal('document', finestra.document);
    try {
        const storage = await import('../../utils/characterStorage');
        const ascolta = vi.spyOn(window, 'addEventListener');
        storage.loadCharacters();
        expect(ascolta.mock.calls.map(([nome]) => nome)).toEqual(expect.arrayContaining(['pagehide', 'beforeunload', 'storage']));
    } finally {
        vi.unstubAllGlobals();
        await finestra.happyDOM.close();
    }
});
