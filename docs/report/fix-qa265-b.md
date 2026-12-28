# fix-qa265-b: due voci medie del QA n265 (KO-3, KO-2) e voci A della revisione #782

## Esito

Corrette KO-3, KO-2 e le undici voci A dell'elenco chiuso del giro finale (revisore e Gemini). Partito da `origin/lavoro/migliorie-6` @`19f08b2a3`, poi unita la base @`652d1621b` con #777-#780 (vedi «Unione con la #777»). Nessuna verifica nel browser (la fa il QA).

- KO-3: il Potenziamento dell'Automa su Conoscenza Automa alza il grado.
- KO-2: una Conoscenza scritta in italiano è la stessa di quella inglese: una riga sola, riconosciuta come già addestrata.

## Voci A (revisione #782)

Nessuna voce risultata falsa.

| Voce | Cosa fa ora |
| --- | --- |
| A1 | Piano dei livelli e stampa leggono con `savedSkillName` il nome italiano di una scheda vecchia, anche in EN |
| A2 | Un Potenziamento dà solo un talento che il PG ha (`getCharacterEnhancementPicks`, usato da scheda, piano, opzioni offerte, effetti suggeriti); il valore salvato resta, «non attiva», e le sue sotto-scelte non si chiedono |
| A3 | Lo stesso talento potenziato due volte vale per il posto più basso; il secondo è «non attiva» |
| A4 | «Fate» scritto da solo resta `Fate Lore`; «Conoscenza (Fate)» e «Conoscenza delle Fate» restano `Fey Lore`. «Inferno» resta |
| A5 | La casella della lista minore del Superiore sparisce con la prima, anche con un valore salvato |
| A6 | Secondo la regola (decisione del coordinatore): una scelta «maestro» senza più l'aumento precedente dà **esperto**, resta scelta (non «non attiva») e sta nel menu al posto della gemella «esperto», così le voci restano due; se l'aumento torna, torna maestro |
| A7 | La riga «Abilità bonus da INT» del piano mostra le Conoscenze nella lingua |
| A8 | La regex toglie anche «dell'» / «dell’» |
| A9 | Il test del giro completo confronta i nomi salvati, con le eccezioni elencate una a una; prova di guasto: con la ricerca al contrario rotta 41 casi rossi, poi file ripristinato (stesso hash) |
| A10 | «Caverne» → `Cavern Lore`; «Any One» non è riletto; «Conoscenza (Mutageno)» → `Mutagen Lore`; le scelte di Intelligenza degli altri livelli sono normalizzate |
| A11 | `growsWithLevel` solo sulle regole di grado; commento in inglese; testi dei test corretti (il caso «piano mobile (%s)» ora si chiama «piano dei livelli (%s)»); il caso Q09 da circa 13 s a 5 s |

## Regole e casi limite

### KO-3: Potenziamento dell'Automa su Conoscenza Automa

Fonti: `automaton-lore.json`, description, «Enhancement»: «Increase your proficiency rank in your choice of either Arcana or Crafting to expert. If you were already an expert in the chosen skill, increase your rank to master instead». `lesser-augmentation.json` (9°) e `greater-augmentation.json` (17°) scelgono di quale talento dell'Automa si ottiene il potenziamento, riconfigurabile col tempo libero. AoN (Guns & Gears Remastered p. 40, indice di ricerca, feat-3093): solo Arcano o Artigianato. Il .txt dei manuali riporta ancora il testo vecchio («e anche Conoscenza Automa»): vince AoN, che coincide col JSON.

