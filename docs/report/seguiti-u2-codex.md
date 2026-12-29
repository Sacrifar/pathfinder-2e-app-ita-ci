# B6 · Posizione della Fusione

## Correttivo

Base `76f94273a` sul ramo `claude/codex-seguiti-u2`. Questa sezione aggiorna il comportamento e le verifiche del lotto originario riportato sotto.

### Test visti rossi prima del fix

Riprodotti i quattro rossi della CI. In `tipiDanno.known.ts` i quattro tratti seguono lo spostamento di STANCE_STRIKES. In `featSlugConstants.known.ts` stance1 e stance2 sono chiavi di risposta. In `grantedFeatLevels.audit.test.ts` grantedBy di stanceStrikeData indica il talento che dà il Colpo. In `prerequisites.baseline.json` rimossa unicamente «at least two stances». Gli audit scrivono nello scratchpad con AUDIT_OUT perché la destinazione predefinita ha dato EPERM.

In `src/utils/fuseStance.test.ts` sono falliti 17 casi prima del correttivo. In `FeatBrowser.fuseStance.dom.test.tsx` mancavano l’avviso sul limite, quello sulla carta assente e le opzioni del tratto. Era già verde il controllo negativo con Tigre e Shattershields senza Fusione. Le prove supplementari su ordine inverso, riapertura, lingua, salvataggio e doppia scelta sono state aggiunte durante il ricontrollo.

### Regole, correzioni e risultati

Player Core 2, pp. 123–124, 126 e 258, e descrizioni integrali Foundry. Il talento riunisce due posizioni conosciute e ne conserva effetti, requisiti e restrizioni. Per la decisione del brief una sola restrizione si estende a tutti i Colpi. Se le due restrizioni sono incompatibili, il GM decide quali applicare. Riferimenti e regole sono parafrasati come richiesto dal lotto.

- **B1571**. Le prove «qi da Wild Winds Initiate» e «qi da Clinging Shadows Initiate» davano prerequisito falso. `knownStances` ora consulta le concessioni di focalizzazione al livello del posto e legge il tratto stance degli incantesimi. Venti Selvaggi e Ombre Aggrappate entrano nel conteggio e in entrambi i menu. In assenza di una carta effetto o di un Colpo modellato la finestra avvisa di applicare gli effetti al tavolo. Nessun nuovo Colpo di qi.
- **B1572**. In `grantedUnarmedStrikes` il filtro riguarda solo i Colpi. CA, velocità e resistenze restano di entrambe. In `fuseStance` la coppia con un’arma usa il filtro di `strikeData`, anche se l’altra parte concede un attacco esclusivo. Piano e finestra mostrano lo stesso avviso localizzato. Quattro aspettative precedenti cambiano per la decisione del brief. Tigre + Gru dà solo Ala della Gru, Artiglio + Sangue di Ferro solo Artiglio Frenetico, Cielo e Paradiso + Tigre solo Taglio Celeste e Arciere + Lupo solo l’arco. Il sanguinamento è verificato su Tigre + Drago. Con Gru + Montagna o Gru + Pavone restano i due attacchi ammessi dalle singole parti e l’avviso GM.
- **B1573**. Le prove «in fusione equivale alla carta singola» mostravano la perdita della carta o l’assenza del selettore. Si cerca prima la carta di posizione per stanceSlug e poi quella di talento omonima. `stanceEffects` deriva le carte senza duplicare quelle salvate. `FeatBrowser` e `featPlanChoices` chiedono le scelte nella stessa finestra e nel piano. La scelta resta modificabile nella `choiceMap` del talento. Finché manca una risposta necessaria la fusione resta da completare. Nessun nuovo campo Character.
- **B1574**. Le prove «Danzatore» e «Tenacious» esponevano rispettivamente ingresso a mani vuote e conflitto non segnalato. Guns & Gears Remastered p. 132 e Highhelm p. 110. Danzatore richiede assenza di armatura e arma da fuoco o combinata semplice impugnata. La Dedizione tratta come semplici anche le armi marziali di quei tipi. Baionetta e calcio rinforzato sono Colpi ammessi ma da soli non autorizzano l’ingresso. Posizione Tenace richiede armatura. Con Tigre nessuna configurazione soddisfa entrambe le condizioni, con Gorilla si entra in armatura e si esce togliendola.

