# Revisione PR #580 — condizioni maiuscole negli altri file

Punta ea56518f6 (3 commit: 1d6aa7abe JSON, 239a41853 atteggiamenti, ea56518f6 .ts). Base lavoro/migliorie-6 6075f6aa5 (merge-base), merge pulito (tree ee43a1792023…). Note del delegato: `side-session-notes/.../condizioni-altri.md`.

## Verifiche

**JSON** (actions, backgrounds, conditions, equipment, equipment-combat, criticaldeck):
- Il confronto stringa per stringa fra base e punta dà 1489 parole cambiate, tutte solo nelle maiuscole. Chiavi invariate.
- Le uniche differenze che non sono di maiuscole sono 6 voci passate a «Scortese». Ho controllato ciascuna sull'inglese: in tutte c'è «unfriendly».

| Voce | Testo prima | Inglese |
|---|---|---|
| actions q9nbyIF0PEBqMtYe, Command an Animal | «poco amichevole» | hostile or unfriendly |
| actions tHCqgwjtQtzNqVvd, Coerce | «scontroso» ×4 | becomes unfriendly |
| conditions I1ffBVISxLr2gC4u, Unfriendly | «sfavorevole» | — |
| equipment hw81uONdpyUbdWUJ, Dream Pollen Snare | «sgradevole» ×2 | unfriendly or hostile |
| equipment idZvtwLg0E3AWnur, Captivating Score | «non amichevole» | — |
| equipment RpGBzy2OpdfgJmpo, Drumish Pearl Token | «non amichevole» | — |

**.ts**:
- Il word-diff conta 261 parole cambiate: tutte e solo maiuscole, tutte dentro stringhe mostrate all'utente (`descriptionIt`, `it:`, `reminderTextIt`, `degreeNoteIt`, i valori di `AC_NOTES_IT`, le frasi di `FIXED`). Nessuna chiave, slug o id toccato.
- Nel codice non di test non ci sono `includes`, `match`, `test`, `replace` o regex sulle forme minuscole cambiate. L'unico riferimento è `includes('prone')` in errataSystem.ts:587, sul predicato Foundry inglese, che la PR non tocca.
- Le aspettative dei test e le fixture sono aggiornate in modo coerente (monsterRowsIt, prerequisitesT2It, runesmithRunesIt, sf2ToggleAltaD, GMMonsterStatBlock, qaFixturesO3S3).

**Test** `condizioniMaiuscole.altri.test.ts`:
- Liste chiuse con conteggi: `COMMON_USES`, `DESCRIPTIVE`, `TS_COMMON_USES`.
- Le parole ambigue (nascosto, invisibile, morente, ferito, rotto, osservato, confuso, controllato) sono controllate solo nei contesti sicuri.
- Un controllo vieta le vecchie forme di unfriendly.
- Ho verificato sull'inglese il campione dei dubbi: «Sei trattenuto sul posto» (Grabbed, «held in place»), «di chi viene trattenuto», «scivoloso e maldestro», «afferrato da una paura», «lasciano il nemico confuso», «Animali spaventati», «ti lascia nauseato», «affascinato» dei background, «è ostile a ogni magia». Sono usi comuni: minuscolo giusto.

**Campione dei maiuscoli**:
- Su 1510 parole rese maiuscole, 1489 hanno nell'inglese la keyword della condizione corrispondente.
- Delle 21 rimaste, le 3 del mazzo dei critici non hanno un testo inglese da confrontare; le 18 controllate sono i rilievi M1, M2, B2 e B3.

## Rilievi

### Alte
Nessuna.

### Medie
- **M1** `src/data/i18n/conditions.it.json:15`, `dfCMdR4wnpbYNTix` (descrizione di **Stordito**):
  - «Sei diventato Privo di Sensi. Non puoi agire.» L'inglese è «You've become senseless»: la traduzione era già imprecisa, e con la maiuscola ora nomina un'altra condizione (Privo di Sensi = Unconscious) dentro la descrizione di Stordito.
  - Fix: minuscolo e riformulazione, per esempio «Sei frastornato. Non puoi agire.» oppure «Hai perso la cognizione di ciò che ti circonda.»