| Caso | Atteso |
| --- | --- |
| Inferiore 9°, scelta Arcano / Artigianato con abilità addestrata | esperto |
| Scelta «maestro» con abilità già esperta | maestro |
| Sotto-scelta vuota | resta addestrato |
| Superiore 17°, direttamente o tramite «Potenziamento Inferiore» | come sopra |
| Scheda salvata prima del fix (scelta già in `choices`) | il ricalcolo la applica |
| Livello 8, poi 9 | addestrato, poi esperto; la scelta resta |
| Aumento sulla stessa abilità al 9° | talento, poi aumento: maestro; la casella non dà la scelta per spesa |
| Aumento successivo (11°) | maestro; il menu resta com'era |
| Aumento precedente aggiunto dopo la scelta «esperto» | maestro; la scelta resta, offerta e non «non attiva»; tolto l'aumento, di nuovo esperto |
| «esperto» salvato, abilità già maestra | nessun grado da dare; la scelta resta, non «non attiva» |
| «maestro» senza l'aumento precedente (ritirato o mai preso) | esperto; la scelta resta, offerta e non «non attiva» |
| Lo stesso, e l'aumento torna prima del Potenziamento | di nuovo maestro |
| «maestro» salvato, aumento allo stesso livello o più tardi | talento esperto, poi aumento: maestro |
| Aumento all'11°, livello abbassato al 10° e rialzato | esperto, poi di nuovo maestro |
| Riconfigurazione su un altro talento (Inferiore e Superiore) | la vecchia abilità resta salvata, non dà nulla, la casella sparisce |
| Talento da potenziare preso in uno slot più alto del Potenziamento (Potenziamento al 9°, talento al 13°), sotto-scelta vuota | la sotto-casella c'è (Arcano/Artigianato, resistenza); il grado e gli effetti valgono dal livello in cui ci sono entrambi (riconfigurazione: description «reconfiguring your augmentations … one week of downtime to change the enhancement») |
| Talento da potenziare non posseduto (Conoscenza Automa, Potenziamento Inferiore) | non dà nulla, «non attiva», nessuna sotto-casella (description: «the enhancement benefits of one of **your** … automaton ancestry feats») |
| Inferiore e Superiore sullo stesso talento (abilità e Resistenza Magica) | una volta sola, vale il posto più basso (description di `lesser-augmentation.json`, «Enhancement»: «of **another** 1st- or 5th-level automaton ancestry feat») |
| Conoscenza Automa presa in un posto più alto del Potenziamento | vale lo stesso, e la casella offre le voci |
| IT / EN | etichette invariate |

Doppia Classe e archetipo libero: non si applicano (talenti di stirpe). Critico, cumulo, condizioni: non si applicano (grado di competenza).

### KO-2: nome italiano di una Conoscenza

Regola: una Conoscenza è un'abilità sola qualunque sia la lingua in cui il nome è stato scritto; il nome salvato è quello inglese (`normalizeLoreName`). La corrispondenza italiano → inglese è la tabella che già produce l'italiano (`loreSubtypeTranslations` e i nomi propri di `skillTranslations` in `translations.ts`), letta al contrario.

| Caso | Atteso |
| --- | --- |
| «Spionaggio», con spazi, «Spionaggio Lore», «Conoscenza (Spionaggio)», «Conoscenza di Spionaggio» | `Espionage Lore` |
| «Guerra», «Lore della Guerra», «Conoscenza della Guerra» | `Warfare Lore` |
| «Conoscenza dell'Inferno», «dell’Abisso», «Lore dell'Arte» | `Hell Lore`, `Abyssal Lore`, `Art Lore` |
| Apostrofo tipografico, più parole («Piano dell’Aria», «Non Morti») | nome inglese |
| Nomi propri («Tradizione Bardica», «Conoscenza Esoterica», «Conoscenza (Mutageno)») | `Bardic Lore`, `Esoteric Lore`, `Mutagen Lore` |
| Due nomi inglesi per la stessa parola italiana | la chiave scelta (vedi «Decisioni») |
| «Fate» da solo / detto con «Conoscenza» | `Fate Lore` / `Fey Lore` |
| Inglese e testo libero non noto | invariati |
| Ogni Conoscenza nota riscritta come la mostra l'italiano | stesso nome salvato, con le sole eccezioni elencate nel test |
| Vuoto | vuoto |
| Bonus di un oggetto personalizzato sulla Conoscenza | stesso selettore per italiano e inglese |
| QA righe 12, 15, 17 (talento, retaggio, sostitutiva) | una riga; già addestrata riconosciuta |
| Scheda vecchia: aumento, aumento aggiuntivo, abilità da Intelligenza salvati in italiano | stessa riga dell'inglese; non riprendibile a un altro livello |
| Piano dei livelli (aumento, aumento aggiuntivo, Intelligenza) e stampa, IT / EN | il nome salvato, inglese o italiano vecchio, è mostrato nella lingua |

