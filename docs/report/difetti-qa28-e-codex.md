# Ricontrollo QA 28, gruppo E

## Esito

Correzioni B1271–B1284 sul ramo `claude/codex-qa28-e`, base `b10e98d32`. Nessun commit, push o PR. Verifica locale con Chromium completo, porta 5196, in italiano e inglese. Nessun accesso all’app pubblicata, al login o a Firestore.

## File e comportamento

- **B1271–B1272**. In `custom-pack-modal.css` i pulsanti conservano la larghezza del testo e il motivo va a capo, anche se manca uno spazio. Gli otto file con la barra comune sono CustomPackModal, CustomGearModal, CustomBuffModal, CustomPetEditor, CustomMaterialEditor, CustomAncestryEditor, CustomClassEditor e CustomSpellEditor. In `CustomGearModal.tsx` e `CustomBuffModal.tsx` la modalità di modifica segnala che manca il piè di pagina. Rimossa la regola superata di `custom-pet-editor.css`.
- **B1273–B1274**. In `EsotericPolymathModal.tsx` e `esoteric-polymath.css` l’anteprima della preparazione giornaliera ha una classe propria. Le descrizioni integrali restano espandibili sul telefono. In `desktop.css` la testata mantiene le spaziature compatte fino a 1600 px, sensi e lingue si allargano gradualmente e resta spazio per il nome.
- **B1275**. `characterActions.ts` distingue le azioni intrinseche della classe, quelle dei privilegi e le azioni dei talenti concessi dalla classe fra le voci già efficaci. `ActionsPanel.tsx` usa lo stesso insieme per conteggio e selezione. Offesa comprende la categoria Foundry `offensive` e il tratto `attack`, Movimento il tratto `move`. Il Guerriero di 8° ha 58 azioni sia prima sia dopo. Base 28, Abilità 28 e Interazione 42 restano invariati. Offesa passa da 0 a 8, Movimento da 0 a 18 e Classe da 0 a 2 (Colpo Reattivo e Parare con lo Scudo). Le categorie possono sovrapporsi. Verificati anche i costi e la ricerca insieme a Classe.
- **B1276–B1277**. In Difesa e nel selettore la stessa copia con 10 PF su 20 e SR 10 è rotta. La distruzione a zero è distinta. `it.ts` uniforma `ui.broken` a «Rotto». In `EquipmentBrowser.tsx` da Difesa e in `WeaponsPanel.tsx` compare «Usa la tua copia» o «Use owned copy» per il riuso. La forma italiana vale per arma, armatura e scudo. Restano Compra, l’aggiunta gratuita se manca la copia e l’aggiunta dal catalogo dell’inventario. Gestori di acquisto e vincoli sulle copie inattive invariati.
- **B1278**. In `featSlotUsage.ts` il risolutore del catalogo individua il talento del background personalizzato non riconosciuto. La voce rimane con le sue risposte. `levelSections.ts` propaga la nota al piano. Piano e stampa mostrano «Robustezzza» con il motivo. Dopo due ricalcoli e la correzione in «Robustezza» il test ritrova la scelta vecchia e una sola voce valida, con +5 PF al 5° livello.
- **B1279–B1284**. In `WeaponOptionsModal.tsx` e `desktop.css` il tipo di danno può scendere di riga. In `components.css` un solo blocco governa i Tiri recenti, compresi i colori di totale normale e fallimento critico. In `spells/SpellBrowserModal.tsx` il titolo mobile dei riti usa la stessa chiave del desktop. In `mobile-character-sheet.css` il pannello Creazione ha spazio interno. In `CombatantStatsEditor.tsx` il testo senza PF ha già il prefisso. `gm-session.css` conserva la forma stretta «PF —» e `gm-mobile.css` manda a capo le condizioni prima che schiaccino i PF. In `monk-modal.css` le carte delle posizioni usano i colori scuri del tema anche quando sono attive o indisponibili.

