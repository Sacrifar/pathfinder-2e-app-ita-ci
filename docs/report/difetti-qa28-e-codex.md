# Ricontrollo QA 28, gruppo E

## Terzo giro su 3bd8ee8c3

### Esito

Quattro rilievi sul ramo `claude/codex-qa28-e`. Nessun commit, push o PR. Registro e mappa aggiornati. Nessun CSS o dato Foundry modificato.

### File e comportamento

- B1275. In `actionCategories.ts` il filtro legge anche i salti, il volo, il nuoto, la scalata, lo scavo, il movimento furtivo, Destreggiarsi e Strisciare. Le virgole nelle liste di azioni non bastano a trasformarle in istruzioni. Il prefisso «Effect» vale per entrambi i filtri. Offesa comprende «Make a melee Spellstrike» e «Make a shield bash, Shield Boss, or Shield Spikes Strike». La reazione Final Spite dice «You make a Strike before falling Unconscious», il talento omonimo infligge danni da veleno e resta escluso.
- Nei dati la reazione Final Spite proviene da Tomb Born (`backgrounds/tomb-born.json` e `actions/background/final-spite.json`). Il talento del Necromante è la voce distinta in `feats/class/necromancer/level-8/final-spite.json`. La concessione di Speed of Arms è di Legend of Combat, quella di Cycle Elemental Stance è di Five-Breath Vanguard Dedication.
- B1286. `DefensePanel.handleEquipArmor` passa l’istanza in uso a `pickEquippableCopy`. A parità di ID una copia attiva indossata resta al suo posto anche se la prima dello zaino ha rune migliori. Senza armatura indossata ho scelto la priorità automatica. Fra le copie attive `compareCopyRunes` in `grantedItemsLabels.ts` confronta prima il potenziamento, poi la runa resiliente, rinforzante o poderosa, infine il numero di rune di proprietà. A parità vale l’ordine dello zaino. Per gli scudi `EquipmentBrowser` rispetta la selezione manuale, poi lo stato (integro, rotto, distrutto) e a parità lo scudo al braccio. Per le armi si può ancora impugnare una seconda copia senza riporre la prima.
- B1278. `isSupersededBackgroundTypo` in `featSlotUsage.ts` verifica insieme concessione inattiva e nome sconosciuto. La usano `featSlotRows` e `FeatsPanel`. Restano visibili e fuori dal conteggio dei talenti posseduti il refuso ancora da correggere e il talento noto sospeso. Gli indici delle scelte restano quelli del personaggio completo.

Altri lettori controllati: `characterActions`, `ActionsPanel`, `printActions`, `levelSections`, `printLevels`, `getEquippedArmorEntry`, `getEquippedShieldEntry`, `defenseEquip`, `WeaponsPanel`, `SheetTabContent` e `PhoneSheet`.

### Variazioni rispetto all’elenco completo del secondo giro

Su 1891 talenti di classe con azione propria ce ne sono 78 in entrambi i filtri, 367 solo in Offesa e 114 solo in Movimento. Le altre 1332 voci restano fuori. L’elenco completo aggiornato è in `elenco-e3.json` nello scratchpad.

- Passano da sola Offesa a entrambi i filtri Bombing Run, Dashing Pounce, Dizzying Spin Dance, Falcon Swoop, Fantastic Leap, Feral Scramble, Flying Kick, Leaping Hedgehog Strike, Lonely Army, Needle in the Gods' Eyes, Pivot Strike, Shark Attack, Skyseeker, Springboard e Sudden Leap.
- Entrano in sola Offesa Shield Wallop e Unsheathing the Sword-Light.
- Entrano in solo Movimento As a Thousand Soldiers, Benefactor's Wings, Black Powder Boost, Cratering Drop, Distant Waterbird's Poise, Dive of the Divine, Flamboyant Leap, Fleeting Shadow, Glory on High, Hit the Dirt!, Infiltrator's Reload, Lava Leap, Liberating Dive, Marine Jet, Nightwave Springing Reload, Pass Through, Perfect Distraction, Pressure Change, Propelled Leap, Ride the Tsunami, Shared Tide, Sonic Strafe, Storming Breath, Swan Dive, Swift Leap, Swim Through Earth, Thunderous Landing, Volcanic Escape, Wheeling Grab e Wing Bounce.
- Fra le 228 azioni concesse dai talenti di classe, Flyby Attack e Skirt the Underworld passano a entrambi i filtri, Speed of Arms entra in Offesa e Cycle Elemental Stance in Movimento. Ora 7 in entrambi, 140 solo in Offesa, 5 solo in Movimento, 76 in nessuno dei due.

### Test visti rossi prima del fix

- `qa28Modals.dom.test.tsx` › Movimento include salti, Offesa include la scelta fra armi dello scudo, Effect introduce le istruzioni. In `red12-e3.log` mancavano 17 spostamenti, entrambi gli attacchi e le tre azioni con Effect. In `green12-e3.log` 24/24. Le prove negative includono elenchi, condizioni, reazioni di difesa, movimenti della cavalcatura, bonus e azioni degli alleati.
- `BuyAddsCopy.test.tsx` › Usa la tua copia. Sei errori in `red34-e3.log` e sulla base in `base-e3.log`, 26/26 in `gear-e3.log`. La prima versione della prova sullo scudo usava 25 PF, sotto la soglia 32 dello Scudo d’Acciaio rinforzato. Ho distinto lo scudo integro con 45 PF dal rotto a 25 PF. Con il secondo prevale la copia integra e restano salvati i 25 PF. Questo caso e la conservazione dell’arma già impugnata erano verdi anche sulla base.
- `qa28Modals.dom.test.tsx` › Talenti dopo la correzione del background. In `red34-e3.log` entrambe le versioni mostrano due righe per un talento. Il primo tentativo contava anche le concessioni sospese visibili. In `area-e3.log` le due prove «background sospeso» di `CharacterSheetPage.archivi.dom.test.tsx` chiedono espressamente di escluderle dal totale. Ho quindi mantenuto il conteggio originale di `getOwnedFeatEntries` e corretto nelle sole nuove prove il caso di controllo del talento sospeso. Dopo la correzione del refuso restano una riga e un talento posseduto.
- Verifica degli scudi, `CharacterSheetPage.difesa.dom.test.tsx` › alla Soglia di Rottura si rompe. A 10/20 PF il test si aspettava ancora «Danneggiato». Ho aggiornato solo le due stringhe attese prima e dopo la ricarica alla decisione B1276 del primo brief, «Rotto» sia in scheda sia nel selettore. Nessun cambiamento alle verifiche di CA, PF, stato alzato e riparazione.

