# Report SF2 basse L-k (concessioni Exemplar/Taumaturgo, 4° ikon)

Branch `lavoro/sf2-basse-lk` (da `lavoro/seguiti-finali-2`). Nessun push.

## Esito
Punti 1-4 fatti. `check:delegato` verde, 75/75 test sui file toccati e vicini.

## Modifiche
1. **Slug e `_id` Foundry** (`thaumaturgeImplement.ts` `ensureThaumaturgeShieldBlock`, `exemplarImmanence.ts` `ensureExemplarShieldBlock` e `ensureExemplarLeapFeats`): il controllo «ha già il talento» riconosce slug e `_id` (Shield Block `jM72TjJ965jocBV8`, Powerful Leap `HJYQlmGTdtyGWr6a`, Quick Jump `ZBhvJ9O8MvBFAlhq`, verificati nei JSON). Una sheet salvata per `_id` e ricalcolata prima di `migrateFeatIds` non riceve più la seconda voce.
2. **Copia manuale a un livello più alto della concessione**: scelta di rappresentazione. La concessione (voce con `grantedBy`) vale dal proprio livello; una copia propria la rende ridondante solo se è attiva a quel livello o prima (`level <= grantLevel`). Se la copia manuale è più in alto (es. al 10, concessione al 1) la concessione viene comunque aggiunta e la copia resta in elenco (builder-mode: nessuna voce cancellata per livello). Sopra il livello della copia le due voci coesistono (doppione innocuo: stesso talento, nessun effetto cumulativo). Inverso: se esiste già la concessione e compare una copia propria a livello ≤ concessione, la voce concessa (derivata) viene tolta, così non resta un doppione attivo; se la copia sparisce la concessione ritorna al ricalcolo. Idempotente (stesso oggetto se nulla cambia).
3. **4° ikon sotto il livello di Additional Ikon**: nuovo `getUsableIkonIds(character)` in `exemplarIkons.ts` (= `selectedIkons.slice(0, getMaxIkons)`, la scelta salvata non si cancella). Usato in `getEligibleImbueIkons` (e quindi scintilla/imprimitura/immanenza attiva), `shiftImmanence`, `getImmanentIkonId`, il secondo ikon di Mated Birds (`exemplarImmanence.ts`) e in `ExemplarModal.tsx` (Sposta Scintilla, selettore «metti la scintilla in…», elenchi degli ikon d'arma). Il conteggio `x/max` e la selezione ikon restano su tutta la scelta salvata (l'utente deve poter vedere/togliere il 4°).
4. **Codice morto** `exemplarSimpleFeats.ts`: tolti tutti i `has*`, `getMaxIkons` duplicato, `hasIkonImbuedFeat`, `getExemplarFeatCount`, `canUseIkonTranscendence`. Grep su `src` (escluso `pf2e`): l'unico import è `getExemplarFeats` da `ExemplarModal.tsx`; resta solo quella funzione.

## Test (nuovi)
- `exemplarImmanence.test.ts`: Shield Block per `_id` → nessuna voce concessa (stesso oggetto); manuale al 10 → concessione al 1 e copia conservata, idempotente; copia propria a 1 aggiunta dopo → concessione tolta; Leap the Falls con Quick Jump per `_id` → concesso solo Powerful Leap; Powerful Leap manuale al 10 → concessi entrambi al livello 2 e copia conservata.
- `thaumaturgeShieldBlock.test.ts`: gli stessi tre casi per il Taumaturgo.
- `exemplarSpark.test.ts`: Additional Ikon al 10, 4 ikon scelti, livello 9 → il 4° non è idoneo, non imprimibile, immanenza non attiva, `shiftImmanence` rifiutata; a 10 torna; scelta conservata.

## Comandi
- `npx vitest run` su exemplarSpark/Immanence/Labels/DestinedVictory/Epithets/Strikes + thaumaturgeShieldBlock: 75/75.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: VERDE (tsc 0 errori, eslint 0 su 9 file; area saltata: nessun `--allow`).