Altri lettori controllati: schede telefono e desktop, stampa delle azioni (`printActions`), privilegi e concessioni della seconda classe, `DefensePanel`, `defenseEquip`, `armorPenalties`, `wieldActiveWeaponCopy`, selezione delle copie e inventario, `FeatsPanel`, `printLevels` e `printLayoutPages`, browser normale e dei riti, pannello iniziativa esteso e stretto. Nuove chiavi in `en.ts` e `it.ts`. Aggiornati BUG-REGISTRO, MAPPA-APP e CSS-MAPPA.

## Misure CSS

Letto `docs/CSS-MAPPA.md`, inclusa la lista finale. Misure dei riquadri in pixel arrotondati con `getBoundingClientRect()`. Le coppie sono prima → dopo, in IT salvo indicazione diversa. Desktop 1440 × 900 e telefono 375 × 812. La regola comune appartiene al foglio del componente a entrambe le larghezze. Gli adattamenti specifici del telefono sono nei due fogli mobile e nel blocco stretto della barra del pacchetto.

| Caso | 1440 | 375 |
| --- | --- | --- |
| B1271 conflitto | Barra 858×58, Annulla e Salva 65×41 e 51×41 → 75×31 e 58×31 | Barra 375×99 → 375×130, motivo 239×82 → 343×61, pulsanti 44×82 entrambi → 75×44 e 58×44. EN 69×44 e 55×44 |
| B1271 errore di abilità | Barra 858×48 e pulsanti 75×31 e 58×31 invariati | Barra 375×61 → 375×89, pulsanti 58×44 e 47×44 → 75×44 e 58×44 |
| B1272 editor oggetti | Area arma 858×756 e barra 858×48 invariate | Area arma 375×671, barra 375×61 → 375×89, spazio visibile sotto il comando 68 → 0 anche per armatura e scudo |
| B1273 prima carta e anteprima | 466×212 → 466×179, 440×72 → 440×59 | 319×232 → 319×199, 293×72 → 293×59. Tre righe da 16,8 più 8 di spazio iniziale, eccedenza nascosta |
| B1274 centro testata, nome con lingue lunghe | 1127×48 → 1185×48, nome 208 → 312. EN 220 → 312 | Testata 375×161 invariata, usa un componente diverso |
| B1275 categoria Classe | Fascia 900×34, pulsante 76×34 invariati | Fascia 355×148, pulsante 93×44 invariati. EN 84×44 |
| B1276 stato scudo | Carta 878×188, distintivo 79×21 → 41×21 | Carta 333×234 → 333×217, distintivo 79×21 → 41×21. EN Broken 49×21 invariato |
| B1277 scelta della copia | Barra 417×37, comandi 203×37 invariati | Barra 351×85, comandi 172×68 invariati IT. EN da 172×44 a 172×68 per ospitare il testo intero |
| B1278 piano e stampa | Riga nel piano 125×37 → 125×70, tre pagine 794×1119 | Da talento libero a inattivo con motivo. Stesse tre pagine, altezza del contenuto pari a quella di ciascuna pagina |
| B1279 danni extra | Riga 471×84 → 471×90, bonus 145×41 → 251×41 | Riga 313×123 → 313×124, bonus 144×45 → 249×45, tipo 97×45 → 214×45 |
| B1280 totale | Riga 756×46 e totale a due cifre 18×24 invariati | Riga 315×46 e totale 18×24 invariati. Testo normale da #8b0000 a #f8fafc su #334155, rapporto WCAG 1,03 → 9,90 |
| B1281 riti | Intestazione 998×65, titolo 150×30 invariato | Intestazione 375×76 e titolo 287×30, testo 257 → 150. «Browser riti», EN «Ritual Browser» |
| B1282 progetti | Pannello 932×507, titolo 256×30 e pulsante 162×37 invariati | Pannello largo 355, spazio interno 0 → 12 per lato. Titolo 213×60 → 197×60 e pulsante 140×64 → 132×64 |
| B1283 PF con Spaventato 1 | Barra 140×36 → 120×36 IT, 104×36 invariata EN. Finestra 353×62 IT | Gruppo 138×44 → 329×44, barra 57×44 → 248×44 (EN 59 → 248), finestra 248×106 invariata |
| B1284 prima posizione indisponibile | Griglia larga 466, prima carta 466×259 invariata anche a 820 | Griglia larga 319, carta 319×350 invariata. Fondo bianco con opacità 0,75 → #1a1a1a pieno. Distintivo #aaa su #0d0d0d, rapporto 8,37 |

