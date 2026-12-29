# Stendardo con la sola Dedizione del Comandante

## Esito

- **Sola Dedizione:** nessuna riga nel pannello situazionale, come prima. Spegnere lo stendardo non cambierebbe niente (né numeri né offerte agli alleati), e il pannello mostra solo voci che attivano qualcosa. Lo stendardo resta acceso di partenza in modo implicito. Il raggio di 9 m è già nella descrizione del talento.
- **Classe Doppia (bug corretto):** il Comandante come seconda classe non offriva lo stendardo agli alleati della sessione. Ora lo offre; spento, o con la variante spenta, no. La riga nel pannello c'era già, una sola.

## La regola

La Dedizione dà davvero un'aura, solo per le tattiche:

- **Battlecry!, p. 52** (`PF 2e - Battlecry!.txt`): uno stendardo con un'aura di 30 piedi per usare le tattiche, senza il bonus ai TS su Volontà e alle CD contro la paura.
- **Archives of Nethys** ([archetipo Comandante](https://2e.aonprd.com/Archetypes.aspx?ID=322), [classe](https://2e.aonprd.com/Classes.aspx?ID=66)): stesso testo, nessuna errata segnalata.
- **Foundry** (`commander-dedication.json`): RollOption `commanders-banner` accesa di partenza e aura di 30 piedi.

## File cambiati

- `src/utils/allyOffers.ts`: l'offerta «di classe» vale anche per la seconda classe.
- `src/utils/commanderDualClass.test.ts`: l'offerta dello stendardo da seconda classe (visto rosso).
- `src/utils/fix3dDefaultOn.test.ts`: con la sola Dedizione acceso e senza riga, e spegnerlo non cambia niente (visto rosso); con la classe, prima o seconda, una riga sola.
- `src/utils/situationalToggleCoverage.audit.test.ts`: la ragione dell'eccezione per la Dedizione dice il vero.
- `docs/BUG-REGISTRO.md`: B749 (la riga inerte del mio primo commit, tolta), B750 (offerta da seconda classe), B751 (aperto: tattiche della Dedizione), con i conteggi aggiornati.

La riga nel pannello aggiunta dal primo commit di questo ramo, con il suo testo, è stata tolta del tutto.

## Comandi eseguiti

- I due test nuovi visti rossi prima delle correzioni.
- Test che leggono il pannello, lo stendardo, le offerte, le fixture, le traduzioni e i cicli di import: 183 file, 6499 test verdi, 32 saltati.
- `bugRegistryAreas`, registro e conteggi: verdi. `npx tsc -b` ed ESLint sui file toccati: puliti.

Non eseguiti sul PC: suite completa, audit (`src/audit`, che leggono anche `getAllyOffers`), `test:guardie`, `check:delegato`, build.

## Non verificato

Niente nel browser. L'offerta agli alleati non è provata in una sessione con due giocatori.

## Da ricontrollare nel browser

A 1440 e a 375 px, in italiano e in inglese.

1. **Sola Dedizione.** Importa `scripts/qa/fixtures/O3S2-campione-aure-L14.json` e apri gli effetti situazionali. C'è la riga dell'aura del Campione; non c'è «Stendardo del Comandante» / «Commander's Banner».
2. **Classe Doppia, pannello.** Con un Guerriero nuovo di 2° livello, attiva la variante «Classe Doppia» e scegli il Comandante come seconda classe. Negli effetti situazionali c'è una sola riga «Stendardo del Comandante», con il +1 ai TS su Volontà contro la paura.
3. **Classe Doppia, offerta (serve una sessione GM con un secondo giocatore).** Con lo stesso personaggio nella sessione, l'altro giocatore riceve «Stendardo del Comandante». Spento lo stendardo nel pannello, l'offerta sparisce.

## Visto di passaggio

- **Funzione mancante (B751):** con la sola Dedizione le tattiche e il folio non si vedono né si scelgono. Non c'è una finestra della Dedizione, e quella del Comandante e il blocco delle tattiche chiedono la classe.
- La riga della classe Comandante mostra il bonus contro la paura ma non il raggio. Non l'ho cambiata.

## Decisioni

- Nessuna riga con la sola Dedizione: la regola del pannello (solo voci che attivano qualcosa) vince su quella delle aure accese con interruttore.
- Il raggio resta dove il talento si legge: non ho creato una finestra della Dedizione (è la funzione mancante B751).
