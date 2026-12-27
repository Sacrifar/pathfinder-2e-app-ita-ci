# fix-oggetti-incantesimi: incantesimi mancanti degli oggetti, cuori incantati, censimento (lotto 1)

## Esito

Lotto 1 fatto. Branch `claude/fix-oggetti-incantesimi`, con `lavoro/migliorie-6` (`dd1b91cfc`, fino alla #701) dentro.

- Gli altri incantesimi degli oggetti della #697 sono registrati, ali comprese.
- Tutti i 122 cuori incantati danno i loro incantesimi, solo se **applicati** a un'armatura indossata o a un'arma impugnata.
- Sei oggetti già registrati avevano attivazioni mancanti: aggiunte.
- Guardia di censimento. **Non** ho gestito tutti gli oggetti: ne restano **407** che lanciano e **176** che danno l'effetto di un incantesimo senza lanciarlo (elenchi chiusi per categoria `src/data/itemSpells/pending/*.json`, che possono solo calare). Sono i lotti successivi.

## File e comportamento

- `src/data/spellhearts.ts` (nuovo): i cuori incantati si leggono dalla description (incantesimi, ranghi, a volontà o una volta al giorno, «X oppure Y» con un uso in comune, attacco e CD stampati, creatura del Sigillo del Domatore).
- `src/utils/spellheartAffix.ts`, `src/components/desktop/gear/SpellheartAffixSelect.tsx` (nuovi), `types/character.ts`: stato `EquippedItem.affixedTo` e menu «Applicato a» nelle opzioni dell'oggetto. Un cuore per oggetto.
- `src/utils/itemGrantedSpellList.ts`: righe solo se applicato; frequenza e uso per incantesimo; il limite di forma vale solo sull'incantesimo di forma.
- `src/data/spellGrantingItemsForms.ts`: Sacco di Gatti, frammenti, bulbi, Lacrima Curiosa, Aperture Alari (aggiunta la base, solo ali), Lama Dorata di Mzali (Cecità).
- `src/data/spellGrantingItemsFixed.ts`, `recalcSpells.ts`: Anello del Messaggero (e Superiore), Pendente dell'Occulto (Superiore), Pietra dell'Eone (Ellissoide Lavanda Pallido), Amuleto del Passaggio. Il nuovo campo `listOnlySpells` tiene queste attivazioni fuori da `knownSpells`.
- `src/utils/spellPanelStats.ts`: numeri stampati senza CD o senza attacco; sul trucchetto di un cuore valgono i tuoi se più alti.
- `src/data/effect-library.json`, `effectSuggestions.ts`: effetto delle ali del Mantello del Pipistrello; gli incantesimi degli oggetti contano per gli effetti suggeriti.
- `src/data/pf2e-loader.ts`: `usage` sull'equipaggiamento.
- `src/data/itemSpells/` (nuovo): un file di registrazione per categoria (`items`, `excluded` col motivo, `otherCasts`), il costruttore `define.ts` (con `define.test.ts`) e gli elenchi `pending/<categoria>.json`. Per ora i file contengono solo esclusioni: le registrazioni del lotto 1 restano in `spellhearts.ts`, `spellGrantingItemsFixed.ts` e `spellGrantingItemsForms.ts`.
- Guardia `src/data/itemSpells.census.test.ts` (in `scripts/test-guardie.mjs`), scheda QA `OF3`, `OF2` aggiornata, riga in `docs/MAPPA-APP.md`.
- `spellGrantingItemsForms.census.test.ts`: il controllo di rango e frequenza della #697 ora guarda tutti gli incantesimi di ogni oggetto delle forme (11 senza rango scritto, in `NO_RANK_IN_TEXT`).

## Il censimento

Conta un oggetto (bastoni, bacchette e pergamene a parte) la cui description ha una frase con «cast» e il collegamento a un incantesimo: 645 almeno ai dati 8.6.1.

Ogni oggetto ha **una categoria**, la prima che gli si applica: catalizzatore, talismano, artefatto, consumabile, investito, arma, armatura o scudo, altro.

| Stato | Quanti |
|---|---|
| esclusi per sempre: catalizzatori | 62 |
| negli elenchi da fare (`cast`) | 407 |
| negli elenchi da fare (`effect`) | 176 |
| registrati | il resto |

L'elenco `effect` conta gli oggetti senza «cast» che danno l'effetto di un incantesimo («replicating the effects of», «you gain the benefits of», «affected by», «detonates as»…): 180 in tutto, 4 già registrati. Molti sono pozioni e talismani; vanno registrati o esclusi col motivo nei lotti. Il formato di `pending/<categoria>.json` è ora `{ "cast": {max, items}, "effect": {max, items} }`: con `git diff -w` si vedono solo l'involucro e gli elenchi nuovi.

**Catalizzatori esclusi** (elencati per nome in `itemSpells/catalysts.ts`): non lanciano niente da soli, si spendono mentre si lancia l'incantesimo da un'altra fonte e lo modificano. Un catalizzatore nuovo nei dati diventa rosso finché qualcuno non lo scrive lì.

**Artefatti: nessuno escluso.** I 57 sono tutti nell'elenco da fare; chi ne escludesse perché fuori portata dei PG deve scriverlo per nome in `itemSpells/artifacts.ts`.

La guardia può solo calare: ogni elenco ha il suo `max`, la lunghezza deve essere uguale, e `ITEM_SPELLS_PENDING_WRITE=1` abbassa il `max` ma non lo alza. Il numero sta nel file della categoria, così un lotto non tocca la guardia. Negli elenchi ci sono anche falsi positivi (testi che dicono «quando lanci X»): i lotti successivi li spostano fra gli esclusi, col motivo.

La guardia controlla anche che un oggetto registrato abbia tutti gli incantesimi delle sue frasi «You cast X» / «it casts X» e delle formule dell'effetto, e che esclusioni e registrazioni stiano nel file della categoria giusta. Eccezioni: Pistola della Meraviglia (tabella d%) e le coppie «Oggetto → Incantesimo» di `notRows`, col motivo (Mazzolino Lucefiore → Parlare con i Vegetali, Specchio dell'Enigma → Groviglio di Coltelli, Lama Dorata di Mzali → Luce, Calma, Paralisi: benefici passivi o esiti, non incantesimi che si lanciano).

