# Oggetti con incantesimi, lotto 6: artefatti (più tre punti visti nella #707)

## Esito

Fatto. Branch `claude/fix-oggetti-artefatti` da `origin/lavoro/migliorie-6` (d31de5b83), PR in bozza verso `lavoro/migliorie-6`.

- Artefatti: 54 registrati, 7 esclusi con motivo; `pending/artifacts.json` ha `cast` e `effect` vuoti con max 0.
- Visti di passaggio della #707: tutti e tre corretti (fine turno della sessione GM, nota dell'oggetto al tocco, opzioni incantesimo su armi, armature e scudi).
- In più, trovati mentre facevo il lavoro e corretti: la finestra dei dadi perdeva la CD stampata dagli oggetti con un uso in comune; righe con la stessa chiave React; il Sigillo del Padre delle Forge dava solo la resistenza.

Controlli lanciati al via del coordinatore, dopo la revisione: `tsc -b`, `check:delegato` e `test:guardie` verdi (esito in «Comandi eseguiti»).

La base è avanzata mentre lavoravo (#710, investiti): l'ho unita nel branch e ho risolto due conflitti tenendo entrambe le parti, in `GearPanel.tsx` (opzioni su ogni oggetto, scelta della pietra del Trovastrada solo per gli oggetti generici) e in `data/itemSpells/define.ts` (campi nuovi dei due lotti). Sullo stato unito: 78 file di test, 3986 verdi (32 saltati).

## Revisione della #712 (3 basse, tutte corrette)

- **B1, Sigillo:** vale due posti di runa (`slots: 2` in `armorRunes.ts`, `getArmorPropertyRuneSlots`). La finestra Opzioni armatura conta i posti: con un posto solo libero non si sceglie, e l'intestazione dice «2/2».
- **B2, Corno della Ruggine:** `getUsableStaffDefinition` in `staves.ts`: un bastone con il tratto `invested` vale solo da investito (elenco dei Bastoni, cariche, preparazione, visibilità della scheda Incantesimi). La preparazione del giorno già fatta continua a contare: un solo bastone al giorno.
- **B3, Occhio di Abaddon:** scurovisione in `itemConstantSenses.ts` con `needs: 'worn'`; `recalculateSenses` la dà quando l'oggetto è tra gli Indossati.

Test visti rossi (5): `ArmorOptionsModalSeal.dom.test.tsx` (tre casi), `itemSpells.artifacts.test.ts` › Corno non investito, › Occhio indossato. Verdi dopo: 44 file, 521 test; lettori delle funzioni toccate 5 file, 91; cicli di import e fixture QA 2978 (32 saltati); `eslint` pulito.

## File e comportamento

### Artefatti
- `data/itemSpells/artifacts.ts`: 54 oggetti con rango, frequenza, usi condivisi, CD stampata e nota EN/IT; 7 esclusi; `notRows` (Geas del Demon's Knot, Teletrasporto Interplanare del Guiding Star Orb, Movimento Libero di Serithtial); elenchi `noRankInText` e `checkedByHand`.
- `data/itemSpells/define.ts`, `data/spellGrantingItems.ts`, `utils/itemGrantedSpellList.ts`, `utils/spellPanelStats.ts`: tre cose nuove: `casterHeighten` (Fiamma Primordiale), `minLevel` per incantesimo (La Malattia: Epidemia Spirituale dal 15°), `printedStats.ownDc` (carte della corte: CD di classe, o la più alta tra classe e incantesimi).
- `utils/staves.ts`: il Corno della Ruggine sta nei Bastoni anche senza il tratto (`STAVES_WITHOUT_THE_TRAIT`).
- `data/armorRunes.ts`: runa `forgefathersSeal` (livello 24, prezzo 0, resistenza al fuoco 40).
- `utils/armorAlterations.ts`: con il Sigillo sull'armatura indossata niente penalità alle prove e alla Velocità, +1 CA se l'armatura è leggera o media.

### Visti di passaggio e correzioni
- `SessionPanel.tsx` (+ `GMSessionManager.tsx`, `SharedInitiativeTable.tsx`): la storia di fine turno si svuota solo quando il GM azzera il combattimento (`initiativeClearedAt`), non quando il turno corrente resta vuoto; il pannello è montato per codice di sessione.
- `spells/InnateSpellsTab.tsx`, `SpellsPanel.tsx`: toccando la riga di un oggetto, la finestra dell'incantesimo scrive «Oggetto: nota». Il `title` resta.
- `GearPanel.tsx`: «Opzioni incantesimo» nel dettaglio di ogni oggetto registrato, non solo di quelli generici.
- `spells/buildSpellRollData.ts`: la riga passa `item:<id>:<uso>`; ora la CD si cerca con il solo `<id>`.
- `spells/InnateSpellsTab.tsx`: la chiave React della riga comprende il rango.
- `docs/MAPPA-APP.md`: paragrafo «Artefatti» e trappola «Fine del combattimento».

## Comandi eseguiti (con risultato)

Tutti `npx vitest run … --poolOptions.forks.maxForks=2`, uno alla volta.

- Artefatti + censimento: 30/30. Area oggetti/bastoni/rune: 63 file, 717 test, verdi.
- SessionPanel e iniziativa: 19 file, 155 verdi.
- Incantesimi, SpellsPanel, itemSpells, spellPanelStats: 45 file, 532 verdi.
- Stampa, evocazioni, fixture QA, rune, GearPanel, bastoni: 32 file; 1 rosso (conteggio delle rune da armatura, 77 → 78), corretto.
- Armature, CA, ricalcolo, fixture QA, lettori di `armorRunes`, cicli di import: 36 file, 3710 verdi (32 saltati); gli unici rossi erano le asserzioni del mio test nuovo del Sigillo, poi sistemate (3/3).
- Dopo le ultime modifiche alle note: 6 file, 74 verdi.
- `npx eslint` sui file toccati: pulito.

Al via del coordinatore, sulla punta finale (base non avanzata), uno alla volta:

- `npm run generate:pf2e-data`: ok.
- `npx tsc -b`: la prima volta 2 errori nel mio test del Corno (`showSpellsTab` senza il secondo argomento), corretti in `fddd26e56`; poi 0 errori.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6`: ESITO VERDE (eslint 0 problemi su 28 file, fixture QA verde, 45 file di test dei file cambiati), 181 s.
- test:guardie: esito verde senza `--skip-audit`, 475 s (94 file e 5338 test, 32 saltati; 13 file e 185 test; 3 file e 14 test).

## Checklist

1. Test rosso prima del fix: sì, con due eccezioni dichiarate sotto.
2. Stringhe in entrambe le lingue: sì, ogni nota ha EN e IT; la runa ha `nameIt` e `descriptionIt`.
3. Nomi inglesi nell'interfaccia italiana: sì; resta «Lotusgate», come nella descrizione italiana dell'oggetto. Distanze in metri.
4. Slug e `_id`: n.a., il registro è per `_id` Foundry (id del loader degli oggetti), come le altre categorie.
5. Livello: sì per `minLevel`, `casterHeighten` e `halfLevel`; il livello dell'artefatto non toglie le righe.
6. Pannello situazionale: n.a., nessuna riga nuova.
7. Dati calcolati non salvati: sì; il Sigillo si legge a ogni calcolo (secondo ricalcolo e rimozione provati).
8. Desktop e mobile: stessi componenti (il telefono riceve `GearPanel` e `SpellsPanel` da `DesktopCharacterLayout.tsx`); righe nel browser a 1440 e 375.
9. Doppia applicazione: sì; il Sigillo passa solo da `applyWornArmorAlterations`, che è idempotente.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: Sigillo, GM Core (txt, riga 18359): «You ignore the armor's check penalty and Speed penalty (if any); if the armor is light or medium, increase its item bonus to AC by 1». Corpo Sano di Blackaxe, Monster Core: «6th-rank sound body spell». Per gli altri vale la `description` del JSON, letta per tutti i 61.
12. Advisor: consultato prima dell'implementazione e prima della consegna.
13. Estensione ad altri oggetti: sì, ogni artefatto letto uno a uno; le frasi non ovvie sono in `checkedByHand`.
14. Test di tutta l'area: sì (è così che sono usciti il conteggio 77 → 78 e i 198 → 199 bastoni, 12 → 13 rune).
15. Tutte le strade dello stesso dato: sì per CD (riga, finestra dei dadi, stampa) e penalità (Difesa, Velocità, CD difensive, stampa: tutti da `getEffectiveArmorPenalties`).
16. Collisioni e doppioni: sì; chiave React corretta e provata (Rovo, L'Uomo di Montagna).

## Test visti rossi prima del fix

- `utils/itemSpells.artifacts.test.ts`: 18 rossi su 21.
- `SessionPanel.turnEnd.test.tsx` › il GM toglie il combattente di turno: rosso (1 su 12).
- `spells/itemSpellRows.dom.test.tsx` › la finestra scrive la nota: rosso; › Rovo e L'Uomo di Montagna, nessuna chiave doppia: rossi; › Serithtial CD 45: rosso (38).
- `GearPanelSpellOptions.dom.test.tsx` › arma e armatura che lanciano: rossi (2).
- `utils/forgefathersSeal.test.ts` › Corazza e Armatura Completa: rossi sulle penalità.
- Eccezioni: il test di Corpo Sano al rango 6, il caso «secondo ricalcolo e rimozione» del Sigillo e i casi «scudo» e «niente investitura né contatore» delle opzioni sono nati dopo o insieme alla correzione.

Test cambiati perché è cambiato il requisito: conteggio rune da arma impugnata (12 → 13), bastoni del catalogo (198 → 199), carte delle rune da armatura nella fixture `O3S3-guerriero-rune-armatura-scudo-L8` (77 → 78), e lo scenario di azzeramento di `SessionPanel.turnEnd` ora passa `initiativeClearedAt`.

## Misure CSS

Nessun CSS toccato (la nota riusa `.spell-detail-shape-note`).

## Da ricontrollare nel browser

Italiano salvo dove indicato; ogni riga a 1440 e 375.

1. Mago L20. Inventario: aggiungi «Serithtial», impugnala. Incantesimi › Innati: «Guarigione» e «Anello della Verità» di rango 9, CD 45, un uso all'ora in comune. Lancia Guarigione: la finestra dei dadi dice CD 45 e si spengono entrambe le righe.
2. Mago L20 nuovo, con «Serithtial» NON impugnata (deve stare nell'Inventario, non in Armi): apri il suo dettaglio: sotto la descrizione c'è «Opzioni incantesimo» con la nota «La spada spende le azioni e ne lancia uno dei due.», senza avviso di investitura. Ripeti con «Veste Scintillante di Sorshen» (armatura) e con una Spada Lunga (nessun blocco).
3. Aggiungi «Calice di Ozem». Innati: tocca la riga «Globo Dissolvente»: la finestra scrive «Calice di Ozem: 2 azioni; modificatore di controbilanciamento +19.». Apri un incantesimo non di un oggetto: nessuna nota.
4. Guerriero L10 senza incantesimi: aggiungi «La Batosta» e investila. Innati: «Poltergeist Pernicioso» di rango 6 (dal 14° livello sale a metà del livello), CD uguale alla CD di classe del PG.
5. PG di stirpe umana senza altri bonus alla Velocità, L20, Forza +0, «Corazza» equipaggiata con potenza +2: Velocità 6 m; segna la CA. Opzioni armatura: aggiungi la runa di proprietà «Sigillo del Padre delle Forge», salva. Atteso: CA di prima +1, Velocità 7,5 m, nessuna riga di penalità, resistenza al fuoco 40, Innati «Terremoto» (CD 40, una volta all'ora) e «Rifare» (una al giorno). Togli la runa: tornano i valori di prima.
6. Aggiungi «Corno della Ruggine» e investilo: Innati «Purificare Afflizione» di rango 2; i suoi incantesimi a cariche sono in «Bastoni».
7. Aggiungi «Rovo» e impugnalo: quattro righe «Resilienza della Quercia» (2, 4, 6, 8) con 3 usi in comune, più «Respiro di Vita»; console senza avvisi di chiavi doppie.
8. Sessione GM (due combattenti PNG più un PG): al PG dai Spaventato 1, passa al suo turno e premi «Avanti» (Spaventato scende). Togli dall'iniziativa il combattente ora di turno, imposta il turno a mano, premi «Turno precedente»: Spaventato 1 torna.

Dopo la revisione:

9. Opzioni armatura di una «Corazza» con potenza +1: «Sigillo del Padre delle Forge» non è selezionabile. Con potenza +2 scegli il Sigillo: intestazione «(2/2)», nessun'altra runa di proprietà si può aggiungere.
10. «Corno della Ruggine» non investito: nessun Bastone elencato per lui. Investito: compare in «Bastoni» con quattro incantesimi.
11. PG umano, «Occhio di Abaddon» spostato in «Indossati»: nei sensi c'è la scurovisione con «Occhio di Abaddon» come fonte; rimesso tra i «Pronti» sparisce.

## Non verificato

- Nessuna prova nel browser (come da brief).
- «Opzioni incantesimo» sta nel dettaglio dell'Inventario, come chiesto. Un'arma impugnata sta in Armi e non nell'Inventario: i dettagli di Armi e Difesa non hanno il blocco (la nota si legge comunque toccando la riga in Innati).
- Suite completa, `test:isolated`, audit completo degli effetti e build.
- La finestra Opzioni armatura non anticipa nell'anteprima della CA l'effetto del Sigillo aggiunto o tolto: si vede dopo il salvataggio.
- Non modellato del Sigillo: il recupero di 10 PF dello scudo (segnato a mano, la descrizione lo dice).
- Le descrizioni EN e IT della runa nel selettore sono un riassunto scritto da me.

## Decisioni

- Tutti gli artefatti registrati: li dà il GM, il livello non li toglie.
- Esclusi 7: Affinity Stones (effetto sempre attivo), Cube of Nex e Lesser Cube of Nex (muri propri), Lung Bloodstone of Arazni (solo alla distruzione), Shadowpiercer (falso positivo), Venom of Memories (rituale e incubo), Whisperer of Souls (prova di Occultismo).
- «Una volta al mese» e «all'anno» registrati come `week`, con la frequenza vera nella nota.
- Fiamma Primordiale: potenziata a metà livello solo se il PG ha slot più alti.
- Scaglia Ombrata: riga fino a metà del livello del PG (il rango vero dipende dalla creatura uccisa, detto nella nota).
- Rovo: quattro righe, una per stadio di risveglio, con 3 usi in comune (la scheda non conosce i Punti Affilatura).
- Ventaglio della Fenice, Resuscitare Morti: un uso (consuma il ventaglio). Collana della Fenice: a volontà.
- Sigillo del Padre delle Forge: runa di armatura, prezzo 0, senza riga di pietra runica sfusa; penalità e +1 CA automatici.
- Corno della Ruggine nei Bastoni; carte della corte con CD di classe o la più alta, secondo il testo; Corpo Sano di Blackaxe al rango 6.
- Nota al tocco: nella finestra dell'incantesimo, come le altre note della scheda.
- Nomi italiani nelle note, tutti già presenti nell'app o nelle descrizioni: Punti Affilatura (Sharpness Points), castone del Ricordo (Remembrance bail), Mazzo dei Racconti di Harrow (Deck of Harrowed Tales), santuario del giardino (garden sanctuary), Punto Mitico (Mythic Point), Lotusgate (invariato). Nessun nome nuovo da approvare.

## Altri lettori controllati

- CD dell'oggetto: riga Innati, `buildSpellRollData` (corretto), stampa (`printSpells.ts`, passava già l'id). Nessun altro legge la chiave `item:<id>:<uso>`: gli altri la usano intera.
- Penalità dell'armatura: `DefensePanel`, `DesktopCharacterLayout`, `defenseDCs`, `printSheet`, `recalcMovementSenses`: tutti da `getEffectiveArmorPenalties`.
- CA: `pf2e-math` e `armorClassBreakdown` leggono `getWornArmorAcDelta`.

## Visto di passaggio (non toccato)

- `data/armorRunes.ts`: `isValidArmorPropertyRune` e `getAvailableArmorPropertyRunes` non hanno lettori fuori dal file, e la regola «livello ≤ potenza + 4» sembra sbagliata.
- `gear/SpellGrantingConfig.tsx`: il blocco su `shouldResetDailyUses` sembra codice morto.
- `utils/armorPenalties.ts`: un'armatura senza penalità dà `-0` (a schermo è 0).

## Sovrapposizioni

- T (consumabili e talismani) può toccare `define.ts`, `spellGrantingItems.ts`, `itemGrantedSpellList.ts`, `spellPanelStats.ts`, `InnateSpellsTab.tsx`, la riga 389 di `MAPPA-APP.md` e i conteggi di rune e bastoni.
- S (#710, investiti) può toccare gli stessi file degli oggetti.
- Fuori dall'elenco del brief: `staves.ts`, `armorRunes.ts`, `armorAlterations.ts`, `buildSpellRollData.ts`, la fixture `qaFixturesO3S3.ts`.

## Advisor

Consultato prima dell'implementazione e prima della consegna.

## Candidato hook

Nessuna lezione nuova. Errore ripetuto su una lezione già scritta (test di Velocità senza `ancestryId`, `qa-browser-2.md` e `qa-browser-5.md`) e un commit partito con un test rosso perché `vitest` e `git commit` stavano nello stesso comando. Candidato hook: `vitest … | …; git commit` → bloccare il commit nella stessa riga di un vitest senza `&&` e senza `set -o pipefail`.
