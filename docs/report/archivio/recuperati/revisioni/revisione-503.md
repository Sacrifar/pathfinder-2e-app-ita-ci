# Revisione #503: tranche 2, lotti l31-l33 dei testi delle creature (claude/tranche2-l31-l33)

Commit `647f435da` (testi) e `200c25d9b` (report). Il diff contro `origin/lavoro/migliorie-6` tocca solo:
- 3 JSON nuovi (`creatures-tranche-texts/l31-l33.it.json`, 160 + 138 + 154 = 452 voci);
- il report.

`effectNamesIt.ts` non cambia.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r503/`, nello scratchpad.

- **Campione di fedeltà: 31 voci,** una ogni 15 per lotto, più le voci segnalate dagli script e quelle dei dubbi (l31 #6, #22, #47, #48, #133, #136; l32 #26, #43, #52, #66, #103-116; l33 #32, #63, #64, #68, #99, #106, #127, #147).
- **Su tutte le 452 voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - guardia della #500 con `r500/scan.mjs`;
  - luoghi, cercando le parole maiuscole uguali in inglese e in italiano;
  - rango, Purificare Afflizione, bleed («persistent» contato in inglese e in italiano), Requisiti e Prerequisiti.

## Esito: 0 alte, 0 medie, 3 basse

## Rilievi

### B1: bleed reso «persistenti» senza persistent nell'inglese (7 voci)
La regola decisa per la #501 dice: «persistenti» solo se lo dice l'inglese. Il report di questa PR applica ancora la regola vecchia, «danni persistenti da sanguinamento» sempre.

| Voce | Inglese | Italiano ora |
|---|---|---|
| l31 #6 Impale | 1d6 bleed | 1d6 danni persistenti da sanguinamento |
| l31 #22 Flay | 1d6 bleed (2d6 bleed) | persistenti, 2 volte |
| l31 #47 Bloody Rebel | 3 bleed damage | 3 danni persistenti da sanguinamento |
| l31 #48 Hamstring | 6 bleed damage | 6 danni persistenti da sanguinamento |
| l32 #26 Dismember | 2d10 bleed | 2d10 danni persistenti da sanguinamento |
| l32 #52 e #66 Fan of Daggers | 2d10 bleed damage | 2d10 danni persistenti da sanguinamento |

**Correzione:** «danni da sanguinamento» in queste 7 voci (8 occorrenze).

Restano giuste le voci in cui l'inglese dice «Persistent Bleed Damage», come l31 #19, #49 e l32 #113-115.

### B2: «Requisito» al singolare (3 voci) e «Prerequisites» = «Requisiti» (2 voci)
- **«Requisito»:** l33 #68 (Consume Confusion), #99 (Feed on Fear), #147 (Red Ruin Stance).
  - **Correzione:** «Requisiti», la forma usata in app 572 volte contro 2, come la #501 B3.
- **«Prerequisites»:** l33 #63 (Claim Corpse) e #64 (Death Light) lo rendono «Requisiti» (dubbio 5 del report).
  - La #501 (l29 #83, #87) e la #502 (l34 #59) lo rendono «Prerequisiti».
  - **Correzione:** «Prerequisiti», così l'etichetta resta la stessa in tutte le tranche.

### B3: coerenza con le PR parallele
- **l33 #106, Gauntlight:** la PR lascia «in cima a Gauntlight».
  - La #502 (`038cdb19a`) traduce il faro come «Luce del Guanto», come l'oggetto in `equipment.it.json:2198`.
  - Il coordinatore ha già approvato quella forma, che è nella riga del glossario «Tranche 2 l34-l36» («Gauntlight (il faro) = Luce del Guanto»).
  - È un luogo, quindi vale la riga 11 del glossario.
  - Il background che dice ancora «Gauntlight» è il seguito fuori lotto già segnalato nella #502.
  - **Correzione:** «in cima alla Luce del Guanto».
- **l33 #127, «Effetto: Fetore Xulgath»:** va corretto in «Effetto: **Fetore**», come la #501 B1. Il resto dell'app e la voce `'Xulgath Stench': 'Fetore'` della #499 usano «Fetore».

**Nota, non un rilievo:** l33 #32 rende bag of holding con «Borsa Conservante». In app convivono «borsa conservante» (oggetti vecchi) e «Borsa Capiente» (Spacious Pouch, il nome Remaster). La #502 ha scelto «Borsa Capiente». Uniformare è facoltativo, e la forma consigliata è «Borsa Capiente».

## Richieste del coordinatore
- **Luoghi:**
  - Balena Nera (l31 #133, #136, «la guardia della Balena Nera») e Pozza dei Segreti (l32 #43) vanno bene.
  - Gauntlight è B3.
  - Stormholt è un piano e resta, come da glossario. Le aree delle mappe restano come sono.
  - Nessun altro luogo inglese è rimasto nel testo italiano.
  - Le parole maiuscole uguali nelle due lingue sono PNG, divinità e organizzazioni: Belcorra, Borbo, Kalyn, Japu, Norgorber, Roseguard, Velberi, Volluk, Quordein, Skinner.
- **Rango:**
  - Gli incantesimi sono a posto: l31 #90 «di 6° rango», l32 #97 «fino al 10° rango», l33 #114 «Resurrezione di 7° rango».
  - Restano «livello» solo le creature (l31 #94, l33 #29).
- **Purificare Afflizione:** nessuna «Rimuovere Maledizione».
- **Guardia della #500:** 0 Esibizione, 0 Intimidazione, 0 «Conoscenza della X» nei tre lotti.
- **Effetti:** 13 «Effetto: X» coincidono con il nome della capacità.
  - Dirty Bomb, Reclamare il Cadavere, Leggere le Stelle e Benedizione di Kharnas o li conosce il parser, o non c'è una capacità con lo stesso nome.
  - Dirty Bomb e Leggere le Stelle tengono il grado di successo tradotto.
  - Resta il caso di B3.
- **Nomi:** a parte B3, le proposte vanno bene.
  - Le correzioni del delegato (status → «di stato», «designazione», «riaccordare») sono giuste.
  - Gli incantesimi citati coincidono con `spells.it.json`: Ammaliamento, Soggiogare, Polvere di Fata, Suono Spettrale, Accesso di Risa, Guida.

## Decisione aperta: i PNG daimonici di l32 #103-116
**Come l'app tratta le creature uniche che hanno per nome solo un titolo.**

In originale, nella prosa, con l'articolo:
- Stag Lord, Tiger Lord, Horned Hunter, Wriggling Man, Lonely Warrior, Gardener (#498);
- Vanish Man (#501);
- Kallas Devil, Melfesh Monster, Mosquito Witch (#495, glossario);
- in questa stessa PR, «la Skinner», «Mother Venom», «Sad Liza», «Twisted Jack».

**Quando il titolo varia per una forma diversa** si traduce solo il descrittore: Skeletal Tiger Lord = «un Tiger Lord scheletrico» (l24 #69, #498).

**Si traduce tutto solo se l'app ha già una forma italiana** da un oggetto o da una capacità: Re delle Lanterne, il Principe Coniglio (Lama del Principe Coniglio), la Bestia Trafiggente.

**Il caso concreto.** La Daemonic Skinner è la forma daimonica dello stesso PNG che in l31 #19-23 (Wrent Dicaspiron) si chiama «la Skinner». Se la si traduce «Scuoiatrice Daimonica», in l31 il lettore trova «la Skinner» e in l32 «la Scuoiatrice», due nomi per lo stesso personaggio. Lo stesso testo di l32 #114 dice poi «la Skinner può…».

**Resa consigliata: tenere il titolo e tradurre solo «Daemonic»,** come Tiger Lord scheletrico:
- **«la Skinner daimonica»** (#112-116; nelle frasi dopo, «la Skinner»);
- **«il Rumormonger daimonico»** (#108-111);
- **«l'Infector daimonico»** (#103-107).

«Daimonico» è già l'aggettivo usato in app. Così la prosa resta legata all'intestazione, che mostra il nome inglese della creatura, e al PNG di l31.

**Se si vuole tradurre i titoli,** è una decisione da prendere per tutta l'app, non solo per questi tre. Bisognerebbe rifare anche Stag Lord, Tiger Lord, Wriggling Man, Vanish Man e gli altri, già uniti o in PR. In quel caso le rese proposte (Infettore / Diffamatore / Scuoiatrice Daimonica) vanno bene. «Infettore» coincide con il nome della capacità Infector (`lotto-2.it.json:1880`).

## Campione: fedeltà
Le 31 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (36, 18, 12 e 3 m; 1 miglio = 1,5 km).

Sono corretti anche:
- tiri salvezza «su …»;
- condizioni maiuscole e accordate: Impreparata, Immobilizzata, Occultate, Nascoste, Non Individuate, Occultato;
- tratti: Predizione, Teletrasporto, Polimorfismo;
- azioni: Fuggire, Infilarsi, Spingere, Studiare il Bersaglio, Creare un Diversivo, Mentire, Cambiare Forma.

## Non verificato
- Guardie e `test:guardie` non li ho eseguiti: il report del delegato li dà verdi.
- La guardia della #500 l'ho riprodotta con le sue regex.
- Nessuna prova nel browser.
- Le circa 410 voci fuori dal campione le ho controllate solo con i pattern e gli script.