Il livello non entra nella regola. Doppia Classe e archetipo libero: stessa normalizzazione, nessun caso a sé.

## File e comportamento

KO-3 e voci sui Potenziamenti:

- `src/utils/featSkillEffects.ts`: le regole di grado con `enhancement:` si leggono a ogni livello (causa di KO-3: stavano sul talento di 1° e si leggevano solo al livello 1) e si giudicano **una volta**, al livello in cui il Potenziamento arriva, dopo le concessioni di quel livello e prima dei suoi aumenti: la scelta salvata («esperto» o «maestro») indica l'abilità, il grado segue la regola: maestro se l'abilità è già esperta, altrimenti esperto.
- `src/utils/featChoiceParsing.ts`: `getCharacterEnhancementPicks` (talento posseduto, una volta sola, posto più basso), `isUnpickedEnhancement`, `needsLesserAugmentation`.
- `src/utils/activeRules.ts`, `featChoiceOptions.ts`, `effectSuggestions.ts`: leggono quelle scelte.
- `src/utils/featPlanChoices.ts`, `recalcAbilitiesSkills.ts` (`characterWithoutEntry`, terzo argomento): le voci a due gradi si giudicano sulla scheda senza il talento che sceglie; nel Potenziamento la voce salvata sta al posto della gemella e non è mai «non attiva» per il grado (nelle Dedizioni resta la convenzione di prima); potenziamenti di un talento mancante «non attiva»; sotto-caselle nascoste.

