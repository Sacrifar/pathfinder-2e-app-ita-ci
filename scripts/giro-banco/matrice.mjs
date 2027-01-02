import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const leggi = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
/**
 * Ogni prova del banco, con il nome intero, file per file. Nei file divisi sta in `suiPG` (gira in ogni parte, sui PG della parte) oppure in
 * `difetti` (gira una volta per giro). Gli altri file hanno un elenco solo. Una prova registrata e non scritta qui, o scritta qui e non
 * registrata, dà rosso: così una prova nuova sui PG non può finire in silenzio fra i difetti, sui soli PG di una parte.
 */
const classificate = leggi('./prove.json');
export const consistenza = Object.values(leggi('../../src/certificazione/classi.json')).reduce((n, c) => n + c.pg, 0);
const partiDa = n => Math.ceil(consistenza / n);

// Un copione per parte, consumato dallo stesso indice nella matrice Chromium.
const partiBrowser = 10;
// I test che condividono la costruzione dei PG restano nello stesso processo.
export const gruppi = {
    // `prove`: quelle che girano sui PG. Ogni parte esegue solo queste; tutte le altre del file (difetti sintetici e regressioni) e il
    // supporto stanno nel pacchetto «difetti», una volta per giro. Senza `prove` ogni parte esegue il file intero.
    // Il supporto prova la Sessione, che costruisce i PG di tutti gli strati: i guasti dei legami fra i talenti.
    comandi: { parti: consistenza, strati: ['comandi', 'pannelli'], supporto: ['legami'], prove: classificate.comandi.suiPG },
    scelte: { parti: partiDa(11), strati: ['scelte', 'proprieta'], supporto: ['proprieta'] },
    numeri: { parti: partiDa(16), strati: ['numeri', 'situazioni'], supporto: ['situazioni', 'volatili', 'origine'], prove: classificate.numeri.suiPG },
    scheda: { parti: partiDa(33), strati: ['scheda'], prove: classificate.scheda.suiPG },
    // Pochi PG scelti, non tutti quelli del piano: una parte per ogni riga di PARTITE, e nessuno strato pubblica un avanzamento per PG.
    sequenze: { parti: 8, strati: [], prove: classificate.sequenze.suiPG },
    // `voci`: ogni parte scrive un elenco dei rilievi per PG, anche vuoto, più uno per ogni provenienza indicata qui, e il passo finale
    // segnala le eccezioni superate sull'unione.
    rimozione: { parti: partiDa(2), strati: ['rimozione'], cartella: 'contratti', voci: [], prove: classificate.rimozione.suiPG },
    // Schede proprie, fuori dal piano: nessuno strato pubblica un avanzamento per PG.
    // L'elenco lo scrive in fondo la prova che confronta il registro: se è saltata, le altre del file non bastano.
    scenari: { parti: 1, strati: [], cartella: 'contratti', voci: ['scenari'] },
    salvataggio: { parti: partiBrowser, strati: ['salvataggio'] },
    browser: { parti: partiBrowser, strati: ['browser'] },
    stato: { parti: partiDa(3), strati: ['stato'], cartella: 'contratti', voci: [], prove: classificate.stato.suiPG },
    // Anche il catalogo dei dati si divide fra le parti: ognuna ne prova una fetta.
    offerta: { parti: partiDa(11), strati: ['offerta'], cartella: 'contratti', voci: ['catalogo'], prove: classificate.offerta.suiPG },
    // Le scelte di tutti i talenti dei dati, su schede proprie: ogni parte ne prova una fetta.
    catalogo: { parti: 2, strati: [], cartella: 'contratti', prove: classificate.catalogo.suiPG },
    // Quali talenti l'app offre, nei due versi: ogni parte prova una fetta dei talenti e delle schede del pannello.
    offertaVersi: { parti: 4, strati: [], cartella: 'contratti', prove: classificate.offertaVersi.suiPG },
    // Il supporto confronta coi dati i tipi di voce che apertura e copie dichiarano.
    apertura: { parti: partiDa(2), strati: ['apertura'], supporto: ['tipiDiVoce'], cartella: 'contratti', voci: [], prove: classificate.apertura.suiPG },
    // Al massimo due PG per pacchetto.
    copie: { parti: partiDa(2), strati: ['copie'], cartella: 'contratti', voci: [], prove: classificate.copie.suiPG },
    oggetti: { parti: partiDa(3), strati: ['oggetti'], cartella: 'contratti', voci: [], prove: classificate.oggetti.suiPG },
};

