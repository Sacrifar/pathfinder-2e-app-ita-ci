# Seguiti 1 — Aspetto e finestre
## Esito
Chiuse le voci 1–12 del brief (B1299–B1311). Per la 13 nessuno dei due difetti è riproducibile, nessuna modifica. La 10 era riproducibile a 320, a 360 il testo entrava già. Elenco in seguiti-in-attesa lasciato al coordinatore.
Ramo `claude/codex-seguiti-1`, base `e7e8a1ef0`, senza commit, push o PR. QA locale su 5194 con Chromium e sessione finta. Sonde e PNG nello scratchpad `qa-codex/seguiti1`.
## File e comportamento
- 8. Vendita. Con altri oggetti la selezione si azzera e Aggiungi si disabilita. `GearSellSection.tsx` porta il fuoco al prezzo della nuova riga in entrambi i casi.
- 9. Editor. Il campo saliva di 31 px già alla pressione nel test. `editorSelection.ts` nei tre editor CustomBuff, CustomGear, CustomPack differisce la chiamata a revealEditorField per la selezione del testo col mouse. Tab e tocco mantengono lo scorrimento esistente.
- 11. Movimento. In `characterActions.ts` le tre attività indicano direttamente il movimento subordinato. One-Toed Hop (one-toed-hop) esegue un salto verticale, Perfect Dive (perfect-dive) un salto intenzionale in acqua, Scampering Sabotage (scampering-sabotage) fa Avanzare nel paragrafo dei requisiti. Letta la descrizione completa di ciascuna. Le prime due formule sfuggivano al riconoscitore, l'ultimo paragrafo veniva escluso. Nessun tratto aggiunto. Slug risolto dal loader anche per _id.
- 12. Copie. `grantedItemsLabels.ts` ora distingue le copie anche quando le rune sono uguali. Prevale materiale speciale per grado, poi personalizzazione, poi ordine di inventario. Stato dello scudo e priorità della copia in uso restano a monte. Tutti e tre i tipi sceglievano plain anziché custom. Provati armatura con bonus CA, arma d'argento e scudo rinominato.
- 1 (B1299). La riga `.item-details.armor-penalties` in desktop.css era flex con frammenti di testo anonimi a fianco del tratto rumoroso. Ora è testo in linea nel blocco. Prima «Penal/ità», dopo «Penalità 0 • Furtività -2 • Velocità 0 m • For +3». Verificata anche a 320, 360, 390 e 412.
- 2 (B1300). In sheet-initiative.css il padding della riga del combattente si applica al figlio diretto dell’elenco ordinato. La condizione annidata riacquista il padding di 8 px a sinistra e 4 a destra, prima entrambi a zero. Nessuna modifica alle pagine GM.
- 3 (B1301). In en.ts 21 testi delle caratteristiche, comprese le due stringhe osservate in inglese. Corretti anche i testi nei modali di aumenti, segno zodiacale, opzioni arma e aumenti graduali. Preservate capacità, abilità del famiglio, nomi interni e chiavi. Nessuna nuova chiave.
- 4 (B1302). In Chromium risultavano ancora vivi due contesti per apertura, dieci dopo cinque. La libreria 1.1.4 non espone una chiusura. Il plugin Vite dice-box-lifecycle adatta in memoria i due moduli ESM, libera la prova delle capacità WebGL e rende disponibili la chiusura del canale, del motore e del worker e la rimozione dell’ascoltatore resize. GlobalDiceDisplay lo chiama anche per un avvio fallito o annullato. Dopo 18 aperture a 375, nessuno dei 36 contesti creati era ancora attivo dopo la chiusura. Poi riapertura desktop, d8 fermo 2 e totale 2, d4 fermo 3 e totale 3. Dopo la chiusura 0 attivi su 38. Nessun errore WebGL. Se cambia la libreria gli agganci sono verificati durante la trasformazione.
- 5 (B1303–B1304). Maiusc+Tab dalla × arrivava a body. Ora useEscapeToClose considera i dadi sopra le altre finestre benché siano all’inizio del DOM. Venti passi indietro restano nel pannello. A 1440 il terzo d4 nel PNG prima-desk-d4-2 arrivava al bordo destro (8 pixel rossi nella fascia perimetrale di 2 px). A 375 nessuno dei 20 d4 nella seconda serie iniziale lo raggiungeva. Campo visivo da 0,25 a 0,275 radianti nel modulo onscreen, invariati fisica, risultati e dimensioni della tela. A 375 cinque d4 consecutivi interni dopo la modifica.
- 6 (B1305). Prima tabIndex −1 senza ruolo. Le 22 righe cliccabili in 16 componenti condividono selectionRow.ts per ruolo, stato, tabulazione, Invio e Spazio. Stirpe, Background, Classe, Talenti, Lignaggio, Divinità, Tattiche, Equipaggiamento, Specializzazione, Impulsi e Giunzioni, Armi, Rituali, Abilità bonus e Incantesimi. Le righe bloccate restano bloccate. BuffBrowser e ConditionBrowser avevano già la tastiera.
- 7 (B1306). components.css, orario dei tiri recenti dal colore attenuato al secondario. Su rgb(30,41,59) da rgb(100,116,139) a rgb(203,213,225), da 3,07 a 9,85.
- 10 (B1309). In mobile-character-sheet.css il contenitore può disporre il pulsante sotto il titolo, con 8 px di distanza. In italiano a 320 prima 127×64, a 360 entrava già con 12 px di spazio su questa macchina. Anche l’inglese a 320 aveva due righe.
- 13. Nessun intervento. Samsarano a 375 con «Altri +1» lascia «Acrobazia» intero e porta il valore su una seconda riga. Due intestazioni .ps-act-head del Guerriero in anteprima a 375 IT/EN con scrollHeight − clientHeight massimo 0 px.
Altri lettori controllati: ActionsPanel e stampa condividono getCharacterActions. EquipmentBrowser, DefensePanel, WeaponsPanel, pickEquippableCopy e wieldActiveWeaponCopy condividono l’ordine delle copie. La finestra dei dadi è comune alla scheda classica, alla nuova e al desktop. Per i campi di testo valgono gli stessi gestori nei tre editor.
## Test visti rossi prima del fix
- GearSellSection.divisa.dom.test.tsx › il fuoco passa al prezzo anche se si può aggiungere un altro oggetto.
- sheetInteractions.dom.test.tsx › Movimento include il salto verticale, il tuffo e il passo descritto dopo i requisiti. Editor › durante la selezione del testo il campo resta sotto il puntatore fino al rilascio.
- BuyAddsCopy.test.tsx › a parità di rune preferisce il materiale o la personalizzazione (armor, shield, weapon).
- sheetInteractions.dom.test.tsx › Stirpe, riga raggiungibile con Tab. Dadi › Tab sull’ultimo pulsante torna al primo.
## Misure CSS
Letto docs/CSS-MAPPA.md, inclusa la lista finale. Misure in pixel a 1440 e 375.
Dimensioni IT, arrotondate al pixel. Contenitore tra parentesi. Browser Chromium con caratteri di sistema. Le richieste ai font esterni non sono disponibili nella sandbox.
| Elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .armor-penalties | 764×17 (782×80) | 764×17 (782×80) | 155×50 (173×113) | 155×33 (173×97) |
| .gm-condition-chip | 77×30 (77×30) | 89×24 (89×24) | 79×30 (79×30) | 91×24 (91×24) |
| .history-time | 38×15 (433×46) | 35×15 (433×46) | 38×15 (315×46) | 37×15 (315×46) |
| .crafting-add-btn | 171×40 (932×40) | 171×40 (932×40) | 155×44 (325×44) | 155×44 (325×44) |
| .selection-list-item Stirpe | 279×76 | 279×76 | 375×76 | 375×76 |
| .selection-list-item Background | 279×76 | 279×76 | 375×76 | 375×76 |
| .browser-item Talento di stirpe | 482×42 | 482×42 | 359×42 | 359×42 |
| #dice-canvas-container | 748×310 (788×350) | 748×310 (788×350) | tela 339×220 | tela 339×220 |

