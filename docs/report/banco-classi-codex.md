# Banco delle classi · Chierico e Guerriero

## Esito

**Passo 2.** Base `7caed10a8` sul ramo `claude/codex-banco-classi`. Integrati i 15 file dei contratti nel worktree. Nessun commit, giro intero o cambiamento ai file dell’app. I rilievi 1 e 4–9 sono in carico a un'altra sessione e restano fuori dalle eccezioni.

Il piano genera 87 ID distinti. Su cleric-01 e fighter-01 passano K3, K7 nei limiti indicati sotto, scheda e pannelli. K1 rileva i PF dormienti su entrambi. Nei comandi restano 15 segnalazioni linguistiche per il Chierico e 6 per il Guerriero. Nessuna nuova eccezione. A1 risolta, atteso invariato per la fonte.

Il primo passo è partito da `137fb2214`. I suoi risultati sono riportati separatamente dalle verifiche del passo 2.

Due tabelle 1–20, 222 voci nuove in sei file e una voce condivisa precisata. Le 324 asserzioni di schema (229), atteso (83) e talenti (12) sono passate. Prima esecuzione diretta con errore di scrittura della cache Vitest dopo le prove. Il pretest npm si era fermato sulla rinomina del bundle generato. Le tre prove leggono direttamente i JSON.

## File e comportamento

Ho ripreso i dati di `91d036a5f` conservando il caricamento attuale con `dirname`. Fonti, pagine e limiti in [atteso](../certificazione/atteso-chierico-guerriero.md). Rilette le 13 descrizioni intere, i passi dei manuali disponibili e le pagine AoN di confronto.

- R1–3. Aggiunti Greater Armament (DM p. 275), Martyr’s Parry e Grief’s Fury (Titanbane, solo JSON e [AoN](https://2e.aonprd.com/Archetypes.aspx?ID=286)). Controllati anche rarità e prerequisiti indiretti.
- R4–6. Cantrip Expansion mantiene il repertorio del Bardo e distingue la preparazione divina (PC p. 114). Divine Apex ha due scelte giornaliere (121). La resistenza di [Emblazon Energy](https://2e.aonprd.com/Feats.aspx?ID=4668) spetta allo scudo (117).
- R7–10. Splinter Faith include anatema e riaddestramento (DM r. 365 ss.), Improved Dueling Riposte la mano occupata (PC 149 con errata), Sleek Reposition la sola deroga PFS, Syncretism il dominio condizionato dalla dottrina (Gods & Magic, voce omonima).
- R11–13. Emblazon Armament vale come simbolo religioso (PC 115). Barreling Charge consente il Colpo anche dopo il fallimento (PC 143 con errata). Crashing Slam conta due attacchi (PC 147–148 con errata).

### Piano e contratti

Ripresi a mano i dati e i gesti di `74ecd6850` sulla base attuale. L'ordine di `src/certificazione/classi.json` è Ladro 41, Bardo 24, Chierico 10, Guerriero 12. Il totale è 87 con gli otto vari già presenti. I numeri delle parti del WIP (57–78) non valgono più. Con 87 parti usare 65 per cleric-01, 67 per cleric-03 e 75 per fighter-01. La [ricetta](../certificazione/aggiungere-una-classe.md) descrive dati, scelte e ostacoli.

- `banco/assi.ts`, inventario, piano, prerequisiti e scelte di testo coprono origini a rotazione, divinità, gruppi d'armi e scelte sostitutive. `banco/classi.ts` accorpa l'ordine e applica le differenze per livello della sottoclasse. Restano distinti i PG vari del pilota, il giro del repertorio dei Bardi e i difetti della stirpe.
- Azioni, sessione, copione, gesti browser e `scripts/qa/certificazione.mjs` portano le scelte fino alla scheda. Numeri e scelte verificano anche le caselle dei privilegi, gli slot preparati (una riga per slot in stampa) e la fonte separata. In `strati/proprieta.ts` la rimozione cambia la vera fonte, comprese classe, dottrina e talento temporaneo. Sotto soglia si torna al livello che offre il comando e si ridiscende.
- **Contratti integrati.** K1, K3–K7 usano `personaggiDelBanco()`. K2 e la prova di RIDATE costruiscono le schede di partenza dalle configurazioni delle quattro classi. K1 richiede il cambio di sottoclasse anche se il gesto sparisce dal copione delle classi che lo prevedono. K2 mantiene per Ladro e Bardo le coppie e il controllo del livello originari. Per Diehard del Guerriero della Leggenda verifica anche la rigenerazione al livello più basso quando in alto vale l'altra copia.
- K7 usa la maschera dell'oracolo solo dove serve. Restano confronti indipendenti su oggetti, armature, dadi e proprietà delle armi. Per le classi senza tabella, gradi, danno e attacchi che dipendono da gruppi o armi preferite hanno il contatore «senza tabella di classe». Il confronto completo dell'oracolo resta sul pilota.

**Rossi del file di pausa.** a) K3/K4 leggono le opzioni della stessa casella prima della concessione e riconoscono la copia non ripetibile già presa. b) `doctrine:*`, `class-feature-feat:*`, `combat-flexibility` e Guerriero della Leggenda hanno comandi dedicati. Per il background basta il riconoscimento attuale di `isBackgroundOwnEntry`. c) K3 cleric-01, Cat Fall, copia al 2° e cambio di background. La sonda ha trovato Pilgrim's Token, quantità 1 in entrambe le strade e due ID d'istanza diversi. Nel vecchio codice `toEquippedItem` ometteva la quantità che l'apertura normalizzava a 1. `74cc6680a` scrive già 1 alla creazione. Non ho escluso la quantità dal confronto.

