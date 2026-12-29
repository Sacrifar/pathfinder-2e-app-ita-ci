# Obsidian: bug leggibili senza aprirli (branch `claude/obsidian-bug-leggibili`)

Richiesta dell'utente riferita dal coordinatore (2026-12-05): nella vista Obsidian (`npm run obsidian:esporta`) i bug si vedevano solo come B004, B005…, e per capire cos'erano bisognava aprirli uno per uno.

## Esito

Ogni bug ora si capisce dal nome: nome del file, titolo della nota, alias di ogni link e righe dell'Indice portano «numero · sintesi del sintomo». Esportazione vera nel vault fatta: 206 file, scritti 172, tolti 159, 0 avvisi.

## Cosa cambia (`scripts/obsidian/esporta.mjs`)

| Punto del brief | Fatto |
|---|---|
| 1. Nome dei file | `Bug/B004 · Titolo e colore del tiro Danno senza tipo di danno.md`. Funzione pura `bugNoteName(id, symptom)`, esportata e dichiarata in `esporta.d.mts`. La sintesi è il sintomo del registro senza markdown, senza le parentesi e fino al primo «; ». «: » diventa « - », «/» e «\» diventano «-». Gli altri caratteri vietati da Windows o dai wikilink (`* ? " < > \| # ^ [ ]` e i caratteri di controllo) diventano spazi. Oltre i 60 caratteri (`BUG_NAME_LENGTH`) il nome è tagliato su una parola, con «…». Con il sintomo vuoto resta il solo numero; se togliendo le parentesi non resta niente, si tiene il sintomo com'è. Sul registro intero (745 bug) i nomi sono tutti diversi, il più lungo ha 60 caratteri e nessuno ha caratteri vietati |
| 1. Titolo | La nota si apre, dopo il frontmatter, con «# B004 · <sintomo intero>» (testo passato per `plain()`, quindi niente tag o wikilink per sbaglio). Il frontmatter ha anche la proprietà `sintomo` |
| 2. Alias | Ogni link a un bug ha come alias il nome della nota («B004 · sintesi»): note di audit, note di difetto, Indice. Le file di link separati da « · » (note di audit, Indice) sono diventate elenchi puntati, perché l'alias contiene già « · » |
| 2. Indice | «Bug del registro nominati dai report» è una sezione con un riquadro per stato: «aperto» aperto, gli altri chiusi con un clic. Ogni riga ha un bug con la sua area. Lo stato è nel titolo del riquadro. Stati di oggi: aperto 1, chiuso in parte 1, vedi Fix 27, chiuso 128 |
| 3. Difetti.base | **Non si applica**: la vista filtra su `file.hasTag("pf2e-difetto")` e le sue colonne sono proprietà dei difetti (gravità, audit, zona, casi, natura, stato). I bug (tag `pf2e-bug`) non ci sono, quindi non c'è una colonna del sintomo da aggiungere. Se servisse, la proprietà `sintomo` delle note dei bug permette ora una vista Bases dei bug |
| 4. Vecchi file | La pulizia c'era già: lo script cancella solo i file del **manifest precedente** (`.esportato.json`) che non servono più. Mai cartelle piene, mai ricorsivo, solo percorsi della forma che genera (`OWN_PATH` accetta già `Bug/<qualsiasi>.md`) e dentro la destinazione. Prima della corsa il manifest del vault elencava 208 file, fra cui 157 `Bug/Bnnn.md`. Dopo: «tolti 159» (i 157 bug e 2 note di difetto non più generate), 0 file `Bnnn.md` rimasti in `Bug/`, 157 note nuove. Nessuna nota dell'utente nel resto di `E:\Cervello` linkava `Bug/Bnnn` (grep in sola lettura, esclusi i file generati) |

`docs/report/obsidian-export.md`: aggiornata la riga della tabella che descriveva `Bug/Bnnn.md`.

## Prima e dopo (una riga dell'Indice)

Prima: una riga sola con 157 link e il solo numero (qui tagliata):

