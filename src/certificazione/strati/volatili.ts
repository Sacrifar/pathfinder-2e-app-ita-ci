import type { Character } from '../../types';

/** Elenco chiuso per L8 e L10. I riferimenti non vengono eliminati: seguono lo stesso identificativo canonico. */
export const VOLATILI = {
    id: 'La creazione e l’importazione come nuovo assegnano un identificativo al PG.',
    createdAt: 'Due costruzioni indipendenti iniziano in istanti diversi.',
    updatedAt: 'Ogni scrittura aggiorna la data.',
    'feats[].planChoiceId': 'Il suffisso posizionale dipende dall’ordine di acquisizione della copia.',
    'feats[].choiceParentId': 'Riferimento alla copia che concede il talento.',
    'equipment[].instanceId': 'Una nuova copia di inventario riceve un identificativo generato.',
    equippedArmorInstanceId: 'Riferimento alla copia indossata.',
    equippedShieldInstanceId: 'Riferimento alla copia dello scudo.',
    'grantedItemLedger.*': 'Riferimento alla copia concessa, oppure stringa vuota se già presente.',
    'pets[].id': 'Il compagno aggiunto dalla finestra riceve un identificativo generato.',
} as const;

/** Chiamare su ciascun PG dopo prepareStoredCharacter. Restituisce una copia JSON senza cambiare l’ordine
 * delle liste. Gli ID di catalogo, i campi ignoti e i collegamenti orfani restano visibili nel confronto. */
export function senzaVolatili(personaggio: Character) {
    const { id, createdAt, updatedAt, ...pg } = JSON.parse(JSON.stringify(personaggio)) as Character;
    void id;
    void createdAt;
    void updatedAt;
    const copie = new Map<string, string>();
    const numeri = new Map<string, number>();
    function registra(valore: string, base: string) {
        if (copie.has(valore)) throw new Error('Identificativo di istanza duplicato: ' + valore);
        const numero = (numeri.get(base) ?? 0) + 1;
        numeri.set(base, numero);
        copie.set(valore, base + '#' + numero);
    }
    for (const f of pg.feats) {
        if (f.planChoiceId) registra(f.planChoiceId, f.planChoiceId.replace(/:\d+$/, '') + '/' + f.featId + '/' + f.level + '/' + f.source);
    }
    for (const f of pg.feats) {
        if (f.planChoiceId) f.planChoiceId = copie.get(f.planChoiceId)!;
        if (f.choiceParentId) f.choiceParentId = copie.get(f.choiceParentId) ?? f.choiceParentId;
    }
    copie.clear();
    pg.equipment.forEach((e, i) => {
        if (e.instanceId) {
            registra(e.instanceId, 'item/' + i);
            e.instanceId = copie.get(e.instanceId)!;
        }
    });
    for (const k of ['equippedArmorInstanceId', 'equippedShieldInstanceId'] as const) {
        const valore = pg[k];
        if (valore) pg[k] = copie.get(valore) ?? valore;
    }
    for (const [k, valore] of Object.entries(pg.grantedItemLedger ?? {})) {
        pg.grantedItemLedger![k] = copie.get(valore) ?? valore;
    }
    copie.clear();
    pg.pets?.forEach((p, i) => {
        if (p.id) {
            registra(p.id, 'pet/' + i);
            p.id = copie.get(p.id)!;
        }
    });
    return pg;
}
