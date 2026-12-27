# Fix QA ondata 3 giro 2: F1, GM, sessione e layout

## Esito

Fatto. Branch `claude/fix-qa-o3-g2-f1`, base `origin/lavoro/migliorie-6` (ba402ebef). Punti: 11 corretti, 1 senza difetto (punto 3, vedi sotto).

| Punto | Esito |
|---|---|
| 1 DIF-A1 | fatto (CSS) |
| 2 DIF-A2 | fatto (CSS) |
| 3 CC4 | **nessun difetto**: test aggiunto, verde senza fix (spiegazione sotto; già scritto al coordinatore) |
| 4 FL-A1 | fatto |
| 5 FL-A2 | fatto |
| 6 FL-A3 | fatto |
| 7 FL-A4 | fatto |
| 8 FL-A5 | fatto (CSS) |
| 9 Elimina mostro | fatto |
| 10 3B4 | fatto (CSS) |
| 11 FL-4 (D) | fatto |
| 12 Regole varianti | fatto |

## File e comportamento

- **4 «Tu».** `SheetInitiativePanel.tsx`: il segno del proprio personaggio è `capitalizeFirst(t('mobileSheet.you'))`, quindi «Tu» in italiano e «You» in inglese. La chiave esiste già ed è la stessa del telefono.
- **7 «GM Panel».** `it.ts`:
  - `gm.openFullGMPanel` = «Apri il Pannello GM completo»;
  - `gm.sessionNoMonstersHint` dice «Pannello GM».

  «Pannello GM» è il termine già usato da `gm.title`: nessun termine nuovo.
