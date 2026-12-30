import { getFeatById } from '../../data';
import { normalizzaArchivio } from './volatiliJson';
import type { Character } from '../../types';

/** Elenco chiuso per L8 e L10. I riferimenti non vengono eliminati: seguono lo stesso identificativo canonico. */
export const VOLATILI = {
    id: 'La creazione e l’importazione come nuovo assegnano un identificativo al PG.',
    createdAt: 'Due costruzioni indipendenti iniziano in istanti diversi.',
    updatedAt: 'Ogni scrittura aggiorna la data.',
    'psychicArchetype.lastUpdated': 'La Dedizione dello Psichico registra l’istante di creazione o aggiornamento.',
    'wizardDailySpellshape.lastPreparation': 'Due scelte giornaliere alla stessa data registrano istanti distinti.',
    'wizardSpellbook.spells[].dateAdded': 'La stessa magia iscritta nel libro in due costruzioni ha orari diversi.',
    'fighterFlexibility.lastUpdateDate': 'Il controllo giornaliero legge la data UTC, non l’ora della preparazione.',
    'fighterFlexibility.temporaryFeats[].sourceDate': 'Istante in cui il giocatore ha compilato la casella temporanea.',
    'feats[].planChoiceId': 'Il suffisso posizionale dipende dall’ordine di acquisizione della copia.',
    'feats[].choiceParentId': 'Riferimento alla copia che concede il talento.',
    'equipment[].instanceId': 'Una nuova copia di inventario riceve un identificativo generato.',
    'equipment[].affixedTo': 'Riferimento alla copia a cui è applicato l’oggetto.',
    'feats[].choiceMap[arma designata]': 'La designazione identifica la copia, anche per la spada del Tengu.',
    'feats[].choices[arma designata]': 'La risposta compatta conserva lo stesso riferimento.',
    equippedArmorInstanceId: 'Riferimento alla copia indossata.',
    equippedShieldInstanceId: 'Riferimento alla copia dello scudo.',
    'grantedItemLedger.*': 'Riferimento alla copia concessa, oppure stringa vuota se già presente.',
    'pets[].id': 'Il compagno aggiunto dalla finestra riceve un identificativo generato.',
} as const;

export function senzaVolatili(personaggio: Character) {
    return normalizzaArchivio(personaggio, id => getFeatById(id)?.id ?? id);
}
