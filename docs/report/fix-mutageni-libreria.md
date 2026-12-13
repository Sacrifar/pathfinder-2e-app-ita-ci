# Mutageni: gli effetti che mancavano in libreria (2026-12-13)

Ramo `claude/fix-mutageni-libreria`, da `lavoro/migliorie-6` (5999e7d48).

## Esito

In libreria ci sono le 18 voci delle otto famiglie mancanti. La Preda Superiore e Maggiore è un effetto solo in Foundry: la versione si sceglie sulla carta.

| Famiglia | Voci | Durata | Cosa fa la scheda | Svantaggio (Mutageno Perfetto e fiala lo tolgono) |
| --- | --- | --- | --- | --- |
| Applereed | Inferiore, Moderato, Superiore | 1 min, 10 min, 1 ora | Atletica +2/+3/+4, Velocità +3/4,5/6 m, una taglia in più senza portata in più | CA -1, Riflessi -2 |
| Braccio Flessibile | Inferiore, Moderato, Superiore, Maggiore | 1 min, 10 min, 1 ora, 1 ora | portata +1,5/1,5/3/4,5 m; spunta su Acrobazia (+1/+2/+3/+4) | -1 ad Atletica, Furtività, Furto, attacchi; -1 per dado ai danni |
| Peso Morto | Inferiore, Moderato, Superiore, Maggiore | 1 min, 10 min, 1 ora, 1 ora | spunte su Atletica (Spingere, Sbilanciare) e sui TS contro movimento forzato o Prono | Ingombrato (con Velocità -3 m e Maldestro 1) |
| Idra | uno | 10 min | +3 alle abilità di Intelligenza e Saggezza; spunta su Volontà contro mentale (un grado meglio) | Maldestro 1 |
| Ittiosi | uno | 1 min | guarigione rapida 2; sanguinamento persistente: riuscita automatica | Riflessi -2 |
| Ommatoforico | uno | 1 min | visione crepuscolare; spunta +2 sulla Percezione visiva | spunta -2 sui TS contro effetti visivi |
| Pallestesico | uno | 1 min | ecolocalizzazione precisa 12 m, percezione tellurica imprecisa 18 m; spunta +2 sulla Percezione con quei sensi | Accecato |
| Preda | Inferiore, Moderato, Superiore o Maggiore | 1 min, 10 min, 1 ora | Velocità +3/6/9/12 m; interruttore «Schivata Tempestiva» (CA +1/+2/+3/+4 di circostanza) | solo testo |

## Cosa è cambiato nel codice

- `effect-library.json`: 18 voci.
- `errataSystem.ts`: TS del Peso Morto (Foundry scrive solo le CD, che la scheda non mostra), Volontà dell'Idra, Schivata Tempestiva, le due versioni della Preda; note sulla carta.
- `mutagenRules.ts`: le condizioni concesse da un mutageno e il «-1 per dado» sono svantaggi.
- `effectInstances.ts`: passa la regola di portata (`system.attributes.reach.base`).
- `recalcMovementSenses.ts`, `strikeReach.ts`: la taglia «di uno più grande» (valore numerico) alza la taglia e non la portata.
- `automaticRecovery.ts` (nuovo), `persistentRecovery.ts`, `ActiveConditions.tsx`: riuscita automatica della prova piana.
- `situationalEffects.ts`: quella regola non è più una riga senza effetto nel pannello situazionale.
- `effectDescribe.ts`: la carta dice «Portata +{distanza}».
- `rollAtomWordsIt.ts`: le condizioni delle spunte del Pallestesico in italiano.

## Da decidere

- `conditionModifiers.ts`: con un altro senso preciso Accecato non dà -4 alla Percezione (da Assordato l'ecolocalizzazione e l'udito non contano). Vale solo per l'Accecato messo a mano (quello concesso da un effetto non applica numeri, vedi sotto), quindi è una correzione oltre il compito: si può togliere senza toccare i mutageni.