Sulla testata del Guerriero con i dati del PG il nome a 1280 misura 252 px IT e 247 EN. A 1301 passa da 126 a 273 e da 121 a 268. Prova aggiuntiva con testo delle lingue allungato e sensi raddoppiati nel DOM, identica fra prima e dopo (i numeri dipendono dal contenuto della sonda e differiscono da quelli del brief).

| Larghezza | 1280 | 1301 | 1366 | 1400 | 1401 | 1439 | 1440 | 1500 | 1600 | 1601 | 1700 | 1920 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IT prima | 220 | 95 | 148 | 175 | 176 | 208 | 208 | 187 | 119 | 119 | 135 | 209 |
| IT dopo | 220 | 241 | 295 | 312 | 312 | 312 | 312 | 312 | 312 | 260 | 266 | 285 |
| EN prima | 232 | 106 | 159 | 187 | 188 | 219 | 220 | 199 | 131 | 130 | 147 | 221 |
| EN dopo | 232 | 253 | 306 | 312 | 312 | 312 | 312 | 312 | 312 | 271 | 278 | 297 |

In aggiunta agli scatti a finestra ferma, `range.mjs` ridimensiona in sequenza il viewport di un pixel alla volta da 1280 a 1920 compresi (641 larghezze per lingua). In entrambe le configurazioni e lingue il minimo coincide con la misura iniziale del giro rapido, senza sovrapposizioni fra Lingue e attributi o scorrimento orizzontale. In questo giro senza attese le misure di partenza differiscono dagli scatti a finestra ferma (IT 235,8 e 204,5, EN 231,8 e 216,9). A 1920 con il testo originale del PG i sensi rimangono interi, 431 px IT e 370 EN.

## Test visti rossi prima del fix

`rosso.log` registra 12 test falliti su 81. Le asserzioni aggiunte riguardano il risultato visibile.

- `qa28Modals.dom.test.tsx` › Azioni, Classe include Colpo Reattivo e i talenti attivi anche con filtri chiusi, Offesa comprende Colpire e Movimento comprende Avanzare, Difesa distingue le copie. Prima erano assenti le azioni filtrate, il distintivo diceva Danneggiato e il pulsante suggeriva un’aggiunta gratuita. La dicitura italiana è stata poi resa neutra rispetto al tipo di oggetto.
- `BuyAddsCopy.test.tsx` › acquisto di armi, armature e scudi già posseduti. Il secondo pulsante indicava «Add for free» anche al riuso.
- `SpellsPanel.rituals.dom.test.tsx` › impara un rito dal browser e poi lo toglie. Titolo mobile errato.
- `customEffects.test.ts` › il talento non riconosciuto del background resta una sola volta in stampa, inattivo e con la risposta salvata. Mancava la voce fra gli inattivi.
- Per le dimensioni, i colori, la barra PF e le sovrapposizioni la prova iniziale è nel browser. In `classiCondiviseModali.test.ts` tre prove sono diventate rosse **dopo** il cambio di tema. Imponevano fondo #bbdefb e opacità della vecchia carta. Ora il controllo legge le superfici dei tre stati e del distintivo, mantiene il minimo 4,5 e verifica che le carte restino scure senza opacità sul gruppo.
- Anche `lotto2jDettaglio.dom.test.tsx` › Polimata esoterico è risultato rosso dopo la separazione della classe CSS. La prova ora legge `.esoteric-spell-preview` e mantiene gli stessi controlli sulla presenza delle descrizioni e sulla lingua italiana.

## Da ricontrollare nel browser

Scatti e sonde in `qa-codex/fix28e` nello scratchpad assegnato. Prefissi `prima-` e `dopo-`, suffissi a/b per 1440 IT/EN e c/d per 375 IT/EN. I file .log contengono le misure e i testi. Usare le due larghezze e le due lingue per ciascun percorso.

