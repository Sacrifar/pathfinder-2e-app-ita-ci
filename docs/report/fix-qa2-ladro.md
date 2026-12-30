# Ladro senza Racket: privilegi indipendenti dal racket (QA di ricontrollo N-4)

## Esito
Fatto. Branch `claude/fix-qa2-ladro` da `origin/lavoro/migliorie-6` (97f2b434a); PR in bozza verso `lavoro/migliorie-6`.

test:guardie: esito verde in 461 s (exit 0; 83 + 12 + 3 file, 4752 + 160 + 14 test), senza --skip-audit, dopo l'unione di origin/lavoro/migliorie-6 (241e7c112, con la #664). `check:delegato` senza `--audit`: verde dopo l'unione.

## File e comportamento
- [rogueRacket.ts](../../src/utils/rogueRacket.ts): `isRogue` guarda solo la classe (prima o seconda classe attiva), non il racket. `getCharacterRacket` resta `null` finché non se ne sceglie uno (nessun racket di default). Di conseguenza non dipendono più dal racket: Colpo Debilitante e Colpo Maestro ([rogueDebilitations.ts](../../src/utils/rogueDebilitations.ts)), Attacco Furtivo, specializzazione critica di Weapon Tricks ([rogueSneakAttack.ts](../../src/utils/rogueSneakAttack.ts)), Destrezza al danno resta del solo Ladro-Ladro (legge il racket).
- [RogueModal.tsx](../../src/components/desktop/RogueModal.tsx): senza racket la panoramica mostra un avviso (`.rogue-racket-missing`, role alert) con il pulsante «Scegli il Racket», che apre la scelta del piano (`PlanChoiceModal`, nessuna voce già scelta); sotto restano Attacco Furtivo e statistiche (prima sparivano). Nella linguetta Racket l'avviso sostituisce lo stato vuoto. La linguetta Attacco furtivo mostrava già le debilitazioni appena `isRogue` è vero.
- Ladro come seconda classe: la finestra lavora sulla vista della seconda classe; la scelta del racket nella vista imposta `classSpecializationId` della vista senza gli effetti collaterali della prima classe (talenti concessi). Il nuovo [secondaryClassModalChange.ts](../../src/utils/secondaryClassModalChange.ts) (usato da [ClassModalHost.tsx](../../src/components/desktop/ClassModalHost.tsx)) scrive quel valore in `secondaryClassSpecializationId` del personaggio (la scrittura generica lo lasciava com'era).
- i18n: `rogue.racketMissingWarning` e `rogue.racketChoose` in en/it. CSS: [rogue-modal.css](../../src/styles/rogue-modal.css).
- Revisione di #665: (B1) l'avviso non nomina più privilegi che dipendono dal livello (IT/EN: «Il Racket aggiunge le sue abilità e capacità; gli altri privilegi del Ladro non ne dipendono e valgono già»); tolte le chiavi inutilizzate `rogue.noRacketSelected` e `rogue.selectARacketFromThe` da en/it; (fuori lista) `getSneakAttackTooltip`, `getSneakAttackDescription`, `validateSneakAttackConditions` ([rogueSneakAttack.ts](../../src/utils/rogueSneakAttack.ts)) e `getRogueClassFeatures` ([rogueSimpleFeats.ts](../../src/utils/rogueSimpleFeats.ts)) leggono il racket dalla vista del Ladro (`getCharacterRacket`, `hasAvengerRacket`) e non da `character.classSpecializationId`: con il Ladro come seconda classe Rissoso, Ladro e Vendicatore ora compaiono. Test: [rogueRacketVista.test.ts](../../src/utils/rogueRacketVista.test.ts), prima e seconda classe; i 4 casi di seconda classe erano rossi prima della correzione, quelli di prima classe già verdi.
- [classFeatureOfDC.test.ts](../../src/utils/classFeatureOfDC.test.ts): test già rosso sulla base (il commit e65aa5cd5, F-8, aveva reso il nome inglese «(DC n)» e la riga italiana è `sourceIt` «(CD n)»): riscritto sulla regola, non per avere verde.

## Comandi eseguiti (con risultato)
- `npm test -- --run` (maxForks=2) su: `rogueSenzaRacket.test.ts`, `RogueModal.senzaRacket.dom.test.tsx`, `rogueDualClass`, `rogueSneakAttack`, `prereqDebilitatingStrike`, `rogueDebilitationsLabel`, `__reference__/progressions`, `classFeatureOf`, `classFeatureOfDC`, `secondClassPanels.dom`, e i test di classi/seconda classe/talenti attivi/finalizzatori/situational/i18n elencati dal grep: tutti verdi (353 test nel secondo giro, 1 rosso preesistente corretto sopra).
- `npx tsc -b`: 0 errori. `eslint` sui file toccati: 0 errori (1 avviso preesistente in ClassModalHost).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6`: ESITO VERDE (senza `--audit`, senza `--allow`).
- `npm run test:guardie` (senza --skip-audit) dopo l'unione con 241e7c112: verde in 461 s. `check:delegato --base origin/lavoro/migliorie-6`: verde.

## Checklist
1. Test rosso prima del fix: sì (elenco sotto).
2. Stringhe in entrambe le lingue: sì, avviso e pulsante in en/it.
3. Nomi inglesi nell'interfaccia italiana: sì, nessuno.
4. Slug e `_id`: n.a., nessun rilevatore di talento nuovo.
5. Livello: sì, Colpo Debilitante da 9°, Colpo Maestro da 19°, sotto soglia niente.
6. Pannello situazionale: n.a., nessuna riga nuova (le spunte delle debilitazioni sull'arma c'erano già).
7. Dati calcolati non salvati: sì, si salva solo la specializzazione scelta.
8. Desktop e mobile: no, la finestra del Ladro è la stessa; in «Da ricontrollare nel browser».
9. Doppia applicazione: sì, nessun modulo dedicato applica gli stessi privilegi.
10. Il report dice quello che fa il codice: sì, controllato sul codice.
11. Regola dal manuale: Player Core, Ladro: Attacco Furtivo, Colpo Debilitante (9°), Colpo Maestro (19°) sono privilegi di classe; il racket (1°) dà solo abilità e capacità proprie. Non riletto nel .txt in questa sessione: n.a. per i numeri, che non cambiano.
12. Advisor: n.a., non consultato.
13. Estensione ad altri oggetti: sì, `isRogue` ora lascia passare anche Attacco Furtivo, Weapon Tricks e Colpo Maestro senza racket (stessa regola: privilegi di classe).
14. Test di tutta l'area: sì, grep su rogueRacket, rogueSneakAttack, rogueDebilitations, RogueModal, getCharacterRacket, hasSneakAttack, ClassModalHost; tutti lanciati.
15. Tutte le strade dello stesso dato: sì, `isRogue` letto da debilitazioni, furtivo, specializzazione critica, Colpo Maestro; `getCharacterRacket` da modale, competenze di specializzazione (già null-safe).
16. Collisioni e doppioni: sì, nessuna chiave nuova oltre alle due i18n.

## Test visti rossi prima del fix
- `src/utils/rogueSenzaRacket.test.ts` › 5 su 7 rossi senza il fix (Colpo Debilitante, Colpo Maestro, Attacco Furtivo del Ladro senza racket; Guerriero + Ladro senza racket).
- `src/components/desktop/RogueModal.senzaRacket.dom.test.tsx` › nuovo con la finestra; il secondo caso di seconda classe è stato visto rosso (il racket non arrivava alla seconda classe) prima di `secondaryClassModalChange`. Gli altri casi della finestra non sono stati visti rossi singolarmente prima della correzione della finestra (scritti insieme al codice dopo il fix delle funzioni).

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `src/styles/rogue-modal.css` (il file della finestra del Ladro, già importato da `RogueModal.tsx`), con `:where(.rogue-modal-content)` come le altre regole del file, niente `!important` né stile in linea.
- Elementi toccati: `.rogue-racket-missing` (avviso nuovo, panoramica e linguetta Racket della finestra del Ladro).
- Non misurato: nessun browser (il brief non lo autorizza).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .rogue-racket-missing | assente (stato vuoto centrato) | non misurato: nessun browser | assente | non misurato: nessun browser |

## Da ricontrollare nel browser
- Ladro 9° senza racket (fixture Q06 senza racket): finestra Ladro → Panoramica: avviso con «Scegli il Racket» e sotto Attacco Furtivo; linguetta Attacco furtivo: debilitazioni selezionabili; il pulsante apre la scelta, nessuna voce già scelta; dopo la scelta l'avviso sparisce. 1440 e 375.
- Guerriero + Ladro (Classe Doppia) senza racket della seconda classe: lo stesso, e il racket scelto resta quello della seconda classe (la riga del piano della seconda classe lo mostra).
- Armi: con il Ladro senza racket la spunta «Colpo Debilitante» e l'Attacco Furtivo compaiono sull'arma.

## Non verificato
- Nessun controllo nel browser; audit degli effetti non lanciato.
- Pannello del Ladro nella scheda mobile non provato.
- Il Ladro con racket «Truffatore Mistico» o altri non è stato riprovato oltre ai test esistenti.
