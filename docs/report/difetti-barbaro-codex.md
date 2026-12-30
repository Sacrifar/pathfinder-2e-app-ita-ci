# Difetti del Barbaro dal banco
## Esito
Corrette le dieci voci assegnate, con il n. 17 limitato alle fonti del Barbaro. Ramo `claude/codex-difetti-barbaro`, senza commit. Rilievi di 396000114 e aggiunta di d09132d3b. Registro B1880–B1889, fonte banco. Aggiornata anche MAPPA-APP.

## File e comportamento
### B1880 · n. 18
In `prereqValidator.ts` le quattro frasi con articolo del catalogo precedono il confronto dei nomi. Altri lettori controllati: `checkSlotFeatPrerequisites` di FeatBrowser, avvisi in `prerequisiteFixedIt`, scelte di classe e Dedizione.
- Scouring Rage, Player Core 2 p. 80, «an instinct that allows you to change your additional damage from Rage to a different damage type». Quattro su dieci, Drago, Spirito, Decadimento ed Elementale, anche a Furia spenta. Il sanguinamento è aggiuntivo. Senza scelta del Barbaro resta l’avviso previsto da prereqClassFeature.
- Entreat with Forebears, Advanced Player’s Guide [p. 139](https://pathfinder2e.org/browse/feats/e-4.html), «The GM is the final arbiter of which creatures match your bloodline». Avviso sulle creature. Bloodline Mutation (PC2 p. 157), «a bloodline based on a specific type of creature». Nelle 18 linee Imperiale e Harrow non identificano un tipo, Ombra può dipendere da un velstrac o da un viaggio planare e resta da verificare. Nessuna modifica al repertorio.
- Esoteric Reflexes, Dark Archive Remastered p. 46 e strumenti pp. 36–41, «an implement that grants a reaction». Amuleto, campana, arma e scudo (Blocco con lo Scudo), compresi gli implementi successivi quando disponibili. Il vecchio elenco di getImplementReactions in thaumaturgeSimpleFeats non alimenta il selettore ed è rimasto invariato.

### Lettori condivisi
Il selettore usa prereqValidator per le quattro frasi e ignora l’articolo iniziale nel confronto per nome. La modifica alle specializzazioni statiche riguarda solo il Barbaro. In situationalEffects cambiano il filtro dell’arma preferita e il TS contro la magia. La gestione dei Colpi condivide le note preesistenti con quelle degli effetti temporanei. classTrainedSkills e secondClassSkills applicano la sostituzione a Bloodrager. Riposo e avanzamento del turno gestiscono due campi opzionali del personaggio, `rageHealingRounds` e `activeRage.firstTurnEnded`. Nessun intervento su slot, Magia del sangue o dati di certificazione.

Le frasi citate vengono dai JSON, i riferimenti di pagina dal confronto con i manuali dove disponibili. Dedizione e Instinct Ability sono in PC2 p. 176, Unarmed in Player Core p. 283 ed Elemental Evolution in Rage of Elements p. 54.

## Test visti rossi prima del fix
- `prereqArticles.test.ts` › Scouring Rage nel posto di 8° e sui dieci istinti al 6°, le due prove sulle 18 linee e la prova di Esoteric Reflexes. Prima 4 rosse, censimento verde. Dopo 137 verdi con prereqAlternative e prereqClassFeature.

- `barbarianBanco.test.ts` › Furia Possente sul primo Colpo e tipo separato sul critico. Entrambe rosse, poi verdi. B1881, n. 1. PC2 p. 73 «when you use Quick-Tempered, the first Strike you make during your first turn deals additional damage equal to your […] Rage damage». Spunta per Colpo in classFeatureStrikes, importo agile o pieno e tipo del Colpo. Il tiro la consuma. La conferma che sia il primo Colpo, anche con dadi fisici o dopo un mancato, spetta al giocatore. turnEffects chiude l’offerta a fine turno, non all’inizio dopo l’iniziativa. Tutti e dieci gli istinti, solo il Barbaro ha il privilegio.

- `barbarianBanco.test.ts` › Superstizione, quattro prove rosse poi verdi. B1882, n. 2. PC2 pp. 76–77 «While raging, you gain a +2 status bonus to all saves against magic» e «you then can't regain HP in this way again for 10 minutes». Uno su dieci. In barbarianRage la cura è pari ai PF temporanei effettivamente ottenuti, limitata al massimo. Un altro serbatoio più alto resta, senza cura. Attesa salvata per 100 round, azzerabile dopo dieci minuti dal promemoria, con Cura Ferite, Rifocalizzare o riposo lungo. Fine incontro non la azzera. In situationalEffects una spunta di stato per TS, vale il massimo. Dedizione da sola esclusa («you don't gain any of the other abilities it grants»), con Instinct Ability dal 6° sì («You gain the instinct ability»). Provati slug e ID, discesa di livello e riapertura dello stato.