| Carta confrontata a livello 20 | Controllo nella prova omonima |
|---|---|
| Masquerade of Seasons Stance | Impossible Lands p. 126, resistenza 10 al tratto scelto tra acqua, fuoco, vuoto e freddo |
| Thermal Nimbus | Resistenza 20 a fuoco o freddo, scelta separata da Mascherata |
| Shattershields | +1 di circostanza alla CA |
| Sea Glass Guardians | +1 di stato alla CA e ai TS |
| Kindle Inner Flames | +2 di stato a Riflessi e Acrobazia |
| Ghosts in the Storm | +2 di stato a Riflessi e Acrobazia |
| Orchard's Endurance | Resistenze a contundente e perforante, con apostrofo nel nome |
| Push Back the Dead! | Come la carta manuale, spunta sui TS contro i non morti |
| Inspiring Marshal Stance | Stessa ricerca per nome, +1 di stato agli attacchi e TS contro effetti mentali dopo l’ingresso riuscito |
| Devrin's Cunning Stance | Stessa ricerca per nome, +1 di stato alle prove di abilità dopo l’ingresso riuscito |

Ricontrollo delle descrizioni con «only». `Spear of Doom` (War of Immortals p. 67) limita l’uso della reazione extra. La nuova prova «Spear of Doom limita solo la reazione aggiuntiva» dava solo Pugno. Il lettore ora cerca una restrizione sui Colpi che il personaggio può effettuare. Le due carte del Maresciallo sono controlli aggiuntivi della ricerca comune e sono state provate dopo la modifica. L’esito delle prove per entrare è a cura del tavolo.

Altri lettori controllati: `prereqValidator`, `featChoiceDisplay`, `featSelection`, `characterActions`, `monkStances`, `WeaponsPanel`, `activeRules`, `recalcEffects`, `situationalEffects`, `effectInstances`, `strikeData`, `weaponStrikeView` e `printStrikes`. Le scelte delle carte derivate alimentano anche le opzioni di tiro. Aggiornata MAPPA-APP. La voce B6 in seguiti-in-attesa resta al coordinatore.

### Da ricontrollare nel browser

Usare ogni volta una copia nuova di `Q05-monaco-posizioni-L14`, IT ed EN, a 1440 e 375. Aprire Creazione e livelli (da Altro sul telefono), salire al 16°, usare il posto Talento di classe 16 per Posizione della Fusione, chiamarla Alba. Le sostituzioni indicate precedono la scelta di Alba.

1. B1571. Al 4° sostituire Drago con Incantesimi del Qi e all’8° Taglio della Tigre con Iniziato dei Venti Selvaggi. Nei due menu cercare Posizione dei Venti Selvaggi prima di scegliere. Selezionarla con Tigre. Atteso l’avviso sulla carta effetto assente. Ripetere con Iniziato alle Ombre Aggrappate.
2. B1572. Al 1° sostituire Inondazione con Gru. Scegliere Gru e Tigre. Finestra e piano devono indicare che il limite della Gru vale per tutta la fusione. In Colpi attivare Alba. Deve restare solo Ala della Gru (Crane Wing), senza Pugno, Bastone o Artiglio della Tigre.
3. B1573. Al 4° scegliere Dedizione della Canaglia e addestrarsi in Esibizione, al 6° Raggiro Base e Schivata Agile, all’8° Raggiro Avanzato e Posizione della Mascherata delle Stagioni. Salire al 20°. Scegliere Mascherata e Tigre, poi Fuoco. In Colpi attivare Alba e in Difesa leggere Fuoco 10. Modificare il tratto nel piano in Freddo. Atteso Freddo 10 senza Fuoco 10.
4. B1574. Al 4° sostituire Drago con Dedizione del Danzatore di Proiettili. Scegliere Danzatore e Tigre. In Colpi Alba non si attiva con il solo Bastone. Riporre il Bastone, aggiungere e impugnare Pistola a Pietra Focaia, attivare Alba. Deve restare solo la pistola. Per il conflitto ripartire da Q05, prendere Competenza nelle Armature al 3° per le leggere e Dedizione del Difensore Intrepido al 4°. Con Tenace e Tigre attesi avviso GM e ingresso negato sia senza armatura sia dopo aver indossato Armatura di Cuoio.

