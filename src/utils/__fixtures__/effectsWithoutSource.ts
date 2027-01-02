/**
 * Effetti della libreria (`effect-library.json`) senza una fonte da possedere: effetti generici di azioni e ambiente, versioni pre-remaster,
 * carte. Elenco UNICO, ordinato, usato solo dai test (`effectSuggestions.test.ts` e `effectLibraryChecklist.test.ts`): non importarlo dal codice
 * dell'app (finirebbe nel caricamento iniziale). Il conteggio «libreria meno questi» si ricava da `.length`.
 * Motivi: Aid, Treat Poison, Aquatic Combat, Cover, Avert Gaze, Scout, Follow The Expert, Treat Disease (azioni e ambiente); le giunzioni d'aura
 * del Cineticista (dipendono dalla scelta del Varco); Parry (effetto generico del tratto parry); Juvenile Flight (versione pre-remaster, errataSystem
 * LEGACY_VERSION_EFFECTS); Desperate Swing (carta del Mazzo dei Punti Eroe); Blizzard Evasion e Race the Skies (azioni, non talenti); Bless Ally,
 * Tap the Past, Wish for Luck (azioni, effetti di fortuna e sfortuna); Conduct Energy, Disarm (Success), Tail Toxin (azioni), Lightning Armillary
 * (capacità del famiglio) e le due penalità «-2 circumstance penalty to attack rolls…» (carte del Mazzo dei Fallimenti Critici): effetti sull'arma scelta;
 * Starlit Transformation (azione dell'archetipo) e Temper Armament (capacità del Fabbro Nano, un PNG); i tre esiti di Expel Maelstrom (azione:
 * li subisce il bersaglio).
 */
export const EFFECTS_WITHOUT_SOURCE: readonly string[] = [
    '+2 circumstance bonus to AC', '-2 circumstance penalty to attack rolls made with this attack until healed',
    '-2 circumstance penalty to attack rolls with this weapon', 'Aid', 'Aquatic Combat', 'Aura Junction (Air)', 'Aura Junction (Water)', 'Avert Gaze', 'Bless Ally',
    'Blizzard Evasion', 'Conduct Energy', 'Cover', 'Desperate Swing', 'Disarm (Success)', 'Expel Maelstrom (Failure or Critical Failure)',
    'Expel Maelstrom (Misfortune)', 'Expel Maelstrom (Success)', 'Follow The Expert', 'Juvenile Flight', 'Lightning Armillary', 'Parry',
    'Race the Skies', 'Root in Place', 'Scout', 'Starlit Transformation', 'Tail Toxin', 'Tap the Past', 'Temper Armament', 'Treat Disease', 'Treat Poison', 'Wish for Luck',
];