1. `pack`, Q29-ladro-rissoso-L5. Nel pacchetto creare un background con abilità Foo e mostrare anche il conflitto. Messaggi a capo, comandi leggibili e raggiungibili.
2. `pack`, creare arma, armatura e scudo e scorrere ciascun modulo. Nessun campo visibile sotto la barra.
3. `bard`, Q12-bardo-composizioni-L20. Aprire Preparazione giornaliera, leggere la fine della carta di Guarire e l’inizio della successiva. Nessuna quarta riga.
4. `sensi`, H-guerriero-oggetti-con-modalita-L16. Nome «Cavaliere della Grande Torre di Mezzanotte», sensi condizionali e lingue lunghe. Confrontare con 1280, comprese le soglie 1301 e 1601. Controllare anche la testata telefono.
5. `actions`, O3S3-guerriero-rune-armatura-scudo-L8. Aprire Azioni e sul telefono Filtri, alternare categorie e costi. Classe deve elencare due reazioni.
6. `shield`, stesso PG con due scudi d’acciaio senza rune. Togliere due volte 5 PF e verificare Rotto sulla carta e nella scelta.
7. Togliere lo scudo e selezionare la copia da 10 PF. «Usa la tua copia» la riequipaggia con 10 PF, Compra resta distinto.
8. `typo`, Q29 con background Zeta e «Robustezzza» in un salvataggio locale. Verificare piano al 1° e stampa, con motivo del talento inattivo.
9. `weapon`, O3S1-guerriero-armi-L8. Aprire le opzioni della spada e leggere per intero il selettore del bonus ai danni.
10. `dice`, Q29. Tirare più attacchi col pugno e controllare il valore a destra della cronologia, anche a due cifre.
11. `riti`, O3S3-chierico-forma-angelica-L13. Aprire il browser dai rituali e controllare titolo ed elenco.
12. `craft`, O3S3-alchimista-bomba-progetti-L5. Aprire i progetti, verificare spazio ai lati del titolo e del comando di creazione.
13. `init`, sessione finta su `/gm/monsters`. Nell’iniziativa aprire la barra di un PNG con nome lungo, PF non impostati e Spaventato 1. Leggere il testo una volta e aprire i comandi PF.
14. `monk`, Q25-monaco-dinamo-L10. Aprire Posizioni anche a 820 px, controllare fondo, descrizione e distintivi.

## Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con i filtri di ciascun lotto. Un comando alla volta. Limiti e log nello scratchpad, tramite `test.mjs` e `checks.mjs`.
- Primo giro di conferma in `verde.log`, 209/209 in sei file (68 s). Il giro di area da `checks.json` ha 285 file ordinari e due con configurazione isolata. Al limite di 650 s erano terminati 243 file, 241 verdi (7769 prove superate e 32 saltate) e due con le aspettative da aggiornare indicate sopra. Ripresi tutti i 42 file mancanti e il test del Bardo in `recupero.log`, 254/254 in 43 file (78 s).
- `testi.log` ha 47 file verdi con 1559 prove superate e una saltata in 146 s. `isolati.log` ha 24/24 in quattro file con `--config vitest.isolated.config.ts` in 73 s. Contando una sola volta ogni file e usando l’ultimo esito, **331 file verdi, 9553 prove superate e 33 saltate**. Le esclusioni provengono da `qaFixtures.test.ts` (32) e `classFeatureDescriptionsIt.test.ts` (1).
- `test:guardie` non eseguito come comando unico, poiché rigenera dati, comprende gli audit e non inoltra `--no-cache`. Per il brief senza PR ho eseguito le guardie dei testi e degli stili direttamente con i flag richiesti, insieme ai test degli importatori, a `importCycles.test.ts` (9/9) e alle verifiche di struttura e contrasto. Nessuna suite completa, build, audit, `tsc -b` o `check:delegato` completo.
- `node node_modules/typescript/bin/tsc -p <scratchpad>/fix28e/tsconfig.json --pretty false --listFiles` verde in 31 s sui 20 file TS/TSX più le dichiarazioni e il test del manifest. Il primo tentativo ometteva le librerie ESNext usate dal progetto e segnalava 15 errori su API già nella base. Ho ripristinato il percorso dei tipi e incluso `src/utils/pwaManifest.test.ts` nella configurazione temporanea. In `tsc2.log` si vedono l’import di `vite.config.ts`, `type-fest/source/basic.d.ts` e `lib.esnext.d.ts`. Nessun cambio al progetto o alle opzioni di severità.
- `node node_modules/eslint/bin/eslint.js` sui 20 file TS/TSX, zero errori e un avviso preesistente in `WeaponOptionsModal.tsx:263` sulla dipendenza `weapon` di useMemo. Il diff del componente riguarda solo i due selettori alle righe 615 e 626.
- `git diff --check` pulito.
- `serve.mjs` e `measure.mjs` nello scratchpad avviano e chiudono i processi locali del giro. Controllati i PID e la porta 5196 libera al termine. Per la sessione GM la sonda integra `rejectedIds` nella risposta finta in memoria.