```
> [[Pathfinder 2e/Bug/B004|B004]] · [[Pathfinder 2e/Bug/B007|B007]] · [[Pathfinder 2e/Bug/B008|B008]] · [[Pathfinder 2e/Bug/B032|B032]] · …
```

Dopo: un bug per riga, dentro il riquadro del suo stato:

```
> [!bug]+ Stato «aperto» (1)
> - [[Pathfinder 2e/Bug/B446 · damage. in it.ts dice «Vitale»-«Spirituale», la…|B446 · damage. in it.ts dice «Vitale»-«Spirituale», la…]] — area traduzioni
```

## Test (`src/audit/obsidianEsporta.audit.test.ts`, config `vitest.audit.config.ts`)

- Aggiornati i controlli che usavano `Bug/B735.md` fisso: ora la nota si cerca dal numero nel manifest (`bugRel`). Il ciclo «ogni nota di audit rimanda a bug che rimandano a lei» ha una regex nuova e pretende almeno una corrispondenza, così non resta verde a vuoto.
- Nuovo: per ogni nota di bug esportata
  - il nome è `bugNoteName` del registro e non supera i 60 caratteri;
  - il titolo è «# Bnnn · …»;
  - `sintomo` coincide con il registro;
  - in tutte le note ogni link a un bug ha come alias il nome della nota;
  - nell'Indice c'è una riga per bug, con l'area.
- Nuovo: `bugNoteName` su casi scritti a mano: parentesi, codice e due punti, «;», caratteri vietati, sintomo vuoto, sintomo tutto tra parentesi, taglio su una parola.
- Nuovo: una vecchia `Bug/B004.md` nel manifest sparisce alla corsa dopo; una `B004.md` che non è nel manifest resta.

## Comandi eseguiti

- `npx vitest --run --config vitest.audit.config.ts --poolOptions.forks.maxForks=2 src/audit/obsidianEsporta.audit.test.ts`: 61/61 verdi. Il primo giro aveva 1 rosso: il mio controllo del titolo non saltava la riga vuota dopo il frontmatter. Corretto nel test.
- `npm run obsidian:esporta`: 206 file in `E:\Cervello\Pathfinder 2e` (scritti 172, invariati 34, tolti 159; avvisi: 0).
- Controllo a mano: l'Indice e tre note.
  - `Bug/B004 · …`: titolo con il sintomo intero, compresa la parentesi.
  - `Bug/B446 · …`: l'unico bug aperto.
  - `Audit/K9 parità`: i bug visti e quelli nominati sono in un elenco puntato con alias leggibile.
- test:guardie: esito verde in 350 s (principale 67 file, audit 12, isolati 1).
- `npx eslint` sui due file toccati: 0 errori (lo script `.mjs` è tra i file che ESLint ignora per configurazione).
- Non lanciati in locale (regola dei controlli pesanti): suite completa, `tsc -b`, `audit:effects` completo.

## Non coperto

- Gli id nudi («B004») dentro i testi copiati dalle fonti (citazioni dei report, colonna «Fix», righe dei difetti) restano come sono: sono testo del repo, non link.
- Qualche sintesi è grezza dove il sintomo comincia con codice. Per esempio «damage.\*» diventa «damage.», perché l'asterisco è vietato nei nomi di file, e «28/19» diventa «28-19». Il titolo dentro la nota ha sempre il sintomo intero.
- Nessuna prova dentro l'app Obsidian: controllati i file generati, non la resa dei riquadri.

## Da ricontrollare in Obsidian

- Aprire `Indice.md`: sotto «Bug del registro nominati dai report (157)» il riquadro «Stato «aperto» (1)» è aperto e mostra B446 con la sua sintesi. Gli altri tre riquadri sono chiusi e mostrano un bug per riga.
- Aprire la cartella `Bug`: i file si chiamano «Bnnn · sintesi», non ci sono più `B004.md`.
- Aprire `Audit/K9 parità.md`: in «Bug del registro» i link si leggono come «B735 · Con «Tagliente» scritto su una Mazza, carta e…».
