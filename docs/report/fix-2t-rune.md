# Fix 2T: nomi delle rune (C12, C13) e runa dello Scudo Benedetto

Brief AB (riserva del coordinatore). PR in bozza: <https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/399>. Branch `claude/fix-2t-rune` da `origin/lavoro/migliorie-6` (`af8de524f`).

## Esito

Fatto. C12, C13 e la riga del Campione sono corretti nel commit `273aaabc7`; il commit successivo tiene riconosciuti i progetti di artigianato salvati coi nomi di prima e porta il report.

## Regole usate

Sono tre fix di nomi, non di regole: nessun numero, prezzo o effetto cambia. Fonte dei nomi: decisioni dell'utente del 2026-11-28 (riportate dal coordinatore nel brief), `docs/GLOSSARIO-IT.md`, `equipment.it.json` e le risposte del coordinatore alle quattro conferme di questa sessione. Per la runa dello Scudo Benedetto i gradi sono quelli di `SHIELD_FUNDAMENTAL_RUNES` (`shieldRunes.ts`), con le soglie di livello già in `getBlessedShieldReinforcingValue` (non toccate). Manuali non consultati: non è nato alcun dubbio di regole.

## File e comportamento

| File | Cosa cambia |
|---|---|
| `src/data/weaponRunes.ts` | «Runa Colpo Potente», «(Superiore)», «(Maggiore)», «(Mitico)»; potenziamento mitico «Runa Potenza +4» |
| `src/data/armorRunes.ts` | «Runa Resiliente (Mitico)»; «Runa Potenza Armatura +4» |
| `src/data/i18n/equipment.it.json` | «Colpo Potente (Mitico)», «Resiliente (Mitico)», «Potenziamento dell'Arma (+4)», «Potenziamento dell'Armatura (+4)» |
| `src/i18n/it.ts` | `weapons.strikingRune`, `strikingNoEffect`, `striking`, `greaterStriking`, `majorStriking`; `champion.shieldRune` = «Runa di Rinforzo concessa» |
| `src/utils/damageBreakdown.ts` | riga del dettaglio del danno «Runa Colpo Potente» |
| `src/utils/weaponName.ts` | solo il commento |
| `src/components/desktop/ChampionModal.tsx` | la runa concessa si legge col nome del grado, non più «N/6» |
| `src/i18n/glossario-vietati.json` | regola nuova `runa-colpo-potente` |
| `docs/GLOSSARIO-IT.md` | chiusa la voce «Ancora aperto» sulla runa striking; aggiunte le due decisioni |
| `src/utils/alchemicalCraftingFormulas.ts`, `src/components/desktop/CraftingPanel.tsx` | `findCraftingProjectItem`: i progetti salvati coi quattro nomi di prima si riconoscono |
| `docs/MAPPA-APP.md` | riga nuova sul nome salvato nei progetti di artigianato; precisata quella sul nome delle armi |
| `src/utils/__fixtures__/qaFixturesF.ts` | solo la nota di una fixture QA («runa colpo potente»); i JSON delle fixture non cambiano |

La regola `runa-colpo-potente` non era nel brief: viene da G13 di `confronto-audit-bug.md` («per C12 e C13 una regola nel glossario»).

Esempi a schermo: «+2 Colpo Potente (Superiore) Spada Lunga», «+4 Colpo Potente (Mitico) Spada Lunga», «+4 Resiliente (Mitico) Cotta di Maglia», «Runa di Rinforzo concessa: Moderato».

**Unica modifica inglese voluta** (confermata dal coordinatore): la riga del Campione dice «Reinforcing rune granted: Moderate» invece di «3/6». L'etichetta inglese non cambia, e non cambiano gli altri testi inglesi.

**Numero mostrato nella riga del Campione:** è il massimo tra la runa concessa dal privilegio e quella propria dello scudo, come prima. Con uno scudo che ha una runa più alta, «concessa» nomina quella dello scudo. Il comportamento c'era già e non l'ho cambiato.

## Dati salvati

