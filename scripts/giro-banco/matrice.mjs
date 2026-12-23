import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Un copione per parte, consumato dallo stesso indice nella matrice Chromium.
const partiBrowser = 10;
// I test che condividono la costruzione dei PG restano nello stesso processo.
export const gruppi = {
    // `prove`: i nomi interi delle prove che girano sui PG. Ogni parte esegue solo queste; tutte le altre del file (difetti sintetici e
    // regressioni) e il supporto stanno nel pacchetto «difetti», una volta per giro. Senza `prove` ogni parte esegue il file intero.
    comandi: { parti: 57, strati: ['comandi', 'pannelli'], prove: [
        'L9 sulla scheda vera apre e richiude i comandi in due ordini e verifica la vista contro il piano',
        'L9 sulla scheda vera controlla tiri, progetti, compagni, repertorio e i tratti visibili delle otto azioni di abilità',
    ] },
    scelte: { parti: 6, strati: ['scelte', 'proprieta'], supporto: ['proprieta'] },
    numeri: { parti: 4, strati: ['numeri', 'situazioni'], supporto: ['situazioni', 'volatili'],
        prove: ['misura tutti i livelli, le copie dei talenti e le situazioni della parte'] },
    scheda: { parti: 2, strati: ['scheda'],
        prove: ['verifica la scelta di Viking Shieldbearer e il nome nelle competenze stampate oltre a nomi e numeri di ogni livello'] },
    // `voci`: ogni parte scrive un elenco dei rilievi per PG, anche vuoto, più uno per ogni provenienza indicata qui, e il passo finale
    // segnala le eccezioni superate sull'unione.
    rimozione: { parti: 29, strati: ['rimozione'], cartella: 'contratti', voci: [],
        prove: ['annulla ogni presa di ogni PG con ogni comando della UI'] },
    // Schede proprie, fuori dai 57 PG: nessuno strato pubblica un avanzamento per PG.
    // L'elenco lo scrive in fondo la prova che confronta il registro: se è saltata, le altre del file non bastano.
    scenari: { parti: 1, strati: [], cartella: 'contratti', voci: ['scenari'] },
    salvataggio: { parti: partiBrowser, strati: ['salvataggio'] },
    browser: { parti: partiBrowser, strati: ['browser'] },
    stato: { parti: 19, strati: ['stato'], cartella: 'contratti', voci: [],
        prove: ['certifica il PG speso su livelli, salti, ricarica e ripresa'] },
    // Anche il catalogo dei dati si divide fra le parti: ognuna ne prova una fetta.
    offerta: { parti: 6, strati: ['offerta'], cartella: 'contratti', voci: ['catalogo'], prove: [
        'certifica l’offerta di ogni posto e di ogni sottocasella dei copioni',
        'certifica le sottocaselle di ogni talento dei dati',
    ] },
    // Il supporto confronta coi dati i tipi di voce che apertura e copie dichiarano.
    apertura: { parti: 29, strati: ['apertura'], supporto: ['tipiDiVoce'], cartella: 'contratti', voci: [],
        prove: ['riapre ogni PG attorno a ogni gesto, e da un salvataggio senza le voci che si rigenerano'] },
    // Più parti dei 37 Ladri: due Ladri, i PG più lunghi, non capitano mai insieme
    copie: { parti: 38, strati: ['copie'], cartella: 'contratti', voci: [],
        prove: ['prende a mano ogni voce concessa di ogni PG, a ogni livello, e toglie la copia e la fonte'] },
    oggetti: { parti: 19, strati: ['oggetti'], cartella: 'contratti', voci: [],
        prove: ['certifica armature e armi equipaggiate a ogni livello, contro il grado mostrato e contro l’oracolo'] },
};

export const DIFETTI = 'difetti';
/** Le parti in cui il pacchetto «difetti» crede di stare: con 38 la parte 0 ha rogue-01 e bard-02, il Ladro e il Bardo che servono alla scheda. */
const partiDifetti = 38;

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

/** Il filtro `-t` di Vitest: le sole prove sui PG, oppure tutte le altre. */
export function filtroDelPacchetto({ strato, parte }) {
    const { prove } = gruppi[strato];
    if (!prove) return null;
    const sue = '\\s*(?:' + prove.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')$';
    return parte === DIFETTI ? '^(?!' + sue + ')' : '^' + sue;
}

/**
 * Che cosa manca alle prove di un pacchetto, una per una. `ricevute` porta per ogni file tutte le prove registrate, anche quelle che il
 * filtro ha escluso, come coppie [nome, stato]: una prova che doveva girare e non è «passed» è un errore con il suo nome.
 */
export function erroriProve(job, ricevute) {
    return fileDelPacchetto(job).flatMap((f, i) => {
        const elenco = ricevute?.[f];
        if (!Array.isArray(elenco) || !elenco.length || !elenco.every(p => Array.isArray(p) && p.length === 2 && p.every(x => typeof x === 'string')))
            return ['elenco delle prove assente o non valido per ' + f];
        const sui = i === 0 ? gruppi[job.strato].prove : undefined;
        const richieste = elenco.filter(([n]) => !sui || sui.includes(n) !== (job.parte === DIFETTI));
        return [
            ...(sui ?? []).filter(n => elenco.filter(p => p[0] === n).length !== 1).map(n => 'prova sui PG assente o doppia «' + n + '»'),
            ...richieste.length ? [] : ['nessuna prova richiesta in ' + f],
            ...richieste.filter(([, stato]) => stato !== 'passed').map(([n, stato]) => 'prova non superata «' + n + '» ' + stato),
        ];
    });
}

// ---------- Le macchine ----------

/**
 * Processi insieme su un runner da 4 vCPU e 16 GB. Misurato (docs/report/banco-veloce.md): le 4 vCPU rendono come 2, un terzo processo
 * rallenta gli altri quanto aggiunge, e con tre `comandi` la memoria finisce e il runner si spegne.
 */
export const processi = 2;
/**
 * GitHub esegue 40 lavori insieme: 30 macchine partono con i 10 salvataggi, le altre 6 al loro posto dopo pochi minuti, con 4 lavori del
 * browser. Gli altri 6 del browser entrano ai primi posti liberi e finiscono comunque prima delle macchine.
 */
const quanteMacchine = 36;
/** Secondi misurati per ogni pacchetto, a parità di runner. Decidono solo dove gira, mai se gira: un costo vecchio o assente sbilancia e basta. */
const costi = JSON.parse(readFileSync(new URL('./costi.json', import.meta.url), 'utf8'));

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
    for (const f of assegnati) if (!presenti.has(f)) throw new Error('File richiesto assente ' + f);
    if (process.argv.includes('--github')) {
        console.log('macchina=' + JSON.stringify({ include: macchine.map((_, macchina) => ({ macchina })) }));
        for (const id of ['salvataggio', 'browser'])
            console.log(id + '=' + JSON.stringify({ include: matrice.filter(job => job.strato === id) }));
    } else console.log(JSON.stringify({ include: matrice, macchine: macchine.map(m => m.map(nome)) }));
}