### Comandi eseguiti

- `parita-e3.mjs` confronta le funzioni del ramo e quelle caricate con `git show 3bd8ee8c3`, compresa la vecchia versione di `actionCategories`. In 358 fixture e 29 classi al 1° e 20° livello, 416 schede in ciascuna lingua, identici ordine e contenuto dell’elenco (esclusi soltanto i due flag dei filtri) e tutte le righe di stampa. `parita-e3.json` riporta zero differenze. Un primo confronto caricava la base del secondo giro, corretto impostando la revisione prima di importare la configurazione.
- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` sui file di `sets-e3.json`, in serie con limiti di tempo gestiti da `batch-e3.mjs` e `test.mjs`. In `area-e3.log` 341 file in 585 s, limite 900. Inclusi tutti i 33 `CharacterSheetPage.*`. Tre file da riprendere per il conteggio già caricato e per la dicitura dello scudo.
- Nuovo confronto sulla base con la prova Effect nel pannello e con Malleable Movement come innesco negativo. In `red-e3.log` falliscono tutte e cinque le nuove prove degli elementi mostrati. Le sonde sulla base usano l’API di Vitest con cache disattivata e massimo due processi. Il caricamento diretto della configurazione esterna da esbuild era bloccato dai permessi sulla cartella utente.
- In `green-e3.log` 13 file in 117 s, limite 350. Tutte le 271 prove superate, incluse le 58 di archivi, le 14 di difesa, le 26 dei pannelli, le 26 degli acquisti, la navigazione mobile e il registro. Ultimo risultato di area per file, compreso il registro, 342 file verdi con 6547 prove superate e due saltate in `druidSimpleFeats.featId.test.ts`.
- `tsc -p <scratchpad>/fix28e/tsconfig-e3.json --pretty false` (28 s) ed ESLint (2 s) verdi sui dieci file TS e TSX. La configurazione temporanea estende quella del progetto, include anche le dichiarazioni e il test del manifest come nel secondo giro.
- **test:guardie: esito verde** per i gruppi principale (99 file, 6103 prove superate e 32 saltate in `qaFixtures.test.ts`, 276 s) e isolato (3 file, 15/15, 62 s). `importCycles.test.ts` 9/9. Lancio diretto dei file con i flag del brief, senza rigenerazione dei dati né audit. Nessun `check:delegato` aggregato, che usa tre fork. Il controllo CIM dei processi era inaccessibile. Con `Get-Process` prima e dopo risultava solo il medesimo processo Node inattivo, oltre ai processi delle prove durante l’esecuzione.
- Totali verificati dai log `area-e3`, `green-e3`, `main-e3` e `iso-e3`, con l’ultimo esito di ciascun file. **444 file verdi, 12.665 prove superate e 34 saltate**. `git diff --check` pulito.

### Da ricontrollare nel browser

Sonda `e3.mjs` in `qa-codex/fix28e`. Chromium completo sulla porta 5196. Prima delle correzioni, a 1440 e 375 in italiano, la scelta passava da `qa-0` a `plain-qa-0` e da `qa-1` a `plain-qa-1`. Nella scheda Talenti apparivano tre righe con «2 totali». Schermate `prima-e3-*`, Vite 35740 e Chromium 57808 chiusi con verifica dei PID.

1. O3S3-guerriero-rune-armatura-scudo-L8 con una copia liscia prima di ogni copia con rune. Difesa → armatura → Corsaletto → Usa la tua copia. Attesi Corsaletto Resiliente +2 e +6 CA. Ripetere sullo Scudo d’Acciaio, attesi Animata e 20/20 PF. In Armi cercare Spada Corta e riutilizzarla. Resta impugnata quella con rune +2. Sempre due esemplari di ogni tipo e 15 mo.
2. Stessa sequenza partendo da tutte le copie riposte. La proposta preferisce i tre oggetti con rune.
3. Q29-ladro-rissoso-L5 con Zeta e concessione «Robustezzza». Nel pacchetto correggere il talento in Robustezza, salvare, ricaricare e cambiare livello 5 → 4 → 5. Controllare piano, stampa e Talenti (sul telefono Altro → Talenti). Attesi 63 PF, due talenti e due righe. Nel salvataggio resta il refuso inattivo.

Superati i 12 percorsi (tre sequenze in italiano e inglese a 1440 × 900 e 375 × 812). In `dopo-e3-*` 64 schermate e 12 log. Controlli automatici su tutte le combinazioni e lettura a campione degli scatti. Il Guerriero conserva CA 26, lo scudo animato a 20 PF e la Spada Corta +2. Se entrambe le armi sono riposte viene impugnata solo quella con rune. Se la copia con rune è già in mano, resta impugnata insieme alla seconda. Nel Ladro la riga barrata è scomparsa anche su telefono. Verificata la persistenza della concessione inattiva. Vite 50028 e Chromium 4824 chiusi, verificati PID assenti e porta 5196 libera.

### Checklist

1. Sì, prove rosse dei quattro rilievi. I casi già verdi sono specificati sopra.
2. N.a., nessun nuovo testo di interfaccia.
3. Sì, etichette italiane in Difesa e Talenti.
4. Sì, identificatori alternati nei test dei filtri.
5. Sì, cambio di livello senza perdita delle scelte.
6. N.a., nessuna voce situazionale.
7. Sì, controllo degli identificatori, dei PF dello scudo e delle monete.
8. Sì, pannelli condivisi da desktop e telefono.
9. N.a., nessun nuovo effetto di gioco.
10. Sì, elenco delle variazioni ricavato dai cataloghi dei due giri.
11. N.a., la classificazione segue le istruzioni nel catalogo originale. Nessuna modifica delle regole di gioco.
12. Sì, confronto delle voci entrate e di quelle escluse. Provate armatura liscia già indossata, scudo rotto, copie concesse inattive e talento noto sospeso.
13. N.a., nessuna regola specifica estesa ad altri oggetti.
14. Sì, file di area e importatori, comprese le prove della pagina della scheda.
15. Sì, lettori elencati sopra.
16. Sì, confronto dell’elenco e della stampa, omonimia di Final Spite, istanze con lo stesso ID di catalogo.

### Non verificato

Riconoscimento sui testi inglesi del catalogo. Non ho esteso la classificazione ai testi liberi italiani né modificato i casi di confine del revisore. Nessuna valutazione tattica del valore dei materiali o delle singole rune di proprietà. Niente telefono fisico, login, Firestore, app pubblicata, suite completa, build, audit esteso o `tsc -b`.

### Decisioni richieste

Nessuna.

### Candidato strumento

Il controllo delle copie potrebbe ripetere ogni prova invertendo l’ordine dello zaino e verificando l’istanza in uso e le monete.

Candidato hook: quando Vitest riceve con `--config` una configurazione nello scratchpad e il caricamento fallisce in esbuild, suggerire l’API `startVitest` documentata in `docs/lezioni/test-tipi-lint.md`.

## Secondo giro su 33951b8ed

### Esito

Correzioni dei cinque punti sul ramo `claude/codex-qa28-e`, senza commit, push o PR. Nessun CSS toccato. Aggiornati `BUG-REGISTRO.md` e `MAPPA-APP.md`.

### File e comportamento

- B1278. `featSlotUsage` dà precedenza alla sospensione della concessione. `featSlotRows` e `printLevels` omettono il vecchio nome sconosciuto quando la concessione è inattiva. Ripristinando il refuso si ritrova la risposta A. La concessione sospesa di un talento esistente resta indicata. `customEffects.test.ts` › il talento non riconosciuto del background, rosso in `r1.log`, verde in `v1.log` (46/46).

- B1275. In `actionCategories.ts` i filtri leggono le istruzioni inglesi delle attività, prima della traduzione. Restano valide le categorie e i tratti del catalogo. Due eccezioni alla categoria offensiva nei dati. Avert Gaze protegge dai pericoli visivi e Dancing Dodge alza la CA contro il Colpo che l’ha innescata. `characterActions.ts` conserva la provenienza delle azioni da `getFeatGrantedActions`, comprese le dedizioni. `ActionsPanel.tsx` usa le stesse righe per il filtro e il conteggio.
- B1277. In `EquipmentBrowser.tsx` la proposta fra scudi riposti preferisce quelli integri, poi quelli rotti. Lo scudo in mano con PF positivi precede una copia distrutta. La scelta manuale prevale e a zero PF offre una nuova copia. In `DefensePanel.tsx` l’aggiunta gratuita di armatura o scudo segue l’acquisto con `pay=false`. L’arma aveva già questo comportamento in `WeaponsPanel`.
- B1285. `customPackLoaded.ts` dà precedenza agli ID e ai nomi correnti EN e IT, poi usa `featNameKey` e la tabella `REMASTER_ALIASES.feats`. Ho integrato localmente Attack of Opportunity → Reactive Strike, assente nella tabella generata. Provati anche Power Attack → Vicious Swing e Cat’s Luck → Cat's Luck.

### Test visti rossi prima del fix

- `qa28Modals.dom.test.tsx` › Offesa e Movimento, Classe con talenti passivi e dedizioni. In `r23.log` Offesa conteneva Avert Gaze e mancavano attacchi, spostamenti ed entrambe le dedizioni. Classe mostrava 0 anziché 4. In `v23.log` 144/144 con la stampa. Provati i livelli 6 → 5 → 6, ID e slug alternati. Nel giro di critica ho aggiunto casi negativi già verdi per Repel Assault, Clockwork Celerity e Profane Bargain.
- `BuyAddsCopy.test.tsx` › Aggiungi gratis con la sola copia inutilizzabile. In `r45.log` nessuna aggiunta su armatura e scudo inattivi, una sola copia dopo il clic sullo scudo distrutto. Il caso dell’arma era già verde. Ho adeguato il controllo dell’etichetta nell’acquisto di un’armatura inattiva alla decisione del brief. I controlli sull’addebito e sulla copia indossata restano gli stessi.
- `customEffects.test.ts` › background con alias remaster o apostrofo curvo. In `r45.log` entrambi i nomi restavano sconosciuti. In `v45.log` 111/111 con la prova aggiuntiva già verde su Power Attack, le copie, le azioni e i cambi di scudo.

### Da ricontrollare nel browser

Chromium completo sulla porta 5196, 1440 × 900 e 375 × 812, IT e EN. Tutti i 16 percorsi superati. Sonda `e2.mjs`, 36 schermate e log `e2-*` in `qa-codex/fix28e`. Ho controllato a campione gli scatti e confrontato testi e dati salvati in tutte le combinazioni. Vite 45548 e Chromium 41604 chiusi dai rispettivi gestori, PID assenti e porta libera a fine giro.

1. Q29-ladro-rissoso-L5 con background Zeta e voce Robustezzza salvata. Nel pacchetto modificare il talento in Robustezza, salvare, ricaricare e passare dal 5° al 4° e di nuovo al 5°. PF 63, refuso assente nel piano, al 1° in stampa compare solo Robustezza o Toughness. Nei dati resta la concessione sospesa.
2. O3S3-guerriero-rune-armatura-scudo-L8 con cinque talenti bonus nella sonda. In Azioni aprire Offesa e Movimento. Carica Improvvisa è in entrambi. Solo Offesa mostra Colpo Reattivo, Doppio Taglio, Colpo Violento, Tiro del Cacciatore e Doppio Assalto. Evitare lo Sguardo resta in Tutti.
3. Stesso Guerriero con scudo d’acciaio senza rune riposto, in due salvataggi di prova, concesso inattivo o a 0 PF. Da Difesa scegliere lo scudo e premere Aggiungi gratis. Restano 15 mo, la copia vecchia resta nello zaino e quella nuova è al braccio a 20 PF.

Altri 12 percorsi in `extra-e2.mjs`, tutti superati nelle stesse quattro combinazioni. Vite 42096 e Chromium 41772 chiusi, verificati i PID e la porta.

4. Stesso Guerriero con Corsaletto e Spada Corta concessi inattivi. Aggiungi gratis equipaggia una copia attiva senza addebito. Riaprendo, Usa la tua copia riusa quella nuova. In tutto due esemplari di ciascun oggetto, inclusa la concessione.
5. In Azioni scorrere fino a Carica Improvvisa in entrambi i filtri. Schermate `e2-azioni-*-f5.png` e `e2-azioni-*-f6.png`.
6. O3S2-esemplare-spunte-L12, Classe mostra otto azioni e otto etichette di classe. Presenti Ricongiungersi in Volo e Spasmo del Berserker.

7. In `final-e2.mjs`, stesso Guerriero con i cinque talenti del secondo percorso più Acrobat Dedication, Virtuosic Dancer, Captain Dedication, Necromancer Dedication, Shielded Attrition e Pack Performance. Schivata Danzante e Logoramento Schermato compaiono solo in Movimento fra i due filtri. Comandare uno Schiavo e Dirigere un Seguace non vi compaiono. Esibizione di Branco lascia il Colpo all’animale. Altri quattro percorsi superati, totale 32 percorsi e 72 scatti. Vite 45504 e Chromium 16624 chiusi, PID assenti e porta 5196 libera.

### Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con i filtri di ciascun lotto in `sets-e2.json`. Un comando alla volta. Limiti in secondi applicati da `test.mjs` nello scratchpad.
- **test:guardie: esito verde dopo la ripresa della guardia fallita**. Eseguiti direttamente i 99 file principali di `scripts/test-guardie.mjs` (313 s) e i tre con `--config vitest.isolated.config.ts` (63 s, 15/15). In `guard-e2.log` 98 file verdi e una segnalazione su `REMASTER_ALIASES.feats.map`, che legge la tabella degli alias. Specificato il motivo con il commento previsto dalla guardia. In `recheck.log` 38/38 in tre file, incluso `rawFeatsReads.audit.test.ts`. Ultimo esito delle guardie principali 6103 verdi e 32 saltate. `importCycles.test.ts` 9/9 anche nel giro finale.
- `area-e2.log` (301 s, limite 1000). 327 su 328 file verdi al primo passaggio, compreso `customEffects.test.ts` con l’assenza del background rappresentata da stringa vuota come in `createEmptyCharacter`. Nella nuova prova del pannello mancava la Dedizione dell’Acrobata richiesta da Virtuosic Dancer. Inserita nella scheda della prova.
- **Giro di critica**. `qa28Modals.dom.test.tsx` › Offesa e Movimento in `r-critica.log` ha riprodotto i due attacchi impropri Pack Performance e Dancing Dodge, l’assenza dell’Avanzare facoltativo di Shielded Attrition e i due spostamenti di seguaci attribuiti al personaggio. Dopo la correzione, `v-critica.log` (96 s, limite 360) ha 1457/1457 in 47 file inclusi importatori delle azioni e prove su dedizioni. Le 21 prove del pannello sono verdi.
- Contando ogni file una sola volta con l’ultimo risultato, **443 file verdi, 13.110 prove superate e 34 saltate**. Sono 32 in `qaFixtures.test.ts` e due in `druidSimpleFeats.featId.test.ts`.
- **Parità di elenco e stampa delle azioni**. `parita.mjs` con Vitest senza cache, massimo due fork, importa le funzioni del commit 33951b8ed via `git show`. Su 358 personaggi di prova e 29 classi al 1° e al 20° livello, 416 schede in ciascuna lingua. Confrontati ordine e contenuto di tutte le righe a parità di scheda ricalcolata, ignorando solo i metadati dei filtri `classFeature`, `performsStrike`, `performsMove`. Per `getPrintActions` confronto integrale. Nessuna differenza, `confronto-fin.log` e `parita-e2.json`.
- `tsc -p <scratchpad>/tsconfig-e2.json --pretty false` ed ESLint sui 13 file TS e TSX, entrambi verdi dopo l’ultima modifica. `git diff --check` pulito.

### Non verificato

- La classificazione riconosce le formulazioni inglesi del catalogo. Non ho provato manualmente ogni singola azione né tutte le combinazioni di personaggio. Formulazioni nuove o testi personalizzati possono richiedere altri casi. Il filtro conserva le categorie offensive native, salvo le due eccezioni documentate.
- Solo Chromium locale, nessun telefono fisico, stampa su carta, login, Firestore o app pubblicata.
- Nessuna suite completa, build, certificazione completa, audit esteso o `tsc -b`. Eseguiti direttamente i test delle guardie senza rigenerazione dei dati né audit. Gli script aggregati `test:guardie` e `check:delegato` non inoltrano i flag richiesti e il secondo imposta tre fork.

### Decisioni richieste

Nessuna.

### Candidato strumento

Per le sonde esterne, la lettura della configurazione temporanea da esbuild falliva per i permessi sulla cartella utente. Ha funzionato `startVitest` con configurazione del repo e sonde nello scratchpad. Controllo dei processi con `Get-Process` e PID registrati, non essendo disponibile `Get-CimInstance`.

### Lettori controllati

- Concessione di background → `resolveBackgroundFeatId`, sincronizzazione nel ricalcolo, disponibilità in `featSlotUsage`, righe del piano, nota di `FeatsPanel`, voci libere e inattive di `printLevels`. La prova distingue la scomparsa del refuso dalla permanenza di una concessione nota e sospesa.
- Talenti efficaci → `getFeatGrantedActions`, `getCharacterActions`, pulsanti, etichette e ricerca di `ActionsPanel`, elenco e stampa `getPrintActions`. I filtri agiscono sulle righe già disponibili. Nessuna modifica a costi, tiri o sblocco dei talenti.
- Stato della copia → `EquipmentBrowser`, `DefensePanel`, `pickEquippableCopy`, `buyDefenseCopy`, `equipAndInvestArmor`, `equipShieldFromInventory`. Controllati anche `WeaponsPanel` e la distinzione dal catalogo dell’inventario che aggiunge sempre una copia.

### Checklist

1. **Rosso prima della correzione**. Sì, per ciascuno dei cinque punti. I controlli aggiuntivi già verdi sono indicati sopra.
2. **Stringhe EN e IT**. Sì, riusate le etichette tradotte. Nessuna chiave nuova.
3. **Italiano a schermo**. Sì, controllati nomi, filtri, note e pulsanti nelle schermate italiane.
4. **Slug e ID Foundry**. Sì, alternati nei test di azioni proprie e concesse. Provato anche `cat's-luck`.
5. **Livello**. Sì, azioni 6 → 5 → 6, background 5 → 4 → 5, risposte conservate.
6. **Pannello situazionale**. Non applicabile, nessuna nuova voce.
7. **Valori derivati salvati**. Sì, controllati gli oggetti dopo il clic. PF e rune della copia vecchia non passano a quella nuova.
8. **Desktop e mobile**. Sì, Chromium a 1440 e 375, IT ed EN.
9. **Doppia applicazione**. Sì, una sola Robustezza, una sola riga di Colpo Reattivo e un solo oggetto nuovo al primo clic.
10. **Corrispondenza del report**. Sì, controllati diff, risultati e scatti.
11. **Regola dal manuale**. Non applicabile, cambiano i filtri e la presentazione. Nessuna regola di gioco modificata.
12. **Giro di critica**. Sì, riesaminati le istruzioni, gli inneschi e i soggetti di Avanzare, Passo e Colpo. Provata anche la selezione manuale fra scudo distrutto e integro.
13. **Estensioni**. Nessuna estensione di regole di gioco. Le tre famiglie di equipaggiamento hanno prove specifiche. Elenco dei talenti qui sotto.
14. **Test di area**. Sì, test vicini, importatori, cicli e guardie. Esclusioni e configurazioni indicate nel report.
15. **Lettori dello stesso dato**. Sì, percorsi riportati sopra.
16. **Collisioni e doppioni**. Sì, concessioni conservate al cambio di nome, copie distinte tramite istanza, ordine e deduplica delle azioni confrontati con la base.

