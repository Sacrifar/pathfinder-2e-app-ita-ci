// Con vite-node, nello stesso ambiente dati di scripts/giro-banco/piano.ts.
// Il copione astratto può produrre zero o più gesti, secondo le risposte di Sessione.
import { Storage } from 'happy-dom';
import '../../src/certificazione/setup';
import '../../src/gameDataTestSetup';
import { getFeatById } from '../../src/data';
import { loadContentTranslations } from '../../src/data/i18n';
import { _resetCharacterStorageForTests } from '../../src/utils/characterStorage';
import { prepareStoredCharacter } from '../../src/utils/prepareStoredCharacter';
import { copione } from '../../src/certificazione/banco/azioni';
import { comandiBrowser } from '../../src/certificazione/banco/copioneBrowser';
import { Sessione } from '../../src/certificazione/banco/sessione';
import { leggiArchivio } from '../../src/certificazione/strati/proprieta';
import { parte, pianoIntero } from '../../src/certificazione/strati/scheda';
import { senzaVolatili } from '../../src/certificazione/strati/volatili';

await loadContentTranslations();
const tutti = pianoIntero();
const ids = tutti.map(({ p }) => p.id);
const risultati = parte(tutti).map(({ piano, p }) => {
    _resetCharacterStorageForTests();
    Object.defineProperty(globalThis, 'localStorage', { value: new Storage(), configurable: true });
    const sessione = new Sessione();
    const slugTalenti = {};
    let salvato;
    const gesti = copione(piano.classe, p).flatMap(azione => {
        const prima = azione.a === 'nuovo' ? undefined : sessione.personaggio;
        const caselle = [];
        const pg = sessione.esegui(azione, caselle);
        if (azione.a === 'salva') {
            salvato = leggiArchivio(pg.id);
            if (salvato?.level !== azione.livello) throw new Error(p.id + ': salvataggio assente o fuori sequenza L' + azione.livello);
            for (const { featId } of salvato.feats) slugTalenti[featId] = getFeatById(featId)?.id ?? featId;
        }
        return comandiBrowser(azione, prima, pg, caselle);
    });
    // Verifica i selettori iniziali anche contro il primo salvataggio rigenerato.
    const primo = gesti.find(g => g.a === 'salva').atteso;
    for (const [azione, id] of Object.entries({
        stirpe: primo.ancestryId, background: primo.backgroundId, classe: primo.classId, retaggio: primo.heritageId,
    })) {
        if (!id || gesti.find(g => g.a === azione)?.id !== id) throw new Error(p.id + ': ID diverso per ' + azione);
    }
    // L'ultimo comando salva precede la migrazione degli ID e l'inizializzazione delle liste.
    const atteso = senzaVolatili(prepareStoredCharacter(salvato));
    return { comandi: gesti, atteso, slugTalenti };
});
process.stdout.write(JSON.stringify({ piano: ids, risultati }) + '\n');
