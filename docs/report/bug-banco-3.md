# Banco 3 — Scelte di tre talenti

## Primo correttivo della PR #805

Branch `claude/bug-banco-3`, punta iniziale `3bd5004ae`. La sezione sotto «Consegna iniziale» documenta lo stato precedente. Questa revisione supera l’elenco chiuso delle società e l’esclusione di tutti i Pet concessi.

**Esito del correttivo** — 25 rilievi corretti, 0 falsi, 2 fuori ambito. Banco con 0 eccezioni e 55/55 personaggi al 20° riaperti. 7.239 prove distinte superate, 35 saltate. Nessun commit, push o cambio di branch.

### Rilievi e prove

I casi del piano sono in `src/utils/featPlanChoices.test.ts`, gruppo «Scelte dal testo dei talenti». Le prove del banco sono in `src/certificazione/banco/sessione.cert.test.ts`.

| N. | Esito | Motivo e prova |
|---|---|---|
| 1 | Vero | Oggetto e numero importati passavano alle sei caselle e al riepilogo. Due prove con `migrateCharacter` richiedono valori vuoti, senza migrazione aggiuntiva. |
| 2 | Vero | Passando da Umano a Elfo spariva il genitore dal ricalcolo, restava il marcatore di Medicina. Provati anche la casella vuota e il ritorno a Umano. |
| 3 | Vero | La chiave assente saltava il controllo. Riaperta la vecchia Assicurazione compilata manualmente, ora senza scelta. |
| 4 | Vero | Furtività già addestrata veniva reinserita fra le opzioni. Dopo l’addestramento precedente il piano richiede una sostitutiva e la recupera se torna valida. |
| 5 | Vero | La concessione ammette una nuova Conoscenza. Provata Guerra con le altre abilità disponibili e con tutte e sedici già addestrate. |
| 6 | Vero | Le preparazioni entravano nel confronto. Provati Studi Flessibili con Natura e Tomo con Medicina, prima e dopo il cambio di preparazione. |
| 7 | Vero | Il legame con `grantedBy` Foundry non era riconosciuto. La prova controlla una sola figlia ricollegata e grado 1. |
| 8 | Vero | Gli esempi non esauriscono le società. Provata una terza casella obbligatoria senza suggerimenti e testo libero del GM. |
| 9 | Vero | Friend of the Sea e Pirate’s Pet conservano due capacità ordinarie. Prove con slug e ID, ambiente acquatico fisso per il primo. Restano ai seguiti Scurovisione e Resistente aggiuntive, terza capacità e lista ampliata del Pirata. Familiar ed Elver Pet restano senza caselle. |
| 10 | Vero | Il prefisso del background nascondeva l’origine. Provato Eagle Hunter effettivo, unica opzione Aquila e rifiuto di Gatto. |
| 11 | Fuori ambito | Il vincolo sulle capacità naturali richiede di associare specie libera e capacità. Seguito concordato per il gufo senza Volatore, nessuna modifica. |
| 12 | Fuori ambito | Veloce richiede di distinguere la Velocità aumentata. Seguito concordato per l’animale terrestre con Volatore, nessuna modifica. |
| 13 | Vero | `Invented Skill` creava una competenza. Provati importazione, rifiuto al salvataggio, casella da ricompilare e nessuna Assicurazione. |
| 14 | Vero | Il ritorno anticipato saltava la dicitura di inattività. Provati «Furtività, non attiva» e insieme delle etichette attenuate. |
| 15 | Vero | Due Scurovisioni o due Reti della Campanula perdevano l’etichetta. Verificati nome tradotto, duplicato, casella richiesta e valori estranei di ambiente e capacità. |
| 16 | Vero | Due società già scelte bloccavano lo scambio. Provato lo scambio delle due copie attive senza modificare il personaggio iniziale. |
| 17 | Vero | Il dettaglio non distingueva le società. Invertite due copie con stesso posto e verificata anche la chiusura quando manca la seconda. |
| 18 | Vero | Il glossario prescrive «Rete della Campanula». Verificata la dicitura italiana dopo discesa e risalita di livello. |
| 19 | Vero | Il banco includeva il quah stesso fra gli addestramenti. Provata la seconda scelta esplicita di Medicina. |
| 20 | Vero | Il banco richiedeva Religione anche come sostitutiva. Provata Religione già addestrata e scelta per variante della sostitutiva. |
| 21 | Vero | Il vincolo ignorava il valore esplicito. Dopo Medicina il banco deve accettare Medicina e rifiutare Furtività. |
| 22 | Vero | Una verifica del numero di voci non rilevava lo scambio Natura/Diplomazia. Ora si controllano le sette coppie nel piano e nel banco. |
| 23 | Vero | Ora si verificano i tre suggerimenti e i dieci identificativi di entrambe le capacità. La rimozione di Uccello e Roditore faceva passare il vecchio test. |
| 24 | Vero | Il test precedente usava due copie attive. Ora la copia al 2° deve rispettare la società salvata al 4°, anche digitata in italiano. |
| 25 | Vero | Aggiunto il controllo intermedio su Medicina e Furtività prima dello svuotamento. |
| 26 | Vero | Alla prova negativa sul famiglio si aggiunge il caso positivo di Addestramento Generale con entrambi gli identificativi. |
| 27 | Vero | Aggiornata la riga di `valueLabel` in MAPPA-APP §2.9, confrontata con i produttori del piano. |