### Elenco completo per il controllo dei filtri

Sonda `parita.test.ts` sul catalogo del ramo, dati in `elenco-e2.json`, `base-e2.json` e `icone-e2.json`. Uso i nomi inglesi per trovarli nei dati. Ho tenuto separate le azioni proprie dei talenti e le voci del catalogo concesse dai talenti. Uno stesso nome può avere entrambe le origini, per esempio Reactive Strike. Il pannello continua a deduplicare le fonti secondo le sue regole.

Su 1891 talenti di categoria classe con azione propria, 527 entrano in almeno uno dei due filtri. Offesa passa da 26 a 443, Movimento da 9 a 147. Le sezioni sono disgiunte. Le sigle tra parentesi indicano solo i filtri in cui la voce era già presente prima del secondo giro, O per Offesa e M per Movimento.

Le 228 azioni concesse sono l’unione delle concessioni di classe, archetipi e dedizioni al 20° livello con le 21 opzioni di icona dell’Esemplare. Per queste voci Offesa perde Dancing Dodge e acquista Reactive Strike, Movimento aggiunge otto voci. Direct Follower resta in Offesa per categoria del catalogo. Il comando all’aiutante non assegna Movimento al personaggio. L’elenco indica possibilità del catalogo, ogni scheda applica i propri vincoli di livello e di scelta.