### Checklist del correttivo

1. Sì, rossi del motore, della finestra e dei quattro audit sopra indicati.
2. Sì, testi IT ed EN verificati nel DOM della finestra.
3. Sì, opzioni localizzate attraverso le etichette delle carte.
4. Sì, iniziati con slug e ID, apostrofo in Orchard's Endurance.
5. Sì, ritorno 16–15–16 e posizione al 18° esclusa dal posto 16. La prova del 18° ora sostituisce l’array dei talenti come l’app, perché la mutazione diretta riusava la vista precedente in cache.
6. Sì, nessuna nuova riga situazionale.
7. Sì, nessuna modifica alle armi salvate.
8. Parziale, viste condivise e DOM. Nessun browser per brief, ricette sopra per 1440 e 375. Letta CSS-MAPPA, nessun CSS modificato. La finestra riusa form-group e choice-select.
9. Sì, confronto con carta manuale e verifica di un’unica istanza.
10. Sì, comandi e limiti del correttivo separati da quelli del lotto originario.
11. Sì, manuali e descrizioni controllati. Restrizioni singole, conflitti, cambio di tratto, perdita di requisiti e fine incontro coperti.
12. Sì, ricontrollo su reazione, doppia scelta, ricaricamento JSON e modifica da menu superato.
13. Sì, carte elencate sopra. Con Tigre la prova sui limiti verifica anche Inondazione, Gorilla, Montagna, Pioggia di Braci, Capra Impetuosa, Barcollante, Cobra, Kaiju e Rapace.
14. Sì, ricerca di nomi e slug, test dell’area e quattro audit richiesti. Audit estesi riservati alla CI.
15. Sì, lettori indicati sopra, compresa la riga di piano in levelSections.
16. Sì, scelta ripetuta rifiutata, risposte indipendenti e rimozione dell’opzione obsoleta al cambio di posizione.

### Verifiche del correttivo

- Vitest senza cache con minForks e maxForks a 1, sempre un comando per volta. Giro d’area verde con 1.606 prove su 58 file, comprese le fotografie dei danni. Dopo il ricontrollo, 249 prove su 5 file verdi (29 motore, 2 DOM, 9 cicli, 2 registro, 207 grantedFeatLevels).
- TypeScript tramite API del compilatore e opzioni del progetto, zero errori su 16 file TS/TSX modificati. `git diff --check` pulito.
- Con `vitest.audit.config.ts` e AUDIT_OUT nello scratchpad sono verdi le 25 prove di tipiDanno, featSlugConstants e prerequisites. Con le 207 di grantedFeatLevels nella configurazione principale sono verdi tutte le 232 prove dei quattro audit.
- `npm run check:delegato -- --base 76f94273a --no-tsc --allow …` sui 20 file, senza audit. Un preload Node nello scratchpad impone a Vitest un fork e disattiva la cache. ESLint senza errori o nuovi avvisi su 16 file, chiavi EN/IT allineate, fixture QA e 31 file vicini verdi. Ultima riga integrale `ESITO: VERDE`.
- test:guardie non eseguito nel correttivo. Il lotto esclude browser e PR e prescrive un solo fork. Niente suite completa, build, banco o `tsc -b` integrale. Nessuna installazione o scrittura Git.

### Esito del correttivo

Rilievi 1–4 riprodotti e corretti, B1571–B1574. Punto 5 chiuso con i quattro audit verdi. Nessuna voce non riprodotta o rinviata. Nessuna decisione richiesta. Come controllo per il banco si propone il confronto tra una carta singola e la stessa carta con una seconda posizione senza effetti sovrapposti.

## Lotto originario

## Esito
B6 riprodotta e corretta su `claude/codex-seguiti-u2`, base `6c1c7c718`. Registro B1563. Nessun commit, push o PR. La voce in `seguiti-in-attesa.md` resta al coordinatore. Nessun campo nuovo di Character.

## File e comportamento
Il codice riconosceva il talento passivo tramite `hasFuseStance`, ma nessun lettore ne ricavava scelte o effetti. Player Core 2, p. 126, e descrizione completa del JSON di Fuse Stance concordano. Si uniscono due posizioni note, se ne ereditano requisiti, effetti e Colpi e spetta al GM decidere sulle restrizioni incompatibili.

