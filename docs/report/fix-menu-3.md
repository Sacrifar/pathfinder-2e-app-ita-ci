## Esito

I tre punti del lotto sono corretti, sul ramo `claude/fix-menu-3` (da `lavoro/migliorie-6`).

## Menu

1. **Ordine in italiano**: i menu delle scelte il cui elenco inglese è alfabetico (incantesimi, abilità, domini, ordini, tipi di danno, stirpi…) ora seguono il nome italiano. Restano nell'ordine delle regole gli elenchi che non lo sono (gradi, taglie, dadi e portate, CA e tiri salvezza); «Nessuna modifica» e simili restano in fondo. Vale per le caselle dei talenti, della classe e del Cineta, per le scelte degli effetti, del giorno, degli oggetti e delle forme di battaglia e per la finestra di retaggio e background. Il valore salvato non cambia.
2. **Oggetti in inglese**: «Arcane Standard (Greater)», «Knave's Standard (Greater)», al posto dello slug senza parentesi.
3. **«Produce Flame» in Sputo di Drago**: la casella torna da compilare con la nota «Salvato: Produrre Fiamma, non valido»; lo stesso nel pannello dei talenti. Il valore resta salvato.

## File cambiati

- `src/utils/planOptionOrder.ts` (nuovo): l'ordine delle voci.
- `featPlanChoices.ts`, `featurePlanChoices.ts`, `kineticistPlanChoices.ts`, `effectChoiceLabels.ts`, `originOptionLabel.ts`, `dailyPickOptionLabel.ts`, `choiceLabel.ts`, `battleFormTab.ts` e i loro menu (`CharacterChoiceModal`, `SituationalEffectsPanel`, `ItemRuleChoices`, `WeaponOptionsModal`, `BattleFormTab`, `DruidModal`, `TrueShapeshiftPicker`): lo usano.
- `choiceLabel.ts`: anche il nome inglese degli oggetti.
- `featChoiceLabels.ts`, `featChoiceDisplay.ts`, `levelSections.ts`, `planChoiceTypes.ts`, `it.ts`, `en.ts`: la nota.
- `choiceMenusItalian.test.ts`: controlla anche l'ordine. Nuovo `removedSpellPick.test.ts` (riga del piano).
- Attese di ordine aggiornate, perché l'ordine nei dati era quello inglese: `backgroundTextLores`, `choiceMenuLabels`, `effectChoiceLabels`, `emblazonShield`, `featPlanChoices.labels` (il titolo diceva «preserving order»: ora «ogni elenco nell'ordine della sua lingua»), `featPlanChoices.stringsIt`, `hellknightOrderBenefits`, `heritageStrikes1ia`, `originChoiceVariants`, `seguiti3Labels`.
- La guardia controlla un verso solo (alfabetico in inglese → alfabetico in italiano). Il verso opposto non è controllato: troppi elenchi erano già riordinati per nome prima di oggi.

## Test visti rossi

- La guardia sull'ordine: 150 menu nell'ordine inglese prima della correzione.
- `choiceMenuLabels.test.ts` (Sputo di Drago) e le attese di ordine degli altri test, con l'ordine nuovo.
- I test nuovi sui nomi inglesi degli stendardi e sulla nota non sono stati lanciati contro il codice vecchio.

## Non verificato

CI, suite completa, audit, build e browser.

## Da ricontrollare nel browser

1. Talento «Potere Divino Minore», scheda in italiano: le due caselle sono in ordine alfabetico italiano.
2. Stessa scheda in inglese: ordine invariato.
3. Vecchio salvataggio con «Produce Flame» in Sputo di Drago: nota nella casella del piano e nel dettaglio del talento; scegliendo un trucchetto la nota sparisce.
4. Gonfalone magico del Comandante in inglese: i gradi con le parentesi.

## Visto di passaggio

- Seconda revisione (Gemini), corretta: il dizionario inglese non è più importato dai moduli dei menu (era rientrato nel chunk di avvio; `startupClosure.test.ts` era rosso e non l'avevo lanciata): le parole inglesi per l'ordine vengono da `englishOptionText.ts`. L'ordine di tutti i 3192 menu letti dalla guardia è identico a prima, tranne Faith Tattoo (Sacro, Empio, Nessuna: due nomi soli restano com'erano). «No Escape» e simili sono nomi come gli altri; `''`/`Label` non fanno cadere il menu; `englishNoted` legge la scelta della sua casella; tolti i due riferimenti inutili in `BattleFormTab`.
- CI rossa (audit `backgroundHeritage`, `magical-experiment`, `Sense(darkvision)`): l'audit prendeva la prima voce **mostrata** in italiano («Pelle Resistente» invece di «Sensi Potenziati»). Ora la prende nell'ordine dei dati. Nell'app i predefiniti vengono già dai dati (menu controllati). Lo stesso in `sceltaTalentiLib.pickAll` (provava scelte diverse in 42 talenti su 315): i due audit leggono le caselle con `dataOrder`, senza il riordino di sola vista, e le scelte tornano identiche a prima (0 differenze).
- Corretto dopo la revisione del coordinatore: il Principe dei Draghi non prende più il fuoco da un `produce-flame` salvato (test visto rosso in `dragonPrince.test.ts`); il soffio resta senza tipo finché non si sceglie di nuovo.

## Decisioni

- Nome italiano del vecchio incantesimo: «Produrre Fiamma» (non è nei dati né nei manuali .txt).
- Criterio dell'ordine: si riordina se l'elenco inglese è alfabetico e ha almeno tre voci; elenchi con numeri e CA/tiri salvezza esclusi.
- La #760 è entrata in base durante il lotto: la sua nota (`stalePick`) ha ora un terzo motivo, `unavailable`, per l'incantesimo che i dati non hanno più.
- Ordine in italiano e #760: nessun conflitto di comportamento; `featChoiceHeritage.test.ts` è verde.
