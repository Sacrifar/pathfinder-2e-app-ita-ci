/**
 * Tipi di danno offerti dall'app (confronto audit↔bug, gruppo G5: A3 «Danno extra» con i tipi di prima del Remaster, C5 «Sacro» ed
 * «Empio»). Legge i sorgenti: ogni elenco di tipi di danno scritto nel codice deve contenere solo tipi del Remaster, salvo i difetti noti
 * e le eccezioni motivate di tipiDanno.known.ts. Non carica i dati di gioco: dura pochi secondi.
 */
import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { TIPI_REMASTER, casiDeiSorgenti, tipiMancanti, type Elenco } from './tipiDannoLib';
import { DIFETTI, ECCEZIONI, ELENCHI_RESISTENZE, KNOWN_CASES } from './tipiDanno.known';

const REPO = path.resolve(__dirname, '..', '..');
/** Dati e codice di Foundry, file generati, dizionari e strumenti di verifica: non offrono scelte nell'app. */
const SALTA = new Set(['pf2e', 'module', 'generated', 'scripts', 'util', 'audit', 'node_modules', '__fixtures__', '__reference__', 'i18n']);

const cammina = (cartella: string): string[] => fs.readdirSync(cartella, { withFileTypes: true }).flatMap(e => {
    const p = path.join(cartella, e.name);
    if (e.isDirectory()) return SALTA.has(e.name) ? [] : cammina(p);
    return /\.tsx?$/.test(e.name) && !/\.(test|d)\.tsx?$/.test(e.name) ? [p] : [];
});
const relativo = (p: string) => path.relative(REPO, p).split(path.sep).join('/');
const sorgente = (file: string) => ({ file, testo: fs.readFileSync(path.join(REPO, file), 'utf8') });

/** I casi coperti: dai difetti con il loro numero, dalle eccezioni una volta per voce. */
function attesi(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const d of DIFETTI) Object.assign(out, d.casi);
    // le voci con uno spazio («death effects») sono separate da «|», le altre da uno spazio
    for (const e of ECCEZIONI) for (const voce of e.voci.split(e.voci.includes('|') ? '|' : ' ')) out[`${e.elenco}|${voce}`] = 1;
    return out;
}

/** Cricchetto nei due versi, sul numero dei casi. */
function confronto(casi: Record<string, number>, noti: Record<string, number>) {
    return {
        nuovi: Object.keys(casi).filter(k => !(k in noti)).sort(),
        superati: Object.keys(noti).filter(k => !(k in casi)).sort(),
        cambiati: Object.keys(casi).filter(k => k in noti && casi[k] !== noti[k]).map(k => `${k}: ${casi[k]}, in elenco ${noti[k]}`).sort(),
    };
}

let elenchi: Elenco[] = [];
let casi: Record<string, number> = {};
let file = 0;
let nonTrovati: string[] = [];

beforeAll(() => {
    const tutti = cammina(path.join(REPO, 'src')).map(relativo);
    file = tutti.length;
    ({ elenchi, casi } = casiDeiSorgenti(tutti.map(sorgente)));
    const inverso = tipiMancanti(elenchi, ELENCHI_RESISTENZE);
    Object.assign(casi, inverso.mancanti);
    nonTrovati = inverso.nonTrovati;
}, 60_000);

