# SF2 QA1, lotto E: testi italiani rimasti in inglese

## Esito
B12-B19 corretti; D04 corretto nel nome e verificato nel tipo (vedi sotto). Test aggiunti per ogni punto.

## Per punto
- **B12**: la causa è che le due tattiche stavano solo in `featTranslations`, mentre le azioni leggono `actions.it.json`. Aggiunte lì «Ombre al Chiaro di Luna», «Aspetta...» e le altre tre tattiche del Comandante prive di nome (Merlatura di Cadaveri, Per Talmandor! Per la Libertà!, Cercare e Distruggere). Test: nessuna tattica senza nome italiano.
- **B13**: «(livello massimo N)» / «(rango massimo N)»; nomi «Esoterica del Talismano», «della Pergamena», «Elaborata/Grandiosa del…» (translations.ts, ThaumaturgeModal, due descrizioni in feats.it.json).
- **B14**: il numero è `maxIkons` (3, 4 con Icona Aggiuntiva). Test DOM nuovo.
- **B15**: l'elenco «Talenti Archetipo» dello Spadaccino passa da `fn()`; «Dedicazione Presa / Nessuna Dedicazione» diventano «Dedizione» nei cinque modali di archetipo (Pistolero, Psichico, Taumaturgo, Werecreature, Spadaccino).
- **B16**: opzioni «Fallimento / Fallimento critico» (chiavi `situational.pickOption.failure/critical-failure`), condizione «miss» → «Colpo mancato», `localizeSourceName` traduce «Nome (qualificatore)» («Escogitare uno Stratagemma (Int)»), nota di Riposo Strategico con «Colpo Strategico».
- **B17**: badge «1d6 mentale / rango dell'incantesimo».
- **B18**: tratto `attached-to-shield` → «Attaccato allo Scudo».
- **B19**: la pagina incantesimi della stampa traduce la classe dell'archetipo («Mago», «Chierico»…) con `classTranslations`.
- **D04**: il Colpo si chiamava «Sprites Spark» (titleCase dello slug): ora «Sprite's Spark» / «Scintilla dello Spiritello». Tipo di danno verificato contro il JSON: Firefly = fuoco, 1d4; con la scelta fatta il Colpo è 1d4 fuoco. «Senza tipo» compare solo se la scelta del retaggio non è stata fatta (comportamento preesistente di `strikeDamageType`: scelta non fatta = senza tipo). **Secondo giro (decisione coordinatore)**: se il giocatore non ha fatto la scelta e una sola opzione del ChoiceSet regge per il retaggio, quella è il valore predefinito (`withHeritageDefault`, grantedUnarmedStrikes.ts): Firefly → fuoco, Draxie → mentale, Melixie → veleno; una scelta fatta vince e si può cambiare. Test in `sf2Qa1eTestiIt.test.ts`.

## Terzo giro (revisione: 0 alte, 1 media, 4 basse)
- Test anti-«Dedicazione» con `/dedicazion/i`; corretto «dedicazioni» in VariantRulesPanel.
- Modale Archetipo Spadaccino: «fanciulla» → panache, «Finalizzatori», «la risorsa», «Risposta Opportuna», azioni Bravado con `getBravadoOrFeatName`; test DOM su tutte le schede (`SF2Qa1eModals.dom.test.tsx`, anche B13 «livello/rango massimo» e «/giorno»).
- Taumaturgo: «/giorno» (:747, :770). B17: chiave `psychic.deepRootsEffect` (test sul dizionario, non sul sorgente). B19: tolto il test banale, resta quello sulla stampa (it «Mago», en «Wizard»).
- Tratti: tutte le varianti `attached-to-*` (9 slug nei dati) in `TRAIT_IT` e `traits.*` EN/IT, con test.
- D04: una scelta salvata che non regge più per il retaggio (Draxie → Firefly) non si legge, vale il predefinito del retaggio; la scelta resta salvata. Vale anche per Foxfire (valore piatto): Frozen Wind Kitsune sempre freddo.
- Leungli: descrizione del talento e Tian Xia Character Guide dicono mentale, il JSON dice contundente: errata in `errataSystem.ts` (`FEAT_RULE_SHAPE_FIXES["sprite's-spark"]`; l'id del loader tiene l'apostrofo). Gli altri 12 retaggi coincidono col manuale.

## Secondo giro: «Dedicazione» e glossario
- «Dedicazione» eliminato da modali di archetipo, `devotionSpellSources.ts` (nomi come in feats.it.json) e `witchPatron.ts`; test che scandisce `src` e fallisce se ne trova.
- Grep su «attached»: nessuna traduzione preesistente oltre a quella aggiunta qui. Voci aggiunte a docs/GLOSSARIO-IT.md.

## Da segnalare
- Termini nuovi proposti: «Colpo mancato» (condizione miss), «Attaccato allo Scudo» (tratto), «Esoterica del Talismano / della Pergamena» (ordine italiano).

## File e test
Test: `src/utils/sf2Qa1eTestiIt.test.ts` (9), `ExemplarModal.ikonCount.dom.test.tsx` (3), `printSpellPage.test.ts` (+1). Passati, con grantedStrikesRange, finalizzatoriLancio, ExemplarModal.
`npx tsc -b` pulito; eslint sui file toccati pulito.

## Da ricontrollare nel browser
- Comandante: elenco tattiche e azioni in italiano.
- Taumaturgo: riga Esoterica del riepilogo.
- Stampa, pagina incantesimi di un PG con Dedizione da Mago/Chierico.
- Spadaccino L18 con Finalizzatore Letale: opzioni e titolo del tiro.

Lezione nuova: nessuna.
