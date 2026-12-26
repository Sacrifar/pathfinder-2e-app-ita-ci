# Revisione #514: tranche 2, lotti l64-l66 dei testi delle creature (claude/tranche2-l64-l66)

HEAD `5a757caac`, sulla base `a641d342a`. Il diff contro `origin/lavoro/migliorie-6` tocca:
- 3 JSON nuovi (`creatures-tranche-texts/l64-l66.it.json`, 165 + 132 + 163 = 460 voci);
- `effectNamesIt.ts` (+6 voci);
- il report.

Il glossario non cambia.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r514/`, nello scratchpad. Ho letto anche i dati Foundry con node, per Kelorbeyan.

- **Campione di fedeltà: 28 voci,** una ogni 16 per lotto, più le voci richieste: l64 #157; l65 #41, #112-113, #125-126; l66 #20, #82, #102, #134, #136.
- **Su tutte le voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - guardia della #500 con `r500/scan.mjs`;
  - controlli mirati con `r505/chk.mjs`;
  - chiavi doppie con `r508/dup.mjs` e `r510/effdup.mjs`;
  - confronto con gli scheletri;
  - tratti di allineamento.

## Esito: 0 alte, 0 medie, 1 bassa

## Rilievo

### B1: «guardia kelorbeyan»: Kelorbeyan non è un luogo né una stirpe, è il cognome di una famiglia
- **Dove:** l65 #125-126 e la riga 29 della tabella dei nomi.
- **Cosa dicono i dati Foundry:** il PNG Kangir (`paizo-pregens/mark-of-the-mantis/kangir.json`), della stessa avventura «Mark of the Mantis» della creatura, nomina la sua patrona: «**Doatara Kelorbeyan**, a noblewoman who lives in the Petal District». La Kelorbeyan Guard è quindi una guardia della casata Kelorbeyan.
- **Perché è un errore:** scritto minuscolo come aggettivo, «la guardia kelorbeyan» si legge come un popolo o una stirpe, come «guardia boggard».

**Correzione:**
- «**la guardia dei Kelorbeyan**» (cognome in originale, maiuscolo, come i PNG);
- poi «la guardia».
- Nella tabella: «Kelorbeyan Guard = guardia dei Kelorbeyan».

## Richieste del coordinatore

### Le 6 voci di `effectNamesIt`: vanno bene
- **Le voci:**
  - Sguardo Ipnotico;
  - Risucchiare la Volontà;
  - Fortificazione della Fede (Marchio);
  - Alzare le Difese;
  - Nube di Allergeni;
  - Controllo della Tecnologia.
- **Coincidono con i nomi già in app:**
  - con il `nameIt` della capacità già in app (un solo valore per chiave);
  - «(Marchio)» è il qualificatore tra parentesi, come le altre voci con suffisso.
- **Coincidono con i testi:** la coda «Effetto: …» c'è in tutti e 6 i casi.
- **Chiavi:** 218 chiavi, nessuna doppia.

### Death Gasp senza voce: va bene la soluzione dei lotti precedenti
- **La coda è giusta anche senza la voce:** il testo di l66 #136 finisce già con «Effetto: Rantolo di Morte», cioè il nome della capacità (`"Death Gasp": "Rantolo di Morte"`, un solo valore). È la stessa situazione di l61 #112 della #512, che `eff.mjs` dà OK.
- **Perché la guardia blocca la voce:** il talento Death Rattle ha lo stesso nome italiano, «Rantolo di Morte». Lasciare fuori la voce è l'unica scelta che non tocca il nome del talento.
- **Seguito facoltativo, fuori lotto:** la vera causa è l'omonimia tra la capacità della creatura (Death Gasp) e il talento (Death Rattle). Se si vuole togliere, si rinomina la capacità, per esempio «**Ultimo Rantolo**». Allora la voce si può aggiungere. Il nome è da approvare e va cambiato in `lotto-1` e in tutti i lotti che lo usano (l04, l05, l07, l08, l21, l61, l66).

### l66 #134 «non-evil deity»: resa consigliata «divinità non malvagia»
- **Il testo inglese è pre-Remaster:** dice «non-evil», e il punto 13 del brief vuole il pre-Remaster tradotto fedelmente.
  - «Non empia» tradurrebbe «non-unholy», che è un'altra cosa: un tratto Remaster di santificazione, non un allineamento.
  - Ma l'inglese non lo dice, e in Remaster le divinità non hanno questo tratto in modo che si possa dedurre.
- **In app** c'è già «divinità non malvagia» 8 volte, e nessun «non empia». Nella #512 l'ho accettata uguale in l61 #107.
- **Non è un tratto di allineamento:** è prosa, quindi la regola del glossario alla riga 168 non c'entra.

### Kelorbeyan (l65 #125-126): non è un luogo
È il cognome della nobile Doatara Kelorbeyan (vedi B1). Resta in originale, come i PNG, ma con l'articolo e la maiuscola: «la guardia dei Kelorbeyan».

### «Conoscenza Scheletrica» (Skeletal Lore, l64 #157): resa consigliata «tenerla»
- **È un nome di capacità già approvato** e in uso in due posti:
  - `lotto-1.it.json:3105`, `"Skeletal Lore": "Conoscenza Scheletrica"`;
  - il testo di Monster Core `creatures-mc-texts/t14.it.json:55` (lo skulltaker), con la stessa frase di l64 #157.
- **La regola «Conoscenza (X)»** (#504) serviva a togliere la forma «Conoscenza della X» per le Conoscenze normali (Sailing Lore = Conoscenza (Navigazione)). «Conoscenza Scheletrica» è il nome proprio di un'abilità speciale che vale per qualsiasi argomento, come «Tradizione Bardica» (Bardic Lore, nel glossario). La guardia della #500 non la segnala.
- **Se si vuole l'uniformità piena:** «Conoscenza (Scheletri)». Va cambiata insieme in quattro posti:
  - `lotto-1:3105`;
  - `t14:55` (2 volte);
  - l64 #157 (2 volte);
  - il nome della capacità.
  - Non lo consiglio, perché tocca testi Monster Core già approvati senza un guadagno per chi gioca.

## Altri controlli
- **Scheletri:** l64 165/165, l65 132/132, l66 163/163. Gli `en` sono identici e nella stessa posizione, e nessuna voce è vuota.
- **Conflitti** (`git merge-tree`):
  - 0 con la base `a641d342a`, con la #511 (l55-l57), con la #512 (l61-l63) e con la #513 (l58-l60);
  - **con la #510 (l52-l54): conflitto in `effectNamesIt.ts`.** Tutte e due aggiungono un blocco nello stesso punto. Si risolve tenendo i due blocchi; le chiavi non si sovrappongono.
- **Chiavi doppie** con gli 89 file `creatures-*-texts`: 0.
- **Regole del brief comune:**
  - guardia della #500: 0 / 0 / 0;
  - Requisiti al plurale;
  - rango per gli incantesimi;
  - Purificare Afflizione (l64 #32);
  - Punti Focalizzazione;
  - Terreno Consacrato.
  - **Tratti di allineamento: nessuno.** «Trofei malvagi» (l64 #12) e «divinità non malvagia» sono prosa.
- **Falsi positivi di `pat.mjs`:** +3 m al posto di «+10 foot», valori «–N», Fiala di Gelo, Soffio del Kobold.

## Campione: fedeltà
Le 28 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (1,5, 3, 4,5, 6, 9, 12 m; 100 miglia = 150 km; 1 pollice = 2,5 cm).

Sono corretti anche:
- condizioni maiuscole e accordate: Impreparate, Nauseato, Prono, Occultato, Rallentata;
- azioni: Alzare uno Scudo, Salto in Alto, Salto in Lungo, Nascondersi, Muoversi Furtivamente, Afferrare, Spingere, Interagire, Lanciare un Incantesimo;
- tratti: Sacro, empie, letale d10;
- danni spirituali / da vuoto / da vitalità;
- «Manuale di Gioco 406» (Core Rulebook).
- l64 #22: «precision precision» dell'inglese è reso giustamente una volta sola.

## Note, non rilievi
- **Nomi propri fatti di parole comuni, lasciati in inglese.** Con la regola dei titoli dei PNG (riga l49-l51) e le rese già date (Civetta delle Nevi nella #513, Vecchio Scorzaspina nella #509), verrebbero:
  - Desert Wind (cavallo, l66 #20) → «**Vento del Deserto**»;
  - Little Zura (l66 #102) → «**Piccola Zura**»;
  - la nave «Unsinkable» (l66 #82) → «l'**Inaffondabile**».
  - Le bande Hungry Blade e Blue Streak restano in originale, come organizzazioni.
  - Facoltativo, ma consigliato per coerenza.
- **l65 #41 «come focus»:** nel glossario «focus» è sempre focalizzazione (tratto Focalizzazione, «componente di focalizzazione»). Più naturale: «usa una bacchetta meccanica **come strumento di focalizzazione**». È facoltativo.

## Non verificato
- `test:guardie` non l'ho eseguito. Il report del delegato lo dà verde dopo aver tolto Death Gasp.
- La guardia della #500 l'ho riprodotta con le sue regex.
- Nessuna prova nel browser.
- Le circa 420 voci fuori dal campione le ho controllate solo con i pattern e gli script.