### Test visti rossi prima del fix

Nel piano, rossi sui casi 1–10 e 13–18 indicati nella tabella. Per il 7 il marcatore valeva 2. Nel banco, tre rossi «Quah esplicito» su 19–21. Per il 20 corretto prima il nome di ingresso dell’addestramento in `religion` e verificato il rifiuto della seconda richiesta di Religione. Per 22–26 simulate e poi rimosse le cinque regressioni della revisione, otto prove rosse su otto. Il 27 è documentale.

Altri tre rossi nel piano prima delle rispettive correzioni. «Secret Speech scambia le società» non offriva il suggerimento esplicito, «ritrova una sola Assurance» dava grado 2 su una scheda con entrambe le figlie già presenti e «assegna Assurance alla nuova Conoscenza» perdeva il marcatore se la figlia precedeva il genitore. Nel banco «Quah esplicito con variante Conoscenza» richiedeva Assicurazione per la categoria generica prima di scegliere la specialità.

### Regole e lettori

Lette per intero le descrizioni Foundry. Per Quah Bond, Secret Speech, Pet e Familiar valgono gli estratti della consegna iniziale. Il volume di Secret Speech manca fra i manuali locali. Nessuna discordanza sulle scelte oggetto del correttivo. La differenza già segnalata sugli attacchi del Pet non riguarda le scelte. La ricerca su Archives of Nethys non ha restituito una pagina verificabile, quindi non ne traggo conclusioni sugli attacchi.

- *Player Core* pp. 240, 252 e 259. Ogni specializzazione di Conoscenza è un’abilità distinta. Assurance richiede «Choose a skill you're trained in.» Il Pet ha due capacità ordinarie. *Player Core* p. 64, General Training (`general-training`), «You gain a 1st-level general feat.» Il tipo di animale rimane a scelta quando il giocatore sceglie Pet.
- *Lost Omens Character Guide* p. 12. Il quah fa ottenere addestramento e Assicurazione sulla stessa abilità. Verificate le sette associazioni sul testo. *Player Core 2* p. 106, Flexible Studies (`flexible-studies`), «As this proficiency is temporary, you can't use it as a prerequisite for a permanent character option like a skill increase or a feat.» *Dark Archive Remastered* p. 40, Initiate Benefit (Tome), «Since these proficiencies are temporary, you can't use them as a prerequisite for a skill increase or a permanent character option like a feat.» Entrambe le preparazioni restano efficaci sulla scheda e vengono escluse nella vista senza il talento.
- *Lost Omens High Seas* pp. 18–19, Friend of the Sea (`friend-of-the-sea`), «Your pet must be aquatic, and it gains the darkvision and tough abilities in addition to the two abilities you normally choose for a pet.» Pp. 92–93, Pirate’s Pet (`pirate's-pet`), «Your pet gains an additional pet ability». In entrambi i casi restano le due scelte ordinarie.
- *Lost Omens Tian Xia Character Guide* pp. 12–13, Eagle Hunter (`dy0D2mkooBgt06VW`), «you can use these feats only to gain and train eagles». *Howl of the Wild* p. 19, Elver Pet (`elver-pet`), «Instead of the normal choice of pet abilities». L’anguilla sostituisce le scelte ordinarie.

