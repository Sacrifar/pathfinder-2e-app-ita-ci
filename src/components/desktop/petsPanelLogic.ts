/**
 * Perche' «Aggiungi» / «Applica» del famiglio e' spento: logica pura del suggerimento mostrato accanto al pulsante.
 * Ritorna la chiave i18n del suggerimento, o `null` quando il pulsante e' attivo (o spento per un altro motivo).
 */
export const FAMILIAR_ABILITIES_HINT_KEY = 'pets.familiar.abilitiesHint';

export function familiarAbilitiesHintKey(petType: string | null | undefined, selectedAbilities: readonly string[]): string | null {
    return petType === 'familiar' && selectedAbilities.length === 0 ? FAMILIAR_ABILITIES_HINT_KEY : null;
}

/** Testo del suggerimento col numero massimo di abilita' scelte per il famiglio (`{limit}`). */
export function familiarAbilitiesHint(template: string, limit: number): string {
    return template.replace('{limit}', String(limit));
}
