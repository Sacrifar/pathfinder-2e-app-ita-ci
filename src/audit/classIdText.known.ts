/** Casi noti dell'audit classIdText. Vedi classIdText.audit.test.ts. */

const TEMPLATES_REASON = 'VOLUTO: registro di dati (data/classResourceTemplates.ts) che per moduleInitOrder.test.ts NON può importare il loader (né classMetadata, che lo importa): gli id di classe restano a mano nel registro, letti da getAvailableResources / getResourceTemplatesForClass. Gli id sono reali (l\'audit li riconosce come id di classe del loader): se i dati cambiano id il test alchemistFixes / specialistsExtras lo vede.';

/** Per caso: chiave `file::ambito::letterale` → motivo (caso voluto o spiegato singolarmente). */
export const KNOWN_CLASS_ID_TEXT_GAPS: Record<string, string> = {
    'data/classResourceTemplates.ts::classResourceTemplates::XwfcJuskrhI9GIjX': TEMPLATES_REASON,
};

/**
 * Per file: numero di casi ancora da correggere + motivo. Il conteggio deve essere ESATTO: scendendo (corretto) o salendo (caso nuovo)
 * il test diventa rosso. Quando un file e' pulito togli la riga. Elenco dei casi: audit-out/classIdText.json dopo `npm run audit:effects`.
 */
export const KNOWN_CLASS_ID_TEXT_FILE_DEBT: Record<string, { count: number; reason: string }> = {
    'data/classProgressions.ts': {
        count: 61,
        reason: 'VOLUTO: tabelle di dati indicizzate per id Foundry di classe (CLASS_PROGRESSIONS, la mappa id → nome foundryIdToClassName, ecc.), lette per chiave dal progressioneBuilder / getClassProgression. Gli id sono reali (l\'audit li riconosce); quando un id cambia nei dati il dataValidator (devValidation) segnala la progressione mancante. Convertirle in chiavi per nome è un refactor dei dati, non una correzione di rilevatore.',
    },
    'data/spellSlotProgression.ts': {
        count: 11,
        reason: 'VOLUTO: SPELLCASTER_CLASSES, registro di dati con `classId` per ogni lanciatore (Bardo, Stregone, Mago, Chierico, Druido, Magus, Strega, Oracolo, Evocatore, Psichico, Animista), letto per classId dalla tabella degli slot; id reali. Come classProgressions: tabella di dati per id, fuori dai rilevatori.',
    },
};