Altri lettori controllati: `characterRecalculator` e `ignoredFeats` per la stirpe, `grantOwnership` e `featSkillEffects` per le concessioni, `dedicationAnalyzer`, `featPlanChoicePreview`, `featPlanCache`, `PlanChoiceModal`, `levelSections`, `LevelSidebar`, `FeatsPanel`, `MobileCharacterSheet`, `campiSalvati` e `verificaPiano`. Le società si confrontano senza distinguere maiuscole e spazi ripetuti. Lo scambio è disponibile fra due copie attive con nomi univoci. Le società future restano riservate.

File aggiuntivi motivati dal brief. `src/utils/featDetailKey.ts` è il punto che risolve la copia aperta al rilievo 17. `src/data/i18n/feats.it.json` contiene la descrizione italiana di Discorso Segreto, da allineare al menu e al glossario per il 18. Nessuna modifica ai dati Foundry.

### Controlli del correttivo

- Vitest con minimo un fork e massimo due, un comando per volta. Primo giro integrato 660/661. Nella nuova prova del testo libero avevo usato una copia già compilata per verificare il rifiuto di un doppione. Il requisito di scambio la rende invece una destinazione valida. Verificato il rifiuto su una quarta copia vuota e lo scambio su due copie compilate.
- Giro mirato successivo 687/687 in 33 file, 76,73 s. Comprende le prove del piano e delle etichette, il dettaglio, le concessioni, il Tomo, il limite del famiglio, i lettori di livello, il registro delle eccezioni e `src/utils/importCycles.test.ts` (8/8).
- Banco mirato 6/6 in 99,76 s sui tre talenti e sui tre comandi espliciti. Poi 4/4 in 23,66 s sui comandi espliciti, compresa la variante Conoscenza.
- Candidato hook: `Get-CimInstance` negato in sandbox → confrontare due letture di `Get-Process` come da `docs/lezioni/shell-comandi.md`. La richiesta di autorizzazione non è andata a buon fine. Prima delle guardie risultava solo il processo Node del 13 dicembre, CPU invariata a 0,25 s.

- test:guardie: verde in 624 s. Configurazione principale 6.047 verdi, 32 saltati nelle fixture QA. Audit 195 verdi, 3 saltati nel campione del testo italiano. Isolati 14 verdi. Totale 6.256 prove eseguite su 113 file.
- `npx vitest --run --config vitest.cert.config.ts src/certificazione/banco/sessione.cert.test.ts` con i limiti indicati sopra, 72/72 in 629 s. Seme 1 in 506,50 s, 35 Ladri e 20 Bardi al 20° con riapertura. Registro `eccezioni.json` vuoto e nessun nuovo rifiuto.
- `npx tsc -b --noEmit` e `npx eslint` sui dieci file TypeScript modificati, entrambi con codice di uscita 0. `git diff --check` pulito.
- Altri 16 file di test su Assicurazione, selezione e ripetibilità dei talenti, Studi Flessibili, competenze, famiglio, mobile e stampa. 427/427 in 53,35 s.
- Conteggio delle prove distinte — 6.256 + 687 + 72 + 427 meno 203 comuni a guardie e mirati. I file comuni sono `rawFeatsReads.audit.test.ts` (11), `featLevelReaders.audit.test.ts` (9), `importCycles.test.ts` (8), `itDictionaryEnglishScan.test.ts` (4) e `banco/piano.test.ts` (171). Escluse le ripetizioni dei filtri mirati.

### Checklist del correttivo

