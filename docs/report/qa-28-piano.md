# QA nel browser, blocco 3: piano, incantesimi, innati, altre classi

- Commit provato: `88f0fb8ed722a56623c81626a1f9bc0c53261412`, ramo `claude/qa-28-piano`
- App locale, porta 5193, un solo Chromium. Larghezze 1440×900 e 375×812 (scheda del telefono). Ricette: `docs/report/qa-28-ricette.md`, blocco 3
- Esiti su 28 righe: **18 OK, 10 DIF** (3 alte con la stessa causa, 1 media, 6 cosmetiche), 0 NP, 0 Ricetta errata
- «DIF cosmetica» = l'atteso proprio della riga è soddisfatto, non lo è l'atteso comune (testo tagliato, bersagli da 44 px)
- I nomi `shots/…` indicano gli screenshot; la cartella è nel file di consegna

## Esiti

| Riga | Dove | Esito | Osservato |
|---|---|---|---|
| P1 | 1440 IT, 375 IT | DIF alta | Al 4° «Lancio Esoterico di Incantesimi» non è offerto (0 risultati): vedi D1. Col talento messo in memoria: Paura Grado 1, Invisibilità Grado 2, Eroismo Grado 3, tutti Occulto e 1/1 |
| P2 | 1440 IT, 375 EN | DIF alta | Al 12° il Superiore non è offerto: D1. Coi talenti in memoria: avviso «Fai prima la scelta nel talento o nella capacità.», poi sparisce; Collera Divina e Respiro di Vita sono Divino, 1/1 |
| P3 | 1440 IT, 375 IT | DIF alta | Stesso blocco: D1. Col talento in memoria resta una sola riga: Guarire, Grado 1, Divino, 1/1 |
| P4 | Tutte | OK | 2 azioni 2d4+2 forza, 3 azioni 3d4+3 forza. Azioni, grado e rimozione distinti |
| P5 | 1440 IT, 375 IT | OK | Icona delle azioni separata dalla rimozione, titolo «Approssimare», il trucchetto resta |
| P6 | Tutte | DIF cosmetica | Comportamento giusto: Robustezza → Duro a Morire resta dopo la ricarica senza doppioni; «Rimuovi» su Poliedrico toglie solo Poliedrico e la Dedizione del Mago. A 375 collegamento «Regole» sotto i 44 px: D4 |
| P7 | 1440 IT, 375 IT | OK | Il talento del lignaggio sparisce col lignaggio, la casella torna vuota e si può riempire di nuovo |
| P8 | 1440 IT, 375 IT | OK | Slot Custom al 2°, riempito con Salto Rapido; tolto lo slot sparisce anche il talento |
| P9 | 1440 EN, 375 IT | OK | Il talento compare solo nella casella del Mago; «Rimuovi» e «Svuota» lo tolgono solo da lì |
| P10 | 1440 IT, 375 EN | OK | Senza scelte: 0 salvati e nessuna voce in elenco. Con la classe: una voce (Guerriero, Fighter) |
| P11 | 1440 IT, 375 IT | OK | INT 16 → 18, FOR 18 → 19. Aumento di classe del 1°: attive solo FOR e DES |
| P12 | 1440 IT, 375 IT | OK | Nella seconda casella nessun pulsante scelto, contatore 1/2 |
| P13 | 1440 IT, 375 IT | OK | Furtività 8/8 → 7/8 → 8/8; in scheda Maestro, +18. Scelte di classe e background spente |
| P14 | 1440 IT, 375 EN | DIF cosmetica | Artigianato passa da addestrato a senza addestramento e la casella dell'abilità bonus sparisce; «Grado massimo al livello 7: Maestro» (EN «Max rank at level 7: Master»). A 1440 IT parola spezzata nell'etichetta: D3 |
| P15 | 1440 IT, 375 IT | OK | Anche a 0/1 restano spente FOR, DES e COS; il testo degli Aumenti Graduali nomina Costituzione, Forza, Destrezza |
| P16 | 1440 IT, 375 IT | DIF cosmetica | Accettazione Emotiva porta l'aumento di classe su CAR (INT 20 → 19, CAR 10 → 12), tornando a INT si ripristina. A 375 la tendina taglia l'attributo chiave: D5 |
| P17 | 1440 IT, 375 IT | OK | Nuvole → Brina, riaperta è selezionata Brina. Le lingue prese mancano dalle altre caselle, anche una appena presa (Goblin) |
| P18 | 1440 IT, 375 IT | DIF cosmetica | Dal 4° nessun «Rimuovi» e «Già selezionato»; dal 2° «Rimuovi» svuota solo il 2°, il talento del 4° resta. A 375 «Regole» sotto i 44 px: D4 |
| P19 | 1440 IT, 375 IT | OK | Svuotata la seconda casella, la prima resta libera e utilizzabile e la Dedizione resta |
| P20 | Tutte | OK | A 3/3 l'avviso nomina Orco; con `b` sparisce, con `d` torna; alla fine Orco, Troll, d. Avviso intero in IT ed EN |
| P21 | 1440 IT, 375 IT | OK | «Penalità: -1 · -2 Contro Kyra» accanto al nemico; con lo stesso ID resta solo Goblin; dopo Inizio turno elenco vuoto e Kyra ancora scelta |
| P22 | 1440 IT, 375 EN | OK | «Avanti» porta a 2/96; una copia nel formulario e nessun'altra offerta; «Nessuna formula trovata.» (EN «No formulas found.») |
| P23 | 1440 IT, 375 IT | OK | Livello 9 non comune 350,00 mo; livello 9 comune 250,00 mo |
| P24 | Tutte | DIF media | Nella finestra del Druido la voce manca finché non si ricarica (IT ed EN). In inglese il dettaglio dice «1d6 bleed damage»: D2 |
| P25 | 1440 IT, 375 IT | OK | L'etichetta è «Un'altra Sapienza a tua scelta», senza «es. Guerra». Sapienza (Cucina) resta dopo la ricarica, addestrata (+13); Guerra resta Maestro |
| P26 | 1440 IT, 375 IT | OK | Solo Forma Scavatrice e Stazza Massiccia |
| P27 | 1440 IT, 375 IT | DIF cosmetica | Nella finestra Inganno è «Senza addestramento → Addestrato» (etichetta del glossario); in scheda Addestrato, +11, prima e dopo l'aumento. A 1440 parola spezzata: D3 |
| P28 | 1440 IT, 375 IT | DIF cosmetica | Tre testi corretti: «mentre scavi, scali, voli o nuoti», «alla tua Battuta Pungente», «se usi di nuovo Battuta Pungente con successo». A 375 «Regole» sotto i 44 px: D4 |