- `barbarianBanco.test.ts` › Bloodrager addestra Medicina, rosso e poi verde. B1883, n. 3. War of Immortals p. 60 «trained in Athletics, Medicine, and a number of additional skills equal to 2 plus your Intelligence modifier». classTrainedSkills e secondClassSkills alimentano ricalcolo, proposte e posti anche della seconda classe. Uno dei due casi di sostituzione del numero iniziale, l’altro è Avenger. Verificato il ritorno delle tre scelte salvate inclusa Medicina.

- `barbarianBanco.test.ts` › Bestial Rage, rosso sui 22 animali controllando l’ID del Pugno (isFist include anche le fauci), poi verde. B1884, n. 9. PC2 pp. 74–75 «you gain your chosen animal's unarmed attack (or attacks), but you're unable to use weapons», Player Core tratto Unarmed. grantedUnarmedStrikes conserva gli attacchi senz’armi, strikeData esclude le armi, situationalEffects controlla l’arma preferita. Aggiornate le attese incompatibili in barbarianAnimalInstinct e strikeData.monkStances. L’Orso conserva il Pugno d4, la Gru resta esclusiva. Verificato Berserker’s Cloak.

- `barbarianBanco.test.ts` › Elementale e Elemental Evolution, rossi poi verdi. B1885, n. 8. Rage of Elements p. 54 «regardless of the damage type» e «attacks, spells, and abilities with your elemental trait». Rimosse 11 righe per tipo nei sei elementi in barbarianRagingResistance. Resta la fonte condizionale in recalcDefenses e BarbarianModal. Corrette le sintesi e l’attesa su contundente in barbarianRagingResistance.test. B1886, n. 15 «Whenever you Rage, you can choose that type instead». getRageDamageType verifica il talento effettivo, come la spunta di RageToggle. Con slug e ID, freddo → fuoco → freddo al ricalcolo.

- `barbarianBanco.test.ts` › Ragnatela, Crystal e Forest, fonti delle quattro specializzazioni, rosse poi verdi. B1887, n. 14. PC2 pp. 74–75 «The spider's web attack deals no damage» e «while they have this penalty, they're instead […] Immobilized». Un animale su 22. In barbarianAnimalInstinct il Colpo ha incremento 4,5 m, senza danni anche dal 7°. In WeaponsPanel e stampa l’effetto, su successo e critico la nota con –3 m alle Velocità per un round, poi Immobilizzato fino a Sfuggire contro la CD di classe se colpito di nuovo dalla stessa Ragnatela. Il GM gestisce il bersaglio. B1888, n. 16. PC2 p. 75 «piercing damage and the damage type of your instinct's dragon breath». Due coincidenze su 50, già accorpate nella difesa ricalcolata ma duplicate nel modale. B1889, n. 17. Quattro fonti su dieci in classSpecializations per ClassSpecializationBrowser. Da system.publication.title, Rage of Elements, War of Immortals e #202 per Decadimento e Ligneo.

