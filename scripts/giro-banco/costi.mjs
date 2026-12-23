// Rigenera costi.json dall'esito di un giro intero: node scripts/giro-banco/costi.mjs <esito.json dell'artefatto esito-banco>
// Da lanciare sulla stessa revisione del giro, prima di cambiare matrice.mjs: la divisione fra le macchine deve essere quella.
import { readFileSync, writeFileSync } from 'node:fs';
import { conMacchina, macchine, matrice, nome } from './matrice.mjs';

const { colore, durateMs } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
if (colore !== 'VERDE') throw new Error('Il giro non è verde: qualche pacchetto può essere finito prima del tempo');
const pacchetti = matrice.filter(conMacchina).map(nome);
const senza = pacchetti.filter(id => !Number.isFinite(durateMs[id]));
if (senza.length) throw new Error('Senza durata: ' + senza.join(', '));

// Fra i runner la velocità cambia anche di due volte. Quella di ognuno si ricava dai suoi pacchetti rispetto alla media dei loro simili, e
// i costi si dividono per lei: altrimenti il pacchetto capitato sul runner lento sembrerebbe lungo per sempre.
const media = v => v.reduce((a, b) => a + b) / v.length;
const simili = id => id.replace(/-\d+$/, '');
const divisione = macchine.map(m => m.map(nome));
let lentezza = divisione.map(() => 1);
for (let giro = 0; giro < 50; giro++) {
    const perGruppo = Object.groupBy(divisione.flatMap((m, i) => m.map(id => ({ g: simili(id), ms: durateMs[id] / lentezza[i] }))), x => x.g);
    const attesa = id => media(perGruppo[simili(id)].map(x => x.ms));
    lentezza = divisione.map(m => media(m.map(id => durateMs[id])) / media(m.map(attesa)));
    const centro = media(lentezza);
    lentezza = lentezza.map(x => x / centro);
}
const costi = divisione.flatMap((m, i) => m.map(id => [id, Math.round(durateMs[id] / lentezza[i] / 1000)]));
costi.sort((a, b) => pacchetti.indexOf(a[0]) - pacchetti.indexOf(b[0]));
writeFileSync(new URL('./costi.json', import.meta.url), JSON.stringify(Object.fromEntries(costi), null, 1) + '\n');
console.log(costi.length + ' costi scritti, lentezza dei runner da ' + Math.min(...lentezza).toFixed(2) + ' a ' + Math.max(...lentezza).toFixed(2));
