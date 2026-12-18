// Con vite-node, nello stesso ambiente dati di scripts/giro-banco/piano.ts.
// Il copione astratto può produrre zero o più gesti, secondo le risposte di Sessione.
import { Storage } from 'happy-dom';
import '../../src/certificazione/setup';
import '../../src/gameDataTestSetup';
import { loadContentTranslations } from '../../src/data/i18n';
import { _resetCharacterStorageForTests } from '../../src/utils/characterStorage';
import { copione } from '../../src/certificazione/banco/azioni';
import { comandiBrowser } from '../../src/certificazione/banco/copioneBrowser';
import { Sessione } from '../../src/certificazione/banco/sessione';
import { parte, pianoIntero } from '../../src/certificazione/strati/scheda';

await loadContentTranslations();
const tutti = pianoIntero();
const ids = tutti.map(({ p }) => p.id);
const comandi = parte(tutti).map(({ piano, p }) => {
    _resetCharacterStorageForTests();
    Object.defineProperty(globalThis, 'localStorage', { value: new Storage(), configurable: true });
    const sessione = new Sessione();
    return copione(piano.classe, p).flatMap(azione => {
        const prima = azione.a === 'nuovo' ? undefined : sessione.personaggio;
        const caselle = [];
        const pg = sessione.esegui(azione, caselle);
        return comandiBrowser(azione, prima, pg, caselle);
    });
});
process.stdout.write(JSON.stringify({ piano: ids, comandi }) + '\n');