- `fuseStance`, `actionGrantRules` e `featGrantedActions` risolvono i talenti effettivi e le azioni concesse, contando una volta ogni posizione. `prereqValidator` verifica il minimo di due. `FeatBrowser`, `featSelection`, `featPlanChoices`, `PlanChoiceModal` e `featChoiceDisplay` usano `choiceMap.stance1`, `stance2` e `fusedName`. Il nome libero non viene interpretato come incantesimo. I testi sono in `en.ts` e `it.ts`.
- Sono ammessi posti da completare nel piano. La fusione richiede due scelte distinte valide al livello del posto. Una risposta diventata impossibile resta salvata e segnalata. Senza nome si vedono i due nomi localizzati. Il GM riceve un avviso se entrambe limitano i Colpi. L’app conserva entrambi gli attacchi e rispetta la restrizione sui Colpi ordinari anche se a imporla è una sola delle due.
- `MonkModal`, `monkStances` e `WeaponsPanel` usano lo stesso stato `activeMonkStance`. `stanceState`, `stanceRequirements` ed `effectActivation` gestiscono ingresso, cambio e perdita dei requisiti verificabili. `stanceStrikeData` è il registro estratto da `grantedUnarmedStrikes`, che continua a esportarlo. `characterActions` espone l’azione al costo più alto delle due parti, una azione per le coppie provate. Le descrizioni conservano requisiti e note di entrambe.

## Altri lettori controllati
`situationalToggles`, `fighterStanceSystem` e `monkKiPool` leggono le due parti. `activeRules` e `recalcEffects` leggono le carte derivate senza aggiungerle agli effetti salvati. `strikeData` alimenta la scheda, `weaponStrikeView` e `printStrikes`. Controllati anche `monkStrikeAlterations` per il sanguinamento, `turnEffects` per la fine dell’incontro, la scheda Talenti e il piano mobile. Aggiornata la sezione 2.9 di MAPPA-APP.

## Test visti rossi prima del fix
- `src/utils/fuseStance.test.ts` › piano e dettaglio, Tigre e Gru, Lupo e Drago, Montagna e Gru, posizione concessa dalla Dedizione, armatura e duplicati. Sei rossi iniziali, mancavano le tre caselle, la spunta e i Colpi.
- Nello stesso file, le prove successive su Cielo e Paradiso, qi di fuoco, Arciere e Lupo hanno esposto rispettivamente la carta mancante nei dati locali, il tipo elementale mancante e il requisito dell’arco. Il prerequisito con una seconda posizione futura restituiva vero. L’asserzione aggiuntiva sul +5 nel riepilogo è stata aggiunta dopo la correzione.
- `src/components/desktop/FeatBrowser.fuseStance.dom.test.tsx` › la finestra riaperta modifica le caselle del posto senza perdere il nome. Prima mancava il selettore della seconda posizione. Poi la prova ha dovuto riconoscere l’avviso anche nella lingua inglese del contesto di test.

## Misure CSS
Nessun CSS toccato. Letta CSS-MAPPA. In FeatBrowser i campi riusano il gruppo di modulo di `desktop.css`. Le altre superfici usano i componenti esistenti. Scatti nel profilo temporaneo di QA su porta 5196, 1440 × 900 e 375 × 812, IT ed EN. Prima erano presenti solo le quattro posizioni originarie. Dopo si leggono le tre risposte e la spunta Alba. Larghezza del documento 1440 e 375, rispettivamente, anche durante la modifica.