## Checklist
1. **Test rosso prima del fix** — Sì per ciascun difetto. Il censimento dei quattro requisiti era già verde. Ho aggiunto dopo il fix il controllo DOM dei dieci minuti e precisato la configurazione aria/elettricità con Evolution nel caso di 8° già visto rosso sull’istinto Elementale.
2. **Stringhe in entrambe le lingue** — Sì. Cinque chiavi in en.ts e it.ts, con barbarianLabels per le quattro etichette necessarie anche nei tiri. Provati i testi italiani del Colpo, dei TS, della Ragnatela e del pulsante.
3. **Nomi inglesi nell’interfaccia italiana** — Sì per i testi introdotti. Distanze in metri e titoli delle pubblicazioni in originale.
4. **Slug e _id** — Sì per Instinct Ability, Barbarian Dedication ed Elemental Evolution. I prerequisiti arrivano dai talenti caricati, nessun nuovo identificatore con apostrofo.
5. **Livello** — Sì. Soglie 10/11, 5/6, 14/15, 2/1/2 e prova di riapertura con scelta inattiva.
6. **Righe inerti nel pannello situazionale** — Sì, escluse. Le due nuove spunte vivono solo sui tiri e cambiano il risultato.
7. **Dati calcolati non salvati nell’inventario** — Sì. Pugno, attacchi, CD, note e danni derivano dalla scheda. Nel salvataggio restano le scelte e i tempi.
8. **Desktop e mobile** — Sì nel codice. DesktopCharacterLayout e SheetTabContent riusano WeaponsPanel, ArchetypeRageNotice e i lettori del tiro. Da vedere alle due larghezze.
9. **Doppia applicazione** — Sì, esclusa nelle prove. getWeaponDamageParts dà il +7 ordinario, classFeatureStrikes aggiunge una sola quota opzionale, optionalRollStore la consuma. Superstizione usa il massimo di stato. Verificati anche i due lettori della resistenza.
10. **Corrispondenza del report** — Sì. Confrontati elenco Git, cataloghi e risultati delle prove.
11. **Regola dal manuale** — Sì con il limite APG indicato sotto. Fonti e frasi nelle singole voci, compresi durata, massimo dei PF, cumulo, esiti e tipo separato.
12. **Giro di critica** — Sì. La prima chiusura del turno cambiava anche una vecchia Furia senza timer. Falliva `turnEffects.test.ts` › legacy rage without a timer does not expire. Anche un vecchio timer di tre round offriva il bonus. Ora si richiede un timer del primo turno e si registra la sua fine. Riprovati entrambi e il caricamento.
13. **Estensione ad altri oggetti** — Sì, le quattro frasi e i relativi nomi sono in B1880 e in prereqArticles. Crystal e Forest condividono la regola sul perforante. Nessun altro talento modificato per analogia.
14. **Test di tutta l’area** — Sì per le prove locali pertinenti. Ricerca per import e nomi, 175 file più tre nelle guardie. Attese corrette nei due test sul Pugno e in quello sulle resistenze, con motivazione nelle voci.
15. **Tutte le strade dello stesso dato** — Sì per i percorsi indicati. Altri lettori controllati includono skillTrainingSlots, skillActions, recalcDefenses, getStrikeLine, weaponStrikeView, printStrikes, RageToggle, BarbarianModal, RestModal e longRest.
16. **Collisioni e doppioni** — Sì. ID distinto per la Ragnatela, un Pugno, una sola riga per fonte e spunte distinte. Nessuna nuova chiave di localStorage.

## Da ricontrollare nel browser
Ripetere a **1440 e 375 px** con copie delle fixture in `scripts/qa/fixtures`, in IT ed EN.

