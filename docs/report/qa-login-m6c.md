# QA con login m6c: critici ×2/×3, Finalizzatore Perfetto, danno persistente, Aura di Fede

## Esito
Righe 1-5 e 7 provate; riga 6 provata con una nota. **Un KO** (dettaglio «×2/×3 + dado letale» assente nella riga del GM, righe 1-2) e **una nota di design** (riga 6). Nessun codice modificato; nessun test eseguito.

Dev server del worktree su porta 5187 (5186 occupata), fermato a fine lavoro. GM: browser integrato (account «Fabio Gatti»). Giocatore: Chrome (account «Sacrifar», ~2040 px, quindi ≥1440). A 375 px: emulazione mobile del browser integrato (il pannello normale è ~664 px). Sessione GM: **A81AFEF6**; sessione senza GM per le aure: **AF78AD14** (le sessioni non hanno un nome editabile: il codice le identifica).

## Tabella righe

| # | Riga | D (1440+) | M (375) | Note |
|---|---|---|---|---|
| 1 | Critico, Falce 2d10+7 letale d10 (runa Colpitore) | OK totale / **KO dettaglio** | – | Giocatore: 45, «(2d10+7) ×2 + 1d10 = 45». GM: 45 identico e 3 dadi [8,4,7] (2 base + 1 letale, non 4+1), ma la riga è «2d10+7+1d10 [8, 4, 7]», senza «(2d10+7) ×2 + 1d10» |
| 2 | Triplo (×3) | OK totale / **KO dettaglio** | – | Giocatore 36 «(2d10+7) ×3 + 1d10 = 36»; GM 36 con [2,1,6]: (2+1+7)×3+6 ✓, stesso difetto di dettaglio |
| 3 | Critico mostro 1d4-3 | OK | – | «Artiglio QA» critico ×2: 4 tiri, totale sempre 2 (minimo 1 prima di ×2), invariato dopo l'atterraggio dei dadi; nel registro GM «= 2, 1d4-3 [d4]» (tiro «Solo GM») |
| 4 | Finalizzatore Perfetto armato | OK | – | Spadaccino, Panache attivo + opzione «Finalizzatore Perfetto»: GM «2d20+27 [18, 8]», 45 = 18+27, etichetta «Finalizzatore Perfetto: tira due volte, tieni il risultato migliore» |
| 5 | Danno persistente solo su critico (Spruzzo Acido) | OK | – | GM: «Danno persistente: Spruzzo Acido = 5 persistent acid» (Pubblico). L'etichetta non riporta «solo su colpo critico» (c'è solo sul pulsante del giocatore) |
| 6 | Aura di Fede: offerta, accettazione, pannello | OK con nota | parz. | «Le mie offerte» del Campione elenca «Aura di Fede (tratto: sacro)». Il Chierico (secondo giocatore, account Fabio) la vede in «Dagli alleati» e la accetta: diventa la carta effetto «Aura di Fede da Campione QA m6c: I tuoi Colpi ottengono il tratto sacro» e il Pugno mostra il tratto «Sacro». **Nota:** dopo l'accettazione non c'è nessuna voce attivabile nel pannello situazionale (non è un toggle: l'offerta sparisce da «Dagli alleati» e resta come effetto attivo). Il brief la dava come «voce attivabile»; per `allyBuffCatalog.ts` (AdjustStrike sul tratto, nessun toggle) è coerente col codice: da confermare col coordinatore |
| 7 | 375 px | OK | OK | GM (Iniziativa, Mostro, Cerca, Sessione): scrollWidth 375, nessun elemento fuori dal contenitore. Scheda del giocatore in sessione (tutte le 10 tab mobili): scrollWidth 375, nessun elemento fuori. Non misurata la scheda del Campione su Chrome a 375 |

## KO
1. **Righe 1-2 (media)**: il dettaglio «(dado) ×2/×3 + dado letale» non arriva al GM. Passi: giocatore in sessione tira «Critico» o «Triplo» con un'arma letale; il GM apre Iniziativa → Tiri della sessione. Atteso: «(2d10+7) ×2 + 1d10 = 45». Visto: «= 45 / 2d10+7+1d10 [8, 4, 7]». Screenshot: `img/qa-login-m6c/r1-gm-critico-falce.jpg`. File sospetto: `multipliedBreakdown` (`src/utils/diceFormula.ts:40`) è usata dal pannello del giocatore (`GlobalDiceDisplay`) ma non dalla riga `gm-roll-formula` del GM (verificato con grep, punto esatto n.v.).

## Correzioni (dopo la richiesta del coordinatore, stesso branch della PR)
Uniti prima `origin/lavoro/migliorie-6`. Nessuna modifica a `firestore.rules`: le regole di `rolls` validano solo `uid`, `id`, `visibility`, `kind` e i timestamp, quindi `doubled`, `damageFactor` e `undoubledText` (già nel documento: il tiro è pubblicato intero da `sessionRollPayload`) passano.
1. **Righe 1-2**: `rollDiceText` (`src/utils/gmRollsLog.ts`) ora, per un tiro `doubled`, scrive il dettaglio di `multipliedBreakdown` (la stessa funzione del giocatore) al posto della formula grezza: «(2d10+7) ×2 + 1d10 = 37 [7, 4, 1]» e la versione ×3. Test in `gmRollsLog.test.ts` (×2 con letale, ×3, ×2 senza coda, tiro non moltiplicato invariato).
2. **Riga 5**: `SessionPanel.tsx` localizza la formula dei tiri di danno con `localizeSpellDamage` («5 acido persistente»), solo per i tiri di danno (le cure restano com'erano; voce motivata in `spellDamageLocalizeScan.test.ts`). `GlobalDiceDisplay.tsx` (`handleSpellPersistentRoll`) mette l'esito nell'etichetta condivisa: «Danno persistente (solo su colpo critico): Spruzzo Acido», con le chiavi `k` scritte come letterali (una per esito) per il controllo delle chiavi di `GlobalDiceDisplay.manualRoll.test.ts`.
3. **Fixture** (generatore `qaFixtures`, `QA_FIXTURES_WRITE=1`): `Q07b-campione-aura-di-fede-L14` (Campione L14, Sarenrae, santificazione sacra, Aura of Faith: offre «Aura di Fede» con tratto sacro) e `Q19f-spadaccino-finalizzatore-perfetto-L16` (Spadaccino con Perfect Finisher).

Verifica nel browser (porta 5187, GM Fabio + giocatore Sacrifar): Critico «(2d10+7) ×2 + 1d10 = 37 [7, 4, 1]» e Triplo «(2d10+7) ×3 + 1d10 = 66 [2, 10, 9]» identici a quelli del giocatore; persistente: «Danno persistente (solo su colpo critico): Spruzzo Acido = 5, 5 acido persistente». Test: `gmRollsLog`, `spellDamageLocalizeScan`, `GlobalDiceDisplay.manualRoll`, `qaFixtures` (tutti i `components/common`), tutti verdi; `tsc -b` pulito; eslint senza errori. Non eseguita la suite completa. Le fixture non sono state aperte nel browser (le righe 4 e 6 erano provate con i PG modificati a mano).

### Seconda revisione (PR #155)
- **Critico di un mostro letale/fatale (media):** `doubleRollTotal` e `criticalRoller` (`gmSessionMonsterRolls.ts`) ricevono ora `undoubledText` e lo scrivono nel tiro; `GMMonsterStatBlock.tsx` lo passa dai pulsanti Critico e Triplo (`+${critical.extra}`). Il registro del GM e il pannello dadi (stessa `multipliedBreakdown`) mostrano «(1d8+4) ×2 + 1d10», non «(1d8+4+1d10) ×2». Non riprovato nel browser.
- **Test sul percorso reale** (`gmRollsLog.test.ts`): ×3 attraverso `sessionRollPayload` e `rollDiceText`; mostro letale con `doubleRollTotal`; `localizedRollLabel` del persistente in IT e EN; `localizeSpellDamage(rollDiceText(...), 'it')` = «5 acido persistente» (e invariato in EN).
- **Fixture:** Q07b ha la causa Giustizia (`specialization: 'Justice'`, la stessa di `G-campione-aura-L14`), file rigenerato; Q19f controlla l'opzione «Finalizzatore Perfetto» del Fioretto con Panache acceso (`rollTwice: 'higher'`).
- Test mirati (gmRollsLog, gmSessionMonsterRolls, GMMonsterStatBlock.triplo, spellDamageLocalizeScan, manualRoll, qaFixtures) verdi; `tsc -b` pulito; eslint 0 errori.

## Anomalie fuori lista
- Aura di Fede non compare tra le offerte se il Campione non ha una divinità con santificazione (la fixture `G-campione-aura-L14` non ha `deityId`): ho dovuto impostare Sarenrae + `sanctification: holy`. Coerente col codice (senza santificazione nessuna offerta), ma la fixture non permette di provarla così com'è.
- Nel selettore dell'Incantatore, «Spruzzo Acido» compare solo con «Tutte le tradizioni» se si apre dall'incantesimo d'archetipo Chierico (divino): voluto.
- Dopo un «Crea sessione senza GM» il Chrome del giocatore ha risposto per alcuni minuti «Cannot access a chrome-extension URL of different extension» (problema dell'ambiente, non dell'app).

## Preparazione dei dati (fatta a mano nel localStorage)
- Guerriero «Arsenale QA L12» (fixture Q01): aggiunta una Falce (letale d10) con runa Colpitore.
- Spadaccino «Spadaccino Finalizzatori QA L16» (Q19c): aggiunto a mano il talento `perfect-finisher` (livello 14) perché la fixture non lo ha.
- Mago «Mago QA L20» (Q10): imparato Spruzzo Acido.
- Campione «Campione QA m6c» (G-campione-aura-L14): aggiunti `aura-of-faith` (livello 12), divinità Sarenrae, santificazione sacra.
- Chierico «Chierico QA m6c» (G-chierico-L5) nell'account Fabio.

## Dati di prova sul cloud (da cancellare a mano)
- Sessioni **A81AFEF6** (GM Fabio) e **AF78AD14** (senza GM).
- Bestiario di Fabio: il primo «Mostro senza nome» è stato modificato (attacco «Artiglio QA» 1d4-3).
- Account Sacrifar: PG «Arsenale QA L12», «Spadaccino Finalizzatori QA L16», «Mago QA L20», «Campione QA m6c».
- Account Fabio: PG «Chierico QA m6c».
- Sessioni: i due dispositivi sono ancora collegati (non li ho disconnessi).

## Non verificato
- Riga 7: scheda del Campione su Chrome a 375 px; screenshot del GM a 375 con rete reale (solo misura DOM).
- Riga 3: il caso d4 = 4 (non uscito in 4 tiri; darebbe comunque 2).

Lezione nuova: nessuna. Candidato strumento: una fixture «Campione con Aura di Fede + Sarenrae» e una ricetta «Spadaccino con Perfect Finisher» eviterebbero di modificare il localStorage a mano.