#### Azione propria · Offesa e Movimento (63)

- **A** · Antler Rush
- **B** · Barreling Charge · Battlefield Agility · Black Powder Blaze · Blazing Streak · Blazing Talon Surge
- **C** · Clang! · Coordinated Charge · Cross the Final Horizon
- **D** · Dance of Bloody Ink · Dance of Thunder · Dashing Strike · Death from Above (Eternal Legend) · Defend Our Union · Defensive Advance · Divide and Conquer · Drifter's Juke · Dual-Weapon Blitz
- **F** · Feral Lunge · Fight or Flight · Final Shot Knows the Way · Five-Gods Ram · Flinging Charge · For the Fallen!
- **H** · Hit and Run · Hunting Snag · Hurling Charge
- **I** · Illimitable Finisher · Infiltrator's Blitz · Interpose · Into the Fray
- **J** · Juggernaut Charge
- **L** · Lightspeed Assault
- **M** · Mobile Finisher · Mobile Magical Combat · Momentous Charge · Murderer's Circle
- **P** · Pack Movement · Parting Shot · Path of Iron · Peafowl Strut · Pounce Mimicry · Predator's Pounce
- **R** · Rallying Charge (Marshal) · Ravenous Charge · Retaliating Rescue · Retreating Finisher · Reversing Charge
- **S** · Scout's Charge · Scout's Pounce · Skirmish Strike · Spear Dancer · Spring from the Shadows · Stella's Stab and Snag · Storm of Claws · Sudden Charge
- **T** · Take in the Catch · Temporal Fury · To Me! · Triggerbrand Blitz · Tumbling Strike (M)
- **W** · Weft and Warp · Writhing Runelord Weapon