### Differenze con l'app

La soglia segue [DECISIONI-UTENTE](../DECISIONI-UTENTE.md). Le quantità distinguono i casi misurati dalle combinazioni possibili. Nessuna correzione all'app.

1. **Medio, Battle Creed, parzialmente corretto.** In cleric-03 al 1° la riga deve essere Initial Creed. [Divine Mysteries pp. 273–274](https://2e.aonprd.com/Archetypes.aspx?ID=304) e `class-features/battle-creed.json` sostituiscono le sei Doctrine con sette Creed. Il piano mostra ancora First Doctrine, poi le altre cinque, e mancano le sette righe sostitutive. 13 riscontri in un copione, 4 dei 10 Chierici esposti. Il filtro di `getOwnedClassFeatures` esclude oggi Resolute Faith e Miraculous Spell. Nei tre rami speciali di quel filtro, un solo caso con una serie di privilegi da sostituire. La prova riguarda le righe, non dimostra l'assenza di tutti gli effetti.
2. **Maker of Miracles, corretto.** Al 20° il prerequisito «miraculous spell» manca per Battle Creed. Un solo talento nel catalogo usa quel prerequisito. Il validatore ora restituisce l'impedimento, come chiede PC p. 121.
3. **Splinter Faith, corretto per la scelta dei domini.** Il testo di Divine Mysteries richiede quattro domini, con i vincoli riportati nell'atteso. L'app ora ha quattro scelte e ricalcola i domini. Il copione registra quattro decisioni distinte. Una voce con questa regola.
4. **Minore, PF con Risucchiato 1.** Halfling al 1°, Cos +0, PF pieni, da nessuna classe a Mago direttamente o passando da Chierico. Entrambi 11/11, ma la seconda via conserva 13. Tolto Risucchiato, poi livello 2, rispettivamente 11/18 e 13/18. PC p. 443 e invariante K1, togliere la condizione non restituisce i PF persi. `settleHitPoints` riproduce il divario per tutte le sei transizioni fra taglie di PF decrescenti. Le 29 classi danno 6/8/10/12 PF in gruppi di 4/16/7/2. Quindi 258 coppie di classi potenziali a parità di Cos e senza altri bonus, non 258 PG eseguiti.
5. **Medio, Eternal Blessing.** Chierico santificato sacro al 16° con l'aura attiva. Il talento e `spell-effect-bless.json` prevedono +1 di status ai tiri per colpire del personaggio. Su cleric-01 manca la riga di bonus già senza condizioni, poi con le condizioni (48 confronti della stessa causa). `mapFeatSelector` non tratta `attack-roll` per l'aura di un talento, mentre `mapFlatModifierSelector` lo riconosce. Ricerca degli effetti FlatModifier con quel selettore richiamati da Aura di talenti, stirpi, retaggi e background, una fonte sola.
6. **Fonte divina, A1 risolta.** Warpriest e Claustrale al 19° e al 20° hanno sei slot di fonte di 10° rango nella [tabella del Chierico](https://2e.aonprd.com/Classes.aspx?ID=33). Il 9° visto sul Warpriest è un difetto dell'app. `strati/numeri.ts` confronta sempre col rango atteso. Sei PG esposti. Battle Creed mantiene la propria progressione al 9°.

7. **Medio, True Creed.** Battle Creed al 15°, successo su Volontà. La description di `true-creed.json` e Divine Mysteries p. 274 (r. 18948) danno il grado maestro. Non c'è il passaggio a successo critico di Resolute Faith. Su cleric-03 compare dal 15° al 20° perché `saveDegreeUpgrades.ts` lo applica dal grado maestro. Quattro PG esposti. Tra le descrizioni dei privilegi di classe che avvicinano un TS a “master” senza “critical success” restano tre candidati. Second Path to Perfection dice “critically succeed”, Light Mortar Innovation cita il nome dell'archetipo. Un solo caso pertinente.
8. **Minore, lettura di Deity.** Chierico al 1° con una divinità selezionata. `classes/cleric.json` indica il privilegio Deity (Cleric). La casella funziona ma `getReachedClassFeatures` non lo restituisce, 20 scarti per copione sia su cleric-01 sia su cleric-03. `activeRules.ts` risolve solo l'alias Debilitating Strikes. Su 556 riferimenti delle 29 classi restano 11 nomi irrisolti col file disponibile via UUID. Sono Deity, Greater Field Discovery, Greater Weapon Specialization (4), Incredible Senses, Vigilant Senses (2), Light Armor Mastery e Hexes. Alcuni hanno gestione propria. Nessun effetto di gioco perso dimostrato per questi alias.
9. **Medio, Battle Harbinger Dedication con Toughness già preso.** Al 2°, avendo già Robustezza (per esempio da Umano Versatile al 1°), Divine Mysteries p. 274, r. 18971 e la description danno un altro talento generale a scelta. Sonda su copia di cleric-03 con Robustezza aggiunto al 1° per simulare il requisito. Prima e dopo la scelta dell'abilità c'è solo la casella dell'abilità, resta un solo Robustezza e manca la scelta generale. Un talento in tutto il catalogo con “another general feat” o “different general feat”. La sonda simula il requisito, non l'intera creazione di un Umano.

10. **Minore, italiano del background Ruin Delver.** Al 1° di cleric-01, nel piano in italiano a 1440 e 375, il faro compare due volte come Gauntlight. Il controllo linguistico individua proprio questo termine. [Glossario](../GLOSSARIO-IT.md) e `equipment.it.json` riportano Luce del Guanto. Una descrizione, due viste. La voce è `5qUQOpdlNsJjpFVX` in `backgrounds.it.json`.
11. **Minore, origine del miglioramento del TS.** Sul Warpriest dal 15° al 20° il suggerimento in italiano contiene «Class feature». Aprire Difesa a 375 o leggere il suggerimento nella scheda a 1440. Tredici rilievi, comprese le due letture della stessa vista mobile al 15°. `saveDegreeUpgrades.ts` ha il nome del privilegio per Volontà del Chierico e usa la dicitura generica quando manca il nome per il TS. Non è stato dimostrato un errore nel tiro.

12. **Terminologia da valutare, gruppo di armi del Guerriero.** Nel piano a 1440 e 375, ai livelli 1, 5 e 13 di fighter-01, aprire la scelta di Leggenda nelle Armi del 13°. I sei rilievi sono ripetizioni dello stesso prestito italiano «Di default» in `choice.fighterWeaponLegend.desc`. Isolata la parola «default» con `scanText`. Con «Il gruppo predefinito è quello di Maestria» il rilevatore non segnala nulla. Nessun impatto meccanico, nessuna deroga al controllo linguistico.

### D. Tempi e proposta per 29 classi

`scripts/giro-banco/costi.json` ha 262 misure. Con la matrice di base sono 67.592 secondi di lavoro sulle macchine per 65 PG. Dei 3.159 secondi che ho trattato come fissi fanno parte difetti sintetici, scenari, sequenze, catalogo e offerta nei due versi. Il resto costa in media 991 secondi per PG. Solo comandi e pannelli pesano 30.829 secondi, circa il 46%. Browser e salvataggio sono a parte, senza costi misurati in quel file.

| Piano | Pacchetti totali | Lavoro sulle 36 macchine | Macchina più carica | Stima ideale con due processi |
|---|---:|---:|---:|---:|
| Base, 65 PG | 282 | 67.592 s | 1.905 s | 15,9 min |
| Quattro classi, 87 PG | 349 | 86.688 s | 2.439 s | 20,3 min |

Stime da `matrice`, `macchine` e `costo`. Per i pacchetti nuovi si usa la media dello strato. La durata vera include installazione, il pacchetto più lento, contesa, salvataggi e Chromium. Non ho modificato i costi senza un giro misurato.

**Proposta, non implementata.** Tenere 10–12 PG per classe nuova come punto di partenza e aggiungerne quando restano posti, opzioni o varianti scoperte. Per queste due ne servono 10 e 12. Il pilota resta a 65. Con altre 25 classi si arriverebbe a 337–387 PG. A 991 s/PG più la quota fissa, circa 94–107 ore di lavoro aggregato, 78–90 minuti ideali su 36 macchine a due processi. Il margine sotto i 100 minuti del lavoro macchina è stretto. Misurare i costi per PG e per strato e spezzare il giro pre-deploy in lotti bilanciati per durata con una verifica finale unica.

Per le PR userei il diff dalla base comune. Da `atteso/<classe>.json` e dalle righe cambiate in `classi.json` si ricava la classe. Per i talenti condivisi costruire un indice inverso slug e ID → classi dai riferimenti e dai copioni **prima e dopo**. Per i moduli dell'app usare una mappa verificata modulo → classi. File comune, cancellazione non risolta o dipendenza ignota impongono tutte le classi. Eseguire ogni PG delle classi selezionate e i casi sintetici pertinenti. Partizionare solo dopo la selezione, passare al finale la lista esplicita di ID e verificare assenze, doppioni e lacune nel perimetro scelto. Prima del deploy giro integrale obbligatorio. Nessun filtro aggiunto in questo passo.

## Comandi eseguiti

### Passo 2

- Controllata la corrispondenza dei 15 file prima della revisione. Vitest diretto senza cache, un solo file alla volta nello stesso processo di prova, con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-file-parallelism`. Verdi 133 prove in 42 s su `contratti/equipaggia.test.ts`, `oracolo/oggetti.test.ts` e `atteso.test.ts`.
- `strati/stampato.test.ts` e `mostrato.test.ts` verdi, 50 prove dopo l'aggiunta del caso Doctrine. Verificati anche la posizione della casella spesa, uno slot vuoto mancante e la fonte omessa, non tradotta o con meno caselle. Prova diagnostica separata sul termine «default» rimossa dopo la lettura.
- K1, tre prove sintetiche verdi senza costruire PG. Impronta dei 57 copioni storici invariata, rotazione di 24 Bardi sui 20 livelli e isolamento dei rilievi per classe.
- `vitest.cert.config.ts` con `CERT_PARTI=87` e `CERT_PARTE=65` o `75`, in serie per file con i titoli `suiPG`. Il file comandi comprende la visita dei comandi e quella dei pannelli.
- `cleric-01` (Warpriest). K1 rosso solo per il rilievo 4, campi `dormantCurrent`, `dormantDrained`, `dormantFull` al cambio di classe. K3 verde, 620 passi e 120 casi minimi. K7 verde, 80 armature e 80 armi. Senza tabella di classe restano 80 gradi d'armatura, 120 gradi e 120 danni d'arma, 6 attacchi e un valore prima del minimo. Scheda verde dopo la correzione, 40 viste e 20.532 testi.

- `cleric-01`, 80 viste per visita. Comandi, 7.244 azioni e 15 scarti (rilievi 10 e 11). Scomparsi gli 8 scarti su Doctrine. Pannelli verdi, 1.524 azioni.
- `fighter-01`. K1 rosso solo per gli stessi tre campi dei PF. K3 verde, 551 passi e 116 casi minimi. Il selettore impedisce 18 copie al livello provato e 6 scelte della fonte dopo la copia. K7 verde, 80 armature, 80 armi e 19 confronti sulla specializzazione. Stesse misure senza tabella del Chierico salvo gli attacchi, 8 invece di 6. Scheda verde, 40 viste e 20.429 testi. Comandi, 80 viste, 5.396 azioni e 6 scarti (rilievo 12). Pannelli verdi, 80 viste e 1.144 azioni.
- Altri lettori controllati: `levelSections.ts`, `classFeatureChoiceDescription.ts`, `featurePlanChoices.ts`, `printLevels.ts`, `printSpells.ts`, `printSpellPage.ts`, `PrintPage4.tsx`, `numeri.ts`, `scheda.ts`, `mostrato.ts`, `stampato.ts`, `comandi.ts` e `piano-browser.mjs`.
- `node --test --test-concurrency=1 scripts/giro-banco/*.test.mjs scripts/qa/certificazione.test.mjs`, 201 prove verdi senza salti in 476 s. `matrice.mjs` produce 349 pacchetti su 36 macchine. Con vite-node, `piano.ts` genera direttamente 87 ID distinti (41 + 24 + 10 + 12), indici 65 e 75 confermati e ultimo ID `fighter-12`. `finale.mjs` usa il totale della matrice. I titoli in `prove.json` corrispondono alle prove. Il workflow già legge la matrice dinamica e non richiede modifiche o preparazione manuale del piano con `GIRO=banco`. Nessun avvio CI.
- Durante la ricerca dei rimandi una regola di inclusione di ripgrep ha prevalso sulle esclusioni e ha mostrato alcune righe di `prova-metodo.md` e `prova-resoconto.md`. Non ho usato quei risultati né modificato quei file. Le letture successive della documentazione di certificazione sono state limitate ai file ammessi.

- `npm.cmd --ignore-scripts run test:guardie -- --skip-audit` una sola volta, verde in 509 s. Corsa principale 6.365 verdi e 33 saltate, isolati 15 verdi. Non riprodotto il rosso del passo 1. Omesso il pretest di rigenerazione dei dati dell'app per rispettare il perimetro. Opzioni Vitest per i controlli di chiusura impostate con un modulo temporaneo esterno, massimo due fork e nessuna cache.
- Per verificare la presenza di altri processi Node ho usato `Get-Process`. Il tentativo di conteggio con `Get-CimInstance` aveva restituito accesso negato e la richiesta di approvazione automatica era fallita senza altra motivazione.

- `npm.cmd run check:delegato -- --base 7caed10a8 --no-tsc --allow "src/certificazione/**,docs/certificazione/**,scripts/giro-banco/**,scripts/qa/certificazione.mjs,docs/report/banco-classi-codex.md"` senza audit. Tutti i 30 file nel perimetro. ESLint su 23 file senza errori o nuovi avvisi, un avviso preesistente. Verdi fixture QA e tre file nella configurazione principale. Le selezioni mirate indicate sopra sono state eseguite separatamente. Rimossi i temporanei di questa sessione. Cache Vitest preesistente lasciata intatta.

`ESITO: VERDE, NON lanciate: 11 del banco`

### Passo 1

- `git show`, `git diff bb5ad1bca <ramo>`, consultazione mirata di JSON e manuali. Solo lettura con Git, nessun cambio di ramo.
- Vitest diretto con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache --no-file-parallelism`. Pretest npm bloccato da EPERM sul bundle generato e cache Vitest non rinominabile. Anche la richiesta di esecuzione elevata è fallita. Nessun aggiornamento al generato.
- 867 prove verdi in 13 file in 155 s. Schema, atteso, talenti, piano, vari, eccezioni, calcola, maschera, adattatore, seguitiL4, splinterFaith, clericBattleCreed e drainedHitPoints. Il totale include le 324 della prima consegna. A parte, 47 verdi in `oracolo/oggetti.test.ts` e tre verdi su elenchi, abilità sostitutive e lacune (prova 25).
- `vitest.cert.config.ts`, anche con i contratti candidati caricati in memoria. Filtro per nome di prova e `CERT_PARTI=87`, un PG per volta. Scelte di cleric-01 e fighter-01 verdi su 77 e 80 caselle, con 29 e 8 prerequisiti non giudicati. K3 e K4 verdi su entrambi (231 s Chierico, 285 s Guerriero con numeri e prove delle date). K1 rosso per i soli campi dei PF dormienti su entrambi. Impronta dei 57 e partenza dei Bardi verdi.
- Numeri e situazioni, rispettivamente verifiche e scarti. **cleric-01** 5.719/20 e 37.595/48, **fighter-01** 4.598/0 e 7.135/0, **cleric-03** 5.891/170 e 18.178/0. I 170 comprendono 144 privilegi Doctrine/Creed, 20 Deity e 6 Volontà. Su cleric-03 anche scelte rosse per le 13 righe del piano. Mancano attesi puntuali per 46, 43 e 47 situazioni e 3, 0 e 3 numeri, incluse voci condivise come Toughness.
- K5 verde con i tre semi su entrambi, 38 transizioni di livello, 115 salti, 20 ricariche e 33 o 35 riprese per seme. K6 verde con 28 e 29 posti rispettivamente, nessuna sottocasella presente su questi PG.
- K7 su ciascuno dei due PG ordinari, 80 casi per le armature, 80 per le armi e 120 confronti sui Colpi contando le prese. Entrambi verdi separatamente. Fra le misure senza tabella per ciascun PG ci sono 80 gradi di armatura, 120 gradi e 120 danni delle armi. Anche 6 attacchi del Chierico e 8 del Guerriero. Sul Guerriero 19 confronti sulla specializzazione. Nella stessa sessione di K1, K7 non riusciva a importare Firebase per l’assenza di fetch dopo il ripristino di happy-dom. Ripetuto K7 da solo come nella matrice.
- `node --test --test-concurrency=1` su `finale.test.mjs`, `workflow.test.mjs`, `scripts/qa/certificazione.test.mjs`. Dopo l'aggiornamento delle prove classificate 194/197 verdi. Corrette le tre assunzioni residue, 34/34 al rilancio con filtro `pacchetto|avanzamenti completi`, incluse le tre fallite.
- Controllo TypeScript in memoria, senza emissione, sui soli sorgenti di certificazione della radice, banco, contratti, confronto, oracolo e strati, con libreria ES2023. Inizialmente TS2739 e TS2345 su `copie.cert.test.ts` nel checkout, che ancora usa il tipo del pilota. Ora `ClasseAttesa` descrive tutte le classi configurate. Esito verde sul checkout e sui 15 file candidati.
- Per rispettare il tetto di due fork e non scrivere la cache, i processi Vitest avviati da npm hanno ricevuto le opzioni da un modulo temporaneo nella cartella di lavoro esterna. Lo script di chiusura imposta altrimenti tre fork. `--ignore-scripts` per omettere il solo pretest di generazione delle guardie.

- **test:guardie: rosso** in 544 s. `npm.cmd --ignore-scripts run test:guardie -- --skip-audit` una sola volta. Principale 6.364 verdi, 33 saltate e una rossa. Isolati 15 verdi. In `src/data/effectLibraryChecklist.test.ts:46` la lista delle eccezioni senza fonte deve contenere solo effetti ancora senza fonte. Un caso estraneo al diff, Root in Place in `src/utils/__fixtures__/effectsWithoutSource.ts:18`, assente da `src/data/effect-library.json`. Verificato con `git show` anche sulla base 137fb2214. Nessun impatto al tavolo provato, controllo di coerenza minore.
- ESLint sui 15 file candidati in memoria, nessun errore o avviso nuovo rispetto ai file del checkout.
- `npm.cmd run check:delegato -- --base 137fb2214 --no-tsc --allow "src/certificazione/**,docs/certificazione/**,scripts/giro-banco/**,scripts/qa/certificazione.mjs,docs/report/banco-classi-codex.md"` senza audit. 58 file nel perimetro, ESLint senza errori o nuovi avvisi su 37 file, fixture QA e 11 file dei test vicini verdi. I 9 file pesanti non sono stati lanciati dal comando. Le singole prove eseguite a parte sono riportate sopra.

`ESITO: VERDE, NON lanciate: 9 del banco`

## Checklist

1. **Test rosso prima del fix** — no per tutte le prove nuove. Le regressioni osservate sono elencate sotto.
2. **Stringhe in entrambe le lingue** — non applicabile, nessuna stringa UI nuova.
3. **Nomi inglesi nell’interfaccia italiana** — non applicabile, nessuna modifica alla localizzazione.
4. **Slug e ID** — sì per i talenti dei PG misurati. Il banco verifica le due forme sulla stessa voce e normalizza gli apostrofi.
5. **Livello** — sì nei tre copioni 1–20 per i numeri, ritorno sotto soglia in K3/K4 sui due PG ordinari.
6. **Righe inerti nel pannello situazionale** — no per Eternal Blessing. Vedi rilievo 5.
7. **Dati calcolati salvati nell’inventario** — non applicabile al codice di produzione. K3 mantiene la quantità nel confronto.
8. **Desktop e mobile** — no, nessun browser in questo passo.
9. **Doppia applicazione** — non applicabile, nessun modificatore aggiunto all’app. K4 confronta le copie dei talenti.
10. **Corrispondenza report e codice** — sì, separati i risultati delle due sessioni.
11. **Regola dal manuale** — parziale. Fonti e casi limite nell’atteso e nella nota di lettura. Non tutti gli effetti descritti sono misurabili.
12. **Giro di critica** — sì. Riesaminati requisiti, comando prima della selezione, arma mancante, date, conteggi, lacune e frammentazione CI.
13. **Estensione ad altri oggetti** — non applicabile, nessuna correzione estesa al catalogo dell’app.
14. **Test di tutta l’area** — no. Prove mirate, limiti del brief sui PG. Ricerca degli analoghi descritta nei rilievi.
15. **Tutte le strade dello stesso dato** — parziale. Dati, piano, sessione, caselle, numeri, situazioni, stampa e riapertura. Mancano browser e giro integrato.
16. **Collisioni e doppioni** — sì per ID di talento, istanze, voci concesse e registro. Nessuna chiave React o di persistenza aggiunta.

## Test visti rossi prima del fix

- Passo 2, `finale.test.mjs` › piano limitato al pilota e piano con PG in eccesso. Con un elenco di 65 o 88 PG il finale confrontava i risultati col piano sbagliato e produceva 543 o 30 errori. Ora richiede un piano della lunghezza stabilita da `classi.json` e conserva gli esiti ricevuti.
- Passo 2, `mostrato.test.ts` › Doctrine mostra la dottrina scelta, anche quando il testo generico è disponibile. La finestra del piano contiene la scelta corrente. Il confronto esigeva il testo del privilegio generico. Ora controlla la scelta nelle due lingue e rifiuta la dottrina sbagliata.
- Passo 2, `scheda.cert.test.ts` e `comandi.cert.test.ts` su fighter-01. Il riepilogo del piano non gestiva le tre scelte del Guerriero. Dopo averle aggiunte la scheda segnalava 36 assenze in pagina 2. `printLevels.ts` esclude esplicitamente le copie giornaliere di Combat Flexibility. Il banco richiede il nome nella casella giusta al livello giusto e segnala le copie temporanee stampate fra i permanenti.

- Passo 2, `scheda.cert.test.ts` › verifica la scelta di Viking Shieldbearer e il nome nelle competenze stampate oltre a nomi e numeri di ogni livello. 674 scarti su cleric-01. Ora il confronto legge gli slot preparati visibili con rango e molteplicità, conserva i trucchetti e verifica l'etichetta tradotta della fonte come fa PrintPage4.
- Passo 2, `comandi.cert.test.ts` › controlla tiri, progetti, compagni, repertorio e i tratti visibili delle otto azioni di abilità. 520 scarti, classe attesa vuota e slot letti come 0/0. Anche `stampato.test.ts` › il Chierico ha una casella per preparato, anche vuoto, e la fonte separata era rosso. Aggiunti i nomi delle classi e il controllo delle singole caselle. La visita dei comandi si era fermata su «Caricamento…». Ora il modulo della scheda viene importato prima di montare App e il limite di attesa del DOM resta 15 s.

- `scelte.cert.test.ts` › chi è già addestrato. La scheda di prova ereditava gli aumenti. Isolati i gradi e riprovata la scelta prima e dopo l’aumento.
- `numeri.cert.test.ts` › 25 identifica le voci senza copione, poi misura tutti i livelli. Mancavano le nuove lacune, i gradi delle armature, le righe degli slot preparati, il contributo di divinità fuori dal Player Core e l'arma per Prayer-Touched Weapon. L'arma ora è la stessa alla base e dopo l'effetto.
- `apertura.cert.test.ts` e `copie.cert.test.ts` › riapre e prende a mano. Su Guerriero gli istanti ISO della flessibilità cambiavano e la rimozione non tornava alla soglia. Restano confrontati giorno UTC, presenza, identità, ordine e livelli. Il rosso per la casella non offerta era nella pausa. Non ho rieseguito il WIP sul vecchio ramo.
- `rimozione.cert.test.ts` › annulla ogni presa. Con il talento di dottrina predefinito il banco tentava di cambiare sottoclasse prima di aver scelto la classe. Ora prova il cambio della classe in quel passo e la sottoclasse quando scelta. Restano rossi i PF.
- `finale.test.mjs` › codici 0 e 7 e mancato avvio Vitest. I dati sintetici costruivano quattro parti numeriche e due di scheda invece di sei e tre.
- `oggetti.cert.test.ts` › certifica armature e armi. Le resistenze di Armor Expertise al livello 11 apparivano come dieci variazioni illecite. Ora l'oracolo applica il massimo fra le resistenze già presenti e quella del gruppo con potenza, controllando anche l'assenza dopo la rimozione. PC p. 272, Treasure Vault p. 8 e `armor-expertise.json`. Unica voce con questo privilegio fra i JSON dei privilegi. Gruppi coperti da `oggetti.test.ts` con breastplate, chain-mail, splint-mail, coral-armor e hide-armor.
- `oggetti.cert.test.ts` › sul Chierico il bastone impugnato al 4° dava d6 contro d4 nel banco. [Deadly Simplicity](https://2e.aonprd.com/Feats.aspx?ID=4642), PC pp. 113, 276, 283. L'aumento riguarda l'arma prediletta, il tratto a due mani usa il proprio dado. Prova con staff, pugno, arma non prediletta e cambi di presa.
- `offerta.cert.test.ts` › certifica l’offerta di ogni posto. Il controllo esigeva almeno una sottocasella di talento anche su cleric-01, che non ha posti di quel tipo. Gli Umani del pilota e i posti concessi presenti nel piano prima del 20° mantengono il vincolo. Tutte le sottocaselle trovate restano confrontate.
- `stato.cert.test.ts` › certifica il PG speso. I tre semi su fighter-01 segnalavano cinque cambi. Il posto di flessibilità è una decisione persistente, la voce speculare compare solo sopra soglia. Si confrontano i posti anche nel PG speso tranne durante la rimozione esplicita, poi si esige la restituzione. Una copia rimasta attiva sotto soglia fa ancora fallire il confronto.
- Le tabelle, le asserzioni di contenuto, il piano e i controlli nuovi sono stati portati insieme. Dove il primo esito è verde non rivendico un rosso precedente.

### Prove già verdi che cambiano

Il pilota mantiene l’impronta dei 57 copioni storici. Restano gli otto vari. Il registro passa da 15 a 36 voci. Twin Parry, Twin Riposte e Improved Twin Riposte del Guerriero hanno ora un copione, mentre 24 voci nuove mancano nel piano (soprattutto archetipi e dedizioni imposte). In tutto 31 senza copione e 5 eccezioni di apertura. La prova 25 sorveglia entrambe le direzioni, inclusi Twin Parry e Battle Harbinger. Il conteggio dei campi volatili passa da 14 a 16 per le due date. Le prove della matrice seguono il numero di PG e non una costante del pilota. Nessun rosso dell'app aggiunto al registro.

## Da ricontrollare nel browser

A 1440 e 375, piano e scheda di Battle Creed ai livelli 1, 2, 15 e 20, Dedizione con Robustezza, domini di Splinter Faith, Fonte al 19°, Eternal Blessing nei tiri, cambio di classe con Risucchiato e flessibilità del Guerriero dopo la riapertura. Nessun CSS toccato.

## Non verificato

- In questo passo solo due PG e gli strati richiesti. Restano alla CI gli altri 85 PG, gli altri strati inclusi K2, K6, RIDATE, salvataggio e sequenze, il confronto finale sui risultati reali, il browser e i costi effettivi. Nessun giro integrale, suite completa, build, tsc -b o audit locale. Nessuna attestazione di giro verde.
- Alcune descrizioni non danno misure controllabili, specialmente per effetti con bersaglio o durata. Restano 31 voci senza copione, l'interpretazione A2 e la tabella completa di K7 per le nuove classi. Le prove sintetiche non sostituiscono il giro sui PG.

## Decisioni richieste

Nessuna per questo passo. Resta da verificare in CI la versione integrata con le correzioni dell'app.
