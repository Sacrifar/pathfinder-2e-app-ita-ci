# Revisione PR #780 (giro finale) — claude/fix-qa265-d @f4a253580, base 19f08b2a3

Esito: **approvabile**. Nessun rilievo alto o medio. Due bassi e una cosmetica (sotto), nessuno blocca il merge.

## Rilievi

### Alte
Nessuno.

### Medie
Nessuno.

### Basse
1. **Test di «Offensiva» senza il ramo `mobility`** (`CommanderModalIt.qaN261.dom.test.tsx`): il test prepara solo «Strike Hard!» (offensiva) e controlla solo `option[value="offensive"]` e i badge di quella tattica. Se `case 'mobility'` o `<option value="mobility">` puntassero alla chiave sbagliata, il test resterebbe verde. Oggi il codice è giusto (`t('commander.mobility')`, chiave presente in en/it). Rimedio: aggiungere l'asserzione su `option[value="mobility"]` («Mobilità»/«Mobility»). (Rilievo coincide con Gemini 1.)
2. **Igiene dello store delle spunte in `tacticOffers.test.ts`**: i due test nuovi chiamano `setActiveLanguage('it')` e `setArmedModifier` fuori dal `try`, e lo store viene pulito solo nel `finally`, senza `clearArmedModifiers()` prima. Con `isolate: false` dipendono dal fatto che gli altri file puliscano (quasi tutti lo fanno in `afterEach`). Rimedio: `clearArmedModifiers()` all'inizio e le due chiamate dentro il `try`, oppure un `afterEach`. Nessun rosso oggi. (Coincide con Gemini 2.)

### Cosmetiche
3. **Commento «talento da Rodomonte»** in `tacticOffers.test.ts`: la classe nell'app è «Spadaccino» (`swashbuckler.title`); «Rodomonte» compare solo in quel commento. (Coincide con Gemini 4.)

## Schede provate (reggono, una riga ciascuna)

**Avviso di tattica (`TacticSignalNotices`)**
- «Strike Hard!» EN / «Colpire Forte!» IT: la regex `/[.!?…]$/` lavora sul nome mostrato e toglie `{tactic}.` dal modello (presente così in en.ts:5735 e it.ts:5733): regge.
- «Wait For It...» / «Aspetta...»: il punto finale basta alla regex: regge.
- «Roaring Charge» / «Carica Ruggente»: il punto resta: regge.
- Nome inglese ripiegato in IT (manca `nameIt`): il controllo è sul nome mostrato, coerente: regge.
- Mittente senza nome: `{name}` sostituito dopo, indipendente: regge.
- Modello futuro senza «{tactic}.»: `replace` non trova nulla e non fa danni: regge.
- Altre frasi con `{tactic}` (`tactics.use.signalSent`, `lorePlace`): nessun punto dopo il nome: nessun doppio punto.

**Nome della spunta (`allyRulesEffectNameIt`, `localizeSourceByKind('effect')`, `italianSourceFields`)**
- Comandante L17 offre «The Bigger They Are», alleato accetta con 3 compagni: la fonte è `kind: 'effect'`, ora con `sourceIt`/`nameIt` «Più Grandi Sono» in `OptionalModifierTicks`, nel pannello situazionale (`m.sourceIt` prima di `sourceName('feat', …)`) e nell'etichetta del tiro (`optionalRollStore` usa `nameIt`): regge.
- Lato comandante, «Le mie offerte»: `nameOf` usa `entry.nameIt` e per le tattiche `getContentNameIt('action', …)` («Più Grandi Sono» in actions.it.json): già giusto, non toccato.
- Spadaccino L12 con il talento The Bigger They Are: `localizeSourceByKind('feat', …)` e `localizeSourceName` restano «Più Sono Grandi» (il talento ha `kind` feat): regge.
- Collisioni nel resto del catalogo: ho confrontato ogni voce `rules` con nameIt con le tabelle di talenti, azioni e incantesimi (feats/actions/spells.it.json): l'unico nome diverso è The Bigger They Are. I lettori che usano solo `localizeSourceName` (SurvivalHeader, TopBar, damageBreakdown, saveDegreeUpgrades) non cambiano esito per nessun'altra voce.
- Effetto di libreria omonimo di una voce `rules`: ora vince il nome della voce; il test a tabella verifica che coincidano: regge.
- Spunta di competenza di Ombre al Chiaro di Luna: `proficiencyTicks` riscrive il nome con «(competenza)» dopo `italianSourceFields`; c'è un test: regge.
- Ramo grado di successo / tira due volte (`italianSourceFields` usato anche lì): stesso comportamento, solo per le voci `rules` con fonte `effect`: regge.
- Ramo `endsEffect` (riga 2160): chiamava già `localizeSourceByKind('effect', …)`, ora con la priorità alla voce: coerente.
- EN: `localizeSourceByKind` restituisce subito il nome con lingua ≠ it: invariato.
- Moduli di avvio / `gameDataModuleScan`: `effectLibrary.ts` importava già `allyBuffCatalog` per valore (`getAllyRulesEffectDef`) e `sourceNameLabel` importava già `effectLibrary`: nessun modulo nuovo nella chiusura di avvio. `allyBuffCatalog` importa solo tipi e `allyBuffDescriptionsIt` (che non importa nulla): nessun ciclo nuovo.
- Costo: `find` lineare sul catalogo per ogni fonte `effect`; trascurabile.

**«Offensiva» (`CommanderModal`)**
- Panoramica, filtro e badge usano `t('commander.offensive'/'commander.mobility')`; `TacticsPanel` e `TacticBrowser` usavano già le stesse chiavi: ora uniforme. «Tutte/All» resta scritto in linea (fuori ambito).
- `TacticCategory` ha solo `mobility | offensive`: il ramo `default` non si attiva.

## Confronto con il report del delegato
- Quello che il report dichiara coincide con il codice (tre correzioni, riga in MAPPA, test aggiunti, due asserzioni «!.» aggiornate).
- Il report segnala `test:isolated` come da guardare per l'import di `allyBuffCatalog`: verificato sopra che non aggiunge moduli alla chiusura di avvio; resta comunque da far girare in CI.
- Nessuna CI sulla PR (`gh pr checks`: nessun controllo). Non ho eseguito test (revisione in sola lettura).

## Rilievi di Gemini
- 1, 2, 4: veri, già sopra (bassi/cosmetico).
- 3 («voce `rules` con `nameIt === name` e talento omonimo con traduzione diversa»): vero come descrizione del codice ma oggi non si attiva su nessuna voce; ipotetico, non lo conto come rilievo. Nessun rilievo falso.

## Da ricontrollare nel browser
Le tre ricette del report del delegato (avviso, spunta «Più Grandi Sono» con l'etichetta del tiro, «Offensiva»), a 1440 e 375, IT ed EN.