#### Azione propria · Solo Offesa (380)

- **A** · Advantageous Assault · Aerial Flash · Aerial Piledriver (O) · Alchemical Shot · Aldori Riposte · Anatomical Quartering · Annihilating Swing · Archer's Aim · Armored Counterattack · Army of One · Assassinate · Assisting Shot · Avalanche Strike
- **B** · Bat Around · Battle Hymn to the Lost · Bear Hug · Bear Hug (Werecreature) · Belly Flop · Betraying Shank · Black Powder Embodiment · Blade of Law · Blade of the Crimson Oath · Blast Lock (O) · Blast Tackle · Blasting Beams (O) · Bleed Out (O) · Bleeding Finisher · Blessed Counterstrike · Blessed Sentinel · Blessed Thorn Strike · Blood in the Air · Bloody Denial · Bombing Run · Brandishing Draw · Brutal Crush · Brutal Finish · Brutish Shove · Bullet Dancer Reload · Bullet Split · Bullet and a Broadside
- **C** · Called Shot · Cascading Ray (O) · Catch and Kill · Cauterize · Cavalier's Charge · Certain Strike · Chain Reaction · Channel Smite · Claw Snag · Claw and Talon Flow · Cleave · Clinch Strike · Clobber · Cobra Envenom · Combat Assessment · Combat Grab · Commitment to Justice · Commitment to Liberty · Controlled Bullet · Cornered Animal · Cover Fire · Cracked Mountain · Crane Flutter · Crop Protection · Culvert's Collapse · Cut the Bonds (O) · Cut them Down, Burn them Out · Cutthroat Grapple
- **D** · Dashing Pounce · Dazing Blow · Dazzling Bullet · Deadly Aim · Death Roll · Death from Above · Deathblow · Debilitating Shot · Demolish Defenses · Demolishing Knockback · Devastating Duelist · Devastating Manifestation · Devastating Spellstrike · Devastating Weaponry · Disarming Assault · Disarming Twist · Discerning Strike · Dismounting Strike · Dispelling Slice · Dispelling Spellstrike · Disrupt Prey · Disrupt Qi · Distracting Explosion · Distracting Spellstrike · Distracting Toss · Divine Rebuttal · Dizzying Spin Dance · Double Shot · Double Slice · Dragging Strike · Draining Strike · Draining Touch (O) · Drive-By Attack · Dual Finisher · Dual-Handed Assault · Dueling Riposte · Duo Dragon Kick · Duo's Aim
- **E** · Earth to Heavens Strike · Elbow Breaker · Electrogenesis · Elemental Artillery (O) · Enchanting Shot · Engraving Strike · Everstand Strike · Exacting Strike · Execution · Exploit Opening
- **F** · Falcon Swoop · Fantastic Leap · Fatal Shot · Faultless Defense · Felling Shot · Felling Strike · Feral Scramble · Feral Toss · Feverish Enzymes · Fiendish Brand · Final Shot · Finish Their Story! · Five Breaths, One Death · Flesh Wound · Flinging Blow · Flying Kick · Focused Shot · Follow-Up Assault · Follow-Up Strike · Forceful Shot (O) · Form Lock (O) · Fumigate · Furious Finish · Furious Vengeance
- **G** · Galloping Launch · Godbreaker · Gods' Palm · Gorilla Pound · Grave Threat · Grievous Blow · Grudge Strike · Gruesome Strike · Guiding Finish · Guiding Shot
- **H** · Haft Beatdown · Halyard Strike · Hammer Quake · Hamstringing Strike · Harrying Strike (O) · Head Stomp · Headshot · Hell-Lancer Shot · Herald the Hunt · Herald's Strike · Hindquarter Kick · History of Violence · Homing Shot · Hunted Shot · Hunter's Aim · Hush
- **I** · Impaling Finisher · Impaling Thrust · Implement's Assault · Impossible Flurry · Impossible Volley · Incorporeal Shot · Incredible Aim · Incredible Ricochet · Indomitable Shot (O) · Induce Imbalance · Infernal Interference · Infiltration Assassination · Instant Return · Instructive Strike · Intimidating Strike · Ivy Playhouse Strike
- **K** · Knock Sense · Knockback Strike
- **L** · Lassoing Lash (O) · Lead by Example · Leaping Hedgehog Strike · Lethal Finisher · Levering Strike · Liberty or Death · Lobbed Attack · Lock Down · Lonely Army · Loose Cannon · Lunge · Lunging Spellstrike
- **M** · Mage Hunter · Magnetic Pinions (O) · Makeshift Strike · Mammoth Charge · Megaton Strike · Meteoric Spellstrike · Might of the Realm · Molten Wire (O) · Momentum Strike · Mug · Mythic Strike
- **N** · Needle in the Gods' Eyes · Not So Fast!
- **O** · One-Inch Punch · One-On-One · Opportune Backstab · Opportune Opening · Opportune Throw · Oversized Throw · Overwhelming Blow · Overwhelming Spellstrike
- **P** · Paired Shots · Paralyzing Slash · Pattern Flight · Penetrating Fire · Penetrating Projectile · Penetrating Shot · Perfect Finisher · Perfect Shot · Phalanx Breaker · Phase Bullet · Pierce the Eye · Piercing Doom · Pin to the Spot · Piston Punch · Pivot Strike (O) · Pluck from the Sky · Positioning Assault · Practiced Opposition · Prescient Parry · Protective Strike · Proud Nail
- **Q** · Quick Bomber · Quick Draw · Quick Reversal · Quick Shot
- **R** · Raise Island · Reactive Strike · Rearing Display · Rebounding Assault · Rebounding Toss · Recharging Flurry · Reel 'Em In · Reflexive Courage · Reflexive Grapple · Release Me! · Reloading Trick · Remote Detonation · Resounding Blow · Restorative Strike · Revealing Stab · Revitalizing Finisher · Ricochet Shot · Ring Their Bell · Rip and Tear · Riptide (Undersea Privateer) (O) · Risky Reload · Rotten Slurry (O)
- **S** · Sailfish Strike · Sawtooth Grapple · Scatter Blast · Second Sting · Seize an Advantage · Set-Up Strike · Sever Magic · Sever Space · Shadowpiercing Charge · Shark Attack · Shatter Defenses · Shattering Spellstrike · Shattering Strike (Monk) · Shoulder Check · Silence the Profane · Silencing Strike · Silk Bracelet · Simultaneous Strike · Siphon Life · Skyseeker · Slam Down · Slay · Slayer's Strike · Sleek Reposition · Slice and Swipe · Smoke Curtain · Snagging Strike · Snakebird's Shadow · Sniper's Aim · Spell Swipe · Spinning Stand · Spirit's Wrath (O) · Spiritual Strike · Split Spellstrike · Springboard · Stab and Blast · Staggering Fire · Stand Still · Startling Appearance (Vigilante) · Stasian Smash · Stay Here! · Strangle · Stumbling Finisher · Stunning Finisher · Stunning Surprise · Subtle Shank · Sudden Leap · Sunder Spell (O) · Suplex · Surgical Shock (O) · Surging Smash · Swipe · Swiping Trace · Sword-Light Wave · Sympathetic Strike
- **T** · Tag Team · Tail Guard · Talon Sweep · Tandem Strike · Tangled Forest Rake · Target of Opportunity · Targeting Finisher · Targeting Shot · Taunting Strike · Telling Blow · Throw and Catch · Tidal Wave · Tiger Slash · Time Dilation Cascade · Titan Swing · Triangle Shot · Trick Shot · Triggerbrand Salvo · Tumbling Opportunist (O) · Twin Feint · Twin Riposte · Twin Shot Knockdown · Twin Takedown · Twin Weakness · Twirling Strike · Twirling Throw · Two-Weapon Flurry · Two-Weapon Fusillade
- **U** · Unbalancing Appearance · Unbalancing Finisher · Unbelievable Interception · Unbreaking Castle · Underhanded Assault · Unerring Runic Attraction · Unfettering Strike · United Assault · Unrivaled Retort · Unseat · Unsteadying Strike
- **V** · Vengeance Strike · Vengeful Strike · Vicious Evisceration · Vicious Swing · Vine Lash (O) · Virulent Strike
- **W** · Warp Path · Wave Dashes Rocks · Weakening Assault · Whirling Clobber (O) · Whirling Grindstone (O) · Whirling Knockdown · Whirling Throw (O) · Whirlwind Spell · Whirlwind Strike · Wild Winds Gust · Wolf Drag · Wrath Against the Divine · Wrath of the First Ghoul · Wukong Extension
- **Y** · You Can't Hide From Us
- **Z** · Zealous Inevitability

