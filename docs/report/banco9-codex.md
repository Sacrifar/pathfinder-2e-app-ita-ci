# Banco 9

## Esito

Completate le nove correzioni B1710–B1718 su `claude/codex-banco9`, senza commit né push. Verdi i tre casi certificati, i 18 file ordinari del banco, tutti i gruppi delle guardie dopo il rilancio descritto sotto e il controllo di consegna. Per Faerie Fire resta provvisoria la scelta «Luminescenza».

## Revisione su `claude/unione-30` dopo il merge

- B1719 (B1713). Il Piano usa `getHeritageById` e `getAncestryById` di `src/data/index.ts`. Verificati i testi del catalogo per 29 opzioni di cinque talenti, rispettivamente 8, 8, 5, 4 e 4 per Elf Atavism, Chosen of Lamashtu, Awakened Yaoguai Heritage, Late Awakener e Secondary Adaptation. Anche Stirpe Acquisita (Adopted Ancestry, «Choose a common ancestry or another ancestry to which you have access») recupera la descrizione per tutte le 54 opzioni tramite il nome inglese quando il valore è uno slug. Valori salvati e filtri invariati.
- Altri lettori controllati: in `optionSource` talenti e incantesimi ricevono già `rawDescriptionIt` dal loader. Specializzazioni, scuole, capacità del famiglio e fonti delle Dedizioni hanno testi propri. Per le 37 fonti della prova di contenuto il test abbina le opzioni per casella e valore, segnalando anche descrizioni inglesi ripetute in italiano. Per i due tipi corretti confronta direttamente il testo con quello del catalogo.
- B1720 (B1714). `npm.cmd run generate:former-names` ha aggiunto solo `Luce Rivelatrice|Faerie Fire`, verificato sul cambio del 29 dicembre da Luce Rivelatrice a Luminescenza. Ora 293 nomi precedenti di incantesimi, impronta `423933b81d5a5cfb`. Invariati talenti, azioni e condizioni. Il catalogo e la scheda su tutte le tradizioni trovano prima Revealing Light e poi Faerie Fire con la nota del nome precedente, una volta ciascuno.
- B1721 (B1711). Per l’equipaggiamento, dopo i nomi attuali esatti, `searchCatalog` dà precedenza ai prefissi che corrispondono solo a un alias. Cercando «staff of» in Armi si vede Fluid Form Staff tramite Staff of Transmutation entro le 50 voci. Verificate anche le ricerche Bastone, Staff e «lam».
- Limiti concordati. Invariati gli otto testi delle creature. Invariata Buckler Dance (Player Core 2 p. 167, «You are wielding a buckler»). Il Gauntlet Buckler ha base distinta e il testo lo descrive come «buckler-sized». Il tratto Foldaway richiede di aprirlo e limita l’uso della mano (Treasure Vault Remastered p. 218). I dati degli scudi personalizzati non distinguono il brocchiere con un campo dedicato. Il solo nome libero non permette di verificare il requisito.

## File e comportamento

- B1710. `turnEffects` spegne solo il flag manuale all’inizio del turno, alla chiusura dell’incontro e nel riposo che già passa da lì. `longRest` perde il doppione. `shieldStats` e `DefensePanel` distinguono lo stato effettivo dalla spunta. `stanceState` legge anche una posizione fusa. La copertura cade al ricalcolo se lo scudo si abbassa davvero. Nessuna riscrittura dell’oggetto. Aggiunte le due carte mancanti in `effect-library.json`, requisiti in `stanceRequirements`, motivo di esclusione in `fuseStance` ed EN/IT, rimozione dell’atomo già gestito da codice in `errataSystem` e indicazione del lettore in `ruleCoverage`.
- B1711. `searchCatalog` mette prima i nomi attuali uguali, poi i prefissi in entrambe le lingue, poi gli altri risultati. Mantiene filtri e ordine interno. Si applica prima dei limiti di armi, libro del Bardo, incantesimi, incantesimi personalizzati e talenti. Armature, scudi e oggetti non hanno quel taglio ma usano le stesse priorità.
- B1712. `fixKnownClassFeatureDescription` espande le sole chiavi del repertorio, conservando i gruppi per classe e i sottotitoli. Fonti confrontate con l’italiano in `_comuni.ts` e con i manuali Player Core pp. 96–97, Player Core 2 pp. 130–131 e 146–147, Dark Archive Remastered righe 474–520 e Impossible Magic righe 4436–4506. Il JSON contiene solo chiavi come `SpellRepertoire.bard.PartOne`.

