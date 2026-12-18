import { readdirSync } from 'node:fs';
import { join } from 'node:path';

// I test che condividono la costruzione dei PG restano nello stesso processo.
export const gruppi = {
    comandi: { parti: 13, strati: ['comandi', 'pannelli'] },
    scelte: { parti: 3, strati: ['scelte', 'proprieta'], supporto: ['proprieta'] },
    numeri: { parti: 2, strati: ['numeri', 'situazioni'], supporto: ['situazioni', 'volatili'] },
    scheda: { parti: 2, strati: ['scheda'] },
    salvataggio: { parti: 2, strati: ['salvataggio'] },
};

export const matrice = Object.entries(gruppi).flatMap(([strato, { parti }]) =>
    Array.from({ length: parti }, (_, parte) => ({ strato, parte, parti })));

export const nome = ({ strato, parte }) => 'parte-' + strato + '-' + parte;

const cartella = 'src/certificazione/strati';

export function fileDelPacchetto({ strato, parte }) {
    const supporto = parte === 0 ? gruppi[strato].supporto ?? [] : [];
    return [strato, ...supporto].map(s => join(cartella, s + '.cert.test.ts'));
}

if (import.meta.main) {
    const presenti = new Set(readdirSync(cartella, { recursive: true })
        .filter(f => /\.cert\.test\.tsx?$/.test(f)).map(f => join(cartella, f)));
    const assegnati = new Set(matrice.flatMap(fileDelPacchetto));
    for (const f of presenti) if (!assegnati.has(f)) throw new Error('File senza pacchetto ' + f);
    for (const f of assegnati) if (!presenti.has(f)) throw new Error('File richiesto assente ' + f);
    console.log(JSON.stringify({ include: matrice }));
}