describe('tipi di danno offerti dall\'app', () => {
    it('la lettura trova davvero gli elenchi: molti file, le tendine note comprese', () => {
        expect(file).toBeGreaterThan(500);
        expect(elenchi.length).toBeGreaterThan(60);
        const id = elenchi.map(e => e.id);
        for (const atteso of [
            'src/utils/weaponCustomOptions.ts#EXTRA_DAMAGE_TYPES',
            // una tendina fatta con la tabella unica, in un componente e con un altro nome in un modulo
            'src/components/desktop/CustomSpellEditor.tsx#tabella SPELL_DAMAGE_SLUGS',
            'src/utils/customPets.ts#tabella WEAPON_BASE_DAMAGE_SLUGS',
            // due `<select>` con le voci scritte a mano
            'src/components/desktop/DruidModal.tsx#<select> bludgeoning,poison',
            'src/components/desktop/InventorModal.tsx#<select> piercing,slashing',
            // una scelta fatta dalle chiavi di una tabella (`Object.keys`)
            'src/utils/mindSmithWeapon.ts#chiavi di MIND_WEAPON_DAMAGE_LABELS',
        ]) expect(id).toContain(atteso);
    });

    // la chiave di una `<select>` scritta a mano porta dentro le sue opzioni: se cambiano, qui diventa rosso
    it('gli elenchi delle resistenze dichiarati si trovano tutti', () => {
        expect(ELENCHI_RESISTENZE.length).toBeGreaterThan(3);
        expect(nonTrovati).toEqual([]);
    });

    it('nessun elenco con una voce che non è un tipo di danno del Remaster, né una resistenza senza un tipo, fuori da difetti noti ed eccezioni', () => {
        expect(confronto(casi, attesi()).nuovi).toEqual([]);
    });

    it('nessuna riga superata (difetto corretto o eccezione che non serve più)', () => {
        expect(confronto(casi, attesi()).superati).toEqual([]);
    });

    it('ogni caso è scritto quante volte dice l\'elenco', () => {
        expect(confronto(casi, attesi()).cambiati).toEqual([]);
    });

    it('KNOWN_CASES: ogni difetto copre esattamente i casi che dichiara', () => {
        const trovati = Object.fromEntries(DIFETTI.map(d => [d.id, Object.keys(d.casi).reduce((n, k) => n + (casi[k] ?? 0), 0)]));
        expect(trovati).toEqual(KNOWN_CASES);
    });

    it('righe uniche, gravità valide, motivi scritti', () => {
        const chiavi = [...DIFETTI.flatMap(d => Object.keys(d.casi)), ...ECCEZIONI.flatMap(e => e.voci.split(e.voci.includes('|') ? '|' : ' ').map(v => `${e.elenco}|${v}`))];
        expect(chiavi.length).toBe(new Set(chiavi).size);
        expect(new Set(DIFETTI.map(d => d.id)).size).toBe(DIFETTI.length);
        for (const d of DIFETTI) expect(['alta', 'media', 'bassa']).toContain(d.gravita);
        for (const e of ECCEZIONI) expect(e.motivo.length, e.elenco).toBeGreaterThan(20);
    });
});