- B1712 ha reso leggibili anche all’inventario 15 frasi di scelta. Registrate in `scelteTesto.ts` dopo la revisione, tre frasi per classe. La prima classificazione come casella aggiuntiva dava «scelte senza fonte». Il copione del Bardo ha già l’azione `repertorio` a ogni livello in `azioni.ts`, che in `sessione.ts` sceglie tutti gli incantesimi disponibili. Non esiste una seconda scelta del privilegio. Nessun cambiamento a scenari, confronti, valori attesi o filtri.
- B1713. `featPlanChoices` risale al contenuto con il tipo della domanda e la fonte disponibile (ID, slug, nome o specializzazione). Verifica il contesto per evitare omonimie con armi, sensi e domini. Anche le scuole aggiuntive hanno il proprio catalogo. Per la terza capacità del Pet legge solo le sei voci aggiuntive dal catalogo dei famigli.
- B1714. Distinti `HRb2doyaLtaoCfi3` e `0qaqksrGGDj74HXE` in `spells.it.json`, rimossa l’eccezione in `nomi-duplicati-whitelist.json`. Allineati i riferimenti a Faerie Fire in `feats.it.json`, `equipment-combat.it.json`, `criticaldeck.it.json` e nel glossario. Conservati i rimandi alla versione Remaster, compresi quelli del bestiario.
- B1715. `InnateSpellsTab` mostra la testata comune solo per righe innate che la usano. Il criterio per le statistiche degli oggetti segue quello della stampa. Il blocco neutro di `recalcSpells` rimane invariato.
- B1716. In `richDescription` i separatori interni p, br e hr lasciano uno spazio entro la voce di elenco. In Critical Debilitation la frase «The target attempts a fortitude save» e i quattro esiti restano in un solo li. Il renderer conserva le etichette dei quattro gradi.
- B1717. `levelSections` preferisce l’HTML nella lingua scelta e conserva il testo dinamico di Spit Ambient Magic. Prova con la lista a due voci di Quick Alchemy, azione concessa dalla Dedizione da Alchimista.
- B1718. `characterActions` usa il catalogo della classe per Manifest Eidolon e Share Senses anche con Dedizione. Rimangono origine del compagno, tratto di tradizione ed esclusione di Act Together. Al 19° la Dedizione da sola non ottiene il costo ridotto della classe. Impossible Magic pp. 64–65, 69 e 91, azioni, Instant Manifestation e Summoner Dedication.

Altri lettori controllati: CA, Difesa, Andare in Copertura, offerte, implemento, effetti di turno e di riposo, lista dei talenti, browser di equipaggiamento e incantesimi, creazione di oggetti ed effetti, libro dell’Eclettico, gruppi condivisi dei privilegi, Piano, pannelli incantesimi e stampa, scheda dei mostri, dettaglio e stampa delle azioni. Nessun CSS o nuovo className.

### Regole dello scudo

| Fonte | Frammento JSON | Prova in `stanceEffectsL6.test.ts` |
|---|---|---|
| Raise a Shield, `raise-a-shield`, Player Core p. 419 | until the start of your next turn | Fine turno, inizio turno, fine incontro, PF, copertura e immutabilità |
| Cenotaph Stance, `cenotaph-stance` | always having the required shield raised | Copertura conservata, rottura e implemento |
| Paragon’s Guard, `paragons-guard`, Player Core p. 149 | constantly have your shield raised | +2 con scudo d’acciaio fino a fine posizione |
| Buckler Dance, `buckler-dance`, Player Core 2 p. 167 | constantly have your buckler raised | Bonus del brocchiero fino a fine posizione |
| Shield Paragon, `shield-paragon`, Player Core 2 p. 99 | wielding your chosen shield, it is always raised | Scudo benedetto, 20 → 19 → 20. Come per Blessed Shield l’app identifica quello scelto con lo scudo impugnato, esclusa la proiezione hardlight. Non distingue due esemplari alternativi né simula il ritorno dal reame divino |
| Shield, `spell-effect-shield` | While the spell is in effect | Contatore autonomo di un round |
| Dancing Shield, `spell-effect-dancing-shield` | protect the target creature | Contatore autonomo di più round |

### Opzioni lette