1. **Rossi** — Sì, casi e simulazioni nella tabella e nel paragrafo sulle prove rosse.
2. **Testi bilingui** — Sì, Aquila e suggerimento di scambio in EN e IT, prove su entrambe le lingue.
3. **Italiano** — Sì, glossario applicato anche alla descrizione, riepiloghi tradotti per i doppioni.
4. **Identificativi** — Sì, slug e ID, incluso l’apostrofo del Pirata e il prefisso del background.
5. **Livello** — Sì, conservazione delle scelte future e ripristino degli effetti.
6. **Pannello situazionale** — N.a., nessun nuovo effetto situazionale.
7. **Inventario** — N.a., nessuna modifica.
8. **Desktop e mobile** — Sì per i dati e i test dei componenti. Nessuna sessione browser.
9. **Doppia applicazione** — Sì, verificati figlia importata, doppione già salvato e Assicurazione indipendente.
10. **Report** — Sì, risultati contati sulle esecuzioni concluse e confrontati con lo script delle guardie.
11. **Manuali** — Sì per le fonti disponibili, eccezione indicata per Secret Speech. Nessuna modifica a durata, tiri o gradi di successo.
12. **Advisor** — N.a., strumento assente, nessuna consultazione.
13. **Estensioni** — Sì, concessioni di Pet documentate singolarmente sopra.
14. **Test dell’area** — Sì, ricerca per nome, identificativo e chiavi. Il vecchio test che vietava una società sconosciuta ora verifica il divieto del doppione, secondo il brief.
15. **Lettori** — Sì, elencati sopra.
16. **Collisioni** — Sì, copie della società, capacità duplicate e legame fra Assicurazione e Quah Bond.

### Limiti e seguiti del correttivo

Nessuna prova visiva a 1440 o 375 px, nessuna modifica al layout. Sono coperti dai test i dati del piano, i riepiloghi e l’identità del dettaglio. Restano ai seguiti le parti del 9 indicate in tabella, l’11 e il 12. Nessuna decisione richiesta.

Non eseguiti suite generale, build, CI o deploy. `check:delegato` non eseguito perché `scripts/check-delegato.mjs:202` imposta tre fork e il brief ne consente al massimo due. Eseguiti separatamente i controlli richiesti, incluse le fixture QA nelle guardie.

Candidato strumento — una prova parametrica che confronti la competenza ottenuta, la casella obbligatoria e la scelta concessa anche dopo aver cambiato la fonte di addestramento.

## Consegna iniziale

## Esito

Tre lacune chiuse su `claude/bug-banco-3`, base `d4bb720cd`. Registro da 16 a 0. Seme 1 con riapertura al 20° per 35 Ladri su 35 e 20 Bardi su 20, nessun nuovo rifiuto. Nessun commit, push o cambio di branch.

Durante i controlli `origin/claude/cert-l6` è avanzato a `c4033cf51`. Modifica anche `featPlanChoices.ts`, `sessione.ts` e `sessione.cert.test.ts` per le pulizie delle scelte dipendenti e la sintonia. Spostate le costanti locali lontano dalla nuova tabella remota. Non integrato il commit altrui, verifiche sulla base del brief.

## File e comportamento