- Il nome mostrato di armi, armature e scudi si ricompone dalle rune, quindi i nomi salvati vecchi si leggono col nome nuovo. Provati: «+2 Colpitore Maggiore …», «+2 Colpitore (Superiore) …», «+4 Colpitore Mitico …», «+4 Resiliente Mitica …».
- I quattro oggetti «runa» mitici nello zaino si riconoscono dall'id del catalogo: la voce salvata «Colpo Potente Mitico» si legge «Colpo Potente (Mitico)», in inglese «Mythic Striking».
- **Progetti di artigianato (regressione trovata e corretta, secondo commit).** `CraftingPanel` salva il nome dell'oggetto nella lingua del momento e lo ritrova per nome. Con il catalogo rinominato, un progetto «Colpo Potente Mitico» avrebbe mostrato il nome vecchio e il tasto di ritiro non avrebbe fatto nulla. Ora i due punti usano `findCraftingProjectItem` (`alchemicalCraftingFormulas.ts`), che conosce i quattro nomi di prima. Non è una migrazione: il dato salvato non cambia. L'ho corretto senza chiedere perché lo causava il mio cambio e il coordinatore ha chiesto che i nomi salvati restino riconosciuti.
- La stessa fragilità vale per **ogni** altra rinomina italiana del catalogo fatta nei lotti precedenti (non verificata, fuori ambito): vedi «Candidato strumento».
- Altri confronti per `nameIt` controllati: `treasureItems.ts` è solo una ricerca e il dono salva il nome inglese con l'id; `inventorWeapon.ts` guarda solo armi in mischia.
- La scelta del Potenziamento Offensivo salvata come nome continua a risolversi con il confronto sul nome salvato sulla voce (test `inventorArmorBoostWeapon`, `InventorModal.oldWeaponName`, invariati nella logica).
- Cercato uno stato salvato che usi come chiave il nome composto fresco: non ne ho trovati; armi designate, Armamento Benedetto e tendine usano `instanceId`.
- Restano volutamente i nomi vecchi usati come ingresso: `k9InvariantsLib.ts:315`, le fixture di `scripts/qa/fixtures`, `inventorArmorBoostWeapon.test.ts`, `printLayout.test.ts`. Resta il commento di `inventoryData.ts:90`, che descrive appunto le schede salvate prima.

## Non toccato (voluto)