In `featPlanChoices.test.ts` la prova «le scelte di contenuto» richiede per ciascun talento un gruppo con tutte le descrizioni presenti in EN e IT. La prova specifica controlla anche Arcane Tattoos con entrambe le forme dell’identificatore, Witch e Wizard. Le frasi sotto sono estratti della description con i riferimenti sciolti. Cambia la spiegazione, non l’effetto concesso.

| Talento | ID Foundry | Frammento della scelta |
|---|---|---|
| Arcane Tattoos | `Dq4JSejEdCzGNeTc` | Choose one of the following schools |
| Dragon Spit | `UsJtnrqWOs7puRZa` | Choose one of the following cantrips |
| Elf Atavism | `7BVl9lFf0wuTjBgM` | benefits of the elf heritage |
| Awakened Yaoguai Heritage | `s1XVDFbnP7visLI5` | yaoguai heritage you selected |
| Chosen of Lamashtu | `eVn6hBjNjTB4liKw` | Choose one goblin heritage |
| Late Awakener | `RDObXSPRehPF09cm` | awakened animal heritage you selected |
| Secondary Adaptation | `gyHAVCNjESPbc5ei` | Choose one surki heritage |
| Kineticist Dedication | `CbfszeYw3cf99kdv` | Choose one element |
| Add Element | `s1eEtrNBBHpXJlEz` | Choose a second kinetic element |
| Parallel Breakthrough | `KgD26HpSrKyciB8f` | for a conscious mind other than your own |
| Witch Dedication | `y0vdu6DGhKKElmE6` | Choose a Patron |
| Wizard Dedication | `oQ6EZRFXbHWCx08C` | Select a school |
| Champion Dedication | `0YjetnLVIUz9zQt5` | Choose a cause |
| Inventor Dedication | `JIpjpZ8VneQomkZw` | Choose an … innovation |
| Animal Shape | `OpSHTPkoZDrqR0Mq` | choose either … Aerial Form |
| Qi Spells | `yA9tsWT9uzL2REnw` | or another 1st-rank monk qi spell |
| Advanced Qi Spells | `10DbphslCihq8mxQ` | or another 3rd-rank qi spell |
| Master Qi Spells | `DAFF7zJphhDPcAws` | or another 8th-rank qi spell |
| Grandmaster Qi Spells | `6GUl9WG7OKvfVQo4` | or another 9th-rank qi spell |
| Initiate Warden | `iT39wlCEC1aWaSx7` | these initial warden spells |
| Advanced Warden | `it2i6OXfGIizokpg` | the advanced warden spells |
| Masterful Warden | `BBN5G6epRWXGwZHv` | the master warden spells |
| Peerless Warden | `W7aT1UJOVFkYdQti` | the peerless warden spells |
| Devout Magic | `jlLWz8e7PpLFt0Ed` | a devotion spell of your choice |
| Hallowed Initiate | `lyJ3pPvZAr9nRco6` | either the necromancer school spell |
| Advanced Hallowed Spell | `4nFsGmPdWvFrwjgF` | either the necromancer advanced school spell |
| Seeker of Truths | `vVqOBzWTpWirPbrK` | must select knowledge, secrecy, or truth |
| Special Sentinel Technique | `AizxNcCJIEuXDj4a` | Luminous Stardust Healing … or … Shining Starlight Attack |
| Wyldsinger | `Fp2ITpUZMXrSg3YN` | Menacing Lament … or … Valiant Anthem |
| Deathly Secrets | `PjsIiVM7yI0XgaFi` | Eyes of the Dead … or … Subjugate Undead |
| Greater Deathly Secrets | `QHh442n2CEtJr23B` | Malignant Sustenance … or … Grasping Grave |
| Night's Glow | `TjNkvawfWCqb1alg` | Moonbeam … or … Zenith Star |
| Night's Shine | `KOslKkFO9N1kZY87` | Asterism … or … Touch of the Moon |
| Chronomancer's Secrets | `gHcVxdMksOaGaiCx` | Stasis … or the … Path of Least Resistance |
| Primal Guardian | `TopHlb1G3ZRDIWe6` | Elemental Sheath … or … Vicious Howl |
| Shadow Magic | `tha0L3Z6608JrUwN` | a shadowdancer focus spell of your choice |
| Additional Shadow Magic | `NM5a1tF0OW5mVYdR` | Choose an additional shadowdancer focus spell |

