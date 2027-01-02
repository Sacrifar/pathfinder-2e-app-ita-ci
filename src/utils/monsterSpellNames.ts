/**
 * Nomi degli incantesimi e dei rituali delle voci di lancio delle creature (QA n241 FL5).
 *
 * Molte creature dei bestiari usano ancora il nome Pre-Remaster di un incantesimo che la tabella generata degli alias
 * (`remasterAliases.generated.ts`, categoria `spells`) non conosce: o è una grafia diversa («True Seeing» = «Trueseeing»), o il rinomino
 * sta in un'altra categoria («Wild Shape» è tra i talenti). Gli alias qui sotto sono verificati sul testo dei dati: il vecchio incantesimo
 * delle creature ha la stessa descrizione del nuovo.
 * Gli incantesimi che nei dati non esistono più (incantesimi dell'allineamento, litanie, rituali senza versione Remaster) hanno solo il nome
 * italiano; un nome che non è in tabella resta in inglese.
 * Gli incantesimi Legacy ancora nei dati con un sostituto Remaster (Ray of Frost → Frostbite) stanno in `MERGED_LEGACY_SPELLS` e
 * `REPLACED_LEGACY_SPELLS`; la ricerca e la resa sono in `creatureSpellLookup.ts`.
 */
/** Nome vecchio (minuscolo) -> nome Remaster (minuscolo) dei dati. */
export const LEGACY_SPELL_ALIASES: Readonly<Record<string, string>> = {
    'true seeing': 'truesight',
    'wild shape': 'untamed form',
    'wild morph': 'untamed shift',
    'protective ward': 'protective wards',
    'planar ally': 'planar servitor',
    // Rituali dei patti: stesso testo, nome Remaster (Erinni: «Infernal Pact» = «Patto Diabolico»)
    'infernal pact': 'diabolic pact',
    'abyssal pact': 'demonic pact',
    // Planar Binding → Binding Circle: corretto nel generatore di REMASTER_ALIASES (il journal di Foundry dice Planar Servitor)
};

/** Una sostituzione Remaster di un incantesimo che nei dati esiste ancora col nome vecchio (Legacy). */
export interface RemasterReplacement {
    /** Nome Remaster (minuscolo) dei dati. */
    remaster: string;
    /**
     * Il gemello Remaster chiede un tiro salvezza dove il vecchio no (tiro per colpire, o nessuna difesa): si sostituisce solo se la voce di
     * lancio della creatura ha una CD, altrimenti il GM avrebbe un incantesimo a TS senza numero e resta quello vecchio.
     */
    needsDc?: boolean;
    /**
     * Il vecchio usa un tiro per colpire, il nuovo un tiro salvezza: non si sostituisce nelle creature che legano l'incantesimo al proprio
     * tiro per colpire (Spellstrike, Spell-Imbued Blade: `creatureUsesSpellAttack`), dove il cambio romperebbe la meccanica.
     */
    attackToSave?: boolean;
}

/**
 * Incantesimi «Merged» del journal Foundry remaster-changes che il generatore della tabella degli alias scarta perché il vecchio è ancora
 * nei dati (pubblicazione Legacy). Fonte ufficiale: la riga del journal.
 */
export const MERGED_LEGACY_SPELLS: Readonly<Record<string, RemasterReplacement>> = {
    // «Faerie Fire || Merged || Revealing Light». Faerie Fire non ha difesa, Revealing Light un TS su Riflessi
    'faerie fire': { remaster: 'revealing light', needsDc: true },
};

/**
 * Incantesimi Legacy che il Remaster ha tolto e sostituito con un incantesimo nuovo (altro id, non nel journal). Una coppia entra solo se:
 * la creatura Remaster corrispondente del Monster Core (stessa creatura o rinomina del journal, pagina Bestiaries) ha il nuovo al posto del
 * vecchio; stesso tipo (trucchetto o no) e rango base del nuovo non sopra quello del vecchio; stesso effetto di base (descrizioni dei dati
 * confrontate). Le differenze di consegna stanno nel commento e nel report docs/report/creature-spell-remaster.md.
 */
