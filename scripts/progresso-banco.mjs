import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.env.CERT_PROGRESSO;
if (!dir) {
    console.error('Imposta CERT_PROGRESSO sulla cartella del giro.');
    process.exit(1);
}

const ordine = new Intl.Collator('it', { numeric: true });
// Il pacchetto di salvataggio contiene anche i copioni, che possono essere molto grandi.
const file = existsSync(dir) ? readdirSync(dir)
    .filter(nome => nome.endsWith('.json') && !/^browser-\d+-di-\d+\.json$/.test(nome))
    .sort(ordine.compare) : [];
const ora = iso => new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
let letti = 0;
for (const nome of file) {
    const s = JSON.parse(readFileSync(join(dir, nome), 'utf8'));
    if (!s?.strato || !s.aggiornamento) continue;
    const parte = s.parti ? ` [parte ${s.parte}/${s.parti}]` : '';
    const pg = s.fase === 'costruzione' ? 'in costruzione ' + s.inCostruzione : 'ultimo ' + (s.ultimo ?? '—');
    console.log(`${s.strato}${parte} ${s.fatti}/${s.totali} (${s.percentuale}%), ${pg}, `
        + `scarti ${s.scarti}, fine stimata ${s.fineStimata ? ora(s.fineStimata) : '—'}, aggiornato ${ora(s.aggiornamento)}`);
    letti++;
}
if (!letti) console.log('Nessuno strato avviato.');
