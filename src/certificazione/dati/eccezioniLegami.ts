/**
 * Registro nominale degli scarti noti dei collegamenti (`collegamenti.test.ts`), con le stesse regole di `eccezioni.ts`: firma esatta, una voce
 * per scarto, `eccezione` = l'app è giusta, `difetto` = errore vero non ancora corretto. Gravità e casi minimi: docs/report/banco-dati.md.
 */
import type { Noto } from './eccezioni';

const eccezione = (motivo: string, ...scarto: string[]): Noto => ({ scarto, tipo: 'eccezione', motivo });

const FORMA_A_VARIANTI = 'Foundry cita l\'effetto col nome senza la variante (nel pacchetto ce n\'è uno per forma): serve solo al suo elenco delle forme; l\'app offre le forme dalle sue tabelle (`druidWildShape.ts`)';

export const LEGAMI_PENDENTI: Record<string, Noto> = {
    'feats/q9ssy4PN38l0930m Defy Chains': eccezione('l\'effetto manca nel pacchetto di Foundry e andrebbe sul token del nemico: l\'app non ha il nemico', 'regola: feat-effects «Effect: Defy Chains»'),
    'feats/I9rSWQyueWHQyNxe Plant Shape': eccezione(FORMA_A_VARIANTI, 'regola: spell-effects «Spell Effect: Plant Form»'),
    'feats/OWedlrKGsVZVkSnT Insect Shape': eccezione(FORMA_A_VARIANTI, 'regola: spell-effects «Spell Effect: Insect Form»'),
    'feats/wNHUryoRzlfDCFAd Soaring Shape': eccezione(FORMA_A_VARIANTI, 'regola: spell-effects «Spell Effect: Aerial Form»'),
};

/** Voci citate da regole o dati che l'app non carica: nessuna */
export const NON_CARICATI: Record<string, Noto> = {};

const COME_INGLESE = 'l\'etichetta inglese dice la stessa cosa e non è il nome della voce: la traduzione è fedele';

export const ETICHETTE_LEGAMI: Record<string, Noto> = {
    'feats/SlXLsuxBHeUyUPII': eccezione('Mighty Wings rimanda a Flurry of Claws ma cita espressamente gli effetti del vecchio Dragon Claws. Artigli di Drago conserva la distinzione dell’originale.', '«Artigli di Drago» per «Raffica di Artigli»'),
    'equipment/QOUjYRxXHvwMkGAw': eccezione(COME_INGLESE, '«strumento a percussione da virtuoso» per «Strumento Musicale Pesante da Virtuoso»'),
    'equipment/5QuImSHXH5QTDju1': eccezione(COME_INGLESE, '«feromoni alchemici» per «Feromoni Animali (Inferiori)»'),
    'equipment/1AxZlZmCuOK3NtVs': eccezione(COME_INGLESE, '«feromoni alchemici» per «Feromoni Animali (Moderati)»'),
    'equipment/p2bU2w6qbtgrBchc': eccezione(COME_INGLESE, '«feromoni alchemici» per «Feromoni Animali (Superiori)»'),
    'equipment/MxVYT3MDZI00c9N7': eccezione('il collegamento inglese punta a sé stesso per errore di Foundry; l\'etichetta «Moderate Cloister Robes» è tradotta bene', '«Vesti da Chiostro Moderate» per «Pelle di Serpente del Predicatore Yiggita»'),
    'equipment-combat/MK3Fq0BV2uTspvXn': eccezione('l\'etichetta aggiunge le rune («+1 Striking Shield Spikes»), come in inglese', '«Chiodatura per Scudo Poderosa +1» per «Chiodatura per Scudo»'),
    'actions/5tOovJGK2TQIBHUZ': eccezione('è il nome della tabella («Income Earned»), non dell\'azione', '«Guadagno Ottenuto» per «Guadagnare»'),
};