- `FT7-barbaro-orso-animal-rage-L8.json`, prima di attivare la forma, entrare in Furia. In Armi cercare Pugno, Fauci e Artiglio, senza armi utilizzabili. Passare al Ragno e verificare Ragnatela con incremento 4,5 m, senza danni. Su successo e critico leggere –3 m per 1 round e il secondo effetto con CD. Verificare anche la stampa.
- Stessa scheda, scegliere Elementale, aria, elettricità, Evolution tagliente. Nel posto di 8° scegliere Scouring Rage. Passare a 1° e tornare a 8°, verificando la sospensione e il ritorno del tagliente. Al 9° con Cos +3 attendersi una sola resistenza 6 per fonte.
- `O3S1-barbaro-spirito-L12.json`, impostare 11°, istinto Furia, spadone. Con Collera Rapida spuntare Furia Possente sul primo danno, +7 oltre al normale +7. Tirare ancora senza riarmare e verificare il solo +7. A fine turno la spunta sparisce.
- Sulla stessa copia all’11° impostare Superstizione, Cos +3, 5 PF e nessun PF temporaneo. Entrare in Furia, verificare 19 PF e 14 temporanei, +2 sui tre TS se contro magia. Terminare l’incontro, riaprire, verificare il blocco della cura fino ai dieci minuti e il ripristino anche dal riposo.
- Nelle specializzazioni verificare le quattro fonti indicate sopra. A livello 1 con Int +0 scegliere Bloodrager e controllare Atletica, Medicina e due posti, poi Furia con tre posti e ritorno delle scelte.
- `FT8-barbaro-drago-dragon-transformation-L18.json`, senza trasformazione, scegliere Crystal poi Forest. Nel modale in Furia verificare una sola riga perforante.

## Non verificato
Nessun browser, suite completa, build, tsc -b, audit o giro del banco. Per Entreat with Forebears non era disponibile il manuale APG in testo, usata la description Foundry. Il giocatore conferma Collera Rapida e primo Colpo anche in caso di mancato. Il bersaglio della Ragnatela e le corrispondenze delle creature per il GM restano da gestire al tavolo.

## Decisioni richieste
Nessuna. Nessun CSS toccato.

## Comandi eseguiti
- Vitest mirato con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache`. Dopo le riproduzioni, 4.288 prove verdi in 175 file in 200,91 s. Gli altri tre file nelle guardie sono situationalRowNames, backgroundPickedSkills e situationalToggles.orphans.
- Diagnostica sintattica e semantica TypeScript mirata ai 29 file TS/TSX, zero errori. `git diff --check` pulito.
- Per mantenere i due fork e disattivare la cache nei figli Vitest dei comandi npm ho usato un preload temporaneo nello scratchpad. Restano invariati file di prova e configurazioni del progetto.
- `npm run check:delegato -- --base HEAD --no-tsc --allow "<32 percorsi del diff>"` senza audit, verde. ESLint senza errori o nuovi avvisi sui 29 file, chiavi EN/IT allineate, fixture QA e 45 file vicini verdi. Nessuna riga di esclusioni del banco o emulatore prodotta da questa esecuzione. Le ultime due righe integrali sono `NOTA tsc: SALTATO (--no-tsc)` e `ESITO: VERDE`.
- Accesso negato a Win32_Process via CIM. La richiesta di autorizzazione per leggere le righe di comando è fallita con `Rejected(approval request failed)`, senza motivo ulteriore. Prima delle guardie ho atteso con Get-Process fino alla chiusura di tutti i processi Node tranne quello inattivo dal giorno precedente.
- test:guardie: verde in 501 s. Un solo `npm run test:guardie -- --skip-audit`. Nella corsa principale 106 file verdi, 6.368 prove passate e 33 saltate da Vitest. Nei tre file isolati delle guardie altre 15 passate. Il test di piano ha scritto avvisi sul localStorage non disponibile in Node per il pacchetto fittizio, senza errori di prova.
- Rimossi i due script temporanei dello scratchpad. In node_modules/.vite restano solo le directory preesistenti del 20 e del 28 dicembre.