export const REPLACED_LEGACY_SPELLS: Readonly<Record<string, RemasterReplacement>> = {
    // Winter Hag → Monster Core: 2d4 freddo, trucchetto; tiro per colpire → TS base su Tempra (critico: debolezza contundente invece di −3 m)
    'ray of frost': { remaster: 'frostbite', needsDc: true, attackToSave: true },
    // Undine Hydromancer → Monster Core: trucchetto acido; tiro per colpire 1d6 + splash → esplosione 1,5 m 1d8 con TS base su Riflessi
    'acid splash': { remaster: 'caustic blast', needsDc: true, attackToSave: true },
    // Water Mephit → Water Scamp: 2° rango acido con persistente; tiro per colpire 3d8 → TS su Riflessi 2d8 (−3 m alla Velocità)
    'acid arrow': { remaster: 'acid grip', needsDc: true, attackToSave: true },
    // Vaspercham, Winter Hag → Monster Core: 5° rango, cono di 18 m, TS base su Riflessi; 12d6 → 10d6 più terreno difficile
    'cone of cold': { remaster: 'howling blizzard' },
    // Efreeti → Ifrit: trucchetto, tiro per colpire in mischia o a distanza, 2d4 fuoco, critico doppio più persistente
    'produce flame': { remaster: 'ignition' },
    // Theletos → Monster Core: contrastare una maledizione = Cleanse Affliction potenziato al 4° (Remove Curse è di 4° rango)
    'remove curse': { remaster: 'cleanse affliction' },
    // Vulpinal, Zuishin → Monster Core: contrastare una malattia = Cleanse Affliction potenziato al 3° (Remove Disease è di 3° rango)
    'remove disease': { remaster: 'cleanse affliction' },
};

/**
 * Nomi italiani degli incantesimi e dei rituali che i dati non hanno più (chiave: nome inglese minuscolo).
 * «Detect Alignment» ha già la resa approvata dei sensi (creature N4, `SENSE_NAMES_IT`: «individuazione dell'allineamento»), qui con le
 * maiuscole dei nomi di incantesimo.
 */
export const LEGACY_SPELL_NAMES_IT: Readonly<Record<string, string>> = {
    'detect alignment': "Individuazione dell'Allineamento",
    // Approvati dall'utente il 2026-12-05 (QA n241 FL5, docs/report/fix-qa-n241-creature.md)
    'undetectable alignment': 'Allineamento Non Individuabile',
    'divine vessel': 'Ricettacolo Divino',
    // segnaposto dei dati (uno slot senza incantesimo)
    'empty slot': 'Slot vuoto',
    'monstrous bloom': 'Fioritura Mostruosa',
    'litany against wrath': "Litania contro l'Ira",
    'litany of depravity': 'Litania della Depravazione',
    'perfected form': 'Forma Perfezionata',
    'hammer barrier': 'Barriera di Martelli',
    'glare of obedience': "Sguardo dell'Obbedienza",
};

/** Chiave di ricerca di un nome di incantesimo: minuscolo, senza una parentesi aperta rimasta in coda («Speak with Plants (»). */
export function spellLookupKey(name: string): string {
    return name.toLowerCase().replace(/\s*\($/, '').trim();
}

/** Il nome Remaster (minuscolo) da cercare nei dati per un nome vecchio, o `undefined` se non è un alias noto. */
export function legacySpellAlias(name: string): string | undefined {
    return LEGACY_SPELL_ALIASES[spellLookupKey(name)];
}

/** Nome italiano di un incantesimo che i dati non hanno; `undefined` se non è in tabella (resta il nome inglese). */
export function legacySpellNameIt(name: string): string | undefined {
    return LEGACY_SPELL_NAMES_IT[spellLookupKey(name)];
}