## Difetti per gravità

### D1 (alta; P1, P2, P3): i talenti dell'archetipo di classe non sono offerti se la Dedizione è automatica

- **Passi**: `Q19b-investigatore-L9` → 4° → Talento di classe → scheda «Tutti» → cerca «Lancio Esoterico».
- **Osservato**: 0 risultati a 1440 IT e 375 IT. «Prontezza del Detective», che è un normale talento di classe, si trova. Al 12° cercando «Esoterico»: 0 a 1440 IT; a 375 EN compare solo «Palatine Detective Dedication», già presa.
- **Ripetuto** con profilo nuovo sulle fixture e con un Investigatore Esoterico creato dall'interfaccia: stesso esito. Non li offre nemmeno l'Archetipo Gratuito del 4°.
- **Effetto**: un Detective Palatino non può prendere i talenti del proprio archetipo.
- **Punto probabile**: `hasDedicationFor` in `src/utils/featAvailability.ts` legge solo `character.archetypeDedications`. La Dedizione concessa dall'archetipo di classe ne resta fuori: `pruneGrantedDedicationTracking` (riga 811) e `CLASS_ARCHETYPE_DEDICATION_COUNTS_IN_RULE = false` (riga 139) in `src/utils/archetypeDedication.ts`. Il filtro finale è in `getSlotFeats`, `src/utils/featOffers.ts`.
- **Da controllare**: dal codice, lo stesso dovrebbe valere per gli altri archetipi di classe con Dedizione automatica. Provato solo il Detective Palatino.
- **Screenshot**: `shots/P1-1440it-ERR.png`, `shots/P1-375it-ERR.png`, `shots/X2-1440it-ricerca.png`, `shots/P3-375it-offerti4.png`.

### D2 (media; P24): Arma Incontaminata

1. **Il promemoria nella finestra del Druido non compare subito**, a tutte e quattro le combinazioni.
   - **Passi**: `Q16-druido-forme-ordini-L12` → 10° Arma Verdeggiante, 12° Arma Incontaminata → finestra del Druido → Talenti.
   - **Osservato**: ci sono solo Selvocanto e Passo del Lido. Dopo la ricarica della pagina compare Arma Incontaminata, col testo giusto. Ripetuto con profilo nuovo a 1440 IT.
   - **Punto probabile**: `DRUID_FEAT_REMINDERS` in `src/utils/druidGaps.ts`, riga 348, elenca solo lo slug `pristine-weapon`, mentre la scelta salva l'`_id` `nWxNV9pFeBHV671W` fino alla ricarica. Passo del Lido (riga 333) ha entrambi. Hanno solo lo slug anche le voci alle righe 336, 339, 342, 345 e 351 (viste nel codice, non provate).