- **Secret Speech** (*Pathfinder #147, Tomorrow Must Burn*, pagina non disponibile nei manuali locali). «Choose a secret society (such as the Lacunafex or the Bellflower Network).» «You learn the secret speech of a different society each time.» Elenco chiuso ai due esempi come da brief. Il piano controlla le altre copie anche al salvataggio, comprese quelle future.
- **Pet** (*Player Core* p. 259). «A Tiny animal of a type you choose», «You can choose to instead have an aquatic pet», «When you gain your pet, choose two of the following abilities.» Tipo libero con i tre esempi, ambiente e due capacità diverse fra dieci. Le capacità naturali obbligatorie dipendono dalla specie dichiarata e restano al tavolo. Il .txt concorda sulle scelte. Sugli attacchi, fuori perimetro, il .txt vieta i Colpi e Foundry limita le azioni di attacco a Escape e Force Open. Nessuna modifica a questa regola o consultazione esterna.
- `featPlanChoices.ts` salva le scelte sulla voce del talento. `featChoiceDisplay.ts` ne mostra le etichette del piano. Testi in `en.ts` e `it.ts`. In `choiceMenusItalian.test.ts` Lacunafex è un nome proprio identico nelle due lingue, come nella traduzione esistente.
- Il produttore del piano passa il nome della specie in `valueLabel`. La funzione pura `buildLevelSections` in `src/components/desktop/levelSections.ts` usa il valore fornito anche per un testo libero, prima della formattazione delle Conoscenze. Nessuna regola di talento nei componenti React.
- Il Pet ordinario si sceglie direttamente o tramite una scelta libera di talento. Le concessioni fisse di Pet hanno regole proprie e restano fuori da queste quattro caselle. Ad esempio *Familiar* (`familiar`, «You gain a familiar.») usa internamente GrantItem Pet. Verificato con slug e ID nel test «il Pet interno di … non chiede un secondo animale».
- **Quah Bond** (*Lost Omens Character Guide* p. 12, confermato nel .txt). «You gain the trained proficiency rank in the skill listed for your quah (or another skill of your choice, if you're already trained in that skill).» «You gain the @UUID[Compendium.pf2e.feats-srd.Item.Assurance] skill feat in that skill». Le sette associazioni sono in `featSkillGrantWalk.ts`. `featSkillGrants.ts` usa la sostitutiva libera e `recalcAbilitiesSkills.ts` lega la copia concessa all'abilità ottenuta. Nessun secondo menu per quella copia. La scelta sostitutiva resta salvata se si modifica l'addestramento precedente e torna attiva ripristinandolo.
- In `src/certificazione/banco/sessione.ts` il copione risponde alle caselle effettive e verifica la concessione legata. In `sessione.cert.test.ts` le tre attese di assenza sui 16 personaggi diventano prove di scelta e riapertura. Rimossi i 16 casi in `eccezioni.json` e portato `NUMERO_VOCI` a zero in `eccezioni.test.ts`.

Altri lettori controllati: `featPlanChoicePreview`, `featPlanCache`, `PlanChoiceModal`, `levelSections`, `FeatsPanel` condiviso con mobile, `grantOwnership`, `dedicationAnalyzer`, `featSkillEffects`, `MobileCharacterSheet`, `campiSalvati` e `verificaPiano`. Aggiunte le due righe in `docs/MAPPA-APP.md` §2.9.

## Test visti rossi prima del fix

`src/utils/featPlanChoices.test.ts` › Scelte dal testo dei talenti. Cinque rossi su cinque in 21,68 s, tutte le offerte vuote. Secret Speech con due copie, Pet e Quah Bond ciascuno con slug e ID Foundry.

Altri quattro rossi in 20,86 s nello stesso gruppo, prima dei rispettivi correttivi.

- «il piano mostra la specie del Pet senza trasformarla in una Conoscenza» riceveva «Conoscenza (Cat)» e «Conoscenza (Cavalluccio Marino)».
- «il Pet interno di … non chiede un secondo animale» riceveva quattro caselle, sia con `familiar` sia con `bcxIg7wi8ZAhvhOD`.
- «svuotare il quah toglie la sola Assurance concessa e lascia intatte le altre copie» conservava Medicina oltre a Furtività.

Le tre prove di sessione riscritte avevano già documentato il difetto. Non ripetuto il giro rosso del seme precedente.

## Comandi eseguiti

Comandi in sequenza. Vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`.

- `npm run generate:pf2e-data` riuscito. Vitest mirato su Secret Speech e Pet, 3/3 in 21,63 s. Primo giro su piano, concessioni di abilità, menu italiani, limite dei famigli e cicli di importazione, 87/87 in 37,97 s.
- `npx vitest run --config vitest.cert.config.ts src/certificazione/banco/sessione.cert.test.ts` ha superato 65/65 in 702,44 s, inclusi 560,92 s per il seme 1. Successivi correttivi limitati a presentazione della specie, concessioni fisse di Pet e svuotamento esplicito del quah, casi assenti nel copione.
- `npx vitest run` con i filtri `src/utils/featPlanChoices`, `featChoiceDisplay.test.ts`, `FeatsPanel.choices.test.tsx`, `levelSections`, `featSkillGrantWalk.test.ts`, `choiceMenusItalian.test.ts`, `familiarAbilityLimit.test.ts`, `importCycles.test.ts`, `banco/piano.test.ts` ed `eccezioni.test.ts` ha superato 594/594 in 27 file in 73,10 s. Inclusi 165 controlli del registro e 8 sui cicli.
- Primo `npm run test:guardie` rosso in 631 s. In `itDictionaryEnglishScan.test.ts` documentato il nome proprio Lacunafex come nel controllo dei menu. Dopo il rilievo di `featLevelReaders` i due lettori di Quah Bond usano `getEffectiveFeats`. Per `featSlugConstants` l'elenco delle società sembrava un elenco di talenti. Ora ogni opzione dichiara valore e chiave di traduzione. Nessun cambio alle liste dei lettori o degli slug ammessi.
- `npx tsc -b --noEmit` e `npx eslint` sui 14 file TypeScript modificati superati. `git diff --check` pulito.
- Ripetuto il giro mirato dopo le correzioni con `itDictionaryEnglishScan.test.ts` e `featLevelReaders.audit.test.ts` aggiunti ai filtri precedenti, 607/607 in 29 file in 67,98 s.
- test:guardie: verde al secondo giro, 622 s. Configurazione principale 6.047 verdi e 32 saltati nelle fixture QA, audit 195 verdi e 3 saltati nel campione del testo italiano, isolati 14 verdi. Totale 6.256 prove eseguite e superate su 113 file, 35 saltate.
- Ripetuta la sessione con `vitest.cert.config.ts` sul codice finale, 65/65 in 749,20 s. Seme 1 in 603,47 s, 55/55 al 20° con riapertura, nessun rifiuto.
- Totale **6.736 prove distinte eseguite e superate**, 35 saltate. Da 6.256 + 607 + 65 si sottraggono i quattro file comuni alle guardie e ai test mirati, cioè `piano.test.ts` (171), `featLevelReaders.audit.test.ts` (9), `importCycles.test.ts` (8) e `itDictionaryEnglishScan.test.ts` (4).

## Checklist

1. **Rossi** — Sì, nove casi unitari prima dei rispettivi fix.
2. **Stringhe bilingui** — Sì, 22 chiavi in entrambe le lingue, menu e riepiloghi italiani verificati.
3. **Italiano** — Sì, etichette tradotte e nomi propri ripresi dalle descrizioni italiane.
4. **Identificativi** — Sì, slug e ID per tutti e tre i talenti.
5. **Livello** — Sì, discesa e risalita per i tre talenti. La sostitutiva viene rivalutata sul livello dello slot.
6. **Pannello situazionale** — N.a., scelte permanenti.
7. **Inventario** — N.a., nessun dato sugli oggetti.
8. **Desktop e mobile** — Sì per i lettori condivisi. Nessuna prova visiva.
9. **Doppia applicazione** — Sì, il grado arriva solo dal percorso delle concessioni e il marcatore dalla copia di Assurance. Verificata anche una copia indipendente.
10. **Report** — Sì, conteggi dai risultati di Vitest.
11. **Manuali** — Sì per Pet e Quah Bond. Per Secret Speech disponibile solo il JSON. Nessun tiro o durata modificato.
12. **Advisor** — N.a., assente.
13. **Altri oggetti** — N.a., nessuna estensione delle regole ad altri talenti.
14. **Test dell'area** — Sì, ricerca per nome e ID, incluse le prove del piano e del limite del famiglio.
15. **Lettori** — Sì, vedi elenco sopra.
16. **Collisioni** — Sì, società fra copie, capacità fra caselle, concessione distinta da Assurance indipendente e Pet interno del famiglio.

## Advisor

Nessuna consultazione, strumento assente.

## Da ricontrollare nel browser

Nessuna modifica di layout. I valori mostrati sono coperti sui dati delle righe condivise del piano e della linguetta Talenti. Nessuna nuova fixture o sessione browser.

## Non verificato

Nessun altro seme completo, suite generale, build, CI o deploy. `check:delegato` non eseguito perché `scripts/check-delegato.mjs:202` impone tre fork. Le verifiche mirate e le guardie usano due fork. Non modificato lo script.

## Decisioni richieste

Nessuna per il perimetro del brief. Pet resta sulla riga del talento. Per una scheda con PF, velocità, sensi e comandi servirebbero un tipo separato in `types/character.ts`, calcolo delle statistiche, gestione in `PetAddModal`, `PetsPanel` e stampa. Non implementati i casi speciali concessi da altri talenti, né capacità aggiunte dal GM.

## Lezione nuova / Candidato strumento

Lezione nuova: `docs/lezioni/shell-comandi.md` — `Get-CimInstance` negato in sandbox può produrre un falso zero. Controllati CPU e memoria dei processi Node con `Get-Process` prima delle guardie. L'unico processo rimasto era inattivo dal 13 dicembre.

Candidato strumento: una prova del piano che confronti il valore in una casella di testo con il riepilogo mostrato in entrambe le lingue rileverebbe un nome libero convertito in Conoscenza.