## Proposte di nomi e testi italiani

I nomi dei mutageni sono quelli di `equipment.it.json`. Nuovi:

- «Mutageno della Preda (Superiore o Maggiore)» (l'effetto unico).
- Interruttore: «Schivata Tempestiva contro questo Colpo (reazione)».
- Scelta: «Superiore (+9 m, Schivata +3)», «Maggiore (+12 m, Schivata +4)».
- Prova piana: «{tipo}: riuscita automatica».
- Carta: «Portata +{distanza}».
- Condizioni delle spunte: «usi l'ecolocalizzazione», «usi la percezione tellurica».
- Note sulla carta: chiavi `effects.note.applereedSize`, `deadweightSizes`, `hydra`, `ichthyosisTracked`, `allAroundVision`, `preyHunted` in `src/i18n/it.ts`.

## Restano solo testo

Visione Totale, il +4 di chi segue le tracce, le tre taglie del Peso Morto Maggiore, fiuto e percezione tellurica al doppio, il +2 di animali e bestie (riguarda i loro tiri), il Passo dopo la Schivata.

## Comandi

- Tutti i file di test non di audit che leggono ciò che è cambiato, più quelli di `src/i18n` e `src/data` (307 file, a gruppi di 45, `maxForks=2`): tre rossi, corretti e rilanciati (etichetta di `int-skill-check`/`wis-skill-check` sulla carta, contatore dei suggerimenti, regola di portata in `allyExtraRules.test.ts`). Giro finale dopo le ultime correzioni (i file di test non di audit che leggono pannello, carta, parole dei tiri e dizionari): 546 file verdi.
- `tsc -b` ed eslint sui file cambiati: puliti (resta un avviso su `bonus` non usato in `errataSystem.ts`, già presente).
- Audit degli elenchi noti, un file alla volta: `loader.fidelity`, `ruleFields`, `ruleCoverage` verdi.

## Test cambiati e motivo

- `mutagens.test.ts`: le otto famiglie nel censimento degli svantaggi; la firma di `GrantItem` porta il nome della condizione.
- `effectSuggestions.test.ts`: oggetti 199 → 217.
- `allyExtraRules.test.ts`: la regola di portata passa anche nel filtro di confronto.
- `loader.fidelity.audit.test.ts`: motivi per le regole che il loader non legge (baseline invariata).
- `ruleFields.known.ts`: conteggi (`adjustName` 484, `inMemoryOnly` 60, `phase` 46, `onDeleteActions` 20, `EphemeralEffect` +3).
- `ruleCoverage.json`: tre occorrenze ignorate con motivo (fiancheggiamento ×2, Velocità della Preda Maggiore).

## Trovato e non corretto

- Una condizione concessa da un talento, un oggetto o un effetto che non sia fra quelle di stato (Accecato, per esempio) si vede fra le condizioni ma non applica le sue regole dei dati: `calculateConditionPenalties` cerca per id di Foundry, e la concessione usa lo slug. Esisteva già.

## Da ricontrollare nel browser (1440 e 375, IT ed EN)

1. Libreria effetti, cerca «Mutageno»: ci sono le 18 voci con il nome italiano.
2. Accendi Applereed (Inferiore): taglia Grande nella scheda, CA -1, Velocità +3 m, portata invariata.
3. Braccio Flessibile: portata 3 m sui Colpi in mischia; nel tiro di Acrobazia la spunta.
4. Preda (Superiore o Maggiore): la scelta della versione; in «Effetti situazionali» l'interruttore alza la CA.
5. Ittiosi con «Danno Persistente» fra le condizioni: la riga della prova piana dice «riuscita automatica».
6. Pallestesico: i due sensi e Accecato fra le condizioni, Percezione invariata.

## Non verificato

Browser, suite completa, audit completo (in particolare `rangeRules`, `testoIt*`, `totmRollOption` e `k16Occorrenze`, che leggono libreria o numeri della scheda: li fa girare la CI), build.