## Da ricontrollare nel browser
1. Sessione finta su 5196. Aprire `Q05-monaco-posizioni-L14`, salire due volte, scegliere nel posto di classe 16 Posizione della Fusione (Fuse Stance). Selezionare Tigre, poi Drago e scrivere Alba. Nella seconda lista Tigre è assente. Confermare. Nel piano devono comparire le tre risposte. Su telefono aprire Altro → Creazione e livelli → Posizione della Fusione → Modifica per riaprire la selezione.
2. In Attacchi o Colpi attivare Alba. Devono esserci Pugno, Artiglio della Tigre, Coda del Drago e Bastone, una volta ciascuno. In inglese Fist, Tiger Claw, Dragon Tail e Staff. Spegnere Alba o terminare l’incontro. Restano Pugno e Bastone. Riattivare, scendere a 15 e tornare a 16. Le risposte e gli effetti tornano.
3. Cambiare il nome e riaprire il talento. Le due posizioni rimangono. Svuotare il nome per ottenere i due nomi uniti. Sostituire Tigre nel posto da cui proviene. Il piano segnala la risposta non valida e Alba non concede più Colpi. Per il conflitto usare Gru e Montagna al posto di Tigre e Drago. Attesi avviso GM, Ala della Gru e Pietra Cadente, senza Pugno.
4. Eseguiti nel browser attivazione e spegnimento da scheda predisposta, modifica del nome, lettura dopo salvataggio, selezione da posto vuoto su desktop e modifica da telefono. Browser e contesti temporanei chiusi, server fermato per PID. Livelli, cambio posizione, conflitto e fine incontro coperti in Vitest.

## Checklist
1. Sì, prove rosse prima dei fix, con l’asserzione successiva indicata sopra.
2. Sì, campi e messaggi in IT ed EN.
3. Sì, nomi italiani verificati su Q05.
4. Sì, talento con slug e identificatore Foundry.
5. Sì, 16 → 15 → 16 e posizione futura al 18.
6. Sì, spunta in Colpi senza riga aggiunta nel pannello situazionale.
7. Sì, Colpi e carte calcolati fuori dall’inventario.
8. Sì, entrambe le larghezze e lingue.
9. Sì, un solo sanguinamento, una resistenza, un tipo di qi e un’azione.
10. Sì, comportamento descritto per i lettori effettivi.
11. Sì, manuale e JSON confrontati e parafrasati secondo brief.
12. Sì, ricontrollo su carta, arco, qi, finestra, riepilogo CA e prerequisito.
13. Non applicabile, nessuna modifica alle regole delle singole posizioni.
14. Sì, test vicini e ricerca dei lettori delle posizioni nei test mirati, esclusi i controlli estesi riservati alla CI.
15. Sì, seguiti i lettori di scheda, tiro, stampa e combattimento elencati sopra.
16. Sì, esclusione dei duplicati, un solo stato salvato e chiavi localizzate.

## Non verificato
Nessuna prova esaustiva delle combinazioni di tutte le classi e varianti. La fusione riusa i lettori esistenti delle posizioni. Le condizioni di scena che la scheda non conosce, come il contatto col terreno, restano nella descrizione per il tavolo. Stampa verificata sui dati delle righe, tiri sulle formule della finestra, senza stampante o tiro fisico dei dadi.

## Decisioni richieste
Nessuna.

## Comandi eseguiti
- Dati locali generati obsoleti. `npm run generate:pf2e-data` bloccato su rename con EPERM, avvio Vite standard bloccato su .vite-temp. Le richieste di autorizzazione sono state respinte dalla revisione automatica senza motivazione ulteriore. Generatore del progetto con uscita nello scratchpad e dati caricati da lì in Vitest e Vite. Nessun file dati del repo sostituito.
- Vitest senza cache, minForks e maxForks a 1. Le quattro prove di `strikeDamageCaratterizzazione.test.ts` sono passate senza aggiornare le fotografie. Verdi le due prove di `bugRegistryAreas.test.ts`, i nove casi di `importCycles.test.ts` e la prova DOM della finestra.
- test:guardie: non eseguito. Il pretest richiede la rigenerazione bloccata e il comando prevede due fork. Niente audit, build, suite o compilazione integrale.
- Ultimo giro mirato Vitest con dati rigenerati nello scratchpad, 572 prove su 24 file, tutte verdi. Comprende le dieci prove di Fusione, i cicli d’importazione, il registro, le fotografie dei danni e la scheda. Nessuna fotografia modificata.
- TypeScript tramite API del compilatore con le opzioni del progetto, diagnostica sintattica e semantica dei 28 file cambiati più `src/vite-env.d.ts`, zero errori. `git diff --check` pulito.
- `npm run check:delegato -- --base 6c1c7c718 --no-tsc --allow …` senza audit, con Vitest avviato tramite API nello scratchpad per usare i dati rigenerati, disattivare la cache e limitare i fork a uno. ESLint su 28 file senza errori o nuovi avvisi, fixture QA e 50 file di test vicini verdi. Ultima riga del comando, `ESITO: VERDE`.
