// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import * as archivio from '../../utils/characterStorage';
import { upsertCharacter, flushCharacterStorage, _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import { ABILITA, caricaAtteso, caricaEccezioni } from '../atteso.schema';
import { pianiDelBanco } from '../banco/classi';
import { Sessione } from '../banco/sessione';
import { copione } from '../banco/azioni';
import { pianoCompleto } from '../banco/vari';
import { perPersonaggio } from '../parte';
import { progresso } from '../progresso';
import { leggiArchivio, proprieta } from './proprieta';
import { getFeatById } from '../../data';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { applySkillTraining, buildSkillTraining, getSkillTrainingOffer } from '../../utils/skillActions';
import { checkSlotFeatPrerequisites } from '../../utils/featOffers';
import { createEmptyCharacter } from '../../types/character';
import { getHeritages, getSpells } from '../../data';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import { altreAbilita, caratteristicheEidolon, sceltaDiChiave, elencoChiuso, talentiDellaMusa, prerequisitiAttesi, verificaAvviso, verificaRiempimento, verificaInnati, nuoviIncantesimi,
    completaExtra, debolezza, righe, righeAggiuntive, occupante, figlie, costruisci, verificaPiano, stessaLista, valoriAperti, firmeRegolari, enLabels, type Costruito } from './scelte';
import { scheda, talento } from '../contratti/scenari';
import * as pianoTalenti from '../../utils/featPlanChoices';
import { commitCharacterUpdate, prepareCharacterUpdate } from '../../utils/characterUpdate';
import type { Character, CharacterFeat } from '../../types/character';

let dom: EnvironmentReturn;
beforeAll(async () => { dom = await builtinEnvironments['happy-dom'].setup(globalThis, {}); });
afterEach(() => {
    vi.restoreAllMocks();
    _resetCharacterStorageForTests();
    localStorage.removeItem(CHARACTERS_STORAGE_KEY);
});

afterAll(async () => {
    await dom.teardown(globalThis);
    vi.resetModules();
});

it('confronta anche le opzioni non prese e la loro molteplicità', () => {
    expect(stessaLista(['b', 'a'], ['a', 'b'])).toBe(true);
    expect(stessaLista(['a', 'a'], ['a', 'b'])).toBe(false);
    expect(stessaLista(['a'], ['a', 'b'])).toBe(false);
});

const parti = Number(process.env.CERT_PARTI ?? 1);
const parte = Number(process.env.CERT_PARTE ?? 0);
const piani = pianiDelBanco().map(({ classe, inv, piano }) => {
    return { classe, inv, piano, uniche: aperteUniche(piano.personaggi, inv.classe) };
});
const tutti = piani.flatMap(d => d.piano.personaggi.map(pg => ({ ...d, pg })));
const atteso = caricaAtteso();
type Controllo = 'scelte' | 'proprieta';
const registro = caricaEccezioni().filter(e => e.controllo === 'scelte' || e.controllo === 'proprieta');

// Quattro voci storiche conservano per contratto il testo del caso positivo.
// La chiave applicativa è comune a tutte le occorrenze, anche tra le due classi.
const storiche = new Map([
    ['l8-rogue-15-magus', 'sostituzione-racket'],
    ['l8-rogue-29-wizard-dedication', 'ripresa-sostituzione'],
    ['l8-bard-08-song-of-marching', 'ordine-focus'],
    ['l8-bard-08-symphony-of-the-unfettered-heart', 'ordine-focus'],
]);
const chiave = (e: typeof registro[number]) => storiche.get(e.id) ?? e.voce;

function cause(controllo: Controllo, errore: string): string[] {
    if (controllo === 'scelte') {
        if (/^L\d+ nimble-strike blocco assente Nimble Roll$/i.test(errore)) return ['nimble-strike'];
        if (errore === 'dedizione assente necromancer-dedication') return ['necromancer'];
        if (errore === 'L1 privilegio sostituito ancora visibile surprise-attack') return ['privilegio-avenger'];
        if (errore === 'Armor Proficiency elenco chiuso scelta0 attese medium offerte heavy,medium') return ['armatura'];
        if (errore === "Fane's Fourberie elenco chiuso 0/1 menu assente") return ['fourberie'];
        if (/^sostituzione racket feat-\d+-(conditionalSkill|grantPick)_\d+ .+ Dedication — Skill/.test(errore)) return ['sostituzione-racket'];
        if (/^Multifarious Muse talenti senza requisito \S+ (hymn-of-healing,)?well-versed$/.test(errore)) return ['filtro-musa'];
        return [errore];
    }
    if (errore === 'salti spellcasting.archetypeBaseline.proficiency') return ['base-archetipo'];
    if (/^ripresa (\S+-dedication\/1\/archetype\/bonus\/eldritch-trickster) Error: \1(?:#\S+)?-(?:conditionalSkill|grantPick)_\d+ non offerta \w+$/.test(errore)) return ['ripresa-sostituzione'];
    if (/^copie (shield-block\/\d+\/ancestry\/bonus\/viking-shieldbearer|untrained-improvisation\/\d+\/ancestry\/bonus\/clever-improviser) fonte assente al suo livello,fonte persa dopo rimozione(,manuale prima senza\.(scheda\.skills\.\w+|pagina\.skills\.\d+\.(total|item)))*$/.test(errore)) return ['concessione-futura'];
    if (errore === 'copie avenger-dedication/2/class/class/racket:avenger:dedication fonte assente al suo livello') return ['dedizione-futura'];
    const ripresa = /^ripresa (\S+) (.+)$/.exec(errore);
    if (!ripresa) return [errore];
    // Ogni percorso è indipendente. Anche un solo campo nuovo, una rotazione
    // inattesa o un derivato diverso rendono rossa la stessa operazione.
    const [, posto, campi] = ripresa;
    return campi.split(',').map(k => {
        if (/^spellcasting\.(focusSpells|archetypeFocusSpells|devotionFocusSpells)\.\d+$/.test(k)) return 'ordine-focus';
        if (posto.endsWith('/eldritch-trickster')) {
            if (/^spellcasting\.archetypeBaseline\.(proficiency|tradition)$/.test(k)) return 'base-archetipo';
            if (/^spellcastingFromFeats\.\d+$/.test(k)) return 'ordine-fonti';
        }
        if (/^spellcasting\.innateSpells\.\d+\.\w+$/.test(k) || k === 'tradizione del primo innato') return 'ordine-innati';
        if (/^buffs\.\d+\.\w+$/.test(k)) return 'ordine-bonus';
        if (k === 'formule note non riconfermabili') return 'ripresa-formule';
        return errore;
    });
}

function verifica(controllo: Controllo, id: string, errori: string[], raccolta: Set<string>, elenco = registro) {
    const rilevate = [...new Set(errori.flatMap(errore => cause(controllo, errore)))];
    const voci = elenco.filter(e => e.controllo === controllo);
    const nuove = rilevate.filter(c => !voci.some(e => chiave(e) === c));
    const osservate = errori.map(x => id + ' ' + x.replace(/^sostituzione racket /, 'in sospeso '));
    const mancanti = voci.filter(e => storiche.has(e.id) && e.voce.startsWith(id + ' ') && !osservate.includes(e.voce));
    rilevate.forEach(k => raccolta.add(k));
    return { nuove, mancanti: mancanti.map(e => e.voce), scarti: nuove.length + mancanti.length };
}

function verificaRegistro(controllo: Controllo, id: string, errori: string[], raccolta: Set<string>) {
    const esito = verifica(controllo, id, errori, raccolta);
    expect.soft(esito.nuove, id + ' ' + errori.join('; ')).toEqual([]);
    expect.soft(esito.mancanti, id + ' voci storiche assenti').toEqual([]);
    return esito;
}

function superate(controllo: Controllo, rilevate: string[], elenco = registro) {
    return elenco.filter(e => e.controllo === controllo && !rilevate.includes(chiave(e))).map(e => e.id);
}

it('copre gli elenchi aperti e chiusi sul piano intero e verifica le cause del registro', () => {
    expect(Number.isInteger(parti) && Number.isInteger(parte) && parte >= 0 && parte < parti).toBe(true);
    expect(piani.flatMap(({ piano }) => verificaPiano(piano))).toEqual([]);
    expect(registro.filter(e => storiche.has(e.id))).toEqual([]);
    const voci = registro.filter(e => !storiche.has(e.id));
    expect(new Set(voci.map(chiave)).size).toBe(voci.length);
});

// Registro sintetico per esercitare le cause chiuse anche senza deroghe nel banco.
const esempi: typeof registro = [
    { id: 'l8-nimble-strike', voce: 'nimble-strike' },
    { id: 'l8-rogue-15-magus', voce: 'rogue-15 in sospeso feat-0-conditionalSkill_0 Magus Dedication — Skill' },
].map(e => ({ ...e, controllo: 'scelte' as const, classe: 'rogue' as const, motivo: 'esempio locale',
    prova: { file: 'src/certificazione/strati/scelte.cert.test.ts', test: 'riconosce una causa su più livelli e segnala campi estranei e cause superate' } }));

it('riconosce una causa su più livelli e segnala campi estranei e cause superate', () => {
    const scarti = [10, 12].map(l => 'L' + l + ' nimble-strike blocco assente Nimble Roll');
    const rilevate = new Set<string>();
    expect(verifica('scelte', 'prova', scarti, rilevate, esempi).scarti).toBe(0);
    expect([...rilevate]).toEqual(['nimble-strike']);
    expect(superate('scelte', [], esempi)).toContain('l8-nimble-strike');
    expect(superate('scelte', ['nimble-strike'], esempi)).not.toContain('l8-nimble-strike');
    const altro = 'ripresa fonte spellcasting.focusSpells.0,derivati.scheda.skills.arcana';
    expect(cause('proprieta', altro)).toEqual(['ordine-focus', altro]);
    expect(cause('scelte', 'L10 altro blocco assente Nimble Roll')).not.toContain('nimble-strike');
});

it('pubblica il cumulativo di cause nuove su più livelli, voci storiche assenti e cause miste', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cert-scelte-'));
    try {
        vi.stubEnv('CERT_PROGRESSO', dir);
        vi.stubEnv('CERT_PARTI', '1');
        const finito = progresso('scelte', 3);
        const rilevate = new Set<string>();
        const livelli = [10, 12].map(l => 'L' + l + ' nimble-strike blocco assente Nimble Roll');
        const senzaNimble = esempi.filter(e => e.id !== 'l8-nimble-strike');
        function prova(id: string, errori: string[], elenco: typeof registro, attesi: number, totale: number) {
            const { scarti } = verifica('scelte', id, errori, rilevate, elenco);
            expect(scarti).toBe(attesi);
            finito(id, scarti);
            expect(JSON.parse(readFileSync(join(dir, 'scelte.json'), 'utf8'))).toMatchObject({ ultimo: id, scarti: totale });
        }
        prova('rogue-01', livelli, senzaNimble, 1, 1);
        prova('rogue-15', [], esempi, 1, 2);
        prova('rogue-02', [...livelli, 'nuova A', 'nuova B'], esempi, 2, 4);
    } finally {
        vi.unstubAllEnvs();
        rmSync(dir, { recursive: true, force: true });
    }
});

function partizione<T>(elenco: T[], parti: number, parte: number) {
    const gruppo = elenco.filter((_, indice) => indice % parti === parte);
    if (!gruppo.length) throw new Error('Parte vuota ' + parte + '/' + parti);
    return gruppo;
}
const gruppo = partizione(tutti, parti, parte);
const costruiti = new Map<string, Costruito>();
function costruzione(d: typeof tutti[number]) {
    const { pg, inv, classe } = d;
    const esistente = costruiti.get(pg.id);

    _resetCharacterStorageForTests();
    localStorage.removeItem(CHARACTERS_STORAGE_KEY);
    const inizio = performance.now();
    const c = esistente ?? costruisci(pg, inv, atteso, classe);
    _resetCharacterStorageForTests();
    localStorage.setItem(CHARACTERS_STORAGE_KEY, JSON.stringify([c.livelli[19]]));
    if (!esistente) console.warn(pg.id, c.caselle, 'caselle', Math.round(performance.now() - inizio), 'ms', JSON.stringify({ errori: c.errori, mancanti: c.mancanti }));
    costruiti.set(pg.id, c);
    return c;
}

// Come valoriAperti, contiamo solo le decisioni lasciate alla sessione, su tutta la classe.
function aperteUniche(personaggi: ReturnType<typeof pianoCompleto>['personaggi'], classe: string) {
    const conteggi = new Map<string, number>();
    for (const pg of personaggi) for (const a of copione(classe, pg)) {
        if (a.a !== 'scelta') continue;
        const s = a.scelta;
        if (s.valore !== null) continue;
        const k = s.fonte + '|' + s.flag;
        conteggi.set(k, (conteggi.get(k) ?? 0) + 1);
    }
    return new Set([...conteggi].filter(([, n]) => n === 1).map(([k]) => k));
}

function risposteDelPiano(passi: Costruito['passi'], uniche: Set<string>) {
    const risposte = valoriAperti(passi);
    for (const { prima, azione, dopo: originaleDopo } of passi) {
        if (azione.a === 'firma' && azione.limite) {
            const originale = localStorage.getItem(CHARACTERS_STORAGE_KEY)!;
            try {
                for (const id of originaleDopo.spellcasting?.signatureSpells ?? []) {
                    if (prima.spellcasting?.signatureSpells?.includes(id)) continue;
                    const base = Sessione.varianteFirma(prima, azione, id);
                    risposte.push(...valoriAperti([{ prima: base, azione, dopo: leggiArchivio(base.id)! }]));
                }
            } finally {
                _resetCharacterStorageForTests();
                localStorage.setItem(CHARACTERS_STORAGE_KEY, originale);
            }
        }
        if (azione.a !== 'scelta' || azione.scelta.valore !== null) continue;
        const { fonte, flag } = azione.scelta;
        // Due tradizioni diverse possono dare la stessa seconda magia, anche
        // con indici diversi. Variare il posto libero a tradizione invariata.
        const trucchetti = flag === 'testo:incantesimo' && fonte.endsWith(' Dedication')
            && (originaleDopo.spellcasting?.knownSpells ?? []).filter(id => !prima.spellcasting?.knownSpells.includes(id)).length > 1;
        if (!trucchetti && !uniche.has(fonte + '|' + flag)) continue;

        // Rigioca solo questa decisione. L'archivio della costruzione serve ancora alle prove di proprietà.
        const originale = localStorage.getItem(CHARACTERS_STORAGE_KEY)!;
        try {
            let base = prima;
            let variante = azione;
            if (flag === 'skill' && prima.manualSkillTraining?.some(Boolean)) {
                const indici = prima.feats.flatMap((f, i) => f.level <= prima.level && getFeatById(f.featId)?.name === fonte ? [i] : []);
                const menu = getFeatPlanChoices(prima, enLabels, indici[azione.copia]).find(b => b.id.endsWith('-skill'));
                if (menu?.options.length === 1) {
                    // Nella sola variante compila il talento prima degli addestramenti manuali.
                    // Escludi l'unica risposta della prima prova anche se ora cambia posizione.
                    const dati = buildSkillTraining(getSkillTrainingOffer(prima), []);
                    base = applySkillTraining(prima, dati.skills, dati.manualSkillTraining, dati.classSkillChoice);
                    variante = { ...azione, riservati: [...azione.riservati, menu.options[0].label.toLowerCase()] };
                }
            }
            Sessione.provaVariante(base, variante);
            const dopo = leggiArchivio(base.id)!;
            risposte.push(...valoriAperti([{ prima: base, azione, dopo }]));
        } finally {
            _resetCharacterStorageForTests();
            localStorage.setItem(CHARACTERS_STORAGE_KEY, originale);
        }
    }
    return risposte;
}

function verificaVarianti(parti: { chiave: string; valore: string }[][]) {
    const valori = new Map<string, Set<string>>();
    for (const { chiave, valore } of parti.flat()) {
        if (!valori.has(chiave)) valori.set(chiave, new Set());
        valori.get(chiave)!.add(valore);
    }
    return [...valori].filter(([,v]) => v.size < 2).map(([k]) => k);
}

it('controlla righe e offerte, verifica ogni concessione e la risposta delle caselle pendenti', { timeout: 3600000 }, async () => {
    const risposte: Risposta[] = [];
    const scelte = new Set<string>();
    const finito = progresso('scelte', gruppo.length);
    const interrotti = await perPersonaggio(gruppo, x => x.pg.id, (d) => {
        const { classe, pg } = d;
        const c = costruzione(d);
        expect(c.livelli).toHaveLength(20);
        let { scarti } = verificaRegistro('scelte', pg.id, c.errori, scelte);
        const finale = c.livelli[19];
        for (const x of pg.concessi) {
            const presente = finale.feats.some(f => f.grantedBy && f.level === x.livello && getFeatById(f.featId)?.name === x.talento);
            expect.soft(presente, pg.id + ' ' + x.talento).toBe(true);
            if (!presente) scarti++;
        }
        for (const b of getFeatPlanChoices(finale, enLabels)) {
            if (c.errori.some(e => e.startsWith('sostituzione racket ' + b.id + ' '))) {
                const valore = b.options[0].value;
                const risolto = b.select(finale, valore);
                expect(getFeatPlanChoices(risolto, enLabels).find(x => x.id === b.id)?.value).toBe(valore);
            }
        }
        for (const { chiave, valore } of risposteDelPiano(c.passi, d.uniche)) {
            risposte.push({ chiave: classe + ' ' + chiave, valore });
        }
        finito(pg.id, scarti);
    });
    expect.soft(interrotti).toEqual([]);
    const frammento = { parte, parti, pg: gruppo.map(d => d.pg.id), risposte, scelte: [...scelte] };
    if (parti === 1) expect.soft(superate('scelte', [...scelte])).toEqual([]);
    if (parti > 1) console.warn('CERT_L8 ' + JSON.stringify(frammento));
    const locali = risposte.filter(({ chiave }) => tutti.every(d => gruppo.includes(d) || !d.pg.scelte.some(s =>
        s.valore === null && chiave.startsWith(d.classe + ' ' + (s.fonte === 'Signature Spells' ? s.fonte + '|' : s.fonte + '|' + s.flag)))));
    expect.soft(verificaVarianti([locali])).toEqual([]);
});

type Risposta = { chiave: string; valore: string };
type Frammento = { parte: number; parti: number; pg: string[]; risposte: Risposta[]; scelte: string[] };

function aggrega(log: string, elenco = registro) {
    const frammenti: Frammento[] = log.split(/\r?\n/).flatMap(r => {
        const m = /CERT_L8 (\{.*\})/.exec(r);
        return m ? [JSON.parse(m[1])] : [];
    });
    const n = frammenti[0]?.parti;
    if (!n || frammenti.length !== n || new Set(frammenti.map(f => f.parte)).size !== n) throw new Error('Parti incomplete');
    for (const f of frammenti) {
        expect(f.parti).toBe(n);
        expect(f.pg).toEqual(partizione(tutti, n, f.parte).map(d => d.pg.id));
        expect(f.risposte.length).toBeGreaterThan(0);
    }
    const proprieta = log.split(/\r?\n/).flatMap(r => {
        const m = /CERT_L8_PROPRIETA (\{.*\})/.exec(r);
        return m ? [JSON.parse(m[1]) as { parte: number; parti: number; pg: string[]; cause: string[] }] : [];
    });
    expect(proprieta).toHaveLength(n);
    for (const f of frammenti) {
        const risultati = proprieta.filter(p => p.parte === f.parte && p.parti === n);
        expect(risultati).toHaveLength(1);
        expect(risultati[0].pg).toEqual(f.pg);
        expect(Array.isArray(f.scelte) && Array.isArray(risultati[0].cause)).toBe(true);
    }
    expect(superate('scelte', frammenti.flatMap(f => f.scelte), elenco)).toEqual([]);
    expect(superate('proprieta', proprieta.flatMap(f => f.cause), elenco)).toEqual([]);
    return verificaVarianti(frammenti.map(f => f.risposte));
}

// L11 raccoglie le righe CERT_L8 delle parti in un solo log e lancia solo questo test.
it('aggrega i valori effettivi di tutte le parti del piano', () => {
    const file = process.env.CERT_L8_RISPOSTE;
    const p = (parte: number, valore: string) => {
        const dati = { parte, parti: 2, pg: partizione(tutti, 2, parte).map(d => d.pg.id) };
        const voci = (c: Controllo) => parte ? [] : esempi.filter(e => e.controllo === c).map(chiave);
        return 'CERT_L8 ' + JSON.stringify({ ...dati, risposte: [{ chiave: 'pet', valore }], scelte: voci('scelte') })
            + '\nCERT_L8_PROPRIETA ' + JSON.stringify({ ...dati, cause: voci('proprieta') });
    };
    expect(() => aggrega(p(0,'a') + '\n' + p(1,'b').split('\n')[0])).toThrow();
    expect(() => aggrega(p(0,'a').replace('"nimble-strike"', '"altra"') + '\n' + p(1,'b'), esempi)).toThrow();
    expect(() => aggrega(p(0,'a'))).toThrow('incomplete');
    expect(() => aggrega(p(0,'a') + '\n' + p(0,'b'))).toThrow('incomplete');
    expect(aggrega(p(0,'a') + '\n' + p(1,'a'), esempi)).toEqual(['pet']);
    expect(aggrega(p(0,'a') + '\n' + p(1,'b'))).toEqual([]);
    if (file) expect(aggrega(readFileSync(file, 'utf8'))).toEqual([]);
});

it('verifica la rimozione di ogni voce, le copie e il ripristino dei derivati', { timeout: 7200000 }, async () => {
    const rilevate = new Set<string>();
    const finito = progresso('proprieta', gruppo.length);
    const interrotti = await perPersonaggio(gruppo, x => x.pg.id, async (d) => {
        const c = costruzione(d);
        const p = await proprieta(c);
        console.warn(d.pg.id, JSON.stringify(p));
        const talenti = c.livelli[19].feats;
        const copie = talenti.filter(x => x.grantedBy).length;
        expect.soft(p.tolti, d.pg.id).toBe(talenti.length);
        expect.soft(p.nCopie, d.pg.id).toBe(copie);
        const { scarti } = verificaRegistro('proprieta', d.pg.id, p.errori, rilevate);
        finito(d.pg.id, scarti + Number(p.tolti !== talenti.length) + Number(p.nCopie !== copie));
    });
    expect.soft(interrotti).toEqual([]);
    if (parti === 1) expect.soft(superate('proprieta', [...rilevate])).toEqual([]);
    else console.warn('CERT_L8_PROPRIETA ' + JSON.stringify({ parte, parti, pg: gruppo.map(d => d.pg.id), cause: [...rilevate] }));
});

const opzioni = (...nomi: string[]) => nomi.map(label => ({ label, value: label.toLowerCase() }));
const casella = (flag: string, valori: string[]) => ({
    id: 'feat-0-' + flag, parentId: 'feat-0', level: 2, options: opzioni(...valori).map((o,i) => ({ ...o, value: valori[i] })),
} as PlanChoice);

it('la risposta che sposta i talenti nella lista non passa per una persa, quella persa o cambiata resta rossa', () => {
    const con = talento({ tipo: 'ancestry', livello: 13 }, 'multitalented', 'alchemist-dedication').metti(scheda('rogue', 'racket_thief'))!;
    const heritageId = getHeritages().find(h => h.name === 'Skilled Human')!.id;
    const c = prepareCharacterUpdate({ ...con, level: 20, heritageId, feats: [...con.feats, { featId: 'ornate-tattoo', level: 17, source: 'general', slotType: 'general' }] });
    const tatuaggio = (pg: Character) => getFeatPlanChoices(pg, enLabels).find(b => b.id.endsWith('-spell')
        && getFeatById(pg.feats[Number(b.parentId.slice(5))].featId)?.id === 'ornate-tattoo')!;
    const [uno, due] = tatuaggio(c).options;
    const pg = prepareCharacterUpdate(tatuaggio(c).select(c, uno.value));
    const leggi = pianoTalenti.getFeatPlanChoices;
    const posizioni = new Set<number>();
    for (const [caso, guasta, atteso] of [
        ['intatta', x => x, false],
        ['persa', x => ({ ...x, choices: undefined, choiceMap: undefined }), true],
        ['cambiata', x => ({ ...x, choices: undefined, choiceMap: { 'ornate-tattoo_spell_0': due.value } }), true],
    ] as Array<[string, (f: CharacterFeat) => CharacterFeat, boolean]>) {
        const spia = vi.spyOn(pianoTalenti, 'getFeatPlanChoices').mockImplementation((...x) => leggi(...x).map(b => ({ ...b, select: (...y) => {
            const dopo = b.select(...y);
            const i = dopo.feats.findIndex(f => getFeatById(f.featId)?.id === 'ornate-tattoo');
            posizioni.add(i);
            return { ...dopo, feats: dopo.feats.map((f, j) => i === j ? guasta(f) : f) };
        } })));
        const errori = completaExtra(pg, pianoTalenti.getFeatPlanChoices(pg, enLabels), righe(pg), { scelte: [] });
        expect(errori.filter(e => e.includes('risposta non conservata')), caso)
            .toEqual(atteso ? ['ornate-tattoo/17/general/general/#0-spell risposta non conservata'] : []);
        spia.mockRestore();
    }
    // La prova vale se la risposta alla Dedizione ha davvero spostato il tatuaggio
    expect([...posizioni]).not.toContain(pg.feats.findIndex(f => getFeatById(f.featId)?.id === 'ornate-tattoo'));
});

it('completa Ancestral Paragon ricevuto da un menu libero, non quello previsto dal piano né un menu vuoto', () => {
    const ladro = scheda('rogue', 'racket_thief');
    const heritageId = getHeritages().find(h => h.name === 'Skilled Human')!.id;
    const c = prepareCharacterUpdate({ ...ladro, heritageId, feats: [...ladro.feats, { featId: 'advanced-general-training', level: 17, source: 'ancestry', slotType: 'ancestry' }] });
    const leggi = pianoTalenti.getFeatPlanChoices;
    const menu = leggi(c, enLabels).find(b => b.id.endsWith('-advancedGeneralTraining'))!;
    const pg = prepareCharacterUpdate(menu.select(c, menu.options.find(o => o.label === 'Ancestral Paragon')!.value));
    const paragone = (b: PlanChoice) => b.id.endsWith('-ancestralParagon');
    expect(leggi(pg, enLabels).find(paragone)?.options.length).toBeGreaterThan(1);
    const sospese = (scelte: Parameters<typeof completaExtra>[3]['scelte']) =>
        completaExtra(pg, pianoTalenti.getFeatPlanChoices(pg, enLabels), righe(pg), { scelte }).filter(e => /^in sospeso \S+-ancestralParagon /.test(e));
    expect(sospese([])).toEqual([]);
    expect(sospese([{ fonte: 'Ancestral Paragon', flag: 'ancestralParagon', valore: null, variante: 0 }])).toHaveLength(1);
    const spia = vi.spyOn(pianoTalenti, 'getFeatPlanChoices').mockImplementation((...x) => leggi(...x).map(b => paragone(b) ? { ...b, options: [] } : b));
    expect(sospese([])).toHaveLength(1);
    spia.mockRestore();
});

it('chi è già addestrato in tutto l’elenco sceglie fra tutte le altre abilità non addestrate, e solo fra quelle', () => {
    const elenco = ['acrobatics', 'athletics'];
    const base = scheda('rogue', 'racket_thief');
    const addestra = (...nomi: string[]) => ({ ...base, skillIncreases: {}, intBonusSkills: {},
        skills: base.skills.map(s => ({ ...s, proficiency: nomi.includes(s.name) ? 'trained' as const : 'untrained' as const })) });
    const c = addestra('Acrobatics', 'Athletics', 'Religion', 'Arcana');
    const giuste = ABILITA.filter(a => !['acrobatics', 'athletics', 'religion'].includes(a));
    const offerta = (valori: string[], value = 'arcana') => ({ ...casella('grantPick_0', valori), value });
    expect(altreAbilita(c, elenco, offerta(giuste))).toBe(true);
    expect(altreAbilita(c, elenco, offerta(giuste.filter(a => a !== 'nature'))), 'ne manca una').toBe(false);
    expect(altreAbilita(c, elenco, offerta([...giuste, 'religion'])), 'già addestrata').toBe(false);
    expect(altreAbilita(c, elenco, offerta([...giuste, 'athletics'])), 'una dell’elenco').toBe(false);
    expect(altreAbilita(c, elenco, offerta([...giuste, 'nature'])), 'una due volte').toBe(false);
    expect(altreAbilita(c, elenco, offerta(giuste, '')), 'nessuna risposta').toBe(false);
    // Natura addestrata dopo la Dedizione, con un aumento, resta fra le opzioni
    const dopo = addestra('Acrobatics', 'Athletics', 'Religion', 'Arcana', 'Nature');
    expect(altreAbilita(dopo, elenco, offerta(giuste))).toBe(false);
    expect(altreAbilita({ ...dopo, skillIncreases: { 3: 'Nature' } }, elenco, offerta(giuste))).toBe(true);
});

it('02 esclude la musa principale e quelle delle altre copie', () => {
    const muse = ['maestro', 'enigma', 'warrior'];
    expect(elencoChiuso('multifarious-muse', muse, opzioni('Enigma'), ['maestro', 'warrior'])).toBe(true);
    expect(elencoChiuso('multifarious-muse', muse, opzioni('Enigma', 'Maestro'), ['maestro', 'warrior'])).toBe(false);
});

it('03 riconosce ordine, mistero e mente anche con qualificatori diversi', () => {
    for (const [fonte, nome, label] of [['druid-dedication','animal (Athletics)','Animal Order'],
        ['oracle-dedication','ancestors (Society)','Ancestors'], ['psychic-dedication','distant grasp','The Distant Grasp']]) {
        expect.soft(elencoChiuso(fonte, [nome], [{ label, value: 'id' }])).toBe(true);
        expect(elencoChiuso(fonte, [nome], opzioni('Altra'))).toBe(false);
    }
});

it('03 confronta i menu reali delle tre Dedizioni con le opzioni della tabella', () => {
    for (const slug of ['druid-dedication','oracle-dedication','psychic-dedication']) {
        const c = createEmptyCharacter();
        c.level = 2;
        c.feats = [{ featId: slug, source: 'class', slotType: 'class', level: 2 }];
        const menu = getFeatPlanChoices(c, enLabels);
        const elenchi = atteso.talenti.get(slug)!.choices.flatMap(s =>
            s.options && !sceltaDiChiave(atteso, slug, s.options) ? [s.options] : []);
        expect(elenchi.length, slug).toBeGreaterThan(0);
        for (const opzioni of elenchi) {
            const esito = menu.filter(b => elencoChiuso(slug, opzioni, b.options));
            const contesto = menu.map(b => b.id + ' ' + b.options.map(o => o.label).join(',')).join(' / ');
            expect.soft(esito, slug + ' ' + opzioni.length + ' richieste, menu ' + contesto).toHaveLength(1);
        }
    }
});

it('confronta la caratteristica sulla carta dell’eidolon, distinta dal menu dei tipi', () => {
    const pg = createEmptyCharacter();
    pg.level = 2;
    pg.feats = [{ featId: 'summoner-dedication', source: 'class', level: 2, choices: ['angel'] }];
    const menu = caratteristicheEidolon(pg);
    expect(menu.map(o => o.value)).toEqual(['str', 'dex']);
    const scelte = atteso.talenti.get('summoner-dedication')!.choices.filter(s => s.options && /attribute|ability/i.test(s.what));
    expect(scelte).toHaveLength(1);
    expect(elencoChiuso('summoner-dedication', scelte[0].options!, menu)).toBe(true);
});

it('04 Enigma esclude Hymn of Healing anche se è di primo livello', () => {
    expect(talentiDellaMusa(atteso, 'enigma', ['hymn-of-healing','bardic-lore'])).toEqual(['hymn-of-healing']);
});

it('05 richiede Nimble Roll anche per Nimble Strike mai selezionato', () => {
    const c = createEmptyCharacter();
    c.level = 10;
    const voce = atteso.talenti.get('nimble-strike')!;
    expect(prerequisitiAttesi(c, voce, atteso, 'rogue')).toBe(false);
    c.feats.push({ featId: getFeatById('nimble-roll')!.rawId!, level: 8, source: 'class' });
    expect(prerequisitiAttesi(c, voce, atteso, 'rogue')).toBe(true);
});

it('distingue il requisito segnalato da un altro avviso e da un blocco aggirato', () => {
    const pg = createEmptyCharacter();
    pg.level = 20;
    const f = getFeatById('brutal-beating')!;
    const esito = checkSlotFeatPrerequisites(f, pg, pg);
    expect(esito.met).toBe(true);
    expect(esito.warnings).toContain('ruffian racket');
    const prova = (testo: string, warnings: string[], met = true) =>
        verificaAvviso(testo, { met, warnings, reasons: [] }, true);
    expect(prova('ruffian racket', ['ruffian racket'])).toBeUndefined();
    expect(prova('ruffian racket', ['altra voce'])).toBe('avviso assente');
    expect(prova('ruffian racket', [])).toBe('avviso assente');
    expect(verificaAvviso('Nimble Roll', { met: true, reasons: [], warnings: [] }, true, 'nimble-strike')).toBe('avviso assente');
    expect(verificaAvviso('Nimble Roll', { met: true, reasons: [], warnings: ['Nimble Roll'] }, true, 'nimble-strike')).toBeUndefined();
    expect(prova('trained in Arcana', ['trained in Arcana'])).toBe('blocco assente');
    expect(prova('ruffian racket', ['ruffian racket'], false)).toBe('blocco aggirato');
});

it('06 rileva una terza arma per Viking Shieldbearer', () => {
    const prova = (...armi: string[]) => verificaRiempimento(piani[0].inv, 'Viking Shieldbearer', [casella('weapon', armi)]);
    expect(prova('longsword','battle-axe')).toEqual([]);
    expect(prova('longsword','battle-axe','dagger')).toHaveLength(1);
});

it('07 scarta un trucchetto solo divino da Minor Magic arcana senza choiceIndex', () => {
    expect(atteso.talenti.get('minor-magic')?.choices.some(s => s.filter && s.count === 2)).toBe(true);
    const divino = getSpells().find(s => s.rank === 0 && s.rarity === 'common' && s.traditions.join() === 'divine')!;
    const arcani = getSpells().filter(s => s.rank === 0 && s.rarity === 'common' && s.traditions.includes('arcane')).slice(0,2);
    const prima = casella('cantrip1', [arcani[0].id]);
    const seconda = casella('cantrip2', [arcani[1].id]);
    expect(verificaInnati([prima, seconda], 'arcane', 2)).toEqual([]);
    seconda.options.push({ label: divino.name, value: divino.id });
    expect(verificaInnati([prima, seconda], 'arcane', 2)).toHaveLength(1);
});

it('Deep Lore distingue le scelte del piano dal selettore anche allo stesso rango', () => {
    const prima = createEmptyCharacter();
    const dopo = createEmptyCharacter();
    const [ordinario, extra] = getSpells().filter(s => s.rank === 9 && s.traditions.includes('occult') && !s.isRitual);
    dopo.spellcasting = { ...dopo.spellcasting!, knownSpells: [ordinario.id, extra.id] };
    dopo.spellbook = { deepLore: { extraSpells: { 9: extra.id } } };
    expect(nuoviIncantesimi(prima, dopo)).toEqual({ selettore: [ordinario.id], piano: [['9', extra.id]] });
    expect(nuoviIncantesimi(dopo, dopo)).toEqual({ selettore: [], piano: [] });
});

it('una scelta aperta unica richiede un secondo valore anche in archivio', () => {
    const chiave = 'Specialty Crafting|specialtyCrafting';
    const base = scheda('rogue', 'racket_thief');
    const prima = prepareCharacterUpdate({ ...base, feats: [...base.feats, { featId: 'specialty-crafting', level: 1, source: 'skill' }] });
    const menu = getFeatPlanChoices(prima, enLabels).find(b => b.id.endsWith('-specialtyCrafting'))!;
    const [uno, due] = menu.options;
    const scelta = { fonte: 'Specialty Crafting', flag: 'specialtyCrafting', valore: null, variante: 0 };
    const dopo = commitCharacterUpdate(menu.select(prima, uno.value));
    expect(flushCharacterStorage().ok).toBe(true);
    const passi: Costruito['passi'] = [{ prima, dopo, azione: { a: 'scelta', scelta, livello: prima.level, copia: 0, riservati: [] } }];
    const prova = () => risposteDelPiano(passi, new Set([chiave]));
    expect.soft(prova()).toEqual([uno, due].map(o => ({ chiave, valore: o.value })));
    expect(leggiArchivio(prima.id)?.feats).toEqual(dopo.feats);

    // La scheda mostra la seconda opzione, ma l'archivio conserva la prima.
    const persa = vi.spyOn(archivio, 'upsertCharacter').mockImplementationOnce(c => c);
    expect(prova).toThrow('salvataggio diverso dalla scheda');
    expect(persa).toHaveBeenCalledTimes(1);
});

it('12 confronta risposte effettive anche se le varianti sono in parti diverse', () => {
    const r = { chiave: 'bard Pet|petAbility1', valore: 'flier' };
    expect(verificaVarianti([[r],[r]])).toEqual([r.chiave]);
    expect(verificaVarianti([[r],[{ ...r, valore: 'scent' }]])).toEqual([]);
});

it('confronta sulla stessa chiave l’abilità di Quah Bond diretta e quella sostitutiva', () => {
    const chiave = 'Quah Bond|testo:abilita';
    const risposta = (quahSkill: string, sostitutiva?: string) => {
        const prima = createEmptyCharacter();
        const dopo = createEmptyCharacter();
        dopo.feats = [{ featId: 'quah-bond', level: 1, source: 'ancestry',
            choiceMap: { quahSkill, 'quah-bond_grantPick_0_0': sostitutiva ?? '' },
            choices: sostitutiva ? [sostitutiva] : [] }];
        const scelta = { fonte: 'Quah Bond', flag: 'testo:abilita', valore: null, variante: 0 };
        return valoriAperti([{ prima, dopo, azione: { a: 'scelta', scelta, livello: 1, copia: 0, riservati: [] } }])
            .filter(r => r.chiave === chiave);
    };
    const diretta = risposta('medicine');
    expect(diretta).toEqual([{ chiave, valore: 'medicine' }]);
    expect(verificaVarianti([diretta, risposta('athletics', 'Medicine')])).toEqual([chiave]);
    expect(verificaVarianti([diretta, risposta('athletics', 'Nature')])).toEqual([]);
});

it('13 pretende sia la riga di Intelligenza sia la concessione gratuita', () => {
    const c = createEmptyCharacter();
    c.level = 5;
    c.intBonusSkills = { 5: ['Lore'] };
    c.feats = [{ featId: 'shield-block', source: 'bonus', grantedBy: 'viking-shieldbearer', level: 5 }];
    expect(righeAggiuntive(c, [], [])).toHaveLength(2);
    // Il talento dato dal retaggio (Battle-Ready Orc) vuole la sua riga; quello scelto col retaggio (Versatile Human) ha già il suo posto
    const orco = (grantedBy: string) => righeAggiuntive({ ...c, intBonusSkills: {},
        feats: [{ featId: 'intimidating-glare', source: 'heritage', slotType: 'ancestry', grantedBy, level: 5 }] }, [], []);
    expect(orco('heritage-grant:nXQxlmjH24Eb8h2Q')).toEqual(['freeFeat attese 0 presenti ']);
    expect(orco('versatile-heritage')).toEqual([]);
});

it('14 distingue il retaggio dal posto ordinario di stirpe', () => {
    const c = createEmptyCharacter();
    c.feats = [{ featId: 'natural-ambition', level: 1, source: 'heritage', slotType: 'ancestry' },
        { featId: 'general-training', level: 1, source: 'ancestry', slotType: 'ancestry' }];
    expect(occupante(c, 0, 'ancestryFeat', 'General Training')).toBe(false);
    expect(occupante(c, 1, 'ancestryFeat', 'General Training')).toBe(true);
});

it('15 segnala una figlia assente al secondo anche se ricompare al ventesimo', () => {
    const b = casella('muse', ['enigma']);
    expect(figlie(2, [], [b])).toBe(false);
    expect(figlie(20, ['2/' + b.id], [b])).toBe(true);
});

it('16 non confonde debolezze al sanguinamento e ai danni fisici', () => {
    const normalizza = (id: string) => debolezza(id, 'vicious-debilitations');
    expect(normalizza('weakness')).toBe(normalizza('weakness-vicious'));
    expect(normalizza('weakness-heartless')).not.toBe(normalizza('weakness-vicious'));
});

it('17 distingue capacità di Pet e firme di rango successivo', () => {
    const prima = createEmptyCharacter();
    const dopo = createEmptyCharacter();
    dopo.feats = [{ featId: 'pet', level: 1, source: 'general', choiceMap: { petAbility1: 'flier', petAbility2: 'scent' } }];
    const scelta = { fonte: 'Pet', flag: 'testo:elenco', valore: null, variante: 1 };
    const pet = valoriAperti([{ prima, dopo, azione: { a: 'scelta', scelta, livello: 1, copia: 0, riservati: [] } }]);
    expect.soft(new Set(pet.map(x => x.chiave)).size).toBe(2);
    expect(verificaVarianti([pet,[pet[0],{ ...pet[1], valore: 'tough' }]])).toEqual(['Pet|testo:elenco|petAbility1']);
    const firme = [1,2,3].map(r => getSpells().find(s => s.rank === r)!.id);
    prima.spellcasting = { signatureSpells: firme.slice(0,2) } as typeof prima.spellcasting;
    dopo.spellcasting = { signatureSpells: firme } as typeof dopo.spellcasting;
    expect(valoriAperti([{ prima, dopo, azione: { a: 'firma', livello: 5, variante: 0 } }])).toEqual([
        { chiave: 'Signature Spells|3', valore: firme[2] },
    ]);
});

it('i distintivi stanno nel repertorio, compreso l’incantesimo della musa', () => {
    const id = (nome: string) => getSpells().find(s => s.name === nome)!.id;
    const vuoto = scheda('bard', 'muse_warrior');
    const prima = prepareCharacterUpdate({ ...vuoto, level: 3,
        spellcasting: { ...vuoto.spellcasting!, knownSpells: [id('Alarm'), id('Animated Assault')] } });
    const con = (...nomi: string[]) => ({ ...prima, spellcasting: { ...prima.spellcasting!, signatureSpells: nomi.map(id) } });
    const musa = atteso.classi.bard.subclasses.find(s => s.slug === 'warrior')!.grants.filter(g => g.type === 'repertoireSpell').map(g => g.id!);
    expect(musa).toEqual([id('Fear')]);
    const esito = (dopo: Character, spetta = musa) => firmeRegolari(prima, dopo, 2, spetta);
    expect.soft(esito(con('Fear', 'Animated Assault'))).toBe(true);
    expect.soft(esito(con('Alarm', 'Animated Assault'))).toBe(true);
    // Fuori dal repertorio, uno in meno, e la musa di un altro
    expect.soft(esito(con('Soothe', 'Animated Assault'))).toBe(false);
    expect.soft(esito(con('Fear'))).toBe(false);
    expect.soft(esito(con('Alarm', 'Animated Assault'), [id('Soothe')])).toBe(false);
    // Con il 1° rango già preso la musa non è più da offrire
    expect(firmeRegolari(con('Alarm'), con('Alarm', 'Animated Assault'), 2, musa)).toBe(true);
});

it('21 riparte sempre dal solo originale anche se la costruzione è in memoria', () => {
    const d = gruppo[0];
    const c = createEmptyCharacter();
    costruiti.set(d.pg.id, { livelli: Array(20).fill(c), passi: [], caselle: 0, errori: [], mancanti: [] });
    localStorage.setItem(CHARACTERS_STORAGE_KEY, JSON.stringify([{ id: 'estraneo' }]));
    try {
        costruzione(d);
        expect(JSON.parse(localStorage.getItem(CHARACTERS_STORAGE_KEY)!)).toEqual([JSON.parse(JSON.stringify(c))]);
    } finally { costruiti.delete(d.pg.id); }
});

it('22 respinge la parte vuota oltre l’ultimo personaggio', () => {
    expect(() => partizione(tutti, tutti.length + 1, tutti.length)).toThrow('vuota');
});

it('10 rileva il salvataggio presente solo nella cache', () => {
    const c = createEmptyCharacter();
    upsertCharacter(c, { immediate: true });
    expect(leggiArchivio(c.id)?.id).toBe(c.id);
    localStorage.removeItem(CHARACTERS_STORAGE_KEY);
    expect(leggiArchivio(c.id)).toBeUndefined();
});
