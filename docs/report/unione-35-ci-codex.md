# CI dell’unione 35 su 375d1ddf5

## Test visti rossi prima del fix

- In CI TypeScript segnalava quattro TS2300 per gli import doppi di `getFeatById` e `getConditions` in `barbarianFeatEffects.ts`. Tolto anche l’import inutilizzato di `addBuffToCharacter`.
- In CI e in locale falliva «ricaricare a massimo zero conserva la spesa per ogni forma di riserva» in `riserve.test.ts`. Separando il controllo di esistenza da quello sugli usi ho verificato che mancava già la riserva iniziale di `occult-evolution`. Il prerequisito del JSON e Player Core 2, Occult Evolution, richiedono un lignaggio occulto. Ora quel caso usa il lignaggio aberrante.

## Checklist

- Confrontato il modulo intero con entrambi i genitori di `ccbdd0872`. Dal primo resta Pelle Animale con gli indumenti senza armatura. Dal secondo restano il bonus di Furious Finish limitato al Colpo e la progressione dei danni di Rotting Rage riservata al Barbaro.
- La prova esaurisce ancora le riserve al 20°, scende al 1°, riapre il salvataggio e risale al 20°. Verifica sia la capienza sia la spesa per tutti i contatori. Nessuna modifica alla gestione delle riserve.
- Verdi 629 prove in 36 file, incluso `importCycles.test.ts`. Diagnostica TypeScript senza errori sui due file modificati e sui 16 che importano il modulo del Barbaro.
- test:guardie: non eseguito su richiesta. Esclusi anche suite, build, controllo TypeScript completo, audit e giri del banco.