## Non verificato
- Test non provati in rosso prima del fix (verificato a mente: il vecchio codice confrontava solo lo slug / `some(featId)` senza livello).
- ExemplarModal nel browser.
- `ensureCommanderShieldBlock` (`commanderSimpleFeats.ts`, fuori dai file assegnati) ha lo stesso schema (`featId` solo slug, senza livello della copia): da correggere in un seguito.

## Da ricontrollare nel browser
- Exemplar con Additional Ikon preso al 10 e 4 ikon scelti: a livello 9 il 4° non compare nel selettore della scintilla né negli ikon d'arma/imprimitura, il contatore resta «4/3»; a 10 tornano.
- Exemplar a livello 9 con scintilla salvata sul 4° ikon (Additional Ikon al 10): scheda Scintilla mostra il messaggio «non attiva a questo livello», niente «Icona Attiva», il 4° nell'elenco «Ikons Selezionate» è disattivato col motivo, Spark Transcendence disabilitata; a livello 10 tutto torna.
- Taumaturgo con Scudo e Shield Block preso a mano a livello alto: a livello 2 una sola voce Shield Block attiva dalla concessione.

## Correttivo (revisione: 1 media + 1 bassa sul 4° ikon)
1. MEDIA: a livello 9 (Additional Ikon al 10) il 4° ikon poteva ricevere la scintilla dalla scheda Scintilla e dare Trascendenza (A Moment Unending +Nd6, Break Free +2). Ora:
   - `setActiveIkon` (`exemplarIkons.ts`) rifiuta (ritorna lo stesso oggetto) un ikon fuori da `getUsableIkonIds`; `sparkTranscend` (`exemplarSpark.ts`) rifiuta se la scintilla salvata è in un ikon non utilizzabile;
   - le letture di `transcendedIkon` (`exemplarImmanence.ts`: Gaze → dadi precisione, Bands → +2 Fuga) richiedono che l'ikon sia utilizzabile (se la Trascendenza è già usata e si scende di livello gli effetti spariscono, risalendo tornano: nessuna scelta cancellata);
   - `ExemplarModal.tsx`: elenco «Ikons Selezionate» della scheda Scintilla: scelta di rappresentazione = il 4° ikon resta **visibile ma disattivato** con `title` che spiega il motivo (così si vede che è salvato), e il clic non fa nulla; «Spark Transcendence» disabilitata se la scintilla non è in un ikon utilizzabile.
2. BASSA: «Icona Attiva» e «Stato della Scintilla Divina» mostravano `activeIkon` grezzo. Ora l'attivo è mostrato solo se utilizzabile; altrimenti compare «<ikon>: non attiva a questo livello (4° ikon: serve Additional Ikon). La scelta resta salvata; sposta la scintilla in un altro ikon» (stringhe inline en/it come nel resto del modale, nessuna chiave i18n nuova); nelle card della panoramica la spunta «Attiva» e `isIkonActive` seguono la stessa regola; la scelta salvata non cambia.
- Test (rossi con le tre utility a HEAD: 2 falliti; verdi dopo): `exemplarImmanence.test.ts` «4o ikon… scintilla, Trascendenza, effetti»: `setActiveIkon`/`sparkTranscend` rifiutati a 9 e funzionanti a 10, immanenza spenta a 9 con scintilla salvata sul 4°; Gaze e Bands dopo Trascendenza già usata: spenti a 9, attivi a 10.
- Il rendering della modale non è coperto da test (solo codice); `tsc` e `eslint` nel `check:delegato`.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato hook: `cat >> src/utils/x.test.ts <<EOF` → già bloccato da B5, usare Edit con un'àncora sull'ultimo `});` unico (l'ho ritentato per distrazione).
- Candidato strumento: lo stesso schema «ensure…ShieldBlock» è copiato in 3 classi (Exemplar, Taumaturgo, Comandante) con la stessa mancanza: un helper unico `ensureGrantedFeat({grant, ids, level, want})` con test condivisi eviterebbe la ripetizione.
