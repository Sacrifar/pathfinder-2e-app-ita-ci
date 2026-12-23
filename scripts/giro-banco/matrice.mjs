import { readdirSync } from 'node:fs';
import { join } from 'node:path';

// Un copione per parte, consumato dallo stesso indice nella matrice Chromium.
const partiBrowser = 10;
// I test che condividono la costruzione dei PG restano nello stesso processo.
export const gruppi = {
    comandi: { parti: 13, strati: ['comandi', 'pannelli'] },
    scelte: { parti: 3, strati: ['scelte', 'proprieta'], supporto: ['proprieta'] },
    numeri: { parti: 2, strati: ['numeri', 'situazioni'], supporto: ['situazioni', 'volatili'] },
    scheda: { parti: 2, strati: ['scheda'] },
    // `voci`: ogni parte scrive un elenco dei rilievi per PG, anche vuoto, più uno per ogni provenienza indicata qui, e il passo finale
    // segnala le eccezioni superate sull'unione.
    rimozione: { parti: 29, strati: ['rimozione'], cartella: 'contratti', voci: [] },
    // Schede proprie, fuori dai 57 PG: nessuno strato pubblica un avanzamento per PG. Da solo, perché dura quanto una parte intera.
    // L'elenco lo scrive in fondo la prova che confronta il registro: se è saltata, le altre del file non bastano.
    scenari: { parti: 1, strati: [], cartella: 'contratti', voci: ['scenari'] },
    salvataggio: { parti: partiBrowser, strati: ['salvataggio'] },
    browser: { parti: partiBrowser, strati: ['browser'] },
    // Circa 110 s per PG in locale, più 2 minuti e mezzo di avvio e difetti sintetici. L'offerta: 35 s per PG e 4 s per talento dei dati.
    stato: { parti: 19, strati: ['stato'], cartella: 'contratti', voci: [] },
    offerta: { parti: 6, strati: ['offerta'], cartella: 'contratti', voci: ['catalogo'] },
    // Al più due PG per parte. In locale, dopo la costruzione: apertura fino a 200 s per PG, copie fino a 410 (rogue-01), più circa
    // 4 minuti e mezzo di avvio e difetti sintetici. In CI la stessa prova dura circa 0,6 volte.
    // Il supporto confronta coi dati i tipi di voce che apertura e copie dichiarano: una volta sola, nella parte 0.
    apertura: { parti: 29, strati: ['apertura'], supporto: ['tipiDiVoce'], cartella: 'contratti', voci: [] },
    // Più parti dei 37 Ladri: due Ladri, i PG più lunghi, non capitano mai insieme
    copie: { parti: 38, strati: ['copie'], cartella: 'contratti', voci: [] },
    // Circa un minuto per PG in locale, costruzione compresa, più 2 minuti di avvio e difetti sintetici
    oggetti: { parti: 10, strati: ['oggetti'], cartella: 'contratti', voci: [] },
};

export const matrice = Object.entries(gruppi).flatMap(([strato, { parti }]) =>
    Array.from({ length: parti }, (_, parte) => ({ strato, parte, parti })));

export const nome = ({ strato, parte }) => 'parte-' + strato + '-' + parte;

const radice = 'src/certificazione';
/** Ogni *.cert.test.ts di queste cartelle deve avere un pacchetto. Un gruppo senza `cartella` sta in `strati`. */
const cartelle = ['strati', 'contratti'];

export function fileDelPacchetto({ strato, parte }) {
    if (strato === 'browser') return []; // Playwright, fuori da Vitest.
    const { supporto = [], cartella = 'strati' } = gruppi[strato];
    return [strato, ...parte === 0 ? supporto : []].map(s => join(radice, cartella, s + '.cert.test.ts'));
}

if (import.meta.main) {
    const presenti = new Set(cartelle.flatMap(c => readdirSync(join(radice, c), { recursive: true })
        .filter(f => /\.cert\.test\.tsx?$/.test(f)).map(f => join(radice, c, f))));
    const assegnati = new Set(matrice.flatMap(fileDelPacchetto));
    for (const f of presenti) if (!assegnati.has(f)) throw new Error('File senza pacchetto ' + f);
    for (const f of assegnati) if (!presenti.has(f)) throw new Error('File richiesto assente ' + f);
    if (process.argv.includes('--github')) {
        const lavoro = ({ strato }) => ['browser', 'salvataggio'].includes(strato) ? strato : 'pacchetto';
        for (const id of ['pacchetto', 'salvataggio', 'browser'])
            console.log(id + '=' + JSON.stringify({ include: matrice.filter(job => lavoro(job) === id) }));
    } else console.log(JSON.stringify({ include: matrice }));
}
