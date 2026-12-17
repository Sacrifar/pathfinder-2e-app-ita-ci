import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.env.CERT_PROGRESSO;
if (!dir) {
    console.error('Imposta CERT_PROGRESSO sulla cartella del giro.');
    process.exit(1);
}

const file = existsSync(dir) ? readdirSync(dir).filter(nome => nome.endsWith('.json')).sort() : [];
const ora = iso => new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
let letti = 0;
for (const nome of file) {
    const s = JSON.parse(readFileSync(join(dir, nome), 'utf8'));
    if (!s?.strato || !s.aggiornamento) continue;
    const parte = s.parti ? ` [parte ${s.parte}/${s.parti}]` : '';
    console.log(`${s.strato}${parte} ${s.fatti}/${s.totali} (${s.percentuale}%), ultimo ${s.ultimo ?? '—'}, `
        + `scarti ${s.scarti}, fine stimata ${s.fineStimata ? ora(s.fineStimata) : '—'}, aggiornato ${ora(s.aggiornamento)}`);
    letti++;
}
if (!letti) console.log('Nessuno strato avviato.');