## Proposta dei lotti successivi

Ogni lotto tocca solo i file della sua categoria: `src/data/itemSpells/<categoria>.ts` e `src/data/itemSpells/pending/<categoria>.json`, più i suoi test e il suo report. Possono andare in parallelo.

| Lotto | Categorie | `cast` + `effect` | File | Note |
|---|---|---|---|---|
| 2 | investiti | 172 + 76 = 248 (i 172: 55 liv. 1-7, 64 liv. 8-12, 25 liv. 13-16, 28 liv. 17+) | `invested.ts`, `pending/invested.json` | il più grosso: due o tre giri della stessa sessione |
| 3 | altri (impugnati, indossati o portati) | 81 + 44 = 125 | `held.ts`, `pending/held.json` | |
| 4 | armi, armature e scudi | 66 + 10 = 76 | `weapons.ts`, `defenses.ts` e i due `pending` | decidere se l'arma o lo scudo va impugnato e l'armatura indossata (come per i cuori) |
| 5 | consumabili e talismani | 31 + 42 = 73 | `consumables.ts`, `talismans.ts` e i due `pending` | i talismani chiedono codice: stato «applicato» (`utils/spellheartAffix.ts`, `gear/SpellheartAffixSelect.tsx`, chiavi i18n) |
| 6 | artefatti | 57 + 4 = 61 (dei 57, 19 di livello 21+) | `artifacts.ts`, `pending/artifacts.json` | consiglio di registrarli tutti: li dà il GM, il livello non li toglie dalla scheda |

Come si lavora: per ogni oggetto di tutti e due gli elenchi, una voce in `items` (`CastItemDef`: `_id`, nome, incantesimi con rango e frequenza, `invested`, nota IT ed EN) oppure in `excluded` col motivo; un incantesimo nominato dal testo che non è una riga da lanciare va in `notRows` («Oggetto → Incantesimo», col motivo). Poi `ITEM_SPELLS_PENDING_WRITE=1 npx vitest run src/data/itemSpells.census.test.ts`.