- `translations.ts`, `feats.it.json`, bestiario: lì «Colpitore» traduce «… Striker» (talenti e posture), non la runa. Confermato dal coordinatore.
- **Prosa delle descrizioni** (decisione richiesta sotto): `equipment.it.json` scrive il nome in corsivo e minuscolo nelle quattro rune mitiche (`fJKwvqNEkHPChfrR`, `5PuhK1jPUkMqGShH`, `OIvT5kbtYWcRc1k2`, `p1oT9B3kdPGJUy3u`: «resiliente mitico», «colpo potente mitico», «potenziamento dell'arma/armatura mitico»), e `equipment-combat.it.json` nella Guisarme Sinuosa di Sorshen («+4 mitica colpo potente»). La decisione riguardava i nomi.
- Le righe del potenziamento nelle tendine restano «Runa Potenza …» (da +1 a +4), mentre il catalogo dice «Potenziamento dell'Arma (…)»: differenza che c'era già.

## Chiavi degli elenchi noti: prima → dopo

C12 e C13 erano «non in censimento»: non hanno chiavi in nessun elenco noto. Nessun elenco abbassato, nessuna modifica sotto `src/audit`.

## Altri lettori controllati

Dalla mappa (§2.8 e righe sulle rune): le rune si risolvono in `getEquippedStrikeItems` e non le ho toccate. Progetti di artigianato (sopra). Tendine delle opzioni di arma e armatura (`nameIt` delle tabelle); riga «L'arma agisce come se avesse…» del pannello situazionale (`SituationalEffectsPanel.tsx`, Gloom Blade e Frost Fair Yanyuedao: legge le tabelle, cambia da sola); formule del Runefabbro (`runesmithFormulas.ts` → `RunesmithModal`, le mitiche sono escluse perché rare); `championFeatEffects.ts` (legge solo il livello); carta del Colpo (`strikeData.ts`), finestra del dettaglio del danno (`DamageBreakdown.tsx`), stampa, inventario, attivazioni, vendita (`sellItems.ts`, solo prezzi); `statBlock` (inglese, invariato). `champion.shieldRune` ha un solo lettore.

## Fotografie riscritte

`src/utils/__snapshots__/strikeDamage.json`: 19 righe `labelIt` da «Runa Colpitore» a «Runa Colpo Potente», con Edit e non rigenerata. Il test di caratterizzazione è verde, quindi non è cambiato altro.

## Test modificati

Aggiornati sul nome nuovo: `runeGradeNamesIt`, `mythicRunes`, `oldSavedItemName`, `EquipmentOptions`, `InventorModal.oldWeaponName`, `ItemActivationsSection`, `WeaponOptionsModalName`. Le asserzioni in negativo che sarebbero diventate vuote ora cercano anche il nome nuovo o la radice «Colpitore». In `runeGradeNamesIt` la base della runa striking ora si confronta con il catalogo (prima il test diceva che la base restava quella dell'app). Nuovi: `ChampionModal.shieldRune.dom.test.tsx`, `CraftingPanel.oldProjectName.dom.test.tsx`, la regola in `glossarioVietati.test.ts`.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: ok.
- Test dell'area (90 file: tutti quelli che nominano rune, composizione dei nomi, dettaglio del danno, Scudo Benedetto, più glossario e nomi duplicati; `maxForks=2`): **1323/1323 verdi**.
- test:guardie: **verde**, 214 s al primo commit e di nuovo 242 s dopo il secondo (63 + 12 + 1 file).
- Test di artigianato dopo il fix dei progetti (9 file): 390/390 verdi.
- `npm run audit:effects` (PC libero): **verde**, 551 s, 64 file; nessun file tracciato riscritto.
- `check:delegato -- --base origin/lavoro/migliorie-6` senza `--audit`: **verde** (area, `tsc -b` 0 errori, eslint 0 problemi su 19 file, fixture QA, 16 file di test).
- `npm run lint`: 0 errori, 62 avvisi nel progetto (nessuno nei file del lotto).
- L'audit degli effetti è stato lanciato sul primo commit; il secondo tocca solo l'artigianato, i documenti e la nota di una fixture.
- Il pannello situazionale non è toccato nel codice; `situationalNoChange` fa parte di `src/audit`, quindi è compreso nell'audit verde.

## Checklist

1. Test rosso prima del fix: sì, elenco sotto; unica eccezione il controllo in negativo, dichiarata.
2. Stringhe in entrambe le lingue: sì; nessuna chiave nuova, l'inglese cambia solo nella riga del Campione (voluto).
3. Nomi inglesi nell'interfaccia italiana: sì; nessuno slug o chiave a schermo, nessuna distanza toccata.
4. Slug e `_id`: n.a.; nessun rilevatore o registro nuovo.
5. Livello: sì; riga del Campione ai livelli 6, 7, 10, 13, 16, 19 e 10 → 9 → 10.
6. Righe inerti nel pannello situazionale: n.a.; nessuna riga nuova.
7. Dati calcolati non salvati nell'inventario: sì; non salvo niente di nuovo (il nome salvato si riscrive solo dove già succedeva, salvando le opzioni dell'oggetto).
8. Desktop e mobile: sì dal codice (stesse funzioni dei nomi, `ChampionModal` da `ClassModalHost`); non provato nel browser.
9. Doppia applicazione: n.a.; nessun effetto nuovo.
10. Il report dice quello che fa il codice: sì; file e 19 righe dell'istantanea ricontrollati con `git show --numstat` e `grep -c`.
11. Regola dal manuale: n.a.; fix di soli nomi.
12. Advisor: sì, sezione sotto.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì; 90 file trovati con grep, 1323 test verdi, più i 9 di artigianato.
15. Tutte le strade dello stesso dato: sì; sezione «Altri lettori controllati».
16. Collisioni e doppioni: sì; `nomiDuplicati` verde coi nomi nuovi del catalogo, nessuna chiave React o di salvataggio basata sul nome composto fresco.

## Test visti rossi prima del fix

- `runeGradeNamesIt.test.ts` › «Resiliente e le rune di Rinforzo hanno i gradi dei loro oggetti nel catalogo», «nei nomi composti di armatura e arma», «le chiavi del dizionario per la runa Colpo Potente», «le rune mitiche: «(Mitico)» tra parentesi, potenziamento «+4»»
- `mythicRunes.test.ts` › «names mythic weapons and armor in both languages via the tables»
- `EquipmentOptions.test.tsx` › i due test dei livelli mitici di arma e armatura
- `oldSavedItemName.test.ts` › «il nome ricomposto ha il grado giusto…», i due casi «il nome salvato «…» si mostra col nome nuovo», «Resiliente Mitica», i quattro oggetti del catalogo
- `InventorModal.oldWeaponName.dom.test.tsx` › i due test col nome salvato vecchio
- `ItemActivationsSection.dom.test.tsx` › «scheda vecchia con il nome composto di allora…»
- `ChampionModal.shieldRune.dom.test.tsx` › tutti gli 8
- `CraftingPanel.oldProjectName.dom.test.tsx` › i quattro casi (rossi perché la riga mostrava ancora il nome di prima)
- `glossarioVietati.test.ts` › «Striking = «Colpo Potente»…»

`WeaponOptionsModalName.test.tsx` non è stato rosso: è un controllo in negativo, aggiornato perché continui a valere col nome nuovo.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Non ho aperto il browser (escluso da brief e DELEGA.md). A 1440 e 375, in italiano. Nessuna voce LL attesa risolta: ho cercato «Colpitore», «Mitic», «rinforzo concessa» e «N/6» in `lingua-layout-noti.json`, `flussi-noti.json` e negli script di `scripts/qa` (fuori dalle fixture); le sole corrispondenze sono i «PF 6/6» del GM, che non c'entrano.

1. Opzioni arma → tendine «Runa potenza» e «Runa colpo potente»: «Runa Potenza +4», «Runa Colpo Potente (Mitico)»; la nota sull'arma senza dadi aggiuntivi (bomba o Ankylostar).
2. Opzioni armatura → «Runa Potenza Armatura +4», «Runa Resiliente (Mitico)».
3. Carta di un Colpo, stampa, inventario e attivazioni di un'arma con rune: il nome più lungo («+2 Colpo Potente (Superiore) …») è più lungo di prima di qualche carattere; controllare che a 375 vada a capo senza tagli.
4. Finestra del dettaglio del danno: «Runa Colpo Potente».
5. Pannello del Campione → Benedizioni → Scudo Benedetto: «Runa di Rinforzo concessa: <grado>» (e in inglese la parola del grado), con la nota «Durezza +1» dopo quando lo scudo ha già la runa giusta.
6. Pannello situazionale con Gloom Blade: «L'arma agisce come se avesse: Runa Potenza +2, Runa Colpo Potente».
7. Negozio o Sfoglia → le quattro rune mitiche e il loro dettaglio: titolo nuovo («Resiliente (Mitico)») sopra una descrizione che dice ancora «resiliente mitico».
8. Artigianato → Progetti: un progetto nuovo e, se disponibile, uno salvato col nome di prima; il ritiro lo chiude.

## Non verificato

- Schermate nel browser (elenco sopra), comprese le larghezze 1440 e 375.
- Suite completa, `test:isolated` e build: li fa il coordinatore prima dell'unione (`nomiDuplicati` l'ho lanciato; `data/i18n/index.test.ts` no).
- `qa:lingua-layout` e `qa:flussi`: non lanciati, per le regole del giro.
- `testoIt` e `testoItEn` **completi** non lanciati (l'audit verde è quello di `audit:effects`). I nomi del catalogo ora differiscono dalla prosa delle loro descrizioni: all'unione può uscire un rilievo nuovo.
- Se altre rinomine italiane del catalogo dei lotti precedenti lascino progetti di artigianato non riconosciuti.

## Decisioni richieste

1. **Prosa delle descrizioni mitiche** (sopra, «Non toccato»): lasciarla com'è o riscrivere i nomi in corsivo come «resiliente (mitico)» e così via? Opzione consigliata: lasciarla; è testo di descrizione, non un nome mostrato come etichetta. Per lo stesso motivo **non ho aggiunto una regola di glossario per C13**: scatterebbe su quella prosa. Se la si riscrive, la regola va aggiunta insieme.

## Advisor

Due consultazioni.
1. Prima di scrivere: niente sostituzione in blocco di «Colpitore»; asserzioni in negativo da aggiornare; seconda generazione di nomi vecchi da provare; cercare stato salvato con chiave il nome composto; istantanea con Edit invece che rigenerata; chiedere al coordinatore potenziamento, catalogo e `translations.ts`.
2. A lavoro committato: la ricerca di stato salvato per nome era precedente alla rinomina del catalogo (da lì il difetto dei progetti di artigianato); grep negli script QA e negli elenchi LL; schermate del catalogo, mappa, fixture e limiti nel report.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: una rinomina italiana nel catalogo rompe in silenzio chi ha salvato il nome (progetti di artigianato) → un test che, per ogni nome cambiato in `equipment.it.json` rispetto alla base, pretende che il nome di prima sia in `FORMER_ITALIAN_NAMES`; oppure salvare l'id nel progetto.
- Candidato hook: strumento Grep con `glob` a graffe annidate (`{a/**/*.{ts,tsx},…}`) → ripgrep rifiuta la ricerca; usare più chiamate o `grep -r` con `--include` (lezione vicina già in `shell-comandi.md`).
- Lezione nuova: docs/lezioni/shell-comandi.md — l'hook B1 rifiuta anche in Monitor un ciclo `while true … sleep`; passa la forma `until [ … ]; do sleep 45; done`.
- Candidato strumento: `check:delegato` non c'entra, ma il conteggio «PC libero» di DELEGA.md va copiato e protetto a mano ogni volta (fatto più volte in questo lotto) → uno script `npm run pc:libero` che stampa il conteggio o aspetta.