#### Azione propria · Solo Movimento (84)

- **A** · Artist's Attendance · Ash Strider
- **B** · Bashing Charge · Burning Jet
- **C** · Cartwheel Dodge · Clear the Way · Clever Gambit · Cycle of Souls
- **D** · Dance of Intercession · Dance of the Galactic Whirl · Daring Act · Dastardly Dash · Determined Dash · Divert Streamflow · Doctor's Visitation · Dodge Away · Dodging Roll · Dragon's Journey (M) · Dream Guise
- **E** · Exploit Blunder · Explosive Leap (M)
- **F** · Farabellus Flip · Figure of the Lunar Embrace · Flying Tackle · Furious Sprint
- **G** · General's Gambit · Ghostly Stride · Glider Form (M) · Grand Dance · Guarded Advance · Guarded Advance (Knight Vigilant)
- **H** · Heaven's Step Offense · Helt's Spelldance
- **I** · Implausible Infiltration (M) · It Was Me All Along!
- **K** · Keep Pace
- **L** · Lead the Way · Leading Dance (M) · Lesson of the Circling Gale · Levered Swing (M) · Lightning Dash (M)
- **M** · Maneuvering Spell · March of Law · My Kingdom, My Blood
- **N** · No Escape · Noble Sacrifice · Now You See Me
- **P** · Peony's Flourish · Pirouette · Pouncing Transformation
- **Q** · Quick Positioning
- **R** · Rain-Scribe Mobility · Rapid Response · Reactive Pursuit · Relentless Stalker (M) · Rippling Spin · Roaring Heart · Roll with it (Kingmaker) · Running Recharge · Running Reload · Running Tackle · Rushing Boar
- **S** · Scattering Charge · Seize Advantage · Shamble · Shielded Attrition · Sonic Dash · Stand for the Fallen · Statement Strut · Sunless Slide · Surface Rush · Swift Elusion
- **T** · Tactical Entry · Tandem Movement · Tap into Blood · Tight Follower · Trample Mimicry
- **V** · Vexing Tumble · Vivacious Afterimage
- **W** · Wall Run · Whirling in the Summer Storm · Wild Dance · Winding Flow
- **Z** · Zealous Rush