2. **Il dettaglio inglese del talento dice «1d6 bleed damage»**, non «1d6 persistent bleed damage» (1440 EN, 375 EN).
   - **Fonte**: Player Core, Pristine Weapon, dice «persistent»; il JSON ha `@Damage[1d6[bleed]]`. Il testo italiano e il promemoria inglese sono già corretti.
   - **Punto probabile**: correzione del dato in `errataSystem.ts`, senza toccare `src/data/pf2e/`.

**Screenshot**: `shots/P24-1440it-druido-subito.png`, `shots/P24-1440it-druido-ricaricata.png`, `shots/P24-1440en-dettaglio.png`.

### D3 (cosmetica; P14, P27): «ADDESTRAMEN / TO»

- 1440 IT, finestra «Aumento abilità»: l'etichetta «Senza addestramento» è larga 115 px e va su tre righe spezzando la parola. A 375 IT e in inglese è intera.
- **Punto probabile**: `.prof-badge` nella finestra di `src/components/desktop/SkillIncreaseModal.tsx`, riga 227.
- **Screenshot**: `shots/P27-1440it-n-grado.png`.

### D4 (cosmetica; P6, P18, P28, visto anche in P24): bersagli e testo del selettore dei talenti a 375

- Collegamento «Regole» nel dettaglio di un talento: 76×36 px (EN «Rules» 65×36), sotto i 44. In `src/styles/components.css`, riga 372, il commento dichiara 36 px: è una scelta da confermare o da allineare.
- 375 EN: la scheda «Dedications» del selettore è tagliata (testo 72 px in 63). `src/styles/mobile-character-sheet.css`, riga 640.
- **Screenshot**: `shots/P18-375it-dal4.png`, `shots/P24-375en-dettaglio.png`.

### D5 (cosmetica; P16): attributo chiave tagliato nella tendina della mente subconscia

- 375 IT: «Fantasticheria Vagante (Attributo chiave: CAR)» misura 350 px in 309 e si legge «(Attributo chiav». Tagliate anche Accettazione Emotiva (341) e Sapere Accumulato (319); intera Disciplina Precisa. La parte persa è proprio l'attributo.
- **Punto probabile**: la voce `choice.psychicSubconscious` in `src/components/desktop/CharacterChoiceModal.tsx`.
- **Screenshot**: `shots/P16-375it-mente-tendina.png`.

## Fuori lista

- Elenco dei personaggi con una sola voce: «1 personaggi salvati» (EN «1 saved characters»), chiave `characters.saved`.
- Finestra dei dadi degli incantesimi: titolo rosso scuro su blu scuro, poco leggibile (`shots/P5-375it-dadi.png`).
- 1440 IT, barra in alto: «Lingue» finisce coi puntini quando sono molte. Negli innati anche la durata di Guida è troncata.
- Finestra del lignaggio: il tratto è scritto «Sangue Di Drago», il nome «Sangue di Drago».
- Finestre delle sotto-scelte (Sangue di Drago, Truffatore Magico, Sinergia Distintiva): le voci sono larghe quanto il testo e non quanto l'elenco.
- 1440 IT, seconda Sapienza della Dedizione del Comandante: l'etichetta tocca il campo.
- 375 IT: l'avviso «Livello N: … scelte da fare» copre per qualche secondo il titolo della finestra aperta subito dopo.

## Limiti e cose non verificate

- P1, P2 e P3: la parte dopo la scelta del talento è provata mettendo i talenti nel personaggio in memoria (`mutate`), perché l'interfaccia non li offre. Nessuna fixture modificata.
- Altri archetipi di classe con Dedizione automatica (D1) e altri promemoria del Druido (D2): letti nel codice, non provati.
- Lo screenshot di P28 a 1440 per Battuta Pungente è quello aperto dalla scheda Azioni.
- A 375 px la pagina di Chromium si è chiusa due volte («Page crashed»), sempre dopo quattro o cinque personaggi aperti di fila nella stessa scheda, col server di sviluppo. Le stesse prove, lanciate da sole, sono passate. Causa non indagata.
- Console: nessun errore dell'app nelle prove. L'unico messaggio, un 404 alla prima pagina di ogni lancio, coincide con `/favicon.ico`, che il server locale non ha; durante il caricamento della scheda non c'è alcun 404.
