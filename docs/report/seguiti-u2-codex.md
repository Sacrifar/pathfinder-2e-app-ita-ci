# B6 · Posizione della Fusione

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
