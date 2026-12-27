# Revisione PR #580, secondo giro

Commit del delegato: 190b27b39 (fix dei rilievi del primo giro) e c1c6e4efc (sostituzioni di parola). Il merge d12586464 è escluso. Punta c1c6e4efc; merge con lavoro/migliorie-6 pulito (tree 894625a79580…).

## Rilievi del primo giro: tutti chiusi
- **M1**: Stordito ora dice «Sei frastornato. Non puoi agire.»
- **M2**: la descrizione di Rotto usa «Rotto/Rotta» (9 punti).
- **B1**: i 7 «rotto» ora sono maiuscoli (Pick a Lock, Clockwork Chirper, Thieves' Tools, Vaultbreaker's Harness, The Rabbit Prince, Tidal Fishhook, Hydrocannon), più «già Rotta» nel mazzo dei critici. Il test ora controlla anche «già/è/sono rott».
- **B2**:
  - Ring Bell e Alcohol: Stupefatto;
  - Liar's Bangle: «agitato» (flustered) e poi Stupefatto 1 come nell'inglese;
  - Final Blade: Trattenuta ×2;
  - Swing the Censer: Occultate;
  - Animal Pheromones (Greater) e Void Mirror: Disponibile.
- **B3**: «barcollanti» (staggered), «invischiata» (bound with gum).

## Sostituzioni di c1c6e4efc, controllate sull'inglese

| Sostituzione | Dove | Inglese / esito |
|---|---|---|
| {Sbigottito} → Stupefatto/a/i | 4 voci di equipment | link @UUID Stupefied: ok |
| {Infermo} → Nauseato/a | 8 occorrenze di equipment | link @UUID Sickened, accordo di genere corretto: ok |
| {Privo di sensi} → «di Sensi» | 2 occorrenze | ok |
| Stordito → Stupefatto | `exemplarEpithets.ts:67` | en «Stupefied 1»: ok |
| Stordito → Stupefatto | `rogueDebilitations.ts:32` | en «Stupefied 1»: ok |
| Stordito → Stupefatto | `wizardSpellshape.ts:247` | en «Stupefied 2 … Stupefied 3»: ok |
| benevola/o → Disponibile | Request | «friendly or helpful»: ok |
| «ti è di aiuto» → «è Disponibile nei tuoi confronti» | Command an Animal | «helpful to you»: ok |
| collaborativo → Disponibile | Golem Stylus | «helpful toward you»: ok |
| collaborativo → Disponibile | Animal Pheromones (Moderate) | «increases to helpful»: ok |
| «ad Amichevole» → «a Disponibile» | Drumish Pearl Token | «attitude to helpful»: ok |
| sfavorevole → Scortese ×2 | Shadow Rat (`heritageDescriptionsIt.ts`) | «unfriendly instead of indifferent… hostile instead of unfriendly»: ok |
| nascoste → Occultate | Dust of Appearance | «can't be concealed or invisible»: ok |
| «viene danneggiata» → «diventa Rotta» ×2 | Anglerfish Lantern (Submersible) | «If the bathysphere becomes broken… is broken as well»: ok |
| baseline `condizioni-accordate-baseline.json` | 2 righe | solo «spaventata» → «Spaventata» nella chiave: ok |

**.ts**:
- Le parentesi graffe di Sbigottito e Infermo non sono segnaposto né chiavi: sono le etichette visibili dei link `@UUID[…]{…}`, solo nei JSON. Nei .ts non ce n'è nessuna.
- Nei .ts cambiano solo valori mostrati all'utente: `it:` / `descriptionIt`. In `rogueDebilitations.ts:32` `id: 'stupefied'` resta invariato, e nessun codice confronta la stringa italiana.
- Le due asserzioni su «Stordito 1» rimaste nei test (`EnchantingShotReminder.test.tsx:86` `not.toContain`, `strikeOutcomeNotes.test.ts:190`) riguardano altri testi, sul vero Stunned.
- Il test nuovo vieta le etichette `{Sbigottito|Infermo|Privo di sensi}`: ok.

## «becomes broken» / «is broken» (dubbio del coordinatore)
Sono d'accordo con la regola: quando l'inglese dice «becomes broken» / «is broken» di un oggetto con PF e Soglia di Rottura (la condizione), si scrive «diventa Rotto/a» o «è Rotto/a». Il verbo resta per i sensi fisici o figurati: rompere un sigillo, un legame, un contatto, la concentrazione, una promessa o una maledizione; il cuore spezzato; le fiasche rotte per attivarle; la lama spezzata nella descrizione.