L’orario cambia con le cifre, i contenitori sono invariati. In EN sul desktop la condizione passa da 75×30 a 87×24. A 320 il pulsante IT passa da 127×64 a 155×44 e la riga da 270×64 a 270×82, in EN il pulsante da 93×64 a 122×44. A 360 IT 155×44 e EN 122×44 invariati. La regola che corregge la riga dell’armatura è accanto a item-details nel foglio comune desktop.css. Il colore dell’ora è nel blocco dei dadi in components.css, il selettore dell’iniziativa è nel solo foglio del giocatore e la disposizione del formulario in mobile-character-sheet.css riguarda solo il telefono.
## Comandi eseguiti
- Vitest con --no-cache, minForks 1 e maxForks 2. Sei rossi iniziali, poi altri due per tastiera. Nel giro più ampio 467/468, compreso importCycles verde. Il test esistente di qa28Modals sulla copia con materiale custom mancante ha rilevato la scelta dell’indice 3 al posto di 1. Escluso il materiale irreperibile, atteso invariato.
- Secondo giro, `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent` sui file interessati, inclusi tutti i GlobalDiceDisplay, rollFrom3DResults, qa28Modals, importCycles e i controlli CSS. **777/777 in 50 file**, 209,46 s. Rimasta verde la prova preesistente dello scudo.
- `npm.cmd run check:delegato -- --base e7e8a1ef0 --no-tsc --allow …` sui 46 file, verde. Precaricato vitest-flags.cjs dallo scratchpad con NODE_OPTIONS per applicare --no-cache e da uno a due fork ai sottoprocessi. Area, dizionari, ESLint sui 39 file TypeScript, fixture e 64 file di test verdi. Verifica separata con TypeScript 5.6.3, API del compilatore e opzioni di tsconfig.json, diagnostica sintattica e semantica dei 39 file modificati, zero errori. `git diff --check` pulito.
- Scatti del kit `scatti.mjs salva --solo difesa,talenti,selettore-talenti` prima e dopo. Cinque PNG identici byte per byte (hash SHA-256), zero overflow. Mancando pngjs ho confrontato gli hash. Selettore talenti a 375 non applicabile in entrambi i giri del kit, coperto dalla sonda del Talento di stirpe. Riavviato Vite dopo le modifiche perché il processo precedente serviva ancora il CSS iniziale.
- Sonde con Playwright. A 1440 IT e 375 IT/EN Tab arriva alle righe di Stirpe, Background, Classe e Talento di stirpe, Invio le seleziona. Verificati anche i testi «KEY ATTRIBUTE» e «selected attribute» in EN. Dadi a 1440 EN, 12 d4 consecutivi dopo il fix senza pixel del dado sul bordo e 20 passi di Maiusc+Tab entro la finestra. Vendita a 1440 dopo Aggiungi con altri due oggetti, fuoco su «Prezzo di vendita: Spada d'Arme». Nell’editor 1440×380, barra a 27,92 px dall’inizio della textarea alta 62 px. Con movimento di 1 px l’indice resta 0, il campo a y 287,875 sale a 247,875 solo al rilascio. Server spento per PID.
- test:guardie non eseguito. Nessuna PR prevista dal brief. Niente build, audit, suite completa o tsc -b completo sul PC.
## Checklist
1. Sì, test nuovi rossi prima delle modifiche, misure per layout e WebGL.
2. Sì, chiavi esistenti in entrambe le lingue.
3. Sì, modifiche terminologiche soltanto in inglese.
4. Sì, prove Movimento con identificatori misti normalizzati dal loader.
5. N.a., nessuna soglia modificata.
6. N.a., nessun nuovo effetto.
7. Sì, ordine calcolato senza riscrivere l’inventario.
8. Sì, controlli su scheda desktop e telefono.
9. N.a., nessun modificatore aggiunto.
10. Sì, confronto del diff e dei risultati.
11. N.a., sola categoria di ricerca, lette le descrizioni delle tre attività.
12. Sì, riaperture, selezioni ripetute, scudo con materiale mancante.
13. Sì, singoli talenti e verifica di ciascuno nel filtro.
14. Test di area e controllo delegato riportati sopra.
15. Sì, lettori elencati sopra.
16. Sì, nessuna nuova chiave di traduzione, inventario o salvataggio.
## Da ricontrollare nel browser
Per ciascuna voce 1440×900 e 375×812, IT ed EN, con la scheda classica sul telefono salvo dove indicato. G5 indica `qf/QF-guerriero-L5.json`, A12 indica `Q17a-alchimista-bombe-L12.json`. Per avviare lo scenario finto usare la sonda locale con il plugin sessione-finta del kit. Nessun login.
1. G5 → Difesa (Stato sulla nuova) → Cotta di Maglia. Leggere «Penalità 0 • Furtività -2 • Velocità 0 m • For +3». A 320, 360, 375, 390, 412 nessuna parola troncata.
2. G5, sessione finta con Goblin 1 Spaventato 1 come nella sonda layout. Espandere Iniziativa sulla scheda. «Spaventato 1» o «Frightened 1» con spazio da entrambi i lati. A 375 verificare anche all’apertura senza preferenza del telefono.
3. G5, inglese → Attribute Boosts → leggere «Cannot be the selected attribute above». Class → Alchemist → «KEY ATTRIBUTE».
4. G5 → Abilità → dado di Acrobazia, chiudere con ×, ripetere 18 volte anche con dado in moto. Nessun avviso di troppi contesti. Riaprire e tirare d8, un solo dado, totale uguale alla faccia anche dopo 2 secondi.
5. G5 → Armi → dado della Spada d’Arme → Tiro rapido → d4. Ripetere 12 volte. Tre vertici dentro la tela. Da ×, Maiusc+Tab torna all’ultimo comando, Tab torna alla × e Esc chiude solo i dadi.
6. G5 → Creazione → Stirpe. Tab fino ad Anadi, Invio apre il dettaglio e Spazio lo richiude. Ripetere con Background → Vendicatore di Abadar e Talento di stirpe → Abilità Naturale. In EN le prime righe sono Anadi, Abadar's Avenger, Arcane Tattoos. Con Classe scegliere Alchimista.
7. G5 → Acrobazia → d4. In Tiri recenti il primo orario usa rgb(203,213,225) sul fondo ordinario rgb(30,41,59).
8. G5 → Equipaggiamento → Vendita. Selezionare Spada d’Arme, Aggiungi, poi Cotta di Maglia e Aggiungi. Il prezzo della riga appena aggiunta ha il fuoco ogni volta. Non confermare la vendita.
9. G5 → Bonus (Difesa → Aggiungi bonus sul telefono) → Libreria → Nuovo. Nella descrizione italiana scrivere due righe. Ridurre l’altezza e scorrere fino a lasciare la prima sopra la barra. Premere nella prima, muovere di 1 px, rilasciare. Il cursore resta nella prima e il campo sale dopo il rilascio. Riprovare arrivando con Tab, il campo sale subito.
10. A12 → Creazione (Equipaggiamento → Creazione sul telefono). A 320, 360 e 375 «+ Aggiungi formula» resta su una riga e separato da Formulario.
11. `Q22i-tengu-L5.json`, inglese → Build → Ancestry Feat di livello 1 → One-Toed Hop → confermare. Actions → Movement deve includere One-Toed Hop una sola volta. Ripetere dalla stessa fixture cambiando prima Ancestry in Azarketi per Perfect Dive e Gremlin per Scampering Sabotage. Includere il materiale legacy per Perfect Dive.
12. G5 → Equipaggiamento → Aggiungi equipaggiamento → Armatura → Cotta di Maglia → Aggiungi gratis. In Opzioni armatura scegliere la seconda copia e darle il nome «Seconda». Riporre l’armatura. Difesa → Equipaggia armatura → Cotta di Maglia → Usa la tua copia. Attesa «Seconda», due copie in inventario, nessun acquisto.
13. A12 → Stirpe → Samsarano → Abilità. Con Altri +1, Acrobazia, Diplomazia e Medicina hanno i nomi interi a 375. G5 → Menu → Stampa, pagina 3, intestazione «Reazione / Colpo Reattivo» intera.
## Non verificato
Nessun test in produzione, cloud reale, Safari o CI. Il simulatore locale ha emesso un errore di sincronizzazione in background in AuthContext, senza impedire le prove della scheda locale. Le prove sul filtro Movimento e sulla preferenza delle copie sono nei test delle righe renderizzate e del risultato di equipaggiamento. Non eseguite tutte le ricette manuali né tutti i selettori secondari. Iniziativa mobile misurata in italiano, inglese sul desktop. Scatti con caratteri di sistema. Il legame del plugin con la versione installata di DiceBox va ricontrollato agli aggiornamenti.
## Decisioni richieste
Nessuna. Per le copie si tratta di una preferenza iniziale, senza stimare un valore economico o cambiare i bonus.
## Candidato strumento
Contare i contesti WebGL vivi dopo ogni chiusura e verificare la fascia esterna del PNG dei dadi a riposo. Una sola apertura e le misure del contenitore non rilevano questi due difetti.