Per Pirate’s Pet (`pirate's-pet`, «the following familiar abilities») la prova «le sei capacità aggiuntive» confronta il terzo gruppo con il primo in entrambe le lingue.

| Capacità | Slug | Frammento JSON |
|---|---|---|
| Accompanist | accompanist | helps you perform |
| Damage Avoidance | damage-avoidance | Choose one type of save |
| Independent | independent | still gains 1 action each round |
| Partner in Crime | partner-in-crime | your criminal associate |
| Speech | speech | speaks a language you know |
| Valet | valet | deliver you items more efficiently |

## Verifica dei valori attesi nuovi

Confronto delle due tabelle di [mostrato](banco-mostrato.md) e di quella delle [sequenze](banco-sequenze.md) con i .txt, il glossario, le description e, per i valori numerici degli oggetti, i campi dei JSON. PC indica Player Core. Le verifiche qui sotto non cambiano gli attesi.

### Valori errati, dubbi o da circoscrivere

| Voce | Esito e fonte |
|---|---|
| «Bonus senza tipo si sommano» | **Errato come regola generale**. PC pp. 10 e 400–401, righe 614–616 e 30806–30824. Le penalità possono essere senza tipo e si sommano. I bonus sono tipizzati. Fumo e Rumore sono penalità corrette, ma `sequenzeGiornata.ts` può generare anche un valore positivo senza tipo. È una convenzione per i modificatori personalizzati. Per ogni tipo valgono il miglior bonus e la peggiore penalità insieme. |
| Ferito = caselle di Morente meno una | **Convenzione grafica**. Non c’è un massimo di Ferito così definito. PC pp. 411–413 e `wounded.json`. La morte è normalmente a 4, a 5 con Diehard, meno Condannato. Il numero di caselle stampate non definisce la soglia effettiva in ogni situazione. |
| Ferito, Morente e Prono | L’errata chiarisce il punto ambiguo del .txt. Si aggiunge Ferito all’ingresso in Morente, non a ogni danno successivo. Uscendo normalmente da Morente si aumenta Ferito di 1. Recupero Eroico fa eccezione. A 0 PF si resta privi di sensi. Svegliarsi non fa rialzare chi è caduto, ma il GM può aver stabilito che non sia caduto. Vedi `dying.json`, `wounded.json`, `unconscious.json`, `doomed.json` e Archives of Nethys per [Dying](https://2e.aonprd.com/Conditions.aspx?ID=69) e [Wounded](https://2e.aonprd.com/Conditions.aspx?ID=99). |
| PF temporanei | PC p. 410. Una sola fonte, assorbiti per primi, senza cure e con durata propria. Mantenere i più alti è la scelta simulata in `sequenzeAtteso.ts`, non un obbligo. Chi gioca può preferire i nuovi o i precedenti. |
| Condizioni ripetute | Valore maggiore corretto per condizioni ridondanti. Correggere il riferimento bibliografico da p. 442 a **p. 447**, righe 34289 e seguenti. Le durate continuano separatamente. Una regola che aumenta esplicitamente il valore resta valida. |
| Durate e riposo | PC pp. 435–436 e 439. Il conto a inizio turno vale di norma per le durate in round degli effetti creati da chi inizia il turno. Non vale indistintamente per ogni effetto ricevuto. Recuperare slot, punti e usi giornalieri include i preparativi giornalieri. Il comando simula le due fasi insieme. |
| Minor Magic e innati | PC pp. 298–299, righe 22951–22956. I trucchetti senza limite si lanciano a volontà. `minor-magic.json` concede due trucchetti, Carisma e addestramento ma **non li definisce innati**. La frequenza è giusta, la categoria non si deduce da questa description. Per veri innati sono corretti addestrato ed esperto dal 12°, salvo grado migliore. |
| Investiti | GM Core p. 219, righe 12468–12476. Dieci al giorno normalmente, togliere l’oggetto non restituisce l’uso in giornata. `incredible-investiture.json` porta il limite a 12. Il valore 10 non è universale. |
| Totali Armi e Difesa | Riepiloghi della scheda. Competenza più il maggiore fra For e Des per Armi, sola competenza per Difesa e zero senza addestramento non sono formule del tiro di qualunque arma o della CA. PC pp. 271–278 e 400–401. Tenere distinti attacco effettivo, tratto accurata, eccezioni di competenza e variante senza livello. |
| Etichette | «A mani nude» è più stretto di «attacco senz’armi» (glossario r. 91, comprende anche fauci e artigli). «Marziale» e «da guerra» nelle due tabelle indicano la stessa categoria. «Vedere l’Invisibile» è l’etichetta del senso legacy, non il nome dell’incantesimo Remaster See the Unseen, «Vedere il Non Visto». `TAGLIE` si ferma a Huge, senza Gargantuan, «Mastodontica» nel glossario. Non è un errore per i PG esaminati. |

### Riscontri positivi e limiti del campione

- **Sequenze, condizioni.** PC pp. 408, 412, 443 e `drained.json`. Vale la resistenza più alta applicabile al singolo danno anche quando si sovrappongono categorie. Risucchiato sottrae ai PF massimi e attuali l’aumento per il livello (minimo 1), la riduzione non cura. Spaventato scende di 1 a fine turno salvo eccezioni. Il riposo ordinario cura livello × massimo fra 1 e Cos, riduce Risucchiato e Condannato di 1 e rimuove Affaticato. Con `fast-recovery.json` raddoppiano le cure del riposo e Risucchiato cala di 2. Curare Ferite a CD 15, successo, cura 2d8 e rimuove Ferito (PC p. 242 e `treat-wounds.json`).
- **Magia.** PC pp. 97 e 298, `magnum-opus.json`. Bardo, gradi 1–9, due slot all’accesso e poi tre. Dal 19° uno di 10° salvo capacità aggiuntive, distinto dai due incantesimi appresi. Riserva ordinaria fino a tre, un punto per incantesimo che usa punti focalizzazione. Rifocalizzare ne rende uno. `heroism.json` al 6° dà +2 di stato ad attacchi, Percezione, salvezze e abilità.
- **Mutageni.** `juggernaut-mutagen-lesser.json` conferma +1 di oggetto a Tempra, 5 PF temporanei, −2 a Volontà e Percezione. Comprende anche −2 all’iniziativa e rinnovo dei PF temporanei dopo un minuto intero a PF massimi. `energy-mutagen-lesser.json` per il fuoco conferma resistenza 5, debolezza 5 ad acido, freddo ed elettricità e prevede anche 1 danno da fuoco in più a segno con un’arma da mischia. Entrambi durano un minuto. La tabella verifica solo parte degli effetti.
- **Equipaggiamento.** PC pp. 269, 271–280 e 283. `leather-armor` +1, Des massima 4, `chain-shirt` +2, Des massima 3. `bastard-sword` d8 e d12 a due mani. `arrows` in 10, nessun recupero automatico col riposo. `steel-shield` +2 di circostanza se alzato, 20 PF, soglia 10. Colpo di scudo da guerra, 1d4 contundenti. A soglia inclusa lo scudo ordinario è rotto (PC pp. 269 e 442, [Broken](https://2e.aonprd.com/Conditions.aspx?ID=60)). Riparare non ripete l’azione. Gli automatismi di B1710 e l’implemento sono casi separati. Alla CA non si sommano due bonus di oggetto. Anche `bracelet-of-dashing` e `boots-of-elvenkind` investiti danno insieme un solo +1 di oggetto ad Acrobazia.
- **Usi in stampa.** Le description di `arcane-sense` e `arcane-tattoos` indicano «at will», `ornate-tattoo` indica «once per day». `studious-capacity` permette un solo incantesimo al giorno a slot del grado esauriti, escluso il grado massimo.
- **Lessico.** Confrontati `PAROLE`, `PAROLE_STAMPA` e `TAGLIE` con il glossario righe 37–95, 147, 183, 272 e 346 e con PC, scheda, equipaggiamento, magia e sensi. Coerenti caratteristiche, salvezze, competenze, difese, movimenti, acuità, tipi di danno, risorse, azioni, talenti e monete, salvo i rilievi sopra. I quattro tipi di talento sono già al rigo 43 e i danni fisici al rigo 85. Tradizioni al maschile con «incantesimo», al femminile con «tradizione». Sigle italiane, maiuscole, abbreviazioni, PE/XP, nomi delle colonne e genere delle taglie sono scelte di interfaccia. 5 piedi → 1,5 m segue la decisione di progetto. I nomi inglesi tecnici corrispondono ai termini di gioco, le abbreviazioni non sono prescrizioni del manuale.

## Comandi eseguiti (con risultato)

- Revisione B1719–B1721. Un comando per volta, Vitest con minimo un fork, massimo due e `--no-cache`. Al primo giro `stanceEffectsL6` non trovava le carte di Buckler Dance e Paragon’s Guard nel file generato il 28 dicembre. Dopo `npm.cmd run generate:pf2e-data` (indice delle creature invariato), 465 prove verdi in 11 file, incluse le 17 di `stanceEffectsL6`, le 51 di `SpellsPanel.offerte.dom`, le 32 di `formerItalianNames`, le 54 di `formerNamesSearch.dom` e le 72 di `featPlanChoices`.
- `Scan.test.ts` e `bugRegistryAreas.test.ts` con la configurazione principale, 139 prove verdi in 22 file (18 scansioni, tre file `.scan.test.ts` e il registro). Con `vitest.isolated.config.ts`, 10 prove verdi nei due file restanti `gameDataModuleScan` e `monsterRowsItScan`. Tutti i 20 file `*Scan.test.ts` coperti.
- Revisione, `npm.cmd run check:delegato` su `HEAD` con gli otto percorsi del diff, senza `--audit`. Cache TypeScript separata, Vitest senza cache e massimo due fork anche nelle chiamate interne. Zero errori TypeScript, ESLint su 6 file senza errori o nuovi avvisi, fixture QA e 22 file verdi. Rimossi i temporanei della revisione. `git diff --check` pulito. Nessuna PR, nessun nuovo giro completo di `test:guardie`, suite o audit in questa revisione. Riga finale integrale del controllo di consegna

```
ESITO: VERDE
```

- B1711, verifica su `claude/unione-30`. Nei 9 test di `SpellsPanel.offerte.dom` cambiano solo 14 impronte su 10 righe (primo e ultimo slot nello stesso test). Confrontati gli ID con `searchWithFormerNames` prima dell’aggiornamento, nessuna perdita o duplicazione e ordine stabile nei tre gruppi di `searchCatalog` (nome esatto, prefisso, resto).
- `npm.cmd run generate:pf2e-data` completato con le due carte aggiunte. Il file generato locale è ignorato da Git.
- Vitest locale con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache`, una sola esecuzione per volta. Configurazione `vitest.cert.config.ts` solo per i tre filtri qui sotto.
- `CERT_SEQUENZE_PG=rogue-01@6 CERT_SEQUENZE=equipaggiamento`, `sequenze.cert.test.ts -t "gioca le sequenze"`. Verde, 7 scenari, 43 passi, 125 comandi, 0 errori (80,49 s).
- `CERT_PARTE=0 CERT_PARTI=57`, `comandi.cert.test.ts -t "controlla tiri, progetti"`. Verde su rogue-01, 80 viste, 26.904 testi, 1.616 comandi, 0 errori (137,75 s).
- `CERT_PARTE=37 CERT_PARTI=57`, `comandi.cert.test.ts -t "apre e richiude i comandi"`. Verde su bard-01, 80 viste, 1.572.082 testi, 7.960 comandi, 0 errori (441,77 s).
- `vitest run src/certificazione/ featPlanChoices.test.ts richDescription.test.ts sharedFeatureClassFilter.test.ts formerItalianNames.test.ts formerNamesSearch.dom.test.tsx` verde. Tutti i 18 file ordinari del banco più i cinque mirati, 1.124 prove superate in 103,79 s.
- Altri lettori, prima selezione di 20 file, 18 verdi e due rossi poi corretti (scuole extra e alias), entrambi verdi nel gruppo precedente. Seconda selezione di 34 file, 1.126 prove verdi e 3 saltate, una rossa nella nuova verifica degli incantesimi per il flag di turno `seenTurn`. Verificato anche il flag e rilanciati `stanceEffectsL6`, `effectLibraryChecklist`, `effectSuggestions`, 31 prove verdi su 31 in 27,92 s.
- Controllo processi prima delle guardie con `Get-Process` e confronto di CPU e memoria. La sandbox ha negato `Get-CimInstance`, la richiesta di autorizzazione è fallita e non è stato possibile leggere le righe di comando. Attesa la chiusura dei due processi Node ad alto consumo.
- test:guardie: esito verde nei tre gruppi dopo la ripetizione del solo gruppo audit. Primo comando `npm.cmd run test:guardie` rosso in 675 s. Principale verde in 381 s (100 file, 6.233 prove superate, 33 saltate), isolati verde in 76 s (3 file, 15 prove superate). Il gruppo audit ha incontrato solo errori EPERM di scrittura su 11 JSON già presenti in `audit-out` (218 s). Richiesta di autorizzazione non riuscita. Ripetuto l’intero elenco `GUARDIE_AUDIT` di `scripts/test-guardie.mjs` con `--config vitest.audit.config.ts` e `AUDIT_OUT` nello scratchpad consentito, verde in 198,73 s (14 file, 195 prove superate, 3 saltate).
- `npm.cmd run check:delegato -- --base HEAD --allow "<45 percorsi del lotto separati da virgola>"` senza `--audit`. Il primo tentativo ha restituito solo TS5033, scrittura vietata sul file di cache preesistente. Richiesta di autorizzazione non riuscita. Al rilancio un file temporaneo nello scratchpad ha limitato Vitest a due fork, minimo uno, senza cache (lo script ne imposta tre) e passato a `tsc -b` una configurazione che estende quella del progetto cambiando solo la destinazione della cache. Confronto con l’API TypeScript, stessi 4.020 file e stesse opzioni tranne i percorsi della configurazione e della cache. Zero errori TypeScript, ESLint su 35 file senza errori o nuovi avvisi (7 preesistenti), fixture QA e 57 file verdi. Riga finale integrale, senza ulteriori indicazioni di prove saltate.

```text
ESITO: VERDE
```

- `git diff --check` pulito. Rimossi file temporanei, esiti grezzi e cache creati per il lotto. La cartella vuota `qa-codex/banco9-esiti` è rimasta nello scratchpad perché la richiesta di rimozione non è stata autorizzata. Cache precedenti e dati di `src/data/pf2e/` intatti.

## Checklist

1. **Rossi iniziali — sì per tutte le cause**. Vedi sotto. Le prove aggiuntive per le varianti del repertorio, l’ordine dei prefissi e i contatori separati completano i casi minimi già visti rossi.
2. **EN e IT — sì**. Requisito del brocchiero in entrambe le lingue, descrizioni delle scelte e azioni dell’eidolon provate nelle due lingue.
3. **Testi grezzi — sì**. Rimosse le chiavi del repertorio nel loader. Le scelte usano le descrizioni del catalogo localizzate secondo la lingua.
4. **Identificatori — sì**. Arcane Tattoos provato come slug e ID, Paragon’s Guard mantiene il nome con apostrofo e lo slug Foundry della posizione. Shield Paragon usa il rilevatore comune degli ID effettivi.
5. **Livello — sì**. Prova dello scudo 20 → 19 → 20. Manifestazione al 19° con e senza classe. Nessuna cancellazione di scelte.
6. **Voci inerti — sì**. Le due posizioni richiedono lo scudo adatto e aumentano la CA. Il controllo della libreria confronta ora anche la CA prima e dopo con lo scudo impugnato.
7. **Valori salvati — sì**. Nessun bonus aggiunto all’inventario. Si abbassa soltanto lo stato manuale, restano i PF.
8. **Desktop e mobile — sì nei casi del banco**. Due larghezze e due lingue in happy-dom, verifica visiva separata sotto.
9. **Doppia applicazione — sì**. Le carte usano `isShieldRaised` come Cenotaph Stance. L’atomo `system.attributes.shield.raised` non viene riapplicato. Provata la sovrapposizione con la spunta manuale.
10. **Riscontro del report — sì**. Controllati diff, file, contatori e limiti delle prove.
11. **Manuali e dati — sì**. Riferimenti e frasi nelle tabelle sopra. Per l’eidolon «you can’t gain or use tandem actions», «as a single action» per il solo privilegio della classe. Per il repertorio le chiavi prive di testo richiedono il confronto con manuali e traduzione.
12. **Revisione — sì**. Oltre ai problemi iniziali trovati il taglio dell’alias Flame Tongue cercando «lam», le scuole extra, il separatore hr, il costo al 19°, la doppia scelta teorica del repertorio e un ciclo d’importazione. L’import del modulo complessivo dei talenti del Campione faceva fallire `adattatore` sul registro dei toggle. Con il rilevatore leggero `characterHasEffectiveFeatId`, `adattatore` ed `equipaggia` passano anche da soli.
13. **Estensioni — sì**. Fonti e prove sopra. Nessun nuovo effetto di gioco per le opzioni descrittive.
14. **Test di area — mirati**. Cercati anche i lettori per nome, slug e atomi. Il conteggio delle fonti di talento di `effectSuggestions` è passato da 119 a 121 per le due nuove carte. Nessun allentamento dei controlli sugli effetti.
15. **Percorsi del dato — sì**. Vedi «Altri lettori controllati». Nessuna variazione di formule, intensificazioni o danni.
16. **Collisioni — sì**. I due incantesimi hanno nomi distinti e ID invariati. Alias, omonimie di opzioni, azione già elencata dalla classe e stato condiviso sono trattati separatamente. Nessuna nuova chiave di persistenza.

## Test visti rossi prima del fix

- Revisione B1719. `featPlanChoices.test.ts` ha mostrato le 29 descrizioni inglesi al posto del testo italiano e 54 valori assenti per Stirpe Acquisita. B1720. `formerItalianNames.test.ts` e `formerNamesSearch.dom.test.tsx` trovavano solo Revealing Light. B1721. La prova in `formerNamesSearch.dom.test.tsx` contava zero Fluid Form Staff nelle prime 50 voci.

- `comandi.cert.test.ts` › controlla tiri, progetti… su rogue-01. 24 scarti, solo a 375 px, livelli 1–12 in entrambe le lingue.
- `sequenze.cert.test.ts` › gioca le sequenze, rogue-01 al 6°. CA 23 invece di 21 e scudo alzato a inizio turno. Comando Bastone assente.
- `comandi.cert.test.ts` › apre e richiude i comandi su bard-01. 36 scarti su 7.956 comandi, due per le chiavi del repertorio al 1°, 32 per Arcane Tattoos al 13°, due per Luce Rivelatrice al 18°.
- Dieci prove mirate fallite prima del fix in `stanceEffectsL6` (quattro), `formerItalianNames`, `featPlanChoices` (due), `richDescription`, `levelSections` e `summonerDedication`. In seguito il caso reale di Critical Debilitation ha rivelato anche l’hr interno e la prova estesa alle 37 fonti ha trovato le scuole aggiuntive del Mago.

## Da ricontrollare nel browser

In italiano e inglese a **1440 e 375 px** con le fixture di `scripts/qa/fixtures` o il personaggio del caso minimo.

1. `O3S3-guerriero-rune-armatura-scudo-L8.json`, Difesa e CA. Alzare, fine turno, inizio turno. Provare anche scudo torre e copertura, posizione, cambio di scudo e rottura. In Armi cercare Bastone e Staff. Ripetere ricerca esatta e prefisso in Equipaggiamento, Incantesimi, libro, Talenti e creazione personalizzata.
2. `QLV-04-bardo-L4.json`, Piano, Spell Repertoire. Confrontare con Oracolo, Psichico, Stregone ed Evocatore. Controllare i sottotitoli. Con `QFA-27-bardo-deep-lore-spento-L18.json` aprire Deep Lore di 2° e distinguere i due nomi.
3. Piano, Arcane Tattoos → Daze, Patrono della Dedizione da Fattucchiere, scuola della Dedizione da Mago, terza capacità di Pirate’s Pet. Cambiare l’opzione e controllare il testo.
4. Canaglia di 1° senza fonti, pannello Incantesimi, prima e dopo l’aggiunta di un innato. Controllare anche un oggetto e il tiro. Con Critical Debilitation al 18° verificare un solo punto e quattro esiti. Con Dedizione da Alchimista aprire Quick Alchemy e verificare due punti.
5. Canaglia con Dedizione da Evocatore e un eidolon scelto, Azioni, Manifest Eidolon e Share Senses. Confrontare con `D-evocatore-eidolon-L5.json`, anche portando il livello a 19.

## Non verificato

Nessun browser reale, giro completo dei 57 PG, suite completa, build, audit autonomo, emulatore, CI o deploy. Le prove da codice sui testi non certificano la resa grafica di tutte le voci. Nessun nuovo modello di identità dello scudo benedetto. La prova dei 37 talenti non enumera tutte le combinazioni di risposte di uno stesso talento.

## Decisioni richieste

**Luminescenza** per Faerie Fire è il nome provvisorio richiesto da riportare all’utente. Revealing Light resta **Luce Rivelatrice**. Nessun cambio di attesi nel lotto.