describe('prove che l\'audit diventa rosso', () => {
    const EXTRA = 'src/utils/weaponCustomOptions.ts';
    const conSostituzione = (nome: string, da: string, a: string) => {
        const vero = sorgente(nome);
        expect(vero.testo, 'il punto da cambiare c\'è ancora').toContain(da);
        return { file: nome, testo: vero.testo.replace(da, a) };
    };
    const soloQuelFile = (chiave: string) => Object.fromEntries(Object.entries(attesi()).filter(([k]) => k.startsWith(`${chiave}#`)));

    it('A3: i tipi di prima del Remaster rimessi in «Danno extra» (sul sorgente vero)', () => {
        const guasto = conSostituzione(EXTRA, "'acid', 'bludgeoning'", "'acid', 'bludgeoning', 'evil', 'good', 'negative', 'positive'");
        expect(confronto(casiDeiSorgenti([guasto]).casi, soloQuelFile(EXTRA)).nuovi)
            .toEqual(['evil', 'good', 'negative', 'positive'].map(v => `${EXTRA}#EXTRA_DAMAGE_TYPES|${v}`));
    });

    it('una voce in più sotto un caso in elenco cambia il numero', () => {
        const BUFF = 'src/utils/customBuff.ts';
        const guasto = conSostituzione(BUFF, "'mental', 'physical',", "'mental', 'physical', 'physical',");
        expect(confronto(casiDeiSorgenti([guasto]).casi, soloQuelFile(BUFF)).cambiati).toEqual([`${BUFF}#BUFF_RESISTANCE_TYPES|physical: 2, in elenco 1`]);
    });

    it('un elenco nuovo con un tratto tra i tipi, e una tendina scritta a mano', () => {
        const nuovo = { file: 'src/components/desktop/Prova.tsx', testo: "const TIPI = ['fire', 'cold', 'unholy'];\nexport const P = () => <select><option value=\"fuoco\">F</option><option value=\"sacrilego\">S</option></select>;" };
        expect(confronto(casiDeiSorgenti([nuovo]).casi, {}).nuovi).toEqual([
            'src/components/desktop/Prova.tsx#<select> fuoco,sacrilego|unholy',
            'src/components/desktop/Prova.tsx#TIPI|unholy',
        ]);
    });

    it('una scelta fatta dalle chiavi di una tabella, anche importata da un altro file', () => {
        const tabella = { file: 'src/utils/prova.ts', testo: "export const SCELTE = { bludgeoning: 'a', piercing: 'b', evil: 'c' };" };
        const tendina = { file: 'src/components/desktop/Prova.tsx', testo: "import { SCELTE } from '../../utils/prova';\nexport const voci = () => Object.keys(SCELTE);" };
        expect(confronto(casiDeiSorgenti([tabella, tendina]).casi, {}).nuovi).toEqual(['src/utils/prova.ts#chiavi di SCELTE|evil']);
        // senza nessun `Object.*` la tabella è una traduzione, non una scelta
        expect(casiDeiSorgenti([tabella]).casi).toEqual({});
    });

    it('la tabella intera, che ha la precisione, offerta con un altro nome da un modulo', () => {
        const alias = { file: 'src/utils/prova.ts', testo: "import { DAMAGE_TYPE_SLUGS, damageTypeSlugsExcept } from '../data/damageTypes';\nexport const A = DAMAGE_TYPE_SLUGS;\nexport const B = damageTypeSlugsExcept('bleed');" };
        expect(confronto(casiDeiSorgenti([alias]).casi, {}).nuovi).toEqual([
            "src/utils/prova.ts#damageTypeSlugsExcept('bleed')|precision",
            'src/utils/prova.ts#tabella DAMAGE_TYPE_SLUGS|precision',
        ]);
    });

    it('un elenco di resistenze a cui manca un tipo, e un elenco dichiarato che non c\'è più', () => {
        // tutti i tipi meno il sonoro, con le maiuscole e le categorie come nella tendina vera
        const voci = [...TIPI_REMASTER].filter(t => t !== 'sonic').map(t => t[0].toUpperCase() + t.slice(1));
        const finto = { file: 'src/utils/prova.ts', testo: `export const RESISTENZE = ${JSON.stringify([...voci, 'Physical', 'All'])};` };
        const { elenchi: trovati } = casiDeiSorgenti([finto]);
        expect(tipiMancanti(trovati, ['src/utils/prova.ts#RESISTENZE', 'src/utils/prova.ts#SPARITO'])).toEqual({
            mancanti: { 'src/utils/prova.ts#RESISTENZE|manca sonic': 1 }, nonTrovati: ['src/utils/prova.ts#SPARITO'],
        });
    });

    it('un elenco di soli tipi del Remaster, italiani compresi, non chiede niente', () => {
        const pulito = { file: 'src/utils/prova.ts', testo: "export const A = ['fire', 'cold', 'untyped', 'none'];\nexport const B = [{ value: 'fuoco' }, { value: 'spirituale' }, { value: 'custom' }];" };
        const { elenchi: trovati, casi: nuovi } = casiDeiSorgenti([pulito]);
        expect(trovati).toHaveLength(2);
        expect(nuovi).toEqual({});
    });
});
