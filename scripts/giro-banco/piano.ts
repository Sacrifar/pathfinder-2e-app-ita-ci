// Con vite-node e vitest.cert.config.ts, come il banco, ma senza costruire i 20 livelli.
import { writeFileSync } from 'node:fs';
import '../../src/gameDataTestSetup';
import { pianoIntero } from '../../src/certificazione/strati/scheda';

// Strati e contratti seguono l'ordine di classi.json con seme 1, compresi i PG vari.
const ids = pianoIntero().map(({ p }) => p.id);
const piano = JSON.stringify(ids);
process.stdout.write(piano + '\n');
if (process.env.CERT_PIANO) writeFileSync(process.env.CERT_PIANO, piano);