export const DIFETTI = 'difetti';
/** I difetti sintetici non devono dipendere dai due PG assegnati alla parte 0. */
const partiDifetti = partiDa(2);

/** Un pacchetto è un processo Vitest (o Playwright) con la sua cartella, i suoi avanzamenti e il suo esito. */
export const matrice = Object.entries(gruppi).flatMap(([strato, { parti, prove }]) => [
    ...Array.from({ length: parti }, (_, parte) => ({ strato, parte, parti })),
    ...prove ? [{ strato, parte: DIFETTI, parti: partiDifetti }] : [],
]);

export const nome = ({ strato, parte }) => 'parte-' + strato + '-' + parte;

const radice = 'src/certificazione';
/** Ogni *.cert.test.ts di queste cartelle deve avere un pacchetto. Un gruppo senza `cartella` sta in `strati`. */
const cartelle = ['strati', 'contratti'];

export function fileDelPacchetto({ strato, parte }) {
    if (strato === 'browser') return []; // Playwright, fuori da Vitest.
    const { supporto = [], cartella = 'strati', prove } = gruppi[strato];
    return [strato, ...parte === (prove ? DIFETTI : 0) ? supporto : []].map(s => join(radice, cartella, s + '.cert.test.ts'));
}

/** I difetti sintetici girano su schede proprie: non portano avanzamenti per PG. */
export const stratiDelPacchetto = ({ strato, parte }) => parte === DIFETTI ? [] : gruppi[strato].strati;

/** Il filtro `-t` di Vitest: le sole prove sui PG, oppure tutte le altre, comprese quelle che prove.json non conosce. */
export function filtroDelPacchetto({ strato, parte }) {
    const { prove } = gruppi[strato];
    if (!prove) return null;
    const sue = '\\s*(?:' + prove.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')$';
    return parte === DIFETTI ? '^(?!' + sue + ')' : '^' + sue;
}

/** Le prove di un file secondo prove.json. */
export function proveDelFile(f) {
    const voce = classificate[/(\w+)\.cert\.test\.tsx?$/.exec(f)[1]] ?? [];
    return Array.isArray(voce) ? voce : [...voce.suiPG, ...voce.difetti];
}

/** I motivi che riguardano il file e non un'esecuzione: li ripete ogni pacchetto dello stesso file, e il finale li raggruppa. */
const elencoDiverso = ['prova non classificata in prove.json', 'prova assente', 'prova doppia'];
export const riguardaElenco = motivo => elencoDiverso.some(m => motivo.startsWith(m + ' «'));

/**
 * Che cosa manca alle prove di un pacchetto, una per una, rispetto a prove.json. `ricevute` porta per ogni file tutte le prove registrate,
 * anche quelle che il filtro ha escluso, come coppie [nome, stato].
 */