- **M2** `src/data/i18n/conditions.it.json:7`, `6dNUvdb1dhToNDj3` (descrizione di **Broken**):
  - 9 volte «Infranto/Infranta», ora con l'iniziale maiuscola come se fosse il nome della condizione. Il nome è invece «Rotto»: `translations.ts:4344`, e la PR stessa usa «Rotto» altrove (monsterRowsIt, Sensei's Parasol, The Rabbit Prince).
  - Fix: «Rotto/Rotta» in tutta la descrizione.

### Basse
- **B1 — falsi negativi su «rotto»** (l'oggetto ha la condizione Broken, «broken» nell'inglese):
  - `equipment.it.json:10557` The Rabbit Prince: «se la tua arma è già rotta» (accanto a «la condizione Rotto»);
  - `equipment-combat.it.json:966` Hydrocannon: «rendendo l'idrocannone rotto»;
  - `equipment-combat.it.json:759` Tidal Fishhook: «Un amo delle maree rotto (ma non distrutto)»;
  - `equipment.it.json:9305` Vaultbreaker's Harness: «Gli oggetti rotti o distrutti»;
  - `equipment.it.json:8589` Clockwork Chirper: «Una volta rotto» (subito dopo CA, Durezza, PF e SR);
  - `equipment.it.json:8645` Thieves' Tools (Concealable): «sono rotti»;
  - `actions.it.json:524` Pick a Lock: «Riparare un kit rotto».
  - Restano minuscoli i sensi fisici: fiasche «rotta» quando si spaccano, ghiaccio, sigillo, vetri e specchi.
  - Fix: maiuscola. Nel test, «rott» oggi è controllato solo dopo «diventa/condizione/valore di»: aggiungere «già rott», «è rott», «sono rott».
- **B2 — condizione sbagliata, ora messa in evidenza dalla maiuscola** (traduzioni già sbagliate prima della PR):

| File e voce | Testo attuale | Inglese | Correzione |
|---|---|---|---|
| actions.it.json:948, Ring Bell | «a causa di Stordito» | Stupefied | Stupefatto |
| equipment.it.json:8067, Alcohol, stadio 5 | «Stordito 2» | stupefied 2 | Stupefatto 2 |
| equipment.it.json:9976, Liar's Bangle | «Il bersaglio è Confuso» | Stupefied 1 | Stupefatto 1 |
| equipment.it.json:10592, Final Blade | «Immobilizzata» ×2 | restrained | Trattenuta |
| actions.it.json:949, Swing the Censer | «sono Nascoste per quelle al suo interno» | concealed | Occultate |
| equipment.it.json:10350, Animal Pheromones (Greater) | «fino ad Amichevole» | helpful | Disponibile |
| equipment.it.json:10613, Void Mirror | «è Amichevole» | helpful | Disponibile |

- **B3 — falsi positivi**:
  - `equipment.it.json:9651` Crushing (Greater): «lasciano i tuoi nemici Storditi». L'inglese «leave your foe staggered» è colore narrativo; gli effetti veri sono Maldestro 2 e Infiacchito 2. Fix: minuscolo, meglio «barcollanti».
  - `equipment.it.json:8945` Crackling Bubble Gum (Lesser): «viene anche Immobilizzata dalla gomma». L'inglese è «bound with sticky gum», e l'effetto è una penalità di –3 m alla Velocità, non Immobilizzato. Fix: minuscolo, meglio «resta invischiata nella gomma».

### Note
- I seguiti del delegato vanno in un lotto a parte: «nascosto/celato» per Occultato in alcuni .ts, «più impreparato» nelle righe delle creature, e i testi italiani scritti a mano in src/components.
- «che hai Afferrato o Trattenuto» (strikeActionTicks, wrestlerGrappleTicks) segue la convenzione già usata in feats.it.json (#579): ok.

## RIEPILOGO
0 alte, 2 medie, 3 basse.
- **Cosa è a posto**: diff dei JSON e dei .ts solo maiuscole, tranne 6 «Scortese» verificati su unfriendly; nei .ts nessuna chiave, slug o confronto toccato; merge pulito.
- **M1**: nella descrizione di Stordito c'è «Privo di Sensi» per «senseless».
- **M2**: la descrizione di Rotto usa «Infranto/a» maiuscolo.
- **B1**: 7 «rotto» che sono la condizione rimasti minuscoli.
- **B2**: 8 condizioni tradotte male e ora maiuscole (Stupefied resa con Stordito e con Confuso, restrained con Immobilizzata, concealed con Nascoste, helpful con Amichevole).
- **B3**: 2 falsi positivi (staggered, bound with gum).
