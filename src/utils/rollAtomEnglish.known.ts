/**
 * Condizioni «solo se» il cui testo italiano è il ripiego dallo slug inglese (controllo: rollAtomEnglish.test.ts).
 * È un elenco che si può solo accorciare: chi traduce una condizione (rollAtomWordsIt.ts, o una voce nei dizionari) la toglie da qui.
 * Non tutte arrivano a schermo: il controllo legge ogni regola che potrebbe mostrarle. Una riga per atomo, senza «not:».
 */
const list = (atoms: string): string[] => atoms.trim().split(/\s+/);

/**
 * Parole (non atomi) che a schermo si scrivono così anche in italiano: parole uguali nelle due lingue, nomi propri e nomi che il glossario
 * lascia in originale (balisse, tennin, hryngar, strix, monitor) o che i dati italiani lasciano così (Ofalth, Otyugh, Artifex Telluria).
 * I numeri li riconosce il controllo.
 */
export const SAME_WORDS: ReadonlySet<string> = new Set([
    'Agile', 'Arena', 'Bola', 'Magma', 'Opera', 'Requiem',
    'Balisse', 'Hryngar', 'Monitor', 'Strix', 'Tennin', 'Xyloshi',
    'Djezet', 'Inubrix', 'Noqual', 'Siccatite',
    'Asura', 'Goblin', 'Kaiju', 'Kami', 'Linnorm', 'Nindoru', 'Rakshasa', 'Sakhil', 'Tane', 'Troll', 'Uniila',
    'Droskar', 'Pharasma', 'Urgathoa', 'Zon Kuthon',
    'Coarti', 'Levaloch', 'Sarglagon', 'Vordine', 'Brimorak', 'Kithangian', 'Vloriak', 'Lacridaemon', 'Leukodaemon', 'Meladaemon',
    'Ofalth', 'Otyugh', 'Artifex Telluria',
]);

/**
 * Restano solo due refusi dei dati di Foundry: il controllo legge i dati grezzi, ma la scheda non li mostra perché il caricatore li
 * corregge (errataSystem.ts: `target:trait:contruct` → construct in Stonebane, `item:trait:posion` → poison nel Leshy Crisantemo).
 * Dar loro un nome italiano nasconderebbe il refuso se la correzione saltasse.
 */
export const UNTRANSLATED_ATOMS = list(`
item:trait:posion target:trait:contruct
`);