export function erroriProve(job, ricevute) {
    return fileDelPacchetto(job).flatMap((f, i) => {
        const elenco = ricevute?.[f];
        if (!Array.isArray(elenco) || !elenco.length || !elenco.every(p => Array.isArray(p) && p.length === 2 && p.every(x => typeof x === 'string')))
            return ['elenco delle prove assente o non valido per ' + f];
        const note = proveDelFile(f), sui = i === 0 ? gruppi[job.strato].prove : undefined;
        const tocca = n => !sui || sui.includes(n) !== (job.parte === DIFETTI);
        const volte = n => elenco.filter(p => p[0] === n).length;
        const ignote = [...new Set(elenco.map(([n]) => n))].filter(n => !note.includes(n));
        return [
            ...[ignote, note.filter(n => !volte(n)), note.filter(n => volte(n) > 1)].flatMap((nomi, k) => nomi.map(n => elencoDiverso[k] + ' «' + n + '»')),
            ...elenco.filter(([n, stato]) => tocca(n) && stato !== 'passed').map(([n, stato]) => 'prova non superata «' + n + '» ' + stato),
        ];
    });
}

// ---------- Le macchine ----------

/**
 * Processi insieme su un runner da 4 vCPU e 16 GB. Misurato (docs/report/banco-veloce.md): le 4 vCPU rendono come 2, un terzo processo
 * rallenta gli altri quanto aggiunge, e con tre `comandi` il runner si spegne, quasi certamente per memoria.
 */
export const processi = 2;
/**
 * GitHub esegue 40 lavori insieme: 30 macchine partono con i 10 salvataggi, le altre 6 al loro posto dopo pochi minuti, con 4 lavori del
 * browser. Gli altri 6 del browser entrano ai primi posti liberi e finiscono comunque prima delle macchine.
 */
const quanteMacchine = 36;
/** Secondi misurati per ogni pacchetto, a parità di runner. Decidono solo dove gira, mai se gira: un costo vecchio o assente sbilancia e basta. */
const costi = leggi('./costi.json');

export const conMacchina = ({ strato }) => !['salvataggio', 'browser'].includes(strato);

/** Dal più lungo al più corto, ognuno sulla macchina meno carica: a parità di costi la divisione è sempre la stessa. */
export function dividi(pacchetti, quante, costo) {
    const macchine = Array.from({ length: quante }, () => ({ carico: 0, pacchetti: [] }));
    const ordinati = pacchetti.map(job => ({ job, s: costo(job) })).sort((a, b) => b.s - a.s || (nome(a.job) < nome(b.job) ? -1 : 1));
    for (const { job, s } of ordinati) {
        const m = macchine.reduce((min, x) => x.carico < min.carico ? x : min);
        m.carico += s;
        m.pacchetti.push(job);
    }
    return macchine.map(m => m.pacchetti);
}

export function costo(job) {
    if (Number.isFinite(costi[nome(job)])) return costi[nome(job)];
    const simili = matrice.filter(j => j.strato === job.strato && Number.isFinite(costi[nome(j)])).map(j => costi[nome(j)]);
    return simili.length ? simili.reduce((a, b) => a + b) / simili.length : 200;
}

export const macchine = dividi(matrice.filter(conMacchina), quanteMacchine, costo);

if (import.meta.main) {
    const presenti = new Set(cartelle.flatMap(c => readdirSync(join(radice, c), { recursive: true })
        .filter(f => /\.cert\.test\.tsx?$/.test(f)).map(f => join(radice, c, f))));
    const assegnati = new Set(matrice.flatMap(fileDelPacchetto));
    for (const f of presenti) if (!assegnati.has(f)) throw new Error('File senza pacchetto ' + f);
    for (const f of assegnati) {
        if (!presenti.has(f)) throw new Error('File richiesto assente ' + f);
        const prove = proveDelFile(f);
        if (!prove.length || new Set(prove).size !== prove.length) throw new Error('Prove assenti o ripetute in prove.json per ' + f);
    }
    if (process.argv.includes('--github')) {
        console.log('macchina=' + JSON.stringify({ include: macchine.map((_, macchina) => ({ macchina })) }));
        for (const id of ['salvataggio', 'browser'])
            console.log(id + '=' + JSON.stringify({ include: matrice.filter(job => job.strato === id) }));
    } else console.log(JSON.stringify({ include: matrice, macchine: macchine.map(m => m.map(nome)) }));
}