KO-2 (causa: le caselle a testo libero salvano l'italiano e `normalizeLoreName` aggiungeva solo « Lore»):

- `src/data/translations.ts`: `englishLoreSubject`, la ricerca al contrario.
- `src/utils/ancestryBackgroundEffects.ts`: `normalizeLoreName` la usa, scioglie «Conoscenza (X)», «di X», «dell'X»; nuovo `savedSkillName` per i nomi salvati che finiscono in « Lore»: cambia solo un nome scritto in italiano; uno inglese resta con le sue maiuscole («Plane of Earth Lore»), e le «Lore: X» della Giunzione restano come sono.
- `src/utils/customItems.ts`: `canonicalLoreSubject` passa da `normalizeLoreName` (tolto l'indice italiano doppione).
- `src/utils/recalcAbilitiesSkills.ts`, `intBonusSkills.ts`, `SkillIncreaseModal.tsx`: i nomi già salvati in italiano sono la riga inglese.
- `src/components/desktop/levelSections.ts`, `src/utils/printLevels.ts`: piano e stampa mostrano la Conoscenza nella lingua. **Oltre le due voci del brief**: senza, KO-2 avrebbe fatto comparire in inglese in queste schermate una Conoscenza scritta in italiano. Chiude anche FL-2 del QA n265.
- `src/utils/loreAndLanguageLabels.test.ts`: un atteso cambiato, `normalizeLoreName('Lore della Guerra')` da «Guerra Lore» a «Warfare Lore» (il vecchio atteso era il difetto).

Le scelte salvate nei talenti restano come sono state scritte: si normalizzano in lettura, nessuna migrazione.

Altri lettori controllati: `applyRuleSkillRanks` è l'unico lettore di `system.skills.*.rank` dei talenti; le scelte di potenziamento sono lette da `buildSheetFacts`, `featSelections`, piano, `getAutomatonEnhancementOptions` e `getSuggestedEffects`, tutti passati al calcolo unico; le Conoscenze scritte da talenti, retaggio, background, addestramento e Intelligenza passano da `normalizeLoreName`; il bonus degli oggetti da `loreBonusSelector`.

## Comandi e risultato

Primo giro:

- File collegati (Conoscenze, `enhancement:`, `startupClosure`): 93 file, 4116 passati, 1 saltato, 2 rossi = i due casi IT di piano e stampa, lanciati prima della loro correzione. Poi i 40 file di piano e stampa: 801 passati, 1 rosso per un atteso sbagliato del caso Q09 appena scritto, corretto.

Voci A:

- File collegati (grep su Conoscenze, `enhancement:`, scelte di potenziamento, piano, stampa, effetti suggeriti, più `startupClosure`): 158 file, 5416 passati, 1 saltato, **1 rosso** = `featLevelReaders.audit` (`featPlanChoices.ts` con 4 chiamate di `getActiveFeats` invece di 2; una veniva dal primo giro, quindi la #782 sarebbe stata rossa in CI). Entrambe leggono i talenti pianificati per il piano: riga della guardia aggiornata con la ragione; la guardia rilanciata: 9/9.
- Guardie toccate da queste modifiche (`importCycles`, `rawFeatsReads`, `grantedFeatLevels`, `testResetModulesScan`, `qaFixtures`, `nomiDuplicati`, `glossarioVietati`, `italianLiteralPropsScan`, `localizedEntityTextScan`): 9 file, 3795 passati, 32 saltati.
- `npx tsc -b`: 0 errori. `npm run lint`: 0 errori (60 avvisi preesistenti).

Stato unito con la base e A6 secondo la regola: 167 file collegati, 9244 passati, 33 saltati, 0 rossi (guardie comprese); `npx tsc -b` 0 errori; `npm run lint` 0 errori (60 avvisi preesistenti).

«Esperto» simmetrico: 93 file collegati (Potenziamenti, piano, guardie), 5387 passati, 32 saltati, 1 rosso = `choiceMenusItalian`, «le opzioni legate a un prerequisito vengono lette»: la scheda di prova aveva solo il Potenziamento, senza il talento potenziato né la scelta, e la sotto-casella in quel caso non si chiede (dal primo giro: la punta `cf5c6bb0a` era rossa per lo stesso codice, non rilanciata là). Completata la scheda di prova del test; rilanciato 4/4. `npx tsc -b` 0, lint 0 errori.

Sotto-scelta con il talento in uno slot più alto: 5 casi rossi prima della correzione (`featPlanChoices`: il predicato `enhancement:<talento>` non si rilegge sui fatti del livello del Potenziamento, decide `isUnpickedEnhancement`); poi 93 file collegati, 5393 passati, 32 saltati, 0 rossi; `npx tsc -b` 0, lint 0 errori.

test:guardie: non eseguito (brief).

## Checklist

1. Test rosso prima del fix: sì, vedi sotto (eccezioni dichiarate).
2. Stringhe in entrambe le lingue: n.a., nessuna stringa nuova («non attiva» esisteva).
3. Nomi inglesi nell'interfaccia italiana: sì; piano (tutte e tre le righe) e stampa in italiano. Resta «Lore: X» della Giunzione (preesistente).
4. Slug e `_id`: sì; le schede di prova usano il `_id`, la fixture Q09 gli slug; il calcolo delle scelte risolve entrambi con `getFeatById`.
5. Livello: sì; 8 → 9 per il Potenziamento, 16 → 17 per il doppione.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì; nessun campo nuovo.
8. Desktop e mobile: sì, stessi moduli; schermate in «Da ricontrollare».
9. Doppia applicazione: sì; lo stesso talento potenziato due volte dà il grado una volta sola.
10. Il report dice quello che fa il codice: sì, conteggi presi dalle esecuzioni.
11. Regola dal manuale: sì per KO-3 (sopra); KO-2 non è una regola di gioco.
12. Advisor: vedi «Advisor».
13. Estensione ad altri oggetti: sì; le regole di grado con `enhancement:` sono solo di Conoscenza Automa; il calcolo delle scelte valide vale per tutti i talenti potenziabili (prova su Resistenza Magica; Propulsione Arcana coperta dai test esistenti degli effetti suggeriti e della velocità di volo); il menu giudicato senza il talento vale per le voci a due gradi (Potenziamenti e Dedizioni, che già lo facevano).
14. Test di tutta l'area: sì, vedi «Comandi».
15. Tutte le strade dello stesso dato: sì, «Altri lettori controllati».
16. Collisioni e doppioni: sì; le coppie con lo stesso italiano sono in «Decisioni».

## Test visti rossi prima del fix

- A6 secondo la regola: 7 casi rossi prima (i tre «senza l'aumento», tre gradi con aumento in altri momenti, il livello abbassato e rialzato). Due casi di `fixQaN265F` (#777, «in inglese il nome salvato non cambia») rossi dopo l'unione: `savedSkillName` cambiava le maiuscole.
- `src/utils/automatonLoreEnhancement.test.ts` (34 casi). Primo giro: alla prima stesura (16 casi) 13 rossi; dei 3 di riconfigurazione 2 visti rossi prima della guardia, il terzo scritto insieme; il caso Q09 mai visto rosso per il difetto. Voci A: 12 casi nuovi, 10 rossi prima (i 2 verdi sono di guardia: «aumento precedente rimesso», «arc-expert con aumento allo stesso livello»), per esempio «› senza Conoscenza Automa la scelta salvata è «non attiva»…», «› Superiore riconfigurato su un altro talento: la casella della lista minore sparisce».
- `src/utils/loreItalianNames.test.ts` (57 casi). Primo giro: 28 rossi sui 37 della prima stesura, più i 2 IT di piano e stampa. Voci A: 15 rossi prima (9 righe di nomi, il giro completo, piano EN, Intelligenza IT ed EN, stampa EN, scelta di un livello più alto), per esempio «› «Caverne» → «Cavern Lore»», «› piano dei livelli (it): la riga delle abilità da Intelligenza».

## Unione con la #777

Fatta. Tre conflitti, tutti di import o della stessa funzione: `levelSections.ts` usa `getSkillLabel` / `savedLoreLabel` della #777 con dentro `savedSkillName` (`savedLoreLabel` in inglese rende il nome com'è); `featPlanChoices.ts` e `featChoiceOptions.ts` tengono gli import di entrambe le parti (`fitsCantripChoice` e le scelte di potenziamento).

## Non verificato

- Browser (desktop e 375, IT/EN).
- La preselezione nel menu dell'aumento (`SkillIncreaseModal`) per un aumento vecchio salvato in italiano: nessun test.
- Scheda vecchia con una Conoscenza scritta in italiano **e poi scelta altrove** dalla riga della scheda (abilità d'iniziativa, scelta di talento che salva il nome della riga): la riga ora ha il nome inglese e quella scelta non la trova più; va rifatta.
- Suite completa, audit, `test:guardie`, build: li fa la CI.

## Da ricontrollare nel browser

A 1440 e 375, IT ed EN.

1. KO-3. Fixture `Q09-automa-augmentation-L17.json`. Al 1° sostituire «Cuscino di Vento» con «Conoscenza Automa» (Arcano e Artigianato addestrati); al 9°, in «Potenziamento Inferiore», scegliere «Conoscenza Automa» e, nel secondo menu, «Arcano». Atteso: Arcano esperto **+22** (prima +20), Artigianato addestrato; il secondo menu resta su «Arcano». Livello giù a 8: Arcano addestrato +10; a 17: di nuovo +22. Rimettere «Resistenza Magica»: +20 e il menu dell'abilità sparisce.
2. A2. Stessa scheda con il Potenziamento su «Conoscenza Automa», poi sostituire al 1° «Conoscenza Automa» con un altro talento: la prima casella del 9° dice «Conoscenza Automa, non attiva», il menu dell'abilità non c'è, Arcano +20.
3. A6. Sulla scheda del punto 1, aumento di abilità al 7° su Arcano, poi nel secondo menu «Arcano» (maestro, +24); spostare l'aumento del 7° su un'altra abilità: Arcano esperto +22, la casella resta su «Arcano» (non «non attiva») con due sole voci; rimettere l'aumento: di nuovo +24.
4. KO-2 riga 12. Ladro 2 con Intrattenere addestrato; «Conoscenza Aggiuntiva» al 1° con «Spionaggio» scritto a mano; «Dedizione della Lama del Leone» al 2°. Atteso: **una** riga «Conoscenza (Spionaggio)» (EN «Espionage Lore») e la casella «Conoscenza a tua scelta»; scrivendovi «Guerra» appare una riga «Conoscenza (Guerra)».
5. KO-2 righe 15 e 17. Come sopra con la Conoscenza scelta nel retaggio «Lorekeeper Shisk» scritta «Spionaggio»; con la sostitutiva già scelta e «Conoscenza Aggiuntiva (Spionaggio)» la sostitutiva è attiva.
6. Aumento e Intelligenza. PG con «Conoscenza (Guerra)» scritta «Guerra», un aumento su di essa e, al 5°, un'abilità da Intelligenza «Spionaggio»: in Creazione (375) e nella barra dei livelli (1440) le righe dicono «Conoscenza (Guerra)» e «Conoscenza (Spionaggio)», in EN «Warfare Lore» ed «Espionage Lore».

## Visto di passaggio

- Le Conoscenze della Giunzione del Cineta si chiamano «Lore: X» sulla scheda e non sono normalizzate (un test esistente si aspetta quel nome).
- Il menu del Potenziamento mostra «Arcano» / «Artigianato» senza dire il grado di arrivo (già nel QA).
- KO-1 («(Diavolo)») e FL-1 (Ammaliatore) non toccati.

## Decisioni

- AoN contro .txt per Conoscenza Automa: seguito AoN (solo Arcano o Artigianato).
- Nomi italiani con due chiavi inglesi (elenco estratto dalla tabella): «Alchimia» → Alchemical (non Alchemy), «Caverne» → **Cavern** (non Cave: decisione del coordinatore, è la chiave delle Conoscenze di terreno), «Nani» → Dwarf, «Predizione del futuro» → Fortune-Telling, «Gladiatori» → Gladiatorial, «Erboristeria» → Herbalism, «Montagne» → Mountain, «Meteorologia» → Weather, «Vuoto» → Void. Limite: chi ha già la gemella e scrive l'italiano ottiene una seconda riga con la stessa etichetta. Per «Cave Lore» succede con i background Dedicated Delver, Hermit e Tapestry Refugee.
- «Fate»: la parola da sola è inglese (decisione del coordinatore); con «Conoscenza» davanti è italiana. Restano letti come italiani «Inferno» → `Hell Lore` e «Pharasma» → `Pharasmin Lore` (il background Wandering Preacher concede quest'ultima: unirle è voluto).
- Potenziamento senza il talento, o talento già potenziato altrove: la scelta resta salvata, «non attiva», non dà nulla.
- Potenziamento «maestro» senza più l'aumento precedente: dà esperto e torna maestro con l'aumento (regola, decisione del coordinatore). Simmetrico (decisione del coordinatore): un «esperto» salvato con un aumento precedente aggiunto dopo dà maestro, senza «non attiva», e torna esperto se l'aumento sparisce. 4 casi rossi prima della correzione; il caso di test che fissava la vecchia convenzione («nominata come spesa») è sostituito.
- Due Potenziamenti sullo stesso talento: vale il posto più basso.

## Advisor

Consultato prima del codice e a lavoro committato nel primo giro (tabella dei casi, menu dopo il fix, controllo sui nomi inglesi, dichiarazione dei limiti) e prima delle voci A (calcolo unico delle scelte di potenziamento, giudizio al livello di arrivo, eccezioni esplicite nel giro completo, `savedLoreLabel` della #777). Ultima prima del commit: controllo che nessun chiamante resti senza le scelte di potenziamento (nessuno), calcolo del piano una volta per chiamata, citazioni delle description per A2/A3. `tsc -b` e lint sono stati lanciati prima dell'ultimo ritocco (riga della guardia e memo del piano); dopo il ritocco vedi la riga seguente.

Dopo l'ultimo ritocco: i due file di test nuovi più la guardia 98/98, `tsc -b` 0 errori, `eslint` sui file ritoccati pulito.