Scansione dei testi inglesi delle 4 categorie con PF/oggetti (actions, backgrounds, equipment, equipment-combat): 40 voci con «broken»; 11 già a posto. Casi da correggere:

**Sicuri: 19 voci, 21 occorrenze**

| Riga | Voce | Testo attuale | Inglese |
|---|---|---|---|
| equipment.it.json:6273 | Corrosive Ammunition | «quando l'armatura si rompe» | the armor becomes broken |
| :6296, :6484 | Skeleton Key (Greater), Skeleton Key | «si rompe» | becomes broken |
| :7378 | Empathic Cords | «si spezza» | becomes broken |
| :10137 | Communication Pendants | «si rompe» | becomes broken |
| :6098 | Aeon Stone (Clear Quartz Octagon) | «impedendo all'oggetto di rompersi» | would become broken → «di diventare Rotto» |
| :6164 | Spacious Pouch (Type IV) | «sovraccaricata o rotta» | overloaded or broken |
| :6586, :6596 | Spacious Pouch (Type II), (Type III) | «sovraccaricata o danneggiata» | overloaded or broken |
| equipment-combat.it.json:268 | Nethysian Bulwark | «Lo scudo si rompe» (innesco) | The shield becomes broken |
| :546, :548, :549 | Mycoweave Shield (Lesser, Greater, Major) | «Lo scudo si rompe» (innesco) | The shield is broken |
| :692 | Limestone Shield | «si rompe» | is broken |
| :1011 | Anchor Spear | «si rompe e cade» | becomes broken |
| :750, :753 | Warding Escutcheon, (Greater) | «aperta o rotta» | opened or broken; la porta ha Durezza, PF e SR nel testo |

**Dubbi: 3 voci**

| Riga | Voce | Testo attuale | Inglese / nota |
|---|---|---|---|
| equipment-combat.it.json:1026 | Vambrace of Gorum | «Quando lo scudo viene spezzato» | When the shield is broken: condizione, direi Rotto |
| equipment-combat.it.json:1026 | Vambrace of Gorum, Distruzione | «viene spezzato» | qui è il rito di distruzione: verbo |
| equipment.it.json:9152 | Wet Shock Snare | «il meccanismo si rompe come di consueto» | le trappole si rompono dopo l'uso, regola generale: verbo accettabile |
| equipment.it.json, t3NpyArNDTpY6qU8 e sVTg7RMv8qFuQD3y | Cold Comfort (Lesser, Greater) | «il ghiaccio non viene spezzato/rotto» | il blocco ha CA e PF propri: si può tenere il verbo, perché il ghiaccio si spacca e libera la creatura |

## Rilievi

### Alte
Nessuna.

### Medie
Nessuna.

### Basse
- **B1**: i 19 casi sicuri di «becomes / is broken» elencati sopra, da correggere in «diventa Rotto/a» o «è Rotto/a» se il coordinatore adotta la regola.
- **B2** `src/utils/wizardSpellshape.ts:247`: «fallisce il TS su Volonta' e Stupefatto 2» va corretto in «fallisce il TS su Volontà è Stupefatto 2»:
  - «Volonta'» con l'apostrofo invece di «Volontà»;
  - «e» al posto del verbo «è».

  L'errore c'era già prima, ma la riga è stata toccata da questa PR.

### Note
- Spacious Pouch (Type I), `equipment.it.json:6585`: la traduzione omette la frase «If the bag is overloaded or broken, it ruptures…», che c'è nelle altre tre. Non l'ha introdotto questa PR: va in un lotto di traduzione.

## RIEPILOGO
0 alte, 0 medie, 2 basse.
- **Cosa è a posto**: tutti i rilievi del primo giro sono chiusi, le sostituzioni di c1c6e4efc sono corrette sull'inglese e i .ts toccano solo valori mostrati all'utente; merge pulito.
- **Regola sui «rotto»**: d'accordo, «diventa / è Rotto/a» quando è la condizione di un oggetto.
- **B1**: 19 casi sicuri (21 occorrenze), più 3 voci dubbie.
- **B2**: «Volonta' e» → «Volontà è» in wizardSpellshape.ts:247.