#### Azione concessa · Offesa e Movimento (5)

- **B** · Bear Allies' Burdens (O) · Boarding Assault (O) · Break Free (O)
- **M** · Marathon Dash (O)
- **R** · Reap the Field (O)

#### Azione concessa · Solo Offesa (141)

- **A** · A Challenge for Heroes (O) · Accept Echo (O) · Accidental Shot (O) · Aegis of Envy (O) · Amassed Assault (O) · Arrow Splits Arrow (O) · Avoid Dire Fate (O)
- **B** · Banshee Cry (O) · Basic Finisher (O) · Binding Vow (O) · Blazing Conflagration (O) · Blinding of the Needle (O) · Brandish the Gorgon's Gaze (O) · Break the Sun's Legs (O) · Bullet Dancer Stance (O) · Burn out of Time (O)
- **C** · Call Follower (O) · Call Warshard Weapon (O) · Call to Hand (O) · Captivating Charm (O) · Channel Draconic Essence (O) · Channel Elements (O) · Claw Stance (O) · Coiling Serpents (O) · Convocation of Greed (O) · Coughing Dragon (O) · Crash Against Me (O) · Crescent Spray (O)
- **D** · Death Drone (O) · Devise a Stratagem (O) · Direct Follower (O) · Dragon Breath (O) · Draw From the Pages (O) · Drink Blood (O) · Drink of my Foes (O)
- **E** · Eldritch Shot (O) · Elemental Blast (O) · Embrace of Destiny (O) · Engineer's Efficiency (O) · Enter Runewell (O) · Enter Spirit Trance (O) · Entreat Pact (O) · Exhale Poison (O)
- **F** · Feed the Masses (O) · Feral Swing (O) · Fey Jump (O) · Fire in the Hole (O) · Flash of Memory (O) · Fleeting Arc through Heaven and Earth (O) · Flowing Spirit Strike (O) · Flurry of Blows (O) · Flyby Attack (O) · Forced Pact (O) · Fracture Mountains (O)
- **G** · Giant-Felling Comet (O) · Gluttonous Feast (O) · Goblin Jubilee (O) · Guerrilla Assault (O)
- **H** · Harvest Blood (O) · Heaven Rains an Ending (O) · Heavy is the Crown (O) · Hellbreaker Strike (O) · Host of Wrath (O) · Hunt Prey (O)
- **I** · Impromptu Investment (O) · Infiltrator's Draw (O) · Inspired Stratagem (O) · Instant Recovery (O) · Invoke Infernal Bargain (O) · Invoke Infernal Flames (O) · Invoke Infernal Focus (O) · Invoke Infernal Potency (O)
- **J** · Jumping Jenny (O)
- **L** · Launch Fireworks (O) · Lay Down Arms (O) · Liar's Hidden Blade (O) · Liberate Self (O)
- **M** · Manifest Realm (O) · Mark for Death (O) · Mark the Center (O) · Mobbing Assault (O)
- **N** · No Scar but This (O)
- **O** · Objection (O) · Offer Story (O) · Once Bitten (O) · One Moment till Glory (O) · Only You and I (O) · Opportune Riposte (O) · Overflowing Blade (O) · Overwhelming Combination (O)
- **P** · Pacifying Infusion (O) · Patron's Claim (O) · Patron's Presence (O) · Pitch-Perfect Projection (O) · Plant Thirty Barbs (O) · Primal Howl (O) · Puncture Flesh (O)
- **R** · Race the Skies (O) · Rage (O) · Raise the Horde (O) · Raise the Walls (O) · Reactive Strike · Rejoin in Flight (O) · Ringing Challenge (O)
- **S** · Set Explosives (O) · Sever Four Dragonfly Wings (O) · Shake It Off (O) · Share Death's Promises (O) · Shatter Glass (O) · Shed Spirit (O) · Shed the Mortal Skin (O) · Shift Immanence (O) · Skirt the Underworld (O) · Sorshen's Devotion (O) · Spasm of the Berserker (O) · Spell-Woven Shot (O) · Spellsling (O) · Spellstrike (O) · Spiritual Aid (O) · Spit Ambient Magic (O) · Stellar Dance Stance (O) · Stitching Strike (O) · Stonestrike Stance (O) · Strike, Breathe, Rend (O) · Summon Sloth (O) · Survive the Wilds (O) · Swarm Forth (O) · Swift Choreography (O)
- **T** · Talon Stance (O) · Tangle in Riddle (O) · Taunt (O) · Thermal Eruption (O) · Topple the Pillar of Heaven (O) · Transform Ammunition (O) · True Shapeshift (O)
- **U** · Unleash Realm (O) · Unravel the Future (O)
- **V** · Verdant Rest (O)
- **W** · Water Transfer (O) · Weaponsight (O) · Winged Leap (O)

