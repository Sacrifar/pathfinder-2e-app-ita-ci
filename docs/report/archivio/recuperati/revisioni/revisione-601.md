# Revisione PR #601: fuori lista del QA n259 (oggetti, materiali, vendita)

Branch `claude/fix-qa-n259-oggetti` (head f42e078cc), base `lavoro/migliorie-6` e01c5dd1e. Revisione del solo codice: nessun test lanciato, nessun browser.

## Esito

**0 alte, 0 medie, 0 basse.**

## Punti controllati

**1. Livello reale nel dettaglio**

`getItemLevel` (`src/utils/sellItems.ts`) prende il più alto tra:
- il livello base;
- il livello del grado del materiale (`getMaterialItemLevel`, con le stesse tabelle e la stessa risoluzione del grado del prezzo; senza grado salvato vale il grado più basso);
- le rune oltre quelle incorporate.

Controlli:
- GM Core, «Runes» (txt, circa riga 12741): il livello di un oggetto con rune è il più alto tra l'oggetto base e tutte le rune. L'esempio del manuale (mazza +1 Colpo Potente con runa del gelo = 8°) è rispettato.
- I campi delle tabelle corrispondono ai tipi salvati: `value` numerico per potenza, resiliente e rinforzo, stringa per `striking`/`greaterStriking`/`majorStriking`.
- Lo scudo conta anche le rune d'arma (borchia/punta) e le rune di proprietà salvate in passato.
- Le bombe non contano le rune (`withoutBombRunes`).
- In `GearPanel` il livello vale solo per armi, armature e scudi; gli altri oggetti restano col livello del catalogo.
- Il «Livello dell'oggetto» scritto a mano vince. Il campo resta vuoto se non lo si compila (`undefined`), quindi non blocca il calcolo.
- Nessun'altra finestra di dettaglio dell'inventario mostra il livello di un'arma.

**2. Arma Grande, prezzi delle opzioni**
- La tendina del materiale (`optionInfo`) e quella del grado (`CustomMaterialGradePicker`, prop `multiplier`) passano ora da `getMaterialItemPrice` con ×2 quando la spunta «Arma grande» è attiva: lo stesso calcolo di «Compra» e della vendita.
- Il sovrapprezzo dei materiali fatti in casa non raddoppia, come nella vendita.
- Esempio: Ferro Freddo basso su Spada Lunga (Ingombro 1) = 40 + 4 = 44, Grande = 88.

**3. «Grande» nel nome**
- `getEnhancedWeaponName` mette «Grande» dopo il nome base in italiano («Spada Lunga Grande +2 (Colpo Potente)») e «Large» prima del nome base in inglese («+2 Striking Large Longsword»). È l'ordine del GM Core («+1 longsword»), confermato dal coordinatore.
- Zaino, titolo del dettaglio, stampa e carta del Colpo ricompongono il nome dall'oggetto (`getInventoryItemName` → `getEquippedWeaponDisplayName`), quindi valgono anche per le schede vecchie.
- Nessun altro punto aggiunge «Grande» o «Large» al nome: la spunta dell'impaccio in `WeaponsPanel` è una riga a parte.
- Caso noto e accettato dal coordinatore: «Grande Clava Grande».

**4. Rune di proprietà dello scudo**
- GM Core, «Runes» (txt, circa riga 12739): «A shield can't have property runes, only a reinforcing rune.» La scelta di togliere elenco, ricerca e costo è corretta.
- Le rune salvate in passato restano visibili e si possono solo togliere con la X. Il loro prezzo resta nella vendita e il loro livello nel calcolo, quindi una scheda vecchia non perde valore in silenzio.
- `SHIELD_PROPERTY_RUNES` non è più selezionabile da nessun'altra parte.

**5. «+ Aggiungi» della vendita a 375**
- `.gear-sell-add button { flex: 0 0 auto; white-space: nowrap }`: il pulsante non si restringe e la parola non va a capo.
- La tendina accanto ha già `min-width: 0`, quindi è lei a cedere spazio.

**6. Salvataggio senza grado**
- `namedMaterialGrade` usa `resolveOfficialGrade`, lo stesso grado del prezzo (il più basso disponibile per quel materiale), in armi, armature e scudi.
- I materiali fatti in casa usano `resolveCustomMaterialGrade`, come il loro prezzo.
- L'adamantio non ha il grado basso: resta senza suffisso.
- Il test dello scudo riscritto («Ferro Freddo di grado basso») segue la decisione del coordinatore sulla #599, non è un verde forzato.

## Note (non rilievi)

- La rarità resta quella base. Foundry la alza con le rune, ma non era richiesto.
- Il report del delegato dice che `testoIt.audit` e `testoItEn.audit` non sono arrivati alla fine (timeout del worker, nessun rosso): li copre il giro completo del coordinatore.

## Da ricontrollare nel browser

Fixture **O3** = `O3S3-guerriero-rune-armatura-scudo-L8`; **N259** = `N259-guerriero-materiale-senza-grado-L8`. Larghezze 1440 e 375.

1. **O3, livello nel dettaglio.** Armi → «+ Aggiungi arma» → Spada Lunga → Opzioni → Ferro Freddo grado basso, Colpo Potente → «Compra» → «Riponi». Equipaggiamento → clic sulla spada. Atteso: «Comune • Livello 4».
2. **O3, prezzi dell'arma Grande.** Spada Lunga → Opzioni → spunta «Arma grande». Atteso: nella tendina «Ferro Freddo (Liv. 2, 88 mo)» e nel grado «Grado basso (Liv. 2, 88 mo)»; «Compra» chiede lo stesso importo del materiale; la vendita poi vale la metà del totale. Togliendo la spunta i prezzi tornano a 44.
3. **O3, nome Grande.** Potenza +2 e Colpo Potente sull'arma della riga 2, «Salva senza pagare». Atteso in zaino, titolo del dettaglio, stampa (`/sheet/:id/print`) e carta del Colpo: «Spada Lunga Grande +2 (Colpo Potente, Ferro Freddo di grado basso)»; in inglese «+2 Striking Cold Iron (Low Grade) Large Longsword».
4. **O3, rune dello scudo.** Difesa → opzioni dello Scudo d'Acciaio. Atteso: a sinistra «Rune di proprietà» con la sola «Animata» e la X, nessun elenco né ricerca. Togli la runa, salva, riapri: nessuna sezione. A destra «Personalizzazione avanzata», senza colonne vuote o sbilanciate a 1440 e 375.
5. **O3, vendita a 375.** Equipaggiamento → «Vendita». Atteso: «+ Aggiungi» su una riga, tendina accanto non tagliata in modo illeggibile.
6. **N259, salvataggio senza grado.** Equipaggiamento. Atteso: «Spada Lunga (Ferro Freddo di grado basso)»; nel dettaglio «Comune • Livello 2» e «Prezzo: 44 mo».

## RIEPILOGO

0 alte, 0 medie, 0 basse. I sei punti sono corretti; la regola dello scudo è verificata sul GM Core («A shield can't have property runes, only a reinforcing rune»), così come quella del livello degli oggetti con rune.
