# Lotto 1H: stirpe situazionali (N11)

## Esito
**Fatto**: le 17 regole delle quattro chiavi `stirpe:*` ora agiscono sulla scheda. Branch `claude/fix-1h-stirpe`, base `origin/lavoro/migliorie-6` (`5d42477c8`).

| Chiave K16 | prima → dopo |
|---|---|
| `stirpe:modificatori-situazionali` | 12 → tolta |
| `stirpe:grado-di-successo` | 2 → tolta |
| `stirpe:colpi-magici` | 1 → tolta |
| `stirpe:ingombro-del-centauro` | 2 → tolta |

`stirpe:anadi-cambia-forma` non toccata. `KNOWN_BUGS` si ricava dai gruppi: tolti i quattro gruppi. `KNOWN_SPLIT` invariato.

## File e comportamento
Il brief indicava `featSupplementRules.ts`, `situationalEffects.ts` e `printInventory.ts`. Una copia scritta a mano delle regole non serviva: **`featSupplementRules.ts` non è toccato** (niente conflitto con i 1I su quel file) e `printInventory.ts` legge già `getBulkStatus`. Ho dovuto toccare `activeRules.ts` e `recalcModifiers.ts` (avvisato il coordinatore).

- `utils/activeRules.ts`: dalle capacità di stirpe elencate dalla stirpe o concesse da un talento si leggono anche `FlatModifier`, `AdjustDegreeOfSuccess`, `AdjustStrike` e le `ActiveEffectLike` `inventory.bulk.*` (`isAncestrySheetRule`). Vale anche per un file in un'altra cartella (Scheletro → `undead/Basic Undead Benefits`), ma mai per un file con Colpi o Velocità: una sonda su tutte le stirpe dà solo due casi fra cartelle, Scheletro e **Kholo → `kobold/Bite`**, escluso (test «il Kholo non prende il morso»).
- `utils/recalcModifiers.ts`: le penalità senza predicato di una capacità entrano nei totali (Androide, -1 a Diplomazia e Intrattenere); Cryptomnesia diventa un +1 di circostanza su ogni abilità non addestrata.
- `utils/situationalEffects.ts`: nessuna spunta per Cryptomnesia (conterebbe due volte); le spunte sul grado di successo **delle capacità di stirpe** portano la «o» tra condizioni alternative (le altre fonti restano con la virgola: estenderlo cambiava righe di testo già note a `testoIt`).
- Testi italiani delle nuove spunte: `sourceNameLabel.ts` (nome italiano delle capacità di stirpe: prima «Keen Eyes»), `traitLabel.ts` (Prosciugato, Paralizzato, Nauseato dai nomi delle condizioni; «Radiazioni» e «Privo di mente», approvati dall'utente il 2026-11-29 tramite il coordinatore e aggiunti al glossario), `rollAtomTree.ts` + `rollAtomLabel.ts` + chiavi `situational.atom.targetWithin` / `originWithin` («Bersaglio entro 9 m»: prima il numero si perdeva e usciva «Distance»; vale per ogni `lte` sulla distanza).

Nel pannello situazionale non compare nessuna riga nuova da attivare: le regole condizionate sono spunte sul tiro.

### Frasi delle description implementate
- Constructed (Androide): «+1 circumstance bonus to saving throws against diseases, poisons, and radiation».
- Emotionally Unaware: «-1 circumstance penalty to Diplomacy and Performance checks, and on Perception checks to Sense Motive».
- Unusual Anatomy: «+1 circumstance bonus to saves against diseases and poisons»: tutti i tiri salvezza (errata `fixKnownAncestryFeatureRules` in `errataSystem.ts`, applicata da `getAncestryFeatures`; il JSON non è toccato).
- Keen Eyes: «+2 circumstance bonus when using the Seek action to find Hidden or Undetected creatures within 30 feet».
- Empathic Sense: «+2 circumstance bonus on Perception checks to Sense Motive against non-mindless creatures within the area».
- Constructed (Poppet): «+1 circumstance bonus to saving throws against death effects, disease, and poison … drained, paralyzed, or sickened».
- Cryptomnesia: «+1 circumstance bonus to untrained skill checks».
- Natural Climber: «+2 circumstance bonus to Athletics checks to Climb».
- Basic Undead Benefits: «+1 circumstance bonus to saving throws … against disease and poison».
- Advanced Undead Benefits: «bonus against disease and poison increases to +2» e «+1 … paralyzed or have the sleep trait». Con i Benefici Avanzati la regola «disease/poison» di quelli Base non si legge più: il bonus sale a +2 e resta una sola spunta (revisione della PR; scendendo sotto il livello torna quella da +1).
- Aquatic Grace: «success on a saving throw against a water effect … critical success».
- Blunt Snout: «inhaled threats … and olfactory effects … one degree of success better».
- Magical Strikes: «All your Strikes are magical, whether with unarmed attacks or weapons».
- Robust: «increase your maximum and encumbered Bulk limits by 2».

### Manuale
*Lost Omens: Ancestry Guide*, Fleshwarp, «Unusual Anatomy» (`PF 2e - Lost Omens 6 - Ancestry Guide.txt`, righe 6155-6159, testo impaginato su due colonne): «saves against diseases and poisons» (tutti i tiri salvezza). La regola Foundry diceva solo `fortitude`: il coordinatore ha deciso che vince il manuale, corretta con l'errata. Le altre capacità seguono description e `system.rules`, concordi; per loro i manuali non sono stati consultati.

**Altri lettori controllati:** `getActiveRules(['FlatModifier'])` (recalcModifiers, recalcEffects, recalcDefenses/PF, recalcMovementSenses/Velocità: nessuno dei selettori nuovi li tocca), `AdjustStrike` (strikeData, grantedStrikeAlterations, pannello), `ActiveEffectLike` (equipmentRules: Ingombro, da cui pannello e stampa), pannello situazionale e spunte sul tiro.

## Fotografie riscritte
- `src/utils/situationalNoChange.baseline.json` (`UPDATE_NOCHANGE_BASELINE=1`): in più la riga Keen Eyes del Guerriero halfling; l'indice di una riga successiva passa da `:9` a `:10`.
- `src/audit/k16Occorrenze.baseline.json`: **modificato a mano**, non con il giro completo da 25 minuti. 15 id aggiunti a `effetto`, i 2 di Robust passati da `atteso-assente` ad `atteso`; nessuno in `conSpunte`. Il giro normale (che prova tutte le capacità di stirpe) è verde, 6/6.
- Fixture QA e `__reference__`: nessuna riscrittura (`qaFixtures.test.ts` verde, 1773 superati, 11 saltati).
- `src/audit/testoIt.known.ts`: tolta a mano la riga «sconosciuta|(Spezzaramo; solo se: Radiation)», ora corretta.
- Sotto `src/audit`: solo `k16Occorrenze.known.ts`, `k16OccorrenzeGruppi.ts`, `testoIt.known.ts` e la fotografia.

## Comandi eseguiti
- `vitest` area (52 file, 544 test): 1 rosso atteso (`situationalNoChange`), verde dopo l'aggiornamento.
- K16 per occorrenza: 6/6.
- `npm run test:guardie`: esito verde sul codice finale (63 file / 3708 test, 11 saltati + 12 / 159 + 1 / 2; 280 s). Un giro precedente era uscito rosso senza test falliti: due worker Vitest chiusi all'improvviso («Worker exited unexpectedly», 61 file su 63).
- Sul codice finale: K16 per occorrenza 6/6; test mirati 29 file, 223 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- `npm run audit:effects`: 60 file su 61 verdi; rosso solo `testoIt` (la «o» estesa a tutte le spunte di grado). Dopo la correzione, `testoIt.audit.test.ts` da solo in modo normale: 10 superati, 3 saltati. L'audit intero non è stato ripetuto. `testoIt` completo (`AUDIT_FULL=1`, circa 11 minuti): nessun difetto nuovo, un solo rosso per la riga già corretta, poi tolta (non rilanciato dopo la rimozione).

Dopo l'errata e le correzioni della revisione: `test:guardie` verde (63 / 3708 con 11 saltati, 12 / 159, 1 / 2); audit K16 per occorrenza, copertura e campi delle regole 4 file / 106 verdi; test mirati (compreso `situationalNoChange`) 14 file / 146 verdi; `check:delegato` verde.

## Checklist
1. Test rosso prima del fix: sì (16 rossi su 17; il verde era il controllo negativo di Fleshwarp). Il test delle etichette italiane è nato dopo una sonda che ha mostrato i testi sbagliati: non è stato eseguito rosso.
2. Stringhe in entrambe le lingue: sì (due chiavi nuove in `en.ts` e `it.ts`).
3. Nomi inglesi nell'interfaccia italiana: sì per le spunte nuove (sonda su tutte le stirpi; distanze in metri).
4. Slug e `_id`: n.a. (nessun rilevatore nuovo per nome di talento; i talenti dei test passano da `rawId`).
5. Livello: sì (Advanced a 5° e 6°, Basic con il talento sopra il livello).
6. Righe inerti nel pannello: sì, nessuna riga nuova.
7. Dati calcolati non salvati: sì (solo buff ricostruiti a ogni ricalcolo).
8. Desktop e mobile: stessi lettori; non provato nel browser.
9. Doppia applicazione: sì (Cryptomnesia senza spunta; Scheletro + Dedizione Ghoul una volta sola).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: in parte (verificata Unusual Anatomy; il resto solo description). Base/Avanzato: provata la spunta unica da +2 (Umano e Scheletro) e il ritorno del +1 scendendo di livello.
12. Advisor: sì.
13. Estensione ad altri oggetti: sì; le capacità toccate sono tutte quelle elencate sopra (le uniche nei dati con queste chiavi). L'etichetta di distanza vale anche per altre fonti.
14. Test di tutta l'area: sì.
15. Tutte le strade: totali, spunte sul tiro, righe dei Colpi, Ingombro (pannello e stampa da `getBulkStatus`).
16. Collisioni: id delle spunte per posizione, quelli delle fonti successive scalano; le conferme salvate usano `manualRuleKey` (fonte + regola), non l'indice.

## Test visti rossi prima del fix
`src/utils/ancestryFeatureEffects.test.ts` › «limite di ingombro e massimo», «anche il pugno e l'arma impugnata», «Merfolk, Aquatic Grace», «Shoony, Blunt Snout», gli 8 casi «… su …» dei bonus condizionati, «Scheletro: Benefici Base una volta sola», «Benefici Avanzati dal talento di 6°», «Android: -1 di circostanza», «Samsaran»; poi, per l'errata, «Fleshwarp, Unusual Anatomy: anche su reflex» e «anche su will»; per la revisione, «Human / Skeleton con i Benefici Avanzati: una sola spunta, da +2».

## Revisione della PR
0 alte, 0 medie, 2 basse, corrette: spunta doppia Benefici Base/Avanzati; spazio mancante in un import di `situationalEffects.ts`.

## Non verificato
- Browser (nessuna prova).
- Keen Eyes: la riduzione della prova secca (3 e 9) contro bersagli occultati o nascosti resta solo testo, fuori dalle chiavi.
- Le condizioni miste (Keen Eyes, Empathic Sense) si leggono come elenco: «Nascosto, Non Individuato» sono alternative ma non hanno la «o».
- Advanced Undead Benefits: «+1 … any other defense» (CD e CA) non offerto: la regola copre solo i tiri salvezza.

## Da ricontrollare nel browser
- Scheda di un Androide, 1440 e 375: Diplomazia e Intrattenere con -1; su un tiro salvezza la spunta «Costruito» (Malattia, Veleno o Radiazione).
- Halfling Guerriero: tiro di Percezione, spunta «Occhi Acuti» con «Bersaglio entro 9 m».
- Merfolk: tiro salvezza, spunta «Grazia Acquatica» sul grado di successo.
- Spiritello: i Colpi mostrano il tratto Magico.
- Centauro: barra dell'Ingombro con i due limiti più alti di 2 (pannello Equipaggiamento e stampa).
- Samsarano: abilità non addestrate con +1.

## Decisioni richieste
- Nessuna aperta. Unusual Anatomy: deciso dal coordinatore (vince il manuale), fatto. Tocca anche `data/errataSystem.ts` e `data/pf2e-loader.ts`.
- **Da verificare (fuori lotto):** il Kholo elenca «Bite», che esiste solo nella cartella del Coboldo; il suo morso va controllato.

## Advisor
Due consultazioni. La prima: leggere le regole dalla capacità invece di copiarle, e limitare le sempre attive alle capacità. La seconda: ripiego fra cartelle (trovato il caso del Kholo), `testoIt` completo, test del cumulo, termini da chiedere, manuale, documentazione superata.

## Candidato hook
`vitest --poolOptions.forks.maxForks=2` senza `--poolOptions.forks.minForks=1` (config audit) → RangeError «minThreads and maxThreads must not conflict»; le regole del giro lo scrivono senza `minForks`.
