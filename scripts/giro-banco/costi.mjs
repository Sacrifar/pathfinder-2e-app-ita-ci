// Rigenera costi.json dall'esito di un giro intero: node scripts/giro-banco/costi.mjs <esito.json dell'artefatto esito-banco>
// Serve quando le macchine finiscono a tempi molto diversi, per esempio dopo aver cambiato il piano o il numero di parti.
import { readFileSync, writeFileSync } from 'node:fs';
import { conMacchina, matrice, nome } from './matrice.mjs';

const { colore, durateMs } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
if (colore !== 'VERDE') throw new Error('Il giro non è verde: qualche pacchetto può essere finito prima del tempo');
const pacchetti = matrice.filter(conMacchina).map(nome);
const senza = pacchetti.filter(id => !Number.isFinite(durateMs[id]));
if (senza.length) throw new Error('Senza durata: ' + senza.join(', '));
writeFileSync(new URL('./costi.json', import.meta.url),
    JSON.stringify(Object.fromEntries(pacchetti.map(id => [id, Math.round(durateMs[id] / 1000)])), null, 1) + '\n');
console.log(pacchetti.length + ' costi scritti');