- **12 Regole varianti.** `VariantRulesPanel.tsx`: il totale è calcolato invece che scritto a mano. È `VARIANT_RULES.length` (6), più 1 quando l'Archetipo Gratuito è acceso, perché solo allora la sotto-opzione esiste e il numeratore la conta. Le due lingue usano lo stesso numero.
- **6 Nome predefinito.**
  - Dopo la revisione: una scheda senza nome pubblica `''` (`getSessionCharacterStats`). Lo stesso vale per i ripieghi dei servizi: `gmSession.ts` (firma dei tiri) e `allyOffersValidation.ts` (`fromName` delle offerte). Chi legge mostra `t('character.unnamed')` nella **propria** lingua: un GM italiano legge «Avventuriero sconosciuto» anche se il giocatore ha la UI in inglese.
  - Ripiego `|| t('character.unnamed')` in tutti i lettori:
    - tracciato e registro tiri (`SessionPanel`; il registro prima ripiegava sul nome dell'account);
    - iniziativa della scheda (`SheetInitiativePanel`, `MobileInitiativePanel`: c'era già);
    - elenco giocatori e statistiche del GM (`GMSessionManager` ×3);
    - bersagli degli effetti (`GMMonstersPage`);
    - tesoro (`GMTreasurePanel`), libreria oggetti (`GMItemLibrary`), vendita fra alleati (`GearSellSection`);
    - offerte degli alleati (`SituationalEffectsPanel`) ed effetti ricevuti da un alleato («da …» e aria-label, `ActiveConditions`);
    - righe d'iniziativa (`gmSessionLogic` copia `name: ''`): ripiego nei wrapper, solo per i giocatori (`!isMonster && !name`): `nameOf` di `SessionPanel`, `SheetInitiativePanel`, `MobileInitiativePanel`, `shownName` di `GMSessionManager`, `shownRowName` di `GMMonstersPage`; così valgono «Prossimo:», persistenti, condizioni, statistiche, «Mostra salute:» e gli aria-label;
    - monete fra giocatori: `sendSessionCoinGifts` non scrive più `'Player'` ma `''`; l'avviso di `SessionQueue` mostra il nome predefinito;
    - `SessionSheetSwitch` (prima «—»);
    - `/join` e «Connesso come:» (`GMSessionPage`).
  - Le chiavi `gm.adventurer` e `gm.characterFallback` restano nei dizionari ma non sono più usate.
- **5 Anteprima Élite e iniziativa.** `GMMonsterStatBlock.tsx`.
  - `MonsterAdjustmentBar` riceve `shownMonster`, la copia di sola resa che lo statblock mostra.
  - I nomi di Colpi e capacità dell'anteprima si prendono da lì, cercando lo stesso indice nel mostro originale. I valori si traducono solo a schermo, in italiano:
    - abilità con `monsterSkillsTextIt`;
    - danni con `monsterDamageTextIt`;
    - «DC N» → «CD N» nei testi delle capacità.
  - Il mostro salvato resta inglese, come prima (il pulsante di salvataggio passa ancora `result.monster`).
  - Un mostro fatto a mano non ha copia di resa (`adjustSource` assente): i suoi nomi restano quelli scritti dal GM.
  - Selettore della prova d'iniziativa: l'opzione mostra `monsterSkillNameIt(check.label)` in italiano. Il `value` (`check.skill`) e ciò che va in sessione non cambiano.
- **9 Elimina mostro.** `GMMonstersPage.tsx`, `handleDeleteMonster`: chiede `window.confirm` con il testo già esistente `gm.enclib.deleteConfirm` («Eliminare «{name}»? Non si può annullare.»), dove il nome è quello della lista. Stesso schema delle altre cancellazioni (`CustomGearSection`, ecc.). Nessuna stringa nuova.
- **11 Titoli dei dadi.** `MobileCharacterSheet.tsx`: il telefono ora usa le stesse etichette del desktop:
  - «Tiro salvezza: Riflessi», con le parti `dice.saveRoll` + `saves.*`, come `SurvivalHeader`;
  - «Prova di Atletica» / «Athletics Check», con le stesse parti di `CombatColumn`;
  - «Prova di Percezione» (`dice.perceptionCheck`, come `StatsHeader`).

  Ho scelto la forma del desktop perché è più chiara e perché è la stessa etichetta che va nel registro di sessione. Così le due schede scrivono anche lo stesso registro.
- **3 CC4.** Nessun cambio di codice. Nel QA i due «Wolf» erano uno fatto a mano e una copia dell'archivio con fonte («Copia nel mio bestiario»). «Lupo 2» è la copia dell'archivio tradotta, come previsto da `shownEntryName`. Con due mostri davvero fatti a mano il codice dà già «Wolf 1» e «Wolf 2» (test nuovo in `sessionNames.test.ts`). Resta il residuo già dichiarato: sul dispositivo del giocatore un «Wolf» fatto a mano si legge «Lupo». Per correggerlo serve un campo pubblicato nuovo, quindi non l'ho fatto.
- **CSS 1, 2, 8, 10:** vedi «Misure CSS».

Altri lettori controllati:
- `characterName` / `fromName`: tutti i lettori elencati al punto 6; `gmSessionLogic` (copia il nome nella riga d'iniziativa, letta poi con il ripiego); `strikeEffectApply` (riceve i nomi già con il ripiego da `GMMonstersPage`/`GMSessionManager`); `SessionSheetSwitch` (mostra il nome salvato di un'altra scheda, «—» se manca: invariato).
- Anteprima Élite: unico chiamante `GMMonsterStatBlock` (`adjustBlock`).

## Comandi eseguiti (con risultato)

- `npx vitest run` sui file: `VariantRulesPanel.conteggio.dom`, `qaO3G2F1.guard`, `gmSessionCharacter`, `sessionNames`, `GMMonsterStatBlock` (81), `GMMonstersPage.saveError.dom`, `src/components/mobile/` (81), SessionQueue (3 file), SheetInitiativePanel, GMSessionManager, GMSessionPage, VariantRulesPanel, GMMonsterStatBlock*: tutti verdi alla fine. Un rosso intermedio, `SessionQueue.gameData` (3 test), era dovuto a `t` aggiunto alle dipendenze dell'effetto; l'ho corretto con un ref.
- `npx tsc -b`: pulito.
- `npx eslint` sui file toccati: 0 errori. Resta 1 avviso preesistente, `GMMonsterStatBlock.tsx:182` (react-refresh), che c'era già sulla base.
- test:guardie: tutto verde in 322 s.
- `check:delegato --base origin/lavoro/migliorie-6 --allow "<24 file>"` (senza `--audit`): VERDE.

## Checklist

1. Test rosso prima del fix: sì per i punti 4, 6, 7 e 12. Li ho visti rossi tornando temporaneamente alla base dei file sorgente (5 rossi). Per i punti 5 e 9 il test è nato prima del codice: nel 5 la prop `shownMonster` non esisteva e la riga diceva «Athletics»; nel 9 `confirm` non veniva chiamato. Punto 3: verde, perché il difetto non c'è.
2. Stringhe in entrambe le lingue: sì. Nessuna chiave nuova; testi esistenti riusati.
3. Nomi inglesi nell'interfaccia italiana: sì, corretti (Tu, GM Panel, anteprima Élite, selettore d'iniziativa).
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì. L'anteprima tradotta non entra nel mostro salvato; il test controlla che senza copia di resa il testo resti invariato.
8. Desktop e mobile: sì. Il punto 11 allinea il telefono al desktop; i CSS hanno le ricette a 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, controllato su diff e test.
11. Regola dal manuale: n.a., nessuna regola di gioco.
12. Advisor: 1 consultazione a metà lavoro (sotto).
13. Estensione ad altri oggetti: no. La correzione del punto 10 vale solo per il Guerriero; gli altri modali di classe stanno in «Non verificato».
14. Test di tutta l'area: sì. Lanciati i test di SessionQueue, GMSession*, GMMonsterStatBlock*, mobile e VariantRulesPanel. Riscritti sulla regola nuova 3 test di `MobileCharacterSheet.test.tsx` che fissavano il titolo corto del telefono.
15. Tutte le strade dello stesso dato: sì. Per `characterName` ho seguito pubblicazione, `/join`, «Connesso come», elenco del GM e tracciato; per le etichette dei tiri del telefono, `labelParts` verso il registro.
16. Collisioni e doppioni: n.a. Nessuna chiave React nuova; la conferma dell'eliminazione non cambia gli id.

## Test visti rossi prima del fix

- `VariantRulesPanel.conteggio.dom.test.tsx`:
  - › nessuna regola: 0/6 in italiano e in inglese;
  - › Archetipo Gratuito acceso con la sotto-opzione: 2/7.
- `qaO3G2F1.guard.test.ts`:
  - › nessuna stringa italiana dice «GM Panel»;
  - › il segno del proprio personaggio … passa da t().
- `gmSessionCharacter.test.ts` › a sheet without a name publishes the device default name.
- `GMMonsterStatBlock.test.tsx` › FL-A2: test scritto prima del fix. Senza fix la prop non esiste e il testo contiene «Athletics»; non l'ho rilanciato rosso dopo.
- `GMMonstersPage.saveError.dom.test.tsx` › «Elimina mostro» chiede conferma: scritto insieme al fix. Senza fix `confirm` non viene chiamato; non l'ho rilanciato rosso.
- `sessionNames.test.ts` › CC4: mai rosso, perché documenta che il difetto non c'è.
- `MobileCharacterSheet.test.tsx`: 3 test riscritti sul titolo nuovo (prima fissavano «Fortitude» e «Stealth»).

## Misure CSS

- Letto docs/CSS-MAPPA.md, sezioni 1 e 2 e la lista «Prima di toccare un CSS»: sì.
- Dove sta ogni regola:
  - `gm-session.css` (rinomina): la regola base del campo è lì, nel blocco `@media (max-width: 767px)` già esistente.
  - `gm-encounters.css` (menu del bestiario): è il file della libreria degli incontri, dentro il blocco `max-width: 640px` che già allunga il modulo.
  - `gm-creatures.css` (link degli incantesimi): `.gm-spell-link` è definito lì, nel blocco `(max-width: 767px), (pointer: coarse)` dei controlli da 40 px.
  - `fighter-modal.css`: è il file del solo modale del Guerriero (regola 1 della mappa), solo da 768 px.
- Elementi toccati:
  - `.gm-rename-input`: tracciato GM, «Rinomina»;
  - `.gm-enclib-form > .gm-encounter-field` e il suo `select`: «Incontri» → «Nuovo incontro»;
  - `.gm-spell-link`: statblock, incantesimi;
  - `.detail-modal:has(.fighter-modal-content)`: «Gestione Guerriero».

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .gm-rename-input | non misurato: nessun browser | non misurato: nessun browser (regola solo sotto 768: invariato) | 101×23 (QA) | non misurato: nessun browser (atteso alto ≥ 44) |
| select «Creatura del bestiario» | non misurato: nessun browser (regola solo sotto 640: invariato) | non misurato | 251 di larghezza, right 378 (QA) | non misurato: nessun browser (atteso right ≤ 375) |
| .gm-spell-link | non misurato (invariato se il puntatore è fine) | non misurato | alto 19 (QA) | non misurato: nessun browser (atteso alto ≥ 44) |
| .detail-modal (Guerriero) | top delle linguette 183/298/263 (QA) | non misurato: nessun browser (atteso alto = 80vh e top uguale per tutte le linguette) | non misurato | non misurato (regola solo da 768: invariato) |

## Da ricontrollare nel browser

1. **DIF-A1, 375.**
   - Ambiente: GM con sessione aperta e almeno una riga nel tracciato. Per crearla: `/gm/monsters` → vista «Iniziativa» → «Aggiungi combattente rapido» con nome «QA Goblin».
   - Passi: riga «QA Goblin» → dettagli → «Rinomina: QA Goblin».
   - Atteso: il campo `.gm-rename-input` (aria-label «Nome del combattente») è alto ≥ 44 px; la pagina resta larga 375.
   - 1440: stesso passo, campo alto come prima (circa 23 px).
2. **DIF-A2, 375.**
   - Prima: crea nel bestiario («Editor Bestiario» → «Crea mostro») un mostro chiamato «QAO2 creatura dal nome piuttosto lungo per la tendina», livello 0, e salvalo.
   - Passi: `/gm/session` → «Incontri» → «Nuovo incontro» → apri «Creatura del bestiario».
   - Atteso: `document.documentElement.scrollWidth` = 375; il `select` ha right ≤ 375 e la freccia sta dentro il riquadro.
   - 1440: menu largo come prima.
3. **FL-A5, 375.**
   - Passi: `/gm/monsters` → «Archivio creature» → cerca «adept» → «Liv. -1 Adepto».
   - Atteso: i pulsanti «Stordimento», «Individuazione del Magico» e «Mano Telecinetica» (`.gm-spell-link`) hanno `getBoundingClientRect().height` ≥ 44; il testo resta sulla stessa riga, separato da virgole, senza righe più alte del normale.
   - 1440: alti circa 19 come prima.
4. **3B4, 1440.**
   - Fixture: `scripts/qa/fixtures/A-guerriero-rune-incorporate-L5.json`, importata da «Personaggi» → «Importa da file».
   - Passi: «Meccaniche di classe» → «Gestione Guerriero» → linguette «Panoramica», poi «Posizioni», poi «Specializzazione».
   - Atteso: il `top` delle linguette resta uguale (±1 px) sulle tre linguette; la finestra è alta 80% della finestra del browser; il contenuto lungo scorre dentro.
   - 375: le linguette non si spostano, come prima.
5. **FL-A2, 1440, GM in italiano.**
   - Passi: `/gm/monsters` → «Archivio creature» → «Anguilla Elettrica» → «Strumenti» → «Élite».
   - Atteso: nell'anteprima nessuna parola inglese. Righe attese:
     - «Abilità e bonus: Atletica +6, Furtività +7 → Atletica +8, Furtività +9»;
     - «Bonus di attacco: Fauci +6 → +8»;
     - «Danno: Fauci 1d6+3 perforante → 1d6+5 perforante»;
     - «Testo di Scossa Stordente … CD 17 → … CD 19».
   - Poi selettore «Prova d'iniziativa» dello statblock: «Percezione +4», «Atletica +6», «Furtività +7».
   - Poi «Salva … nel mio bestiario» → «Modifica mostro»: i campi della copia restano in inglese («Jaws», «Stunning Shock»).
6. **FL-A1, 1440, con login (5181 GM, 5182 giocatore).**
   - Fixture del giocatore: `scripts/qa/fixtures/A-guerriero-rune-incorporate-L5.json`, importata su 5182 da «Personaggi» → «Importa da file».
   - Passi:
     1. GM (5181): `/gm/session` → «Crea sessione»; annota il codice.
     2. GM: `/gm/monsters` → vista «Iniziativa» → «Creatura» → «Aggiungi combattente rapido», nome «QA Goblin», iniziativa 30. È la riga di turno, così il giocatore non lo è.
     3. Giocatore (5182): `/join` → «Codice sessione» con il codice → «Seleziona il tuo personaggio:» la scheda importata → «Entra nella sessione» → «Apri scheda».
     4. Sulla scheda, in alto, la pillola «Iniziativa» (`.sheet-initiative-toggle-btn`) → clic: si apre il riquadro dell'iniziativa con le righe «QA Goblin: 30» e la riga del proprio personaggio.
   - Atteso in italiano: accanto alla riga del proprio personaggio, l'etichetta blu «Tu».
   - Poi «Menu» → cambia lingua in inglese e riapri il riquadro: l'etichetta dice «You», non «Tu».
   - Non-esito: «Tu» in inglese; nessuna etichetta.
7. **FL-A3, con login (stesse porte).**
   - Il nome NON si svuota dalla UI: la testata («Modifica» accanto al nome → campo) salva solo un nome non vuoto (`TopBar.handleSaveName`). Per questo la fixture ha già `"name": ""`: `scripts/qa/fixtures/A-guerriero-rune-incorporate-L5.json`, importata su 5182 come in 6. Il giocatore ha la UI in **inglese**, il GM in **italiano**.
   - Passi e attesi:
     1. Giocatore, `/characters`: la carta si chiama «Unknown Adventurer»; aperta, in testa alla scheda «Unknown Adventurer».
     2. Giocatore, `/join` → «Select your character:»: voce «Unknown Adventurer (Level 5)» → «Join session». In «Connected as:»: «Unknown Adventurer».
     3. GM (italiano), `/gm/session`: nell'elenco dei giocatori «· Avventuriero sconosciuto»; in `/gm/monsters` → «Iniziativa», riga del giocatore «Avventuriero sconosciuto»; poi il giocatore (5182, scheda aperta da «Open sheet») tira: linguetta «Skills» della colonna di combattimento → dado della riga «Athletics»; sul GM, `/gm/session` → «Tiri della sessione», la carta nuova è firmata «Avventuriero sconosciuto». Anche «Prossimo:» del tracciato, quando tocca al giocatore, dice «Avventuriero sconosciuto».
     4. (Facoltativo: serve un terzo account, che non c'è; decisione utente 2026-12-02: si chiude con il test di SessionQueue, come 3D6. Senza terzo account: NP con questo motivo.) Monete: il giocatore (5182, inglese) vende al fondo comune con un altro giocatore collegato (sezione «Sell» dell'inventario): sull'altro dispositivo, in italiano, l'avviso dice «(Avventuriero sconosciuto → …)», mai «Player».
   - Non-esito: «Unknown Adventurer», «Avventuriero» da solo, «Personaggio» o il nome dell'account sul GM.
8. **FL-A4.**
   - Passi: `/gm/session` in italiano.
   - Atteso: il pulsante dice «Apri il Pannello GM completo».
9. **Elimina mostro.**
   - Passi: `/gm/monsters` → «Editor Bestiario» → «Crea mostro» («QA da cancellare», «Salva mostro») → selezionalo → «Elimina mostro».
   - Atteso: dialogo «Eliminare «QA da cancellare»? Non si può annullare.». Con «Annulla» il mostro resta nel menu; con «OK» sparisce.
10. **FL-4.**
    - Fixture: `scripts/qa/fixtures/O3S4-mago-un-tiro-L5.json` (la stessa di VB2: RIF +13), aperta a 375, UI in italiano.
    - Passi: linguetta «Difesa» → pulsante «Riflessi +13»; chiudi la finestra; linguetta «Abilità» → dado della riga «Atletica»; poi linguetta «Attacco» → «Percezione».
    - Atteso: titoli della finestra dei dadi «Tiro salvezza: Riflessi», «Prova di Atletica», «Prova di Percezione». A 1440 gli stessi tre tiri (tessera «RIF», riga «Atletica», «Percezione») danno gli stessi titoli.
    - Non-esito: «Riflessi» o «Atletica» da soli a 375.
11. **Regole varianti.**
    - Passi: scheda → menu → «Regole Varianti».
    - Atteso, con nessuna regola: «Attive: 0/6» in italiano e «Active: 0/6» in inglese. Con «Archetipo Gratuito» acceso: «1/7»; con anche la sotto-opzione: «2/7».

## Non verificato

- Nessuna misura nel browser (il brief non lo prevedeva): righe 1-4 sopra.
- Altri modali di classe che si ricentrano come il Guerriero: non corretti, la regola vale solo per `fighter-modal`. Se il QA lo conferma, una regola comune su `.detail-modal` da 768 px andrebbe decisa a parte.
- Residuo del punto 3: sul dispositivo del giocatore un mostro fatto a mano con il nome di una creatura dell'archivio si legge tradotto (già documentato in MAPPA-APP §2.10).

## Advisor

1 consultazione, a metà lavoro. Ha cambiato tre cose:
- punto 6: niente pubblicazione vuota, perché i lettori sono troppi;
- punto 3: verificare la premessa del brief prima del fix;
- test del punto 12 da vedere rosso, commit per punto e report fin da subito.

## Candidato strumento

- Etichette dei tiri diverse tra scheda desktop e telefono (FL-4) → un test che confronti `labelParts` dei tiri salvezza, delle abilità e della Percezione fra `MobileCharacterSheet` e i componenti desktop.