## Checklist

1. **Test rosso prima del fix**. Sì per le prove funzionali elencate sopra. Le altre regressioni sono documentate nelle misure, la guardia del Monaco è stata adattata dopo.
2. **Stringhe in entrambe le lingue**. Sì, dizionari e interfaccia IT e EN.
3. **Nomi inglesi nell’interfaccia italiana**. Sì, controllate le nuove diciture e le azioni. Il testo errato digitato dall’utente resta letterale.
4. **Slug e identificativo Foundry**. Sì, risoluzione tramite catalogo esistente, prove in printActions su entrambi i formati. Nessun confronto nuovo con un nome apostrofato.
5. **Livello**. Sì, il filtro parte dalle voci efficaci e printActions verifica anche il passaggio di livello. Nessun taglio delle scelte.
6. **Pannello situazionale**. Non applicabile, nessuna voce aggiunta.
7. **Dati calcolati nell’inventario**. Non applicabile, nessun valore nuovo persistito.
8. **Desktop e mobile**. Sì, percorsi e larghezze sopra.
9. **Doppia applicazione**. Sì, stessa lista di azioni, scudo riusato con i PF residui, una sola Robustezza dopo la correzione.
10. **Corrispondenza del report**. Sì, riscontro con diff, test, scatti e misure.
11. **Regola dal manuale**. Non applicabile, nessuna modifica alle regole di gioco o ai dati Foundry.
12. **Giro di critica**. Sì, trovati anche i filtri vuoti, la barra dei bonus senza modalità di modifica e le aspettative sui colori chiari.
13. **Estensioni ad altri oggetti**. Non applicabile alle regole. Il riuso è verificato nei tre percorsi di equipaggiamento.
14. **Test di area**. Sì, file interessati, importatori, cicli, testi, stili e test isolati pertinenti.
15. **Lettori dello stesso dato**. Sì, elencati sopra, nessuna formula di tiro modificata.
16. **Collisioni e doppioni**. Sì, stesso conteggio ed elenco, identificativi delle copie, ricalcoli ripetuti e messaggio di conflitto.

## Non verificato

- Niente sessione GM reale, stampa su carta, telefono fisico, altri motori o apertura manuale di ogni singolo editor derivato. La stampa usa l’emulazione del browser. Per il conflitto lo scatto sostituisce il messaggio nel DOM con il testo lungo, il flusso di conflitto è coperto separatamente dai test del pacchetto.
- La cronologia usa tiri reali casuali. Il rapporto riguarda lo stile di tutti i totali ordinari a prescindere dal numero estratto. La sonda applica anche le classi dei critici per controllarne lo stile.

## Decisioni richieste

Nessuna.

## Candidato strumento

Una sonda di ridimensionamento del kit QA potrebbe confrontare il minimo spazio del nome con quello a 1280 e verificare che la barra fissa di ogni editor arrivi al bordo inferiore.