## Rango e frequenza nei file per categoria

La guardia confronta ogni voce di `items` con la description (`itemSpells/activationText.ts`, lo stesso lettore della guardia delle forme):

- rango: quello scritto nel testo (anche «da metà livello, minimo N»); se non c'è, il minimo dell'incantesimo, e «Oggetto → Incantesimo» va in `noRankInText`; i trucchetti vogliono 0;
- frequenza e usi: al giorno, alla settimana, ogni ora, ogni 10 minuti, anche più di uno («due al giorno»); i consumabili non si controllano;
- quello che il testo non permette di leggere (periodi che la scheda non ha, formule insolite) va in `checkedByHand`, col motivo;
- le due liste stanno nel file della categoria e sono chiuse nei due sensi.

## Sei frequenze corrette (registrazioni già presenti)

Trovate confrontando il lettore con gli 83 incantesimi registrati a mano; ora la guardia confronta anche quelli (rango, frequenza, usi), quindi non possono tornare sbagliate.

| Oggetto → incantesimo | Prima | Ora | Verificato su |
|---|---|---|---|
| Troubadour's Cap → Hypnotize | una al giorno | una volta all'ora | description e Treasure Vault (Remastered) |
| Primeval Mistletoe → Runic Weapon, Runic Body | una al giorno ciascuno | **un solo uso** per i due, ogni 10 minuti | description e GM Core |
| Primeval Mistletoe (Greater) → Runic Weapon, Runic Body | come sopra | come sopra | description e GM Core |
| Passage Charm → Darkness | una al giorno | due al giorno | solo description: l'avventura (Pathfinder #202) non è tra i manuali |

Con la stessa regola è cambiata anche Trasmissione dell'Anello del Messaggero (Superiore), una volta all'ora: prima era senza limite.

**Come la scheda rappresenta le frequenze sotto il giorno** (come i plasmaggi): un uso, che «Lancia» segna speso; «Disponibile di nuovo» lo restituisce quando al tavolo l'ora o i 10 minuti sono passati, e il riposo lo restituisce comunque. La frequenza è scritta accanto al nome. Nessun testo nuovo (chiavi già presenti).

## Fuori lista della revisione (F1, F2)

**F1.** Registrate le attivazioni che mancavano, trovate dalla guardia estesa. Nessuna entra fra gli incantesimi conosciuti.

| Oggetto | Incantesimo | Frequenza | Verificato su |
|---|---|---|---|
| Vischio Primevo (Superiore), «Cultivate» | Campo di Vita, rango 6 | una al giorno | description e GM Core |
| Mantello Elfico | Invisibilità (rango 4 il Superiore) | una al giorno, **due se sono investiti anche gli Stivali Elfici** | solo description: nei manuali txt non c'è |
| Mantello delle Illusioni | Invisibilità (rango 4 il Superiore) | una al giorno | description e GM Core |

La condizione degli Stivali è calcolata dalla scheda (`usesWith`), e la guardia la legge dal testo. I Mantelli non erano nominati nella revisione.

**F2.** La stampa scrive il periodo accanto alle caselle quando gli usi non sono al giorno: «1/ora», «1/10 min», «1/settimana», «2/settimana» (in inglese «1/hour», «1/week»). Vale per gli oggetti ufficiali e per quelli personalizzati; le giornaliere restano caselle senza testo. Nessun CSS e nessun testo nuovo (`getFrequencyText`, già esistente).

## Comandi eseguiti (con risultato)