#### Azione concessa · Solo Movimento (4)

- **D** · Dancing Dodge (OM)
- **I** · Intercept Attack
- **P** · Plummeting Roll
- **W** · Warding Shift

#### Azione concessa · Classe senza Offesa né Movimento (78)

- **A** · A Moment Unending · Absorb Magic · Absorb into the Aegis · Administer Ambient Magic · Adopt Persona · Affix a Talisman · Assume a Role
- **B** · Base Kinesis · Bite and Sting · Bless Ally · Blizzard Evasion · Bond with Spirit
- **C** · Call Companion · Call Gun · Cast a Spell · Catharsis · Change Shape · Cleanse Soul Path · Clue In · Cobble Together · Collect Spirit Remnant · Command a Thrall · Consume Flesh · Create Familiar Fulu · Cycle Elemental Stance
- **D** · Daydream Trance · Designate Ally · Devour Ambient Magic · Disarming Interception · Draconic Salvation · Drain Bonded Item · Drain Realm · Drape Ambient Magic
- **E** · Enter Seat Of Power · Entity's Resurgence · Expel Maelstrom · Explode
- **F** · For My House!
- **G** · Glimpse Vulnerability
- **I** · Impersonate · Inevitable Return · Influence Rumor · Intercession Spell
- **M** · Makes Me Stronger · Manifest Soulforged Armament · Mystic Aegis
- **P** · Part the Veil · Protector's Interdiction · Pursue a Lead
- **Q** · Quick Alchemy
- **R** · Remove Head · Repel Ambient Magic · Restore the Moment · Rouse the World · Royal Grace · Runelord's Response
- **S** · Set Free · Settle Emotions · Shift Spell · Sidestep Through Time · Size Up · Slayer's Identification · Solitary Invocation · Speed of Arms · Spin Tale · Spirit Sanctification · Spirit's Mercy · Spread Propaganda · Spread Realm · Starlit Transformation · Swirl Crimson Shroud
- **T** · Tell Me More · Tenacious Stance · Trace Rune · Turn Aside Ambient Magic · Twist Design
- **U** · Ultimatum of Liberation · Upstage

## Primo giro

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