- Test nuovi: `itemSpells.spellhearts`, `itemSpells.census`, `SpellheartAffixSelect.dom`: verdi.
- Area (oggetti con incantesimo, forme da oggetto, linguetta Forma): 9 file, 93 verdi.
- `src/i18n/`, `importCycles`, `startupClosure`, stati salvati (`maxState`), istantanea del danno: 32 file, 256 verdi e 1 rosso atteso (istantanea senza OF3); rigenerata con `-u`: solo 58 righe aggiunte.
- `qaFixtures` e i test che leggono le schede OF: 2741 verdi, 30 saltati.
- Tutti i test che leggono i moduli toccati: 150 file, 2543 verdi, 1 rosso. Il rosso (`SpellsPanel.spellshapeEffects.dom`) sceglieva il primo oggetto con un incantesimo con danno e lo lanciava due volte: ora il primo è la Lacrima Curiosa, che ha un solo uso al giorno; il test chiede una riga a volontà e passa.
- `gameDataModuleScan` (config isolata): verde.
- `npx tsc -b`: pulito. `eslint` sui file toccati: 0 errori, 3 avvisi `any` già presenti in `pf2e-loader.ts`.
- Dopo l'unione col branch della #697 e la divisione per categoria: area degli incantesimi dagli oggetti, 26 file, 332 verdi; `startupClosure` e `importCycles`, 16 verdi; `eslint` sui file toccati senza segnalazioni.
- `define.test` (anche da investito) e censimento col tetto fisso di 407; `qaFixtures` e `src/i18n/`: verdi.
- `strikeDamageCaratterizzazione`: era **rosso già sulla base** (`ee0b55146`, quindi anche sulla #697 unita): le schede FT1-FT6 della #695 non avevano l'istantanea. Rigenerata qui con `-u`: 306 righe aggiunte, nessuna tolta. Il test non è fra le guardie.
- Guardia di rango e frequenza: `activationText.test` (10), censimento, `define.test`, censimento delle forme col lettore comune: 23 verdi; `eslint` senza segnalazioni. Vista rossa con una voce sbagliata messa per un momento in `invested.ts`.
- Frequenze: area degli oggetti, 32 file, 390 verdi dopo aver aggiornato l'attesa del mio test sull'Anello del Messaggero (fissava la scelta di prima); `qaFixtures` e istantanea del danno: verdi; `eslint` senza segnalazioni.
- Test che nominano gli oggetti corretti e test della stampa: 12 file, 138 verdi. Cuori incantati scorsi per usi sotto il giorno o multipli: nessuno riguarda un incantesimo (solo un Passo «una volta a round» delle Fiale Energizzanti).
- F1 e F2: stampa, oggetti, guardia, schede QA e area, 50 file, 3356 verdi, 30 saltati e 1 rosso atteso (scheda O3S3 senza la riga di Campo di Vita, aggiornata); poi `qaFixtures`, istantanea del danno e stampa, 7 file, 2869 verdi, 30 saltati; `eslint` sui file toccati: pulito.
- **Controlli finali sull'unione con la base** (`dd1b91cfc`: #696, #698, #699, #701; commit `f6d573512`):
  - unico conflitto l'istantanea del danno: presa quella della base (che ha FT1-FT8) e rigenerata con `-u`: 58 righe aggiunte (OF3), nessuna tolta;
  - `tsc -b`: pulito;
  - `check:delegato --base origin/lavoro/migliorie-6`: verde (65 file, `eslint` 0 problemi su 49, `qaFixtures` e 26 file di test verdi);
  - `test:guardie` con l'audit: verde in 539 s (principale 93 file, 5178 verdi e 30 saltati; audit 12 file, 160; isolati 3 file, 14).
- Suite completa, `test:isolated` intero, `audit:effects` intero, build: **non lanciati**.
- I `pending/*.json` sono stati messi nel formato nuovo con uno script `node` (contro la regola «solo Edit/Write»), poi riscritti dalla guardia stessa.

## Checklist

1. Test rosso prima del fix: sì, vedi sotto.
2. Stringhe in entrambe le lingue: sì (9 chiavi `spellheart.*`, `noteIt` per ogni oggetto); il test DOM legge il menu in italiano.
3. Nomi inglesi nell'interfaccia italiana: nessuno nelle stringhe nuove. Le note dei cuori letti dalla description sono generate in italiano e in inglese.
4. Slug e `_id`: registro per `_id` dell'oggetto, come nella #697.
5. Livello: n.a. (ranghi fissi dell'oggetto; i trucchetti restano a rango 0 e salgono col livello).
6. Pannello situazionale: non toccato.
7. Dati calcolati non salvati: si salvano solo `affixedTo` e gli usi.
8. Desktop e mobile: `GearPanel` e `SpellsPanel` sono montati da entrambi i layout; ricette a 1440 e 375.
9. Doppia applicazione: le attivazioni nuove e i cuori non entrano in `knownSpells`.
10. Il report dice quello che fa il codice: sì; i limiti sono sotto.
11. Regole: tratto spellheart (Impossible Magic) e talismani (GM Core): si applica come un talismano, uno per oggetto, vale indossando o impugnando l'ospite; «Cast a Spell» richiede un privilegio da incantatore.
12. Advisor: consultato sul disegno e prima della consegna.
13. Estensione a molti oggetti: i cuori hanno un test che conta le attivazioni di ognuno dei 122 (unica differenza attesa: Campana del Giullare (Maggiore), che ripete un incantesimo); gli altri oggetti hanno un test nominato.
14. Test dell'area: sì.
15. Strade dello stesso dato: Innati, stampa, evocazioni, finestra dei dadi, opzioni dell'oggetto, linguetta Forma, effetti suggeriti.
16. Collisioni: due incantesimi uguali sullo stesso oggetto danno una riga sola (resta il rango più alto).

## Test visti rossi prima del fix

Con i sorgenti riportati a `23e97c253` e i test nuovi: 26 rossi su 33 (3 su 3 del menu, 2 del censimento, 21 di `itemSpells.spellhearts`). Poi ripristinati.

Frequenze: `itemSpells.frequencies.test.ts` scritto prima della correzione, 5 rossi su 5.

F1: la guardia estesa, prima delle registrazioni, era rossa con 13 coppie fra cui «Primeval Mistletoe (Greater) → Field of Life». F2: `printSpellPage.itemFrequency.test.ts` prima della correzione, 4 rossi su 4.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

A 1440 e 375, in italiano e in inglese. Fixture da `scripts/qa/fixtures`.

1. **OF3-mago-cuori-incantati-L12**, Incantesimi › Innati: Bobina a Scossa (Maggiore) con Arco Elettrico, Fulmine, Attirare il Fulmine; Goccia Perfetta (Superiore) con tre righe; Apertura Alare (Superiore) con Forma di Drago e Ali di Drago; Mantello del Pipistrello con Forma di Parassita. Nessuna riga del Sigillo del Domatore.
2. OF3, Equipaggiamento › Sigillo del Domatore: menu «Applicato a» con «Niente», la spada e l'armatura, entrambe segnate «ha già un cuore incantato». Sotto: «Un cuore incantato funziona solo applicato a un'armatura o a un'arma.» A 375 il menu sta nella scheda.
3. OF3: applica il Sigillo alla spada. La Bobina a Scossa si stacca e le sue righe spariscono; compaiono quelle del Sigillo, con «Evoca: …» nella nota dell'evocazione.
4. OF3: smetti di impugnare la spada. Le righe del Sigillo spariscono e lo stato dice «Applicato, ma si attiva solo indossando…».
5. OF3, Innati: usa «Lancia» su un incantesimo giornaliero della Bobina (1/1 → 0/1), il trucchetto resta a volontà; col riposo torna.
6. OF3, Goccia Perfetta: lanciare Sfera Acquosa o Piedi in Pinne consuma l'uso di entrambi; Zampillo resta a volontà.
7. In inglese: «Affixed to», «Nothing».
8. **O3S3-mago-garuda-oggetti-L5**, Equipaggiamento: investi il Berretto del Trovatore. In Incantesimi › Innati, Ipnotizzare ha accanto al nome «Una volta all’ora» e usi 1/1; Spruzzo Prismatico no.
9. Ipnotizzare › «Lancia»: 0/1 e compare «Disponibile di nuovo»; premuto, torna 1/1. A 375 il pulsante sta nella riga senza sovrapporsi a «Lancia».
10. Vischio Primevo (Superiore): Arma Runica e Corpo Runico con «Una volta ogni 10 minuti»; lanciandone uno vanno a 0/1 tutti e due; Unione con le Piante resta 1/1. In inglese: «Once per 10 minutes», «Once per hour», «Available again».
11. O3S3, Innati: il Vischio ha anche Campo di Vita di rango 6, 1/1.
12. Dal catalogo aggiungi e investi il Mantello Elfico: Invisibilità 1/1. Aggiungi e investi gli Stivali Elfici: 2/2. Disinvesti gli Stivali: 1/1.
13. O3S3 col Berretto investito, **stampa**, pagina degli incantesimi (IT ed EN): Ipnotizzare ha la casella con «1/ora», Arma Runica e Corpo Runico «1/10 min», Spruzzo Prismatico e Campo di Vita solo la casella. La riga resta su una linea sola e il nome non è troncato.

Le voci di menu e gli stati sono letti da `SpellheartAffixSelect.dom.test.tsx`; l'elenco della ricetta 1 dal controllo della scheda OF3.

## Non verificato

- Nessuna prova nel browser.
- Benefici passivi «Armor / Weapon» dei cuori: non applicati.
- Il limite «un cuore **o un talismano** per oggetto»: i talismani non hanno uno stato nell'app.
- La creatura fissa di un'evocazione (leopardo del Sacco, animali del Sigillo) è solo nella nota: l'elenco delle evocazioni non la blocca.
- Fuori portata, stessa mancanza nella stampa per gli incantesimi innati **di talenti e ascendenze** (non di oggetti): quelli settimanali escono come una casella giornaliera, quelli orari come «24/24». Assegnato dal coordinatore alla sessione che lavora sugli innati.
- Le ali del Mantello del Pipistrello: attivare l'effetto non spende l'uso giornaliero.
- Armature di metallo = gruppi maglia, piastre, composita; il materiale prezioso non conta.
- Un salvataggio con un cuore in inventario ora non dà niente finché non lo si applica (in produzione i cuori davano incantesimi solo con la #697, non ancora rilasciata).

## Sovrapposizioni

- L'unione con `lavoro/migliorie-6` (#695) è fatta, passando dal branch della #697. Un solo conflitto: il conteggio in `effectSuggestions.test.ts` (170 oggetti).
- `src/utils/__snapshots__/strikeDamage.json`, `__fixtures__`: conflitti possibili con ogni ramo che aggiunge schede QA.

## Decisioni (opzione consigliata, da confermare)

1. Testi nuovi: «Applicato a», «Niente», «non indossata né impugnata», «ha già un cuore incantato», «Solo un'armatura di metallo, oppure un'arma.», «Solo un'armatura non di metallo, oppure un'arma.», le tre righe di stato, le note degli oggetti.
2. Armi ospiti: quelle impugnate e non riposte. Fasce da combattimento e scudi non ospitano.
3. Attacco e CD propri se più alti solo sui trucchetti.
4. Campana del Giullare (Maggiore): un solo incantesimo al rango più alto.
5. Lavoro diviso in lotti: 407 oggetti restano da fare.
6. «Ogni ora» e «ogni 10 minuti»: un uso con «Disponibile di nuovo», non senza limite e non giornaliero. Vale anche per Trasmissione dell'Anello del Messaggero (Superiore).
7. Vischio Primevo: Arma Runica e Corpo Runico condividono l'uso, perché il testo le dà come una sola attivazione.
8. Gli oggetti che danno solo l'effetto di un incantesimo (176) restano in un elenco a parte, da decidere nei lotti: registrarli tutti qui sarebbe stato un lotto intero.
9. Nella stampa la scritta compatta («1/ora») e non quella lunga, che non sta nella riga.
10. Gli Stivali Elfici contano solo se **investiti**, anche se il testo dice «wearing»: senza investitura la loro magia non c'è.

## Lezione nuova / Candidato hook / Candidato strumento

Candidato hook: `node -e` / `python` che riscrive file del repo (W4 avvisa soltanto, e l'errore si è ripetuto qui) → bloccarlo; rimedio: Edit, oppure un generatore in `scripts/` citato nel report (indicazione del coordinatore). La lezione c'è già in `docs/LEZIONI-AGENTI.md`.
