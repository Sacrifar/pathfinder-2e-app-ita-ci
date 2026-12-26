# Talenti concessi, lotto 4d

## Correttivo 4d9, base c121c133e

- `featChoiceMigration`: con due copie della stessa Dedizione il vecchio campo comune (Swashbuckler, Thaumaturge, Werecreature, Gunslinger, Psychic) si importa casella per casella, su tutte le copie, solo se nessuna risponde già a quella casella in qualunque forma. Sostituisce il blocco totale del 4d8. Copia sola, voci date da un'origine e seconda classe spenta restano come prima.
- Visti rossi prima del fix 7 test di `copieScelte.test.ts`, uno per Dedizione più le forme salvate di Swashbuckler e la casella singola di Psychic. `test:guardie` non lanciato, fuori dall'incarico.

## Correttivo 4d8, base 6a5cfcf92

### Esito
Completato su `claude/codex-4d` senza commit, push o PR. Aggiornata anche `docs/MAPPA-APP.md` § 2.9.

### File e comportamento
`grantOwnership` sceglie la fonte con più caselle compilate. A parità mantiene la precedenza della copia efficace, delle voci in gioco sul piano e infine di quelle sospese, con livello crescente, concessione e ordine del piano. Completa solo le risposte che sono un sottoinsieme della fonte. Conserva la forma delle risposte già presenti. Dopo il cambio di una risposta l’altra copia resta com’era. Origini e talenti ripetibili restano fuori dal completamento. Le figlie ripetibili abbinate alla stessa concessione mantengono il trasferimento precedente a casella vuota.

In `featChoiceMigration` tolta l’euristica che svuotava le risposte attribuite al vecchio modale. Rimane il blocco all’importazione dal campo comune quando ci sono già risposte per copia. In `copieScelte.test.ts` per Swashbuckler e Thaumaturge aggiornati gli attesi per la prima risposta indicizzata uguale e per la sola abilità uguale. Prima restavano parziali, ora ricevono la risposta mancante. Una chiave breve diversa resta intatta.

Altri lettori controllati: `prepareStoredCharacter`, `recalculateCharacter`, `getEffectiveFeats`, `getFeatChoiceValue`, `getFeatPlanChoices`, `setFeatPlanChoice`, `applyFeatSelection`, `removeFeat`. Regola del piano dal brief. Monaco «You become trained in your choice of Acrobatics or Athletics», Canaglia «You gain a skill feat», Swashbuckler «Choose a swashbuckler's style», Thaumaturge «Choose an implement».

### Test visti rossi prima del fix
`copieScelte.test.ts` 12 rossi su 23. Monaco al 4° e al 9° nei due ordini, rimozione e reinserimento, conteggio per casella con tre copie, posizioni e mappa, Canaglia con slug e ID, Swashbuckler e Thaumaturge una casella alla volta e con risposte indicizzate. Nel giro di critica un ulteriore rosso sulla chiave breve in conflitto con quella lunga. La prova di parità fra concessione e ordine del piano era già verde. Il primo tentativo dava 164 scarti nel catalogo anche per `choices: []` diventato assente. Ripristinata la copia esatta sulle voci vuote.

Anche «Monk riconosce le vecchie chiavi lunghe come il lettore delle caselle» è fallito nel giro di critica. Esito finale del file 26/26.

### Tempi in millisecondi
Guerriero 20 con due Dedizioni al 4° e 6°, eventuali copie al 12° e 14°. Con doppioni il Monaco al 4° ha solo Forza e al 12° anche Atletica. Mediana di 25 chiamate dopo 7 di riscaldamento, clonazione esclusa. Ultima colonna con `resetPlanRecalcMemo` prima di ogni chiamata. I tempi risentono del carico del PC, anche le schede senza doppioni sono risultate più veloci nel secondo giro.

| Dedizioni | Copie per ciascuna | Ricalcolo prima → dopo | Apertura | Caselle a caldo | Caselle a cache vuota |
|---|---:|---:|---:|---:|---:|
| Monk + Thaumaturge | 1 | 5,04 → 3,50 | 4,08 → 3,21 | 0,34 → 0,31 | 4,13 → 3,30 |
| Monk + Thaumaturge | 2 | 3,83 → 3,15 | 3,86 → 3,21 | 0,63 → 0,59 | 18,09 → 15,15 |
| Pirate + Inventor | 1 | 2,55 → 2,14 | 2,72 → 2,31 | 0,22 → 0,16 | 3,08 → 2,59 |
| Pirate + Inventor | 2 | 3,18 → 2,68 | 3,46 → 2,77 | 4,38 → 2,86 | 17,91 → 15,15 |

Impronta SHA-256 dei JSON di apertura, ricalcolo e caselle su 350 schede QA senza gruppi condivisi, prima e dopo `47cc5c82dc119b603a861d5b3a0a4ba3b63f883c41bb9940c61ba9b540b26030`. Primo PG di ogni file, data e casualità fissate. Con il catalogo nello stesso processo cambia l’impronta su entrambe le versioni. Ripetuto il confronto in quell’ordine caricando i due moduli della base da `git show HEAD` e poi quelli finali. Stessa impronta complessiva `72ab65c3…` e 350/350 file identici uno per uno. Rimosse sonde e configurazioni temporanee.

### Comandi eseguiti
- `npx.cmd tsc -b tsconfig.4d8.json` verde. Configurazione temporanea che estende quella del progetto cambiando solo la posizione della cache in TEMP, poi rimossa. `npx.cmd eslint` verde sui tre file TypeScript.
- Vitest senza cache, minForks e maxForks a 1. In 336,65 s, 188 file verdi, 7.718 prove superate e 32 saltate in `qaFixtures`. Inclusi `copieScelte` 26/26, `copieConcessioni` 60/60, `copieCatalogo` 382 talenti senza scarti, `grantOwnership.sequenze` 9/9, `rimozioneConcessi` 178/178, `repeatableChoiceCopies` 18/18, `rawFeatsReads.audit` 11/11 ed `eccezioni` 170/170.

- `vitest.cert.config.ts` con `-t '^(?!.*ogni PG)'` in 231,06 s, copie 22/22 e apertura 19/19. Esclusi i due giri sui PG. `git diff --check` pulito.

### Checklist
1. Sì, rossi elencati sopra. Parità già verde.
2. N.a., nessun testo nuovo.
3. N.a., nomi invariati.
4. Sì, ID e slug sia del talento sia della risposta.
5. Sì, discesa al 1°, riapertura e ritorno al 20°.
6. N.a., nessuna spunta.
7. N.a., inventario invariato.
8. Logica condivisa dal piano. Nessuna verifica visiva.
9. Sì, un solo talento di abilità efficace per la Canaglia.
10. Sì, misure e limiti indicati.
11. N.a., criterio del piano dal brief. Descrizioni delle Dedizioni lette.
12. Sì, conflitto fra alias e vecchio prefisso riprodotti e corretti.
13. N.a., nessuna nuova regola di gioco.
14. Sì, copie, concessioni, Dedizioni, piano, sequenze e migrazioni.
15. Sì, lettori indicati sopra, fino a caselle e addestramenti.
16. Sì, fonti multiple e alias della stessa casella.

### Non verificato
`test:guardie`, suite completa, CI e giri su tutti i PG esclusi dal brief. `check:delegato` imposta tre fork, verifiche separate per rispettare il limite di uno. Nessun CSS o componente modificato. Nessuna verifica nel browser. Non isolata la causa dell’impronta diversa con il catalogo nello stesso processo.

### Decisioni richieste
Nessuna.

## Correttivo 4d7, base b87415f94

### Esito
Correzione su `claude/codex-4d`, senza commit, push o PR. La precedenza delle copie e le origini restano quelle di `redundantFeatCopies`. Aberrant resta sulla copia al 4°, con Intimidazione, Occultismo e tradizione occulta. Marshal al 14° offre Intimidire addestrato.

### Test visti rossi prima del fix
`copieScelte.test.ts`, 13 rossi su 13. Sei incroci di Aberrant e Multitalented (4°, 9°, 14°, nei due ordini), Swashbuckler e Thaumaturge con la prima risposta importata, menu di Marshal, Druid, Oracle e Sorcerer, costo di Pirate e Inventor (12 ricalcoli per 8 viste). Dopo il primo intervento restava rosso il costo. `copieCatalogo.test.ts` ha registrato 2.320 scarti iniziali, inclusi i confronti delle risposte, degli effetti e delle domande.

### File e comportamento
Regola del piano dal brief. Per Sorcerer «You become trained in the bloodline's two skills» e «they are sorcerer spells of your bloodline's tradition». Marshal «You become trained in that skill or become an expert if you were already trained in it». Swashbuckler «Choose a swashbuckler's style» e Thaumaturge «Choose an implement». Nessuna variazione alle regole dei talenti.

Altri lettori controllati: `prepareStoredCharacter`, `getEffectiveFeats`, `characterWithoutEntry`, `getDedicationSpellcasting`, `setFeatPlanChoice`, `processInnateSpells`.

- `grantOwnership` e `featPlanChoices` condividono `copyGroups`. Tolto il filtro sulle concessioni dal raggruppamento. Le chiavi temporanee e l’abbinamento delle figlie servono solo ai genitori. Dopo una concessione recuperata si usano i gruppi aggiornati. La regola che decide se creare una voce è invariata. Quando la copia manuale copre già la concessione, la prova al 4° e al 9° parte da due righe salvate.
- `featChoiceMigration` evita l’importazione parziale del vecchio modale se il gruppo ha già risposte. Nei vecchi dati manca l’autore di una risposta. Solo la chiave semplice che coincide col modale, con le sole posizioni corrispondenti e un’altra copia con gli stessi valori e altre risposte, si considera automatica. Una vecchia risposta manuale scritta in forma identica è indistinguibile. Le chiavi indicizzate del piano restano esplicite.
- `planRecalc` riusa le viste già risolte in una cache separata con gli stessi limiti e revisioni delle viste normali. Tolto il ricalcolo diretto a ogni riga. Restano gli oggetti della lista corrente anche quando il contenuto è uguale dopo riapertura.
- `featurePlanChoices` assegna l'unica casella del compagno alla copia efficace nel piano. Altrimenti `levelSections` poteva nasconderla come superflua. Aggiornata `MAPPA-APP` §§ 2.9 e 2.14.

### Giro di critica e attesi
Due ulteriori rossi in `copieScelte` per la sola abilità salvata. La migrazione caricava anche lo stile o lo strumento. Nel primo tentativo di estendere il recupero a voci assenti erano rosse sette prove di rimozione. Assegnare chiavi anche alle voci senza figlie ne rompeva quattro. Ripristinato il criterio originale per entrambe le operazioni, poi 178/178. Nessun atteso preesistente modificato.

La prova del catalogo confronta la singola con le due copie nella stessa fase, prima e dopo riapertura. La selezione crea anche le concessioni fisse. Si ordinano gli effetti per evitare che la posizione di Shield Block conti come un effetto diverso. Il confronto delle risposte memorizzate nella mappa riguarda la voce in prova, perché una concessione fissa può avere anche un alias indicizzato della stessa risposta dopo una migrazione.

Il catalogo ha fatto emergere anche quattro richieste di avanzamento del compagno nascoste (Druido, Ranger, Comandante, Campione) e differenze per Domain Initiate, fra cui Dedication to the Five e Unholy Pact. In quest'ultimo caso le figlie possono avere chiavi anche senza GrantItem generico. Due ulteriori prove sulle sole chiavi semplici hanno impedito che due copie uguali si cancellassero a vicenda.

### Tempi in millisecondi
Guerrieri 20 ricostruiti, 34 talenti di classe e due Dedizioni al 4° e al 6°, eventuali copie al 12° e al 14°. La scheda esatta dei 175 ms non era allegata. Base `b87415f94` letta con `git show` e lavoro alternati due volte, medie delle due mediane di 17 misure dopo 6 di riscaldamento. Clonazione esclusa. Ultima colonna con `resetPlanRecalcMemo` prima di ogni chiamata. Sonde rimosse.

| Dedizioni | Copie per ciascuna | Ricalcolo prima → dopo | Apertura | Caselle a caldo | Caselle a cache vuota |
|---|---:|---:|---:|---:|---:|
| Pirate + Inventor | 1 | 9,62 → 9,05 | 9,75 → 8,73 | 0,47 → 0,45 | 7,58 → 6,03 |
| Pirate + Inventor | 2 | 10,56 → 9,26 | 11,53 → 9,19 | 62,51 → 4,05 | 64,58 → 39,09 |
| Rogue + Inventor | 1 | 10,60 → 7,98 | 9,06 → 7,87 | 13,06 → 12,37 | 25,33 → 22,65 |
| Rogue + Inventor | 2 | 9,66 → 8,65 | 9,39 → 8,77 | 86,78 → 36,10 | 80,80 → 74,46 |
| Sorcerer + Marshal | 1 | 13,93 → 11,20 | 12,87 → 11,54 | 1,23 → 1,03 | 7,68 → 7,81 |
| Sorcerer + Marshal | 2 | 11,64 → 11,61 | 12,07 → 12,39 | 2,20 → 2,45 | 30,46 → 49,82 |

A caldo tutte le coppie restano sotto 80 ms. A cache vuota Rogue + Inventor ha toccato 80,00 ms nella seconda serie. Sorcerer + Marshal ora paga il calcolo dei rami prima omessi. Senza doppioni nessun rallentamento sistematico.

Per 349 schede QA senza doppioni non ripetibili coincidono i JSON di apertura, ricalcolo e caselle fra base e lavoro. Primo PG per file, esclusi i pacchetti, data e casualità fissate per la generazione degli identificatori mancanti degli oggetti.

### Comandi eseguiti
- Vitest senza cache, minForks e maxForks a 1. Giro d'area di 224 file in 502,66 s su copie, concessioni, Dedizioni, incantesimi d'archetipo, piano, sequenze, innati e risorse. 8.402 verdi, 32 saltati in `qaFixtures`, un rosso nel nuovo catalogo sui domini. Fra i verdi `rawFeatsReads.audit` 11/11, `eccezioni` 170/170, `copieConcessioni` 60/60 e `grantOwnership.sequenze` 9/9. Dopo la correzione dei domini, ripetizioni mirate di 179/179 e 231/231.
- Banco con `vitest.cert.config.ts` e `-t '^(?!.*ogni PG)'` in 262,68 s. Copie 22/22, apertura 19/19, esclusi i due giri sui PG.
- Ultimo giro su 21 file, 699 verdi e una segnalazione del controllo aggiunto al catalogo. Verdant Weapon salva il seme nel personaggio, già confrontato fra gli effetti. Corretto il controllo della risposta e raggruppata la ricerca delle caselle dei privilegi, includendo tutti i talenti qi. Ultimo giro sui due file nuovi 14/14 in 52,08 s. Catalogo in 31,83 s, 382 talenti, copia vuota sopra e sotto, zero scarti. Su Guerriero 20 con posto personalizzato, una risposta per talento. Per 42 senza menu utilizzabile, 19 opzioni senza filtri e 23 valori simulati di vecchi salvataggi. Non si verifica ogni combinazione di risposte o prerequisiti.
- `npx tsc -b` verde con configurazione che sposta solo la cache in TEMP, dopo aver tipizzato il posto del catalogo. ESLint verde sui sette file TypeScript. `git diff --check` pulito.

### Checklist
1. Sì, regressioni dei tre punti viste rosse. Controlli aggiuntivi sulla costruzione dei dati del catalogo aggiunti dopo.
2. N.a., nessun nuovo testo.
3. N.a., nomi invariati.
4. Sì, slug e ID Foundry nello stesso gruppo.
5. Sì, discesa al 1°, riapertura e risalita al 20°.
6. N.a., nessun effetto situazionale.
7. N.a., nessun dato di inventario modificato.
8. Logica comune al piano, verifica visiva non eseguita.
9. Sì, singola applicazione confrontata con la scheda senza doppione.
10. Sì, conteggi e limiti indicati.
11. N.a., regola del piano stabilita dal brief. Descrizioni delle Dedizioni controllate.
12. Sì, criticità e tentativi scartati sopra.
13. N.a., nessuna nuova regola specifica per talento.
14. Sì, giro d'area e ripetizioni mirate.
15. Sì, lettori indicati sopra, inclusi menu e tradizione.
16. Sì, più fonti, parità di livello e chiavi delle figlie.

### Non verificato
`test:guardie`, suite completa, CI e giri su tutti i PG esclusi dal brief. Omesso `check:delegato` perché usa tre fork. Nessun CSS toccato. Da ricontrollare nel browser a 1440 e 375 le caselle di Dedizione e compagno nel piano.

### Decisioni richieste
Nessuna. Il limite sui vecchi modali è indicato sopra.

## Correttivo 4d6, Form Lock, Sapienze concesse e base senza Dedizione

### Esito
Tre correzioni su `claude/codex-4d`. Un conflitto con un atteso precedente. Nessun commit, push o PR.

### File e comportamento
1. Player Core 2 pp. 125 e 223. La versione di classe di Form Lock è del Monaco al 14°, quella del Lottatore richiede la sua Dedizione. Il requisito d'uso del JSON resta «You have a creature … Grabbed … or … Restrained». `dedicationRequirements` distingue il posto della classe attiva. `featSlotUsage`, `ignoredFeats`, `unmetFeatPrereqs`, `archetypeDedication`, `featAvailability`, `featOffers`, `prereqValidator` e la preselezione in `FeatBrowser` rispettano le due vie. Il solo tratto monk non autorizza la Dedizione del Monaco.

2. `grantOwnership` conserva la risposta già data a una Sapienza concessa, anche nella deduplica. `grantedLore`, `featPlanChoices` e `repeatableChoiceCopies` distinguono quella risposta dal valore precompilato. Decisione in `fix-abilita-divinita-dedizioni.md` riga 104. Hellbreaker «Additional Lore … for both Devil Lore and Hellknight Lore», Sister of the Golden Erinys «Additional Lore … for Devil Lore». Le nuove concessioni sono ancora precompilate.

3. In `recalcSpells`, `underlyingCasting` ricava gli innati dalla vista senza Dedizioni incantatrici tramite `innateRowsAtLevel` e riaggiunge quelli degli oggetti personalizzati. Player Core p. 299, grado addestrato per gli innati ed esperto dal 12°. Confronto con `removeFeat` al 20° su Guerriero, con ritorno dal 1° e riapertura. Per tutte le otto coppie la base è arcana, spontanea, Carisma, addestrato.

Altri lettori controllati: azioni, piano desktop/mobile e stampa dei livelli, `ancestryBackgroundEffects`, `featSkillGrantWalk`, `addMissingRepeatableGrants`, blocco principale e voci in sosta degli incantesimi. Il catalogo di Foundry resta intatto.

### Test visti rossi prima del fix
- `formLock.test.ts` › offerta e prerequisito, azione/piano/stampa e riapertura (class e secondClass), solo Wrestler nel posto di archetipo. 5 rossi, poi 5 verdi. Il primo giro ha anche incontrato EPERM sulla cache di Vitest, disattivata nei successivi.

- `dedizioniLoreFisse.test.ts` › Hellbreaker: una copia con una Lore diversa da quella del talento resta modificabile, più i quattro casi «mantiene le risposte scritte a mano» (prima, seconda, entrambe, Sorella). 5 rossi. Poi 276 verdi in quattro file con copie, sequenze e svuotamento.

- `recalcSpells.baseline.test.ts` › «la base coincide con la rimozione della Dedizione» e «mantiene gli innati indipendenti». 18 rossi, poi verdi. Eldritch Researcher con Words of Unraveling, Entities From Afar e Lorefinder (innati occulti), Prophet of Kalistrade con Prophet's Lockbox (occulto), Infernal Pactbreaker con Proscribe Devilry e Commandeer Hellmouth (divini), Mago e Druido con Storyteller's Mask («either arcane if you have Wizard Dedication or primal if you have Druid Dedication»). Controllati anche Otherworldly Magic e First World Magic all'11° e 12° e un anello personalizzato.

### Comandi eseguiti
- Vitest senza cache, minForks e maxForks a 1. 151 file in 305,49 s, 7.066 verdi, 32 saltati in `qaFixtures`, un rosso. Inclusi `eccezioni` 170/170, `dedicationRequirements` 5/5, `dedizioniLoreFisse` 168/168 e `recalcSpells.baseline` 79/79.
- Unico rosso, `rimozioneConcessi.test.ts:497` › «Hag Lore sostituisce una risposta errata o vuota e sale una volta per soglia». Si aspetta Hag al posto di Mining. Player Core p. 77 e JSON «Additional Lore … for Hag Lore» fissano la concessione nuova. Il brief 4d6 richiede di conservare ogni risposta diversa già salvata. Nessun atteso modificato.
- Tempo di `recalculateCharacter` su otto Guerrieri 20, dieci ripetizioni per gruppo, un gruppo di riscaldamento e mediana di sette gruppi da 80 ricalcoli. Prima 2,34 ms/PG, dopo 2,29 ms/PG. Sonda rimossa.
- Ripetizione finale per Form Lock, conteggio e rimozione del Lottatore, selettore ed eccezioni, 435/435 in 12 file. La verifica aggiunta sulla rimozione è stata eseguita solo dopo il fix.
- `npx tsc -b` ha incontrato EPERM scrivendo la cache. Verde con configurazione in TEMP che estende quella del progetto e cambia solo `tsBuildInfoFile`. `npx eslint` verde sui 17 file TS/TSX, `git diff --check` pulito.

### Checklist
1. Sì, rossi elencati sopra.
2. N.a., nessuna stringa nuova.
3. N.a., nessun nuovo nome in interfaccia.
4. Sì, slug e ID Foundry, inclusi apostrofi.
5. Sì, discesa, risalita e riapertura.
6. N.a., nessuna spunta.
7. N.a., inventario invariato.
8. Logica condivisa, nessuna misura visiva.
9. Sì, azione singola e conteggio delle copie.
10. Sì, verifiche e limite riportati.
11. Sì, manuali e descrizioni sopra. Nessun cambio al tiro o alla durata.
12. Sì, provati anche la variante spenta, risposte corrette nel piano e fonti concorrenti.
13. Sì, casi sopra e tabella delle Sapienze del lotto precedente.
14. Sì, test mirati dell'area con il conflitto descritto.
15. Sì, lettori elencati sopra.
16. Sì, fonti multiple e copie con risposte distinte.

### Non verificato
Nessun browser, suite completa, giro intero o CI. test:guardie: escluso dal brief. Verifiche separate perché `check:delegato` imposta tre fork.

### Decisioni richieste
Nessuna. Confermato dal coordinatore: la risposta già data a una Sapienza concessa resta e la casella resta modificabile finché non è quella fissata, solo la vuota si compila da sola. La prova di Changeling Lore in `rimozioneConcessi.test.ts` è ora divisa in due (vuota, Mining).

## Correttivo 4d5, base 349d0d1cf

Ramo `claude/codex-4d`, senza commit. Questa sezione aggiorna la lettura del lotto precedente.

### Regola e attesi

`grantOwnership.inheritAnswers` cerca prima la copia efficace, poi le altre in gioco, poi le restanti del piano posseduto, dal livello più basso. Copia tutte le risposte solo sulle voci vuote. Per le figlie usa lo stesso `matchCopies` delle concessioni, per preselezione e poi per posizione. Eliminato l'abbinamento separato che confrontava ogni figlia solo con quella della copia efficace.

In `rimozioneConcessi` la nuova Pirate eredita Abyssal al 6° anche dopo aver tolto e ripreso la fonte. Multitalented eredita Additional Lore e Mining al 9°. In `copieConcessioni` la prima risposta data a due copie vuote vale anche per l'altra, compresa Sailing. Le modifiche successive restano indipendenti. Nelle sequenze la scheda di riferimento ha una chiave permanente solo dopo una modifica esplicita, come nel piano con una sola presa.

### Test visti rossi prima del fix

Prima delle modifiche al motore, 33 rossi su 236 nei due file. Matrice di Inventor, Rogue, Pirate e Alchemist in entrambi gli ordini sotto, alla pari e sopra, Rogue al 4°, Pirate con due Sapienze vuote, quattro semi, menu Rogue e i due casi ripristinati. Rossi anche il caso aggiunto di tre copie e il confronto con Stealth sulla copia efficace. Dopo la prima correzione, 236 verdi escludendo il solo confronto del menu.

Nel giro di critica, riaprendo al 1° con Archetipo Gratuito spento, la copia vuota al 4° riceveva armatura dal 6° sospeso invece di arma dal 12°. Ora, dopo la voce efficace al livello corrente, hanno precedenza le voci in gioco al 20°. Verificati anche cambio e ripristino dell'abilità con il menu già aperto.

`featPlanChoices` ricalcola il ramo isolato al livello della casella con `recalculateCharacter` e `grantsResolved`. Salta la ricostruzione delle fonti che ridarebbe la copia esclusa. Anche la vista senza la voce e `planCharacterAtLevel` seguono la stessa strada. L'elenco del 12° coincide con quello della sola copia con Thievery, anche al 4° e al 20° del PG. Rogue Dedication nel JSON dà «a skill feat» e «Stealth or Thievery plus one skill of your choice». Il criterio di eredità viene dal brief.

Guardia `rawFeatsReads.audit.test.ts` inizialmente 10/11, riga 468 di `recalcSpells.ts`. Tolte entrambe le letture di `complete.feats` nel ciclo. Si usa la stessa lista di `getFeatsInPlay` per trovare le copie superflue e isolare i rami. Guardia invariata, poi 11/11.

Altri lettori controllati: `prepareStoredCharacter`, `getEffectiveFeats`, `getFeatChoiceValue`, `getFeatPlanChoices`, `setFeatPlanChoice`, `planCharacterAtLevel`, `innateRowsAtLevel` e libro delle formule.

### Verifiche 4d5

Vitest con un solo fork e `--no-cache`, 212 file in 540 s. 7.970 verdi, 32 saltate da `qaFixtures`, 31 rosse. Verdi `copieConcessioni` 60/60 (semi 1, 3, 77, 2024, 12 sequenze ciascuno), `rimozioneConcessi` 177/177, `grantOwnership.sequenze` 9/9, `innateLevelChanges` 33/33, `eccezioni` 170/170, `rawFeatsReads.audit` 11/11. `npx.cmd tsc -b` con sola cache in TEMP e `npx.cmd eslint` sui sette file TS puliti.

Ripetuti solo i sette file rossi caricando i cinque moduli originali da `git show 349d0d1cf`. 242 verdi e gli stessi 31 rossi per nome e messaggio. Configurazioni di prova rimosse. Nessun cambio a queste prove.

Banco con `vitest.cert.config.ts` e filtro che esclude «ogni PG», 41/41 in 254 s (22 copie, 19 apertura, 2 giri esclusi). `git diff --check` pulito.

<details>
<summary>31 prove già rosse sulla base, per nome</summary>

| File | Prove |
|---|---|
| `innateFourthRound.test.ts` (3) | `` due righe, ognuna col suo rango, con l’uso condiviso e il limite solo sulla seconda ``<br>`` lanciato l’uno, anche l’altro resta senza usi; il riposo li ridà entrambi ``<br>`` chi aveva già speso Teleport prima della riga nuova non la trova carica `` |
| `battleFormInnateLimits.test.ts` (3) | `` 7° rango: fauci 2d10 + 1d12 elettricità, corno 3d8 a 3 m, soffio 6d12 ``<br>`` 9° rango: i numeri del grado (danno +12, portata maggiore) con i dadi del talento; soffio 6d12+4d6 ``<br>`` Forma di Drago anche da un'altra fonte: l'incantesimo resta quello, il talento è una fonte a sé da scegliere `` |
| `dedizioniLoreFisse.test.ts` (6) | `` Golden Legionnaire: la addestra ``<br>`` Twilight Talon: la addestra ``<br>`` Wild Hunter: la addestra ``<br>`` Animal Actor: Natura e la Lore dell'animale scelto, esperto se le avevi già; nessuna casella del grado ``<br>`` Lama del Leone al 2°, Lore Aggiuntiva al 4°, Commander al 6°, Aldori al 10°: Pesca non addestrata ``<br>`` Hellbreaker: una copia con una Lore diversa da quella del talento resta modificabile `` |
| `innateSpellStats.test.ts` (1) | `` occulto e divino esperti (una statistica): +18 e CD 28 con Car +2 (numeri dal livello) per tutti e due `` |
| `strikeActionTicks.offGuard.test.ts` (12) | Surprise Attack, Solo Dancer, Voice of Authority — `` con il talento: una spunta +2 senza tipo sul tiro per colpire, con il promemoria; senza il talento nessuna ``<br>Surprise Attack, Solo Dancer, Voice of Authority — `` il talento vale sia con lo slug sia con l'`_id` Foundry ``<br>Surprise Attack, Solo Dancer, Voice of Authority — `` non armata non cambia il tiro; armata dà +2 ``<br>`` talento dell'Assassino (Guerriero con il talento): la spunta ``<br>`` il testo di Solo Dancer parla di chi agisce dopo di te, non dell'abilità ``<br>`` armarle tutte ne lascia una sola (+2, non +12) `` |
| `weaponFormulaRules.test.ts` (3) | `` Ivy Playhouse Strike: un valore negativo (-1 per dado) passa i filtri e resta negativo ``<br>`` Commitment to Justice: 3 per dado (moltiplicatore), con la spunta del talento accesa ``<br>`` il pugno non riceve la spunta del bastone; un bastone si `` |
| `innateRequiredEffect.dom.test.tsx` (3) | `` Accursed Magic: Lancia spento finché non spunti lo stato; la spunta vale per le tre righe ``<br>`` Desperate Wish: aspetta l’effetto della libreria, che esiste davvero ``<br>`` Desperate Wish con l’effetto attivo: si lancia `` |

</details>

### Checklist 4d5

1. Rosso prima del fix, sì per tutti e tre i difetti. Cambio e ripristino nel menu sono controlli aggiuntivi.
2. Stringhe bilingui, n.a. Nessun testo aggiunto.
3. Nomi italiani, n.a. Nessuna etichetta cambiata.
4. Slug e ID, sì nelle prese del selettore e nelle riaperture.
5. Livello, sì dall'1 al 20 e con varianti spente e riaccese.
6. Pannello situazionale, n.a.
7. Inventario, n.a.
8. Desktop e mobile, motore condiviso. Nessun controllo visivo.
9. Doppia applicazione, sì per Dedizioni e figlie.
10. Report, sì con conteggi distinti per giro.
11. Manuale, n.a. Regola del piano del brief, nessuna modifica alle regole dei talenti.
12. Critica, sì con tre copie al 1° e modifica a menu aperto.
13. Estensioni a singoli oggetti o talenti, n.a.
14. Area, sì con i limiti e i rossi riportati sopra.
15. Lettori, sì per quelli elencati.
16. Collisioni, sì con legami distinti, parità di livello e riapertura.

Nessun browser, suite completa, `test:guardie`, giro sui PG o CI come da brief. Controlli separati al posto di `check:delegato` che imposta tre fork. Nessuna decisione in sospeso.

## Copie indipendenti, base 3511f361f

Ramo `claude/codex-4d`, senza commit. Regola del brief sulle copie del piano. Nessuna modifica ai dati Foundry, ai contratti o alle eccezioni.

### Test visti rossi prima del fix

`copieConcessioni.test.ts`, 5 su 5 rossi sulla base, poi 5 su 5 verdi. Inventor spariva al 9°, Rogue al 4° e al 12° lasciava due talenti anche dopo rimozione o sostituzione, Pirate non dava Sapienza al 4°, Guardiano mostrava una sola reazione. Inventor Dedication «You gain the ... Inventor ... skill feat», Rogue «You gain a skill feat», Pirate «You gain the ... Additional Lore ... general feat». Le due reazioni distinguono «An enemy reduces you to 0 Hit Points» e «A foe's Strike reduces you to 0 Hit Points».

### Regola e attesi

Eliminato `alignSharedParents`. La vista degli effetti decide prima i genitori, poi i discendenti, per identità di catalogo. Vince il livello minore, poi la concessione e infine l'ordine del piano. Le origini conservano la precedenza e la molteplicità proprie. `ActionsPanel` usa le chiavi distinte di `characterActions`.

La regola iniziale di Pirate al 6° e Rogue al 9° è stata corretta in 4d5. La Sapienza è visibile e modificabile su entrambe le righe. Le due prese di Dwarven Lore conservano ciascuna Dwarf, con una sola Sapienza efficace. Tre confronti con una terza fonte all'8° hanno rilevato una concessione in più all'11° nel primo giro, corretta senza cambiare l'atteso.

Tolti anche `alignDedicationGrants` e il doppio riconoscimento delle figlie in `setFeatPlanChoice`. Il collegamento sta in `linkCopies`. Prevalgono la chiave salvata e la scelta dinamica. Se mancano, contano i posti concessi dalla regola, lo slot, il livello e l'ordine. Per i requisiti di grado resta il livello effettivo della figlia. Le chiavi `copy:` servono finché c'è concorrenza. Le risposte esplicite usano la chiave storica. Restano condivisi il libro, gli slot e le scelte esterne alle voci.

- `grantOwnership.sequenze` controlla Dwarven Lore anche quando Paragon arriva dopo la presa manuale. Richiede una figlia per fonte e una sola efficace.
- `classArchetypeDedication` ora richiede anche la chiave della manuale di Battle Creed e Seneschal. `featPlanChoices.banco` verifica due Robustezze salvate, con legami distinti. `resourceLevelChanges` verifica tre voci quando c'è anche la presa sospesa. Una sola ha effetto, PF e ferita invariati.
- `QFA-22-comandante-spenti-L5.json` ha una Lengthy Diversion per ciascuna Deceptive Tactics, al 2° e al 4°. La variante determina quale vale. Identici gli altri dati e le prove delle fixture.
- Ulteriori rossi in `copieConcessioni` durante il lavoro. Battle Creed moltiplicava Robustezza alla riapertura, il lettore delle formule prendeva la prima copia, il libro riempiva le risposte parziali dopo rimozione, due slug storici in posti diversi si separavano e due Sapienze al livello della stessa copia ne creavano una terza. Visto rosso anche Linguist sulla base.

- In `innateLevelChanges` tre attesi fissavano il trasferimento. Ora la concessione della Dedizione manuale al 4° resta al 4°, anche se la vecchia riga riporta il posto di classe. I due casi Battle Creed verificano che gli usi già spesi restino sospesi, poi ritornino. Le due prese di Paragon hanno ciascuna la propria figlia ripetibile e il proprio contatore. La ricostruzione delle spese in `processInnateSpells` esamina separatamente i rami che resterebbero nascosti anche al 20°.

### Altri lettori controllati

`getFeatsInPlay`, `getEffectiveFeats`, `getRedundantFeats`, `getFeatsWithMissingDedication`, `getFeatPlanChoices`, `levelSections`, `prepareStoredCharacter`, `getCharacterActions`, `ActionsPanel`, le formule alchemiche e `innateRowsAtLevel`. Le caselle restano indicizzate sul piano originale. Per offerte e condizioni si escludono gli altri rami. Solo una voce completamente vuota eredita dal ramo efficace, prima per risposta fissa e poi per posizione. `covers` verifica la concessione efficace al livello della proposta.

### Verifiche sulle copie indipendenti

Matrice su Inventor, Rogue, Pirate, Alchemist e Animal Accomplice. Tre livelli relativi, due ordini, risposte uguali, diverse o assenti, due modifiche, rimozione di ciascuna fonte, sostituzione, variante, discesa, risalita e due aperture. A ogni passaggio si verificano gli effetti dall'1 al 20. Pet qui non ha una risposta da scegliere. Per le formule la matrice usa identificatori di prova e il caso del libro usa due formule del catalogo. Sequenze Rogue con semi 1, 3, 77 e 2024, 12 casi per seme e rimozione in entrambe le direzioni. Confronto della scheda riaperta con la fonte superstite, risolvendo il suffisso numerico delle chiavi sulla posizione attuale.

Giro esteso finale in Vitest, un fork con `--no-cache`, 237 file. 8.132 prove superate, 32 QA saltate, 19 fallite. Compresi `copieConcessioni` 57/57, `rimozioneConcessi` 177/177, `eccezioni` 170/170, `innateLevelChanges` 33/33 e `originDuplicateFeats` 43/43 con Nano dell'Incudine.

Ripetuti i sette file rossi usando i moduli originali di `3511f361f` letti da Git, senza cambiare ramo. 237 verdi e gli stessi 19 rossi, stessi nomi e messaggi. In `dedizioniLoreFisse` Golden Legionnaire, Twilight Talon, Wild Hunter, Animal Actor, la catena Lama del Leone con Pesca e la Sapienza modificata di Hellbreaker. In `RestModal.dualClass.dom` Crimson Oath Devotion recupera 1 anziché 2. In `familiarAbilityLimit` i limiti di Incredible Familiar (Familiar Master) e Psychopomp Familiar sono 4 e 2 anziché 6 e 3. Gli altri dieci riguardano Commandeer Hellmouth (`innateFourthRound`, 3), Shape of the Cloud Dragon (`battleFormInnateLimits`, 3), Perfect Ki Expert (`innateSpellStats`, 1), Accursed Magic e Desperate Wish (`innateRequiredEffect.dom`, 3). Attesi intatti.

Banco con un solo fork e cache Vitest disattivata. Primo giro 82/84, poi 84/84 in 789 s e di nuovo 84/84 in 811 s sul codice finale. Rimozione 25, scenari 18, apertura 19, copie 22. Esclusi i tre giri su tutti i PG. Il caso Pirate confronta anche le chiavi dopo la rimozione. Stato e scelte con `CERT_PARTI=57 CERT_PARTE=8` da 39/43 a 43/43 (16 e 27) in 198 s, dopo il ripristino del formato storico della chiave nelle modifiche esplicite a Natural Ambition. Ripetuti anche questi sul codice finale, 43/43 in 192 s.

`npx.cmd tsc -b tsconfig.4d.json` riuscito con configurazione che sposta soltanto `tsBuildInfoFile` in TEMP. ESLint sui 17 file TS senza errori o avvisi. Rimossi i tre file temporanei del worktree. `git diff --check` pulito. Nessun commit, push o PR.

Tempi locali su Ladro 20 sintetico, 38 prese e 4 concessioni, con clonazione fuori misura. In ogni processo 20 riscaldamenti e 60 misure per funzione. Ordine base, lavoro, lavoro, base. Mediane di ricalcolo in ms 13,94 / 14,09 / 14,86 / 16,66. Apertura 13,48 / 13,62 / 12,99 / 13,68. Media delle mediane da 15,30 a 14,48 e da 13,58 a 13,30. Dispersione fra processi, nessuna evidenza di peggioramento. Nella misura iniziale singola sulla base 12,72 e 13,32.

Non eseguiti browser, suite completa, `test:guardie`, giro intero e CI. Al posto di `check:delegato` eseguiti separatamente i controlli del brief con un fork. Nessun CSS toccato. Nessuna decisione in sospeso.

### Checklist delle copie indipendenti

1. Rosso prima, sì sui quattro difetti. Matrice, sequenze e controlli incrociati aggiunti durante la correzione.
2. Stringhe EN/IT, n.a. Nessun testo nuovo.
3. Nomi italiani, n.a. Nessun identificatore a schermo.
4. Slug e ID, sì. Compresi i due omonimi e Stonemason's Eye.
5. Livello, sì. Tutti i livelli, discesa e risalita.
6. Situazionali, n.a. Nessuna spunta.
7. Inventario, n.a. Libro e risposte delle formule restano distinti.
8. Desktop e mobile, nessuna prova visiva. Verificati piano e dati delle reazioni.
9. Doppia applicazione, sì. Robustezza, Sapienze e talenti concessi.
10. Riscontro, sì. Distinti i risultati intermedi e quelli finali.
11. Manuali, n.a. Regola di gestione del piano fornita nel brief. Letti i testi Foundry pertinenti.
12. Critica, sì. Stesso livello, terza fonte, varianti, classi doppie, salvataggi vecchi, risposte parziali e formule.
13. Estensioni, sì. Regole di concessione e identità del catalogo. La ricostruzione dei due slug perduti è specifica di Keep Up the Good Fight.
14. Area, sì. Test mirati, sequenze, fixture e banco richiesto.
15. Lettori, sì. Elenco sopra.
16. Collisioni, sì. Due ID distinti e due slug uguali, risposte dinamiche e figlie omonime.

## Ultimi cinque punti del secondo lotto

Ramo `claude/codex-4d`, base `8b09329ee`. Nessun commit.

### Test visti rossi prima del fix

1. `customPack.test.ts` › aggiorna i PF a scheda aperta. Dopo 1 → 3 prese restavano +10 PF invece di +20. Mancava il catalogo nella chiave della vista. Provati anche cambio di requisito e ritorno a una presa.
2. `rimozioneConcessi.test.ts` › Pirate Dedication usa una sola risposta. Due Additional Lore, Abyssal all’8° e una vuota al 6°. Ora i figli seguono la copia efficace del genitore non ripetibile e tornano alla manuale quando esce la fonte. Gray Corsair Training «You gain the ... Pirate Dedication ... feat», Pirate Dedication «You gain the ... Additional Lore ... general feat».
3. `levelSections.test.ts` › Reactive Striker senza Dedizione. Rimaneva Reactive Strike al 6° («You gain the ... Reactive Strike ... reaction»). Le azioni usano i talenti efficaci, comprese le proiezioni per le righe future. Il talento resta con l’avviso.
4. `rimozioneConcessi.test.ts` › Keep up the Good Fight di Knight Vigilant. Mancava la reazione. Knights of Lastwall p. 75, «Frequency once per hour», «Trigger A foe's Strike reduces you to 0 Hit Points». Il Colpo non deve uccidere e i PF precedenti devono superare 1. Il JSON ha già 1/PT1H. Errata sul solo tipo di azione di `xdv75qkv5TOFlHmM`, verificati testo, filtro e contatore Classe anche per l’omonimo del Guardiano.
5. `rimozioneConcessi.test.ts` › Battle Creed ritira le figlie. Il posto veniva sovrascritto lasciando Sailing e Warfare. La sostituzione usa il piano di rimozione prima di inserire la Dedizione imposta. Viking «for Sailing Lore and Warfare Lore», Ulfen Guard «for Warfare Lore», Mummy «You gain the ... Toughness ... feat».

### Cache e dipendenze

- `effectiveCache` usa lista immutabile, lunghezza, livello, classi, Archetipo Gratuito, Classe Doppia e ora il risultato di `getFeats()`. Al cambio del resolver si azzera. `redundantCache` usa la lista in gioco, nuova a ogni invalidazione, e resta nel lettore delle copie affinché il contratto possa rilevare un effetto doppio.
- Il loader confronta l'identità di `getGameData(...).feats`. Quando cambia rifà le definizioni e invalida la fusione con il Pacchetto personale. Anche `getCustomPackRevision()` invalida la fusione. L'indice slug/ID, la mappa UUID, i nomi delle azioni e le Dedizioni di classe seguono la lista risultante. Queste ultime dipendono anche dalla mappa dei privilegi. `featRefs` usa la singola definizione immutabile.
- `dedicationRequirements.indexed` viene ricostruito anche per oggetti riutilizzati. Dipende da nomi, cartelle, tratti e catene di prerequisiti. Per le definizioni personali si leggono i requisiti espliciti del pacchetto.
- `grantLevels.views` vive solo per un calcolo sul piano corrente, per livello ed eventuale esclusione dell'addestramento di Stonemason's Eye. Le competenze da homebrew si rileggono in `applyCustomProficiencies`. La vista dei talenti non legge l'equipaggiamento. `planRecalc`, preesistente, verifica entrambe le revisioni di pacchetto ed equipaggiamento.

### Altre verifiche e attesi

- Riesaminati cambio di classe, specializzazione, background, rimozione Custom e Dedizioni, sostituzione delle risposte e incantesimi innati. Usano il piano di rimozione o `applyGrantedFeats`. Per le fonti automatiche ricostruite interviene `completeFeatGrants`. Per un salvataggio già guasto si riconoscono le orfane di una Dedizione assente nel livello e posto ancora vincolati. Con un posto ormai libero manca la prova della vecchia sostituzione.
- In `featLevelReaders.audit` le letture di `getActiveFeats` in `featGrantedActions` scendono da 2 a 0. In `featFrequencyMax` Ka Stone Ritual e Attunement to Stone senza Dedizione ora danno nessuna nota anziché due usi. La formula conta due usi con Dedizione e rituale, tre aggiungendo Attunement. Gli altri attesi restano invariati.
- Corretti i PG positivi senza Dedizione in `featGrantedActions.adventure` (Golem Grafter, Wizard), `featFrequency` (Red Mantis Assassin), `mindShards` (Knight Vigilant), `printSheet.banco` (Swordmaster), `concessioniCoppie` (Commander, Kitharodian Actor, Hellknight, Pactbound, Zephyr Guard). Conservati gli avvisi, aggiunti casi negativi. Nessun contratto o eccezione modificati.
- Per Keep up the Good Fight il contatore verificato è quello di Classe in `ActionsPanel` tramite `isOwnedClassFeatAction`. La frequenza è nel testo della reazione e nei dati del talento. La scheda non scala gli usi orari generici (`featFrequencyMax.test.ts`).

**Altri 14 passivi con intestazione Trigger nel testo Foundry**, anche di un'azione interna, lasciati invariati. Agent of all Holds, Banishing Blow, Blessed Medicine, Defy Chains, Demolition Charge, Endure Death's Touch, Momentary Respite, Not This Time, Ragdya's Dance, Reanimating Spark, Scholar's Hunch, Shadow Self, Soul Oubliette, We're on the List.

### Verifiche degli ultimi cinque punti

- Un fork, un comando per volta. Nel giro su 197 file, 8.253 verdi, 33 saltati (32 QA e uno sulle descrizioni IT), 2 rossi sul Comandante QFA-22. Con due posti manuali, uno spento, la sola Lengthy Diversion deve restare condivisa. Corretto il riconoscimento del genitore e ripetuti 16 file, 3.867 verdi, 32 saltati, nessun errore. Nessuna modifica alle fixture. Inclusi `rimozioneConcessi` 177/177, `levelSections` 43/43, `featLevelReaders.audit` 10/10 ed `eccezioni` 170/170 nel giro esteso.
- Banco senza giri PG. 25/25 rimozione, 19/19 apertura, 22/22 copie, 17/18 scenari. La prima versione con cache del risultato finale nascondeva il doppio effetto simulato. Ripristinata la cache nel lettore delle copie, ripetuti quello scenario e quelli di Pirate e Viking Shieldbearer, 3/3. Coperti così 84/84, esclusi i tre giri PG. Parte 8/57 di stato e scelte, 16/16 e 27/27.
- Sequenze con acquisto, sostituzione o rimozione, riacquisto e riapertura di Viking o Cultivator con Viking Weapon Familiarity o Three Clear Breaths. Semi 1, 3, 77 e 2024, 9 famiglie per seme, 150 casi ciascuna, 5.400 sequenze superate.
- Mediane locali su Ladro 20 sintetico, 38 prese e 5 Sapienze concesse, 20 riscaldamenti e 60 misure su copie indipendenti, clonazione esclusa. Ricalcolo 11,70 ms e apertura 12,33 ms contro 22,34 e 23,15 del report. Piano ricostruito con le stesse dimensioni, senza la lista esatta delle 38 prese storiche. Confronto indicativo.
- `npx tsc -b` riuscito con configurazione temporanea che sposta solo `tsBuildInfoFile` in TEMP. Rimossi configurazione e test di misura. ESLint sui 24 file TS, zero errori e quattro avvisi preesistenti (un argomento inutilizzato in errataSystem e tre any in pf2e-loader). `git diff --check` pulito.

### Checklist

1. Rosso prima del fix, sì sui cinque casi sopra. Ricaricamento del catalogo, controllo esteso delle azioni e combinazioni supplementari sono prove aggiunte dopo.
2. Stringhe EN/IT, non applicabile. Si usano i testi esistenti.
3. Nomi in italiano, non applicabile. Nessun identificatore aggiunto a schermo.
4. Slug e ID, sì. Il piano, il selettore e la migrazione coprono entrambi.
5. Livello, sì. Discesa, riapertura e risalita con le fonti salvate.
6. Pannello situazionale, non applicabile. Nessuna voce aggiunta.
7. Inventario, non applicabile. Nessun dato derivato salvato.
8. Desktop e mobile, no alla prova visiva. Verificati i dati della scheda e il piano desktop.
9. Doppia applicazione, sì per Sapienze, Robustezza, Shield Block e azioni.
10. Riscontro del report, sì. Giri estesi e ripetizioni distinti.
11. Manuale, sì per la reazione di Knights of Lastwall p. 75. Il controllo riguarda elenco e frequenza, senza automazione dell'innesco.
12. Critica, sì. QFA-22, doppio effetto simulato, vecchie risposte diverse, fonte sospesa e riapertura.
13. Estensioni, non applicabile. Una sola errata per ID. Le 48 concessioni d'azione senza predicato usano lo stesso filtro di possesso e sono provate in entrambi gli ordini.
14. Area, sì. Test mirati, lettori, sequenze e banco nei limiti del brief.
15. Lettori, sì. Loader, ricalcolo, `getFeatPlanChoices`, `levelSections`, `getCharacterActions`, conteggio e filtro di `ActionsPanel`.
16. Collisioni, sì. I due Keep up the Good Fight, la Sapienza manuale e le fonti concorrenti.

### Non verificato

Da ricontrollare nel browser a 1440 e 375 px il piano, il pannello Azioni e il cambio di dottrina. Nessuna prova visiva o di sincronizzazione. Dopo le ultime correzioni ripetuti i controlli pertinenti, senza ripetere per intero i 197 file o gli 84 contratti. Esclusi `test:guardie`, suite completa, altri PG, CI e pubblicazione come da brief. Non eseguito `check:delegato` con più fork.

## Secondo lotto del gruppo 4

**File rifiutato dallo strumento di modifica: risolto** — Codex non aveva potuto modificare `src/utils/resourceLevelChanges.test.ts` e vi restavano cinque prove rosse. Le ha corrette un'altra sessione (ramo `claude/codex-4d2-prove`). La causa era in tutte la scheda di prova, non il codice.

- Quattro schede hanno ora la Dedizione richiesta: Bright Lion al 2°, Captivator nel posto gratuito del 2°. Gli attesi non cambiano.
- Robustezza è divisa in tre prove: massimo invariato quando resta la concessione di Battle Harbinger Dedication; calo e recupero con Battle Creed (Fighter Resiliency sospesa); calo e recupero con Archetipo Gratuito spento, quando Mummy Dedication è l'unica fonte di Robustezza.

Diagnosi di partenza:

| Prove rosse in origine | Riscontro |
| --- | --- |
| Flessibilità in Combattimento con un'altra fonte e riapertura di una vecchia riserva senza dormantMax | Manca Bright Lion Dedication al 2° nelle due schede con Blessing of the Sun Gods. Con la regola del brief si ottengono rispettivamente 1 e 0 punti massimi anziché 2 e 1. |
| Innato sospeso con e senza Dedizione manuale di Battle Harbinger | Manca Captivator Dedication. Aggiungerla in uno slot libero (ad esempio classe al 6°), senza cambiare la presenza o assenza della Dedizione di Battle Harbinger. Il PG è di 8°. Senza Captivator la lista degli innati è vuota già all'inizio. |
| Robustezza sospesa | Battle Harbinger Dedication dice «You gain the ... Toughness ... general feat». La copia manuale sospesa lascia attiva la concessione e il massimo resta 72. Il test chiede un massimo inferiore ai 71 PF correnti. Per provare il calo e il recupero dei PF serve anche una sospensione senza una seconda fonte, ad esempio disattivando il posto di Archetipo Gratuito con la sola Robustezza. |

Ramo `claude/codex-4d`, nessun commit. Le sezioni da «Esito» in poi conservano lo storico del primo intervento.

### Test visti rossi prima del fix

In `rimozioneConcessi.test.ts`, gruppo «concessioni concorrenti e Dedizioni attive», 11 prove su 11 rosse prima del codice. Player Core 2 p. 172, Archetypes e Additional Feats. Dopo la Dedizione si possono scegliere i talenti dell’archetipo e quelli aggiuntivi dichiarati. La sospensione con conservazione delle risposte segue la decisione del brief.

| Prova | Difetto osservato e correzione |
| --- | --- |
| 1 Slither | La riga in attesa di Acrobat copriva Quick Squeeze. La selezione, il ripristino e la coda verificano la copertura al livello della proposta. Contortionist e Slither dicono «You gain the ... Quick Squeeze ... skill feat». |
| 2 Sapienza fissa | La risposta Dragon al 5° nascondeva quella al 2°. Anche le risposte fisse si confrontano per livello, lasciando intatte le prese manuali. Dragon Lore e Draconic Acolyte «for Dragon Lore». |
| 3 Elven Lore | Il ripristino abbinava Dwarf alla seconda copia di Dwarven Lore dopo una rimozione estranea. Si ricontrollano le risposte già coperte prima di aggiungere copie. |
| 4 Dottrina | Warpriest ritirava Shield Block dopo la chiusura del piano. Anticipati i talenti di dottrina, Vindicator, Improved Familiar Attunement e Diehard di Warrior of Legend. La debolezza resta dopo le resistenze. Viking Weapon Familiarity «You gain the ... Shield Block ... reaction». |
| 5 Divine Healing | Il riposo dava 2 anziché 1. I lettori degli effetti condividono la vista efficace, inclusi i quattro lettori di devotionSpellSources usati da processDevotionSpells. «You gain the ... Lay on Hands ... devotion spell». |
| 6 Signifer | Il catalogo chiedeva un nome inesistente. fixKnownFeatPrerequisites sostituisce Hellknight Signifer Dedication con Hellknight Signifer Preferment, che richiede Hellknight Dedication. |
| 7 Gray Corsair Training | Pirate Dedication («You gain the ... Pirate Dedication ... feat») continuava ad abilitare Walk the Plank. La chiusura parte dalle radici indipendenti, abilita i figli e poi le prese sbloccate fino a stabilità. |
| 8 Stalwart Defender | Nove voci in minuscolo davano effetti senza Dedizione. Il confronto ignora le maiuscole e restituisce il nome del catalogo per la traduzione. |
| 9 Catene | Advanced Maneuver («You gain a fighter feat») sfuggiva al controllo testuale. L’indice usa requisito esplicito, cartella con una Dedizione, poi requisiti di altri talenti. Tragic Lament riconosce Celebrity o Dandy. Valgono le offerte della tabella archetypeAdditionalFeats. |
| 10 Posto generale | Dueling Acumen si attivava perché il filtro guardava solo classe e abilità. Aggiunto general. |
| 11 Guardiano | La migrazione perdeva l’identità di Keep Up the Good Fight. Conserva gli ID espliciti. Per lo slug storico sceglie Guardiano nel posto della classe Guardiano, anche secondaria, e Knight Vigilant negli altri casi. |

### Altri lettori controllati

| Uso | Moduli |
| --- | --- |
| Azioni, attacchi, oggetti e tiri | agileShieldGrip, alchemistBombs, clericWeapon, dinamoModular, eldritchShotStrike, elementalWrath, featGrantedActions, fistStrike, grantedCritSpec, grantedUnarmedStrikes, initiativeSkill, initiativeSubstitution, initiativeTiebreak, inventorActionDamage, kineticistBlast, kineticistDedicationElements, mindSmithWeapon, monkFlurry, monkStrikeAlterations, qiSpellDamageTypes, spellDamageMaterial, strikeMap, strikeReach, strikeTraitToggles, vishkanyaVenom, weaponFamiliarity |
| Incantesimi, risorse, domini e compagni | SummonModifiersPanel, SummonPickerModal, alchemicalFamiliar, archetypeDomainFeats, archetypeSpellFeats, bardComposition, bloodlineSkills, classSpellExtras, clericDivineFont, clericDomainSystem, dedicationSpellcasting, deepLore, devotionSpellSources, focusCalculator, magicalKnowledge, magusSpellcasting, oracleChoices, oracleExtras, runesmithFamiliar, sorcererBloodMagicEffects, sorcererBloodlineSpells, sorcererCrossblood, sorcererEvolutions, spellSources, spellcastingRankRules, summonModifiers, summonPickerLogic, summonSources, summonerDedication, witchSpells, wizardBond, wizardSpellshape |
| Regole, competenze ed effetti delle classi | ImpulsePanel, MyAllyOffersSection, activeRules, allyOfferChoices, ancestryBackgroundEffects, aristocraticArms, auraDefaultOn, barbarianFeatEffects, barbarianFuryFeat, barbarianRage, bardFeatEffects, beastLord, championAuraAllies, championFeatEffects, clericReminders, clericSyncretism, commanderTactics, craftingSlots, customEffects, dragonDisciple, druidGaps, druidOrderSystem, dwarfEnergyEmanation, effectSuggestions, exemplarIkons, exemplarImmanence, exemplarSimpleFeats, exemplarSpark, facelessTrickster, featDailyPicks, featPredicates, featProficiencies, featSkillEffects, featSkillGrantWalk, fighterCombatFlexibility, ghostArchetype, impulsePanelState, necromancerSimpleFeats, necromancerThralls, preparedSlots, recalcAbilitiesSkills, recalcDefenses, recalcMovementSenses, treatWounds |
| Vista efficace anche per i dati parziali | innateSpellSources. Il livello mancante mantiene la lettura delle voci future. |
| Elenchi e contatori del piano | DruidModal, GuardianModal, KineticistModal, NecromancerModal, RunesmithModal, classFeatEntries, championSimpleFeats, druidSimpleFeats, fighterSimpleFeats, investigatorSimpleFeats, magusSimpleFeats, oracleSimpleFeats, rangerSimpleFeats, thaumaturgeSimpleFeats, wizardSimpleFeats, multifariousMuse, summonerEidolon, featFrequency |
| Scelte, avvisi, generazione del piano | alchemicalCraftingFormulas, archetypeChoiceOptions, archetypeDedication, customPack, effectInstances, featChoiceOptions, featPlanChoices, prereqValidator, unmetFeatPrereqs, oracleMysteryFeat, wizardThesisTools |
| Uso distinto per piano ed effetti | archetypeSpellFeats (tradizione qi), commanderTactics (crescita del libro), featGrantedActions (righe per livello), featPredicates (opzioni delle caselle). featLevelReaders.audit controlla anche i moduli che definiscono gli helper. |

### Copertura, attesi e casi limite

- Il cricchetto in `featLevelReaders.audit.test.ts` richiede conteggio e motivazione per ogni lettura del piano. La voce aperta di `featPredicates` è risolta dividendo piano ed effetti. Il tipo «aperto» è stato eliminato. Il controllo include i file che definiscono gli helper. In `grantedFeatLevels.audit.test.ts` il nome dello scrittore di Diehard cambia da `applyWarriorOfLegend` a `ensureWarriorOfLegendFeat`, stessa classificazione.
- Nessun atteso numerico o di incantesimo esistente è stato allentato. I test positivi che costruivano talenti isolati ora danno al PG la Dedizione necessaria. In `rimozioneConcessi` la prova di Advanced Muse's Whispers usa un Ladro con Bard Dedication. In `effectSuggestions` e `initiativeSkill` aggiunta anche la prova negativa.
- `grantOwnership.sequenze` non assegna più un posto Custom a Viking Weapon Familiarity e Three Clear Breaths. Il modello ora esclude queste fonti dalle precedenze e dagli effetti in posto di classe o abilità senza Dedizione. Continua a verificare tutte le risposte e l'appartenenza di tutte le righe. Il seme 77 ha trovato anche una soglia di competenza rimasta al 7° dopo uno spostamento al 5°. La copertura usa la nuova soglia.
- Il primo giro allargato ha trovato 64 fallimenti in 19 file. Oltre alle schede sotto, due lettori richiedevano una modifica. Il Campione deve passare il livello alla vista. Il Discepolo dei Draghi deve cercare la risposta salvata tra le copie in gioco prima della deduplica (`getFeatsInPlay`).
- La verifica aggiuntiva al 20° del punto 2 è stata vista rossa con due Sapienze dei Draghi. La coda ora confronta anche le concessioni fisse già salvate. La prova copre pure Viking («Sailing Lore and Warfare Lore») insieme a Ulfen Guard, War Mage e Golden Legionnaire («for Warfare Lore»), nei due ordini, con rimozione della prima fonte. Hobgoblin Lore («for Hobgoblin Lore») mantiene la presa manuale del 12°.

| File di prova | Dedizioni aggiunte ai casi positivi |
| --- | --- |
| archetypeDomainFeats, archetypeLabels | Steel Falcon, Eldritch Researcher, War Mage |
| archetypeSpellPicks, classFeatFocusSpells | Reanimator, Red Mantis Assassin, Blessed One |
| craftingSlots, effectSuggestions | Snarecrafter, Gladiator |
| focusPoolFirstSource, focusPoolLevelChange | Bright Lion, Campfire Chronicler |
| initiativeSkill | Assassin, Fan Dancer, Aldori Duelist |
| recalcDefenses | Ghost, Campfire Chronicler |
| recalcMovementSenses | Undersea Privateer, Hellbound Aspirant, Scout, Worm Caller |
| signatureSpellGrants, spellDamageMaterial, spellSources | Hallowed Necromancer, Familiar Sage, Rose Warden, Shadowdancer |
| featOptionPicks, h5SpunteColpo | Dandy, Cavalier, Pathfinder Agent, Verduran Shadow, Shieldmarshal, Living Vessel, Lepidstadt Surgeon |
| sanguinamentoPersistente | Sister of the Golden Erinys, Red Mantis Assassin, Pathfinder Agent, Wylderheart |
| seguitiR2, sf2AttiviEffetti, slugIgnotiResidui.featId, spellshapeBar | Rose Warden, Marine Marauder, Beastmaster, Assassin, Seneschal Witch, Elementalist |

Due attesi di struttura aggiornati. In spellshapeBar la lista conservata a variante spenta deve contenere esattamente Burning Spell e la sua Dedizione. In levelSections al ritorno a Battle Creed la riga di Robustezza passa da zero a una e si verifica il concedente. Lo richiedono il GrantItem di Battle Harbinger e il test della stessa sequenza in classArchetypeDedication. L'uscita dalla dottrina continua a pretendere zero righe. Nessuna modifica al caso della riga orfana.

In `dedicationRequirements.test.ts` si passa su tutto il catalogo prima e dopo `prepareStoredCharacter`, con schede di massimo 16 voci di prova più la sola Dedizione verificata. La prova confronta gli ID Foundry efficaci. Verifica anche le alternative e le offerte aggiuntive, con casi negativi Ghost Blade, Form Lock, Master Wizard Spellcasting e Pack Takedown. Nessun talento d'archetipo di appartenenza incerta fuori dalle eccezioni previste. Gelid Shard, Splinter of Finality e Ursine Avenger Hood sono archetipi da oggetto. Le Dedizioni stesse, le voci Custom e le concessioni indipendenti restano esenti. Un talento intermedio mancante continua a interessare il validatore dei prerequisiti.

### Tempi del secondo lotto

Ladro sintetico al 20°, 38 prese e 5 Sapienze concesse. Un fork, copia indipendente prima di ogni misura, clonazione esclusa, 20 passaggi di riscaldamento e 60 misure per funzione. Il riferimento storico usa gli stessi dati iniziali, caricando in memoria i file dell'antenato `661c56f3d`. I valori assoluti dipendono dalla macchina e dal PG. Il PG del brief non era allegato.

| Stato | Mediana ricalcolo | Mediana apertura |
| --- | ---: | ---: |
| 661c56f3d, piano da 43 righe | 29,44 ms | 27,90 ms |
| Inizio del lotto, piano da 43 righe | circa 40 ms | 42,72 ms |
| Versione finale, due cache separate e domini dalla scheda | 22,34 ms | 23,15 ms |

Entrambe le misure rientrano nel margine del 25% (circa −24% e −17% sul riferimento). La vista in gioco è memorizzata per piano immutabile, livello, classi e varianti. La deduplica ha una cache distinta per la lista risultante. Ogni lettore riceve una lista ordinabile separatamente. Il profilo mostrava che la focalizzazione scandiva tutto il catalogo per i domini di Godling. Ora i domini si risolvono per ID sulle voci della scheda.

### Verifiche e giro di critica

- In aggiunta al caso 1, prova vista rossa con la risposta `skillFeat` di Rogue Dedication («You gain a skill feat») per Quick Squeeze. La concessione da una scelta torna come quella da riferimento fisso.
- Il banco ha trovato cinque problemi sul primo giro di 84 contratti (79 verdi, 3 giri PG esclusi). Due prove di apertura per Predictive Purchase segnalavano voci mancanti. Due prove di copie non vedevano più il difetto introdotto apposta perché il recupero rileggeva anche le voci future. Negli scenari la cache del risultato finale nascondeva il difetto simulato di doppia applicazione. Limitato il recupero alle copie già sospese al livello della fonte e separata la cache nel modulo che decide i doppioni. Ripetuti i cinque test, 5/5. Nessun contratto, eccezione o nome del banco modificato.
- Ripetuto il banco sul codice finale con un fork. 84/84 (25 rimozione, 18 scenari, 19 apertura, 22 copie), esclusi i 3 giri su tutti i PG. Poi `CERT_PARTI=57 CERT_PARTE=8` su stato e scelte, 43/43 per rogue-09 (16 stato e 27 scelte). Verificate 129 caselle e, per ciascuno dei tre semi dello stato, 38 passaggi di livello, 115 salti, 20 ricariche e 43 riprese. Nessuna causa segnalata.
- `npx tsc -b` ha ricevuto TS5033 sul file di cache in node_modules. La richiesta di rilancio fuori sandbox è stata respinta. Controllo riuscito con `npx tsc -b tsconfig.4d.json`, estensione temporanea di tsconfig.json col solo tsBuildInfoFile in TEMP, poi rimossa. Rimossi anche i file di misura.

- Audit con un fork. Il primo giro ha ricevuto EPERM scrivendo i JSON in audit-out e l'approvazione per il rilancio fuori sandbox è fallita. Ripetuti con `AUDIT_OUT` in TEMP. Matrice 12/12, 237 Dedizioni e 2.211 talenti d'archetipo senza rilievi. Il Markdown generato conta Signifer nel gruppo Hellknight (24 voci). Prerequisiti 7/7 dopo aver rimosso dalla baseline la sola voce «hellknight signifer dedication», che l'audit segnalava come superata. Catalogo di 6.486 talenti, 4.026 con prerequisiti.
- ESLint sui 141 file TypeScript e TSX, zero errori e 11 avvisi (Fast Refresh, argomento inutilizzato e any). `git diff --check` pulito.
- Giro mirato integrato su 257 file, due fork. Dei 40 fallimenti in 10 file del primo passaggio, corretti 35. In particolare Multitalented vedeva una casella in più perché la ricerca delle fonti nascoste includeva le concessioni della seconda classe spenta. Ora cerca tra le fonti possedute. Aggiunta anche una prova di cambio di dottrina che verifica la risposta di Captivator e l'effetto singolo di Robustezza. Risultato finale 7.895 verdi, 32 saltate da `qaFixtures` per condizioni preesistenti, 5 rosse nel file rifiutato indicato in testa. Inclusi rimozioneConcessi 172/172, suspendedGrants 19/19, dedicationRequirements 4/4, FeatBrowser.offerte.dom 23/23, eccezioni 170/170.
- Sequenze sul codice finale, un fork. Semi 1, 3, 77 e 2024, 8 famiglie per seme e 150 casi per famiglia, 4.800 sequenze superate. Nessun posto Custom aggiunto.

### Checklist

1. Test rossi, sì sugli undici difetti e sui due casi aggiunti di Sapienza al 20° e scelta dinamica. Le prove estese di catalogo, ordinamento della cache, Captivator al cambio di dottrina e ulteriori fonti di Warfare sono controlli supplementari scritti dopo la prima correzione.
2. Stringhe EN e IT, non applicabile. Nessun testo di interfaccia aggiunto.
3. Nomi italiani, sì per la chiave di ricerca. Il nome canonico Stalwart Defender Dedication arriva dal catalogo anche con il requisito minuscolo.
4. Slug e ID, sì. Selettore, migrazione, guardia sullo slug doppio e riapertura di tutte le voci del catalogo.
5. Livello, sì. Dedizione al 12°, soglie di competenza, discesa e risalita.
6. Righe del pannello situazionale, non applicabile. Nessuna aggiunta.
7. Inventario, non applicabile. Nessun dato derivato salvato negli oggetti.
8. Desktop e mobile, no alla verifica visiva. Il filtro del motore è condiviso.
9. Doppia applicazione, sì per copie, gradi, domini, Shield Block, riserva e incantesimi.
10. Riscontro del report, sì. I rieseguiti sono distinti dai giri iniziali.
11. Manuale, sì per l'accesso agli archetipi. Player Core 2 p. 172, «Once you've taken the dedication feat, you can select any feat from that archetype». Le eccezioni richieste sono coperte dai test del catalogo.
12. Critica, sì. Ordine di presa, controlli al 20°, fonti sospese, sostituzione, segnali dei difetti simulati e salvataggi.
13. Estensione ad altri oggetti, non applicabile. Nessun nuovo effetto specifico di oggetto o talento. Le fonti fisse usano la regola di concessione e le materie esistenti.
14. Area, sì per le verifiche mirate e i limiti indicati.
15. Lettori, sì. Tabella sopra e conteggi esatti in `featLevelReaders.audit.test.ts`. ImpulsePanel delega a kineticistBlast.
16. Collisioni, sì. Guardiano e Knight Vigilant, fonti concorrenti e risposte manuali.

### Non verificato nel secondo lotto

Nessuna suite completa, `test:guardie`, CI o giro intero del banco, come richiesto. Nessun `check:delegato` (tre fork e cache standard). Il confronto esaustivo verifica l'identità delle voci efficaci. Non copre ogni numero prodotto da ciascuna combinazione di talenti. Gli audit precedono l'ultimo affinamento per la seconda classe spenta, verificato con i test mirati e il banco. Nessun confronto con la scheda cronometrata dall'autore del brief. Nessun controllo manuale nel browser.

### Da ricontrollare nel browser

Desktop 1440 e mobile 375. Avviso italiano nel piano Talenti, pannelli delle azioni e del riposo, incantesimi di focalizzazione e Sapienze alla discesa e risalita di livello.

## Esito

Correzioni dei sette punti nel worktree corrente. Banco e audit verdi. Le tre prove rosse nel file degli innati, che lo strumento di modifica non aveva autorizzato ad aggiornare, sono chiuse (vedi «Innati, tre prove chiuse»).

## File e comportamento

1. Il selettore scriveva solo il primo livello di GrantItem. In grantOwnership e characterRecalculator la coda segue anche le risposte salvate dei figli e completa le catene all'apertura. «You gain a 1st-level ancestry feat» comprende Dwarven Lore («for Dwarf Lore»), Water Nagaji («Breath Control») e gli altri talenti scelti tramite casella, retaggio o altra concessione.
2. Una fonte coperta non possedeva una riga da riattivare. Al cambio di classe si riesaminano le concessioni rimaste, comprese specializzazione e seconda classe. Vale anche per Viking Shieldbearer e Viking Weapon Familiarity («You gain the Shield Block reaction»).
3. Stesso problema con le origini. Il cambio di background e di retaggio riconcilia la voce che esce e i discendenti. Alkenstar Tinker («You gain the Alchemical Crafting skill feat») e Herbalist Dedication condividono il GrantItem, anche se il secondo testo non nomina il talento.
4. L'avviso di Dedizione mancante lasciava i gradi attivi. La regola comune alimenta il piano e i lettori degli effetti, con la Dedizione richiesta al livello esaminato. Include le alternative di Skill Mastery («from expert to master ... from trained to expert»), Diverse Weapon Expert («simple weapons and martial weapons increase to expert») e le figlie. Rimuovi sulla Dedizione manuale resta separato.
5. Le competenze decidevano solo alcune precedenze. Le sei concessioni ricontrollano i gradi sul piano, anche se l'aumento viene dopo. Gildedsoul «If you're trained in Society», Stonemason's Eye «If you're already trained in Crafting» (senza se stesso), Raging Intimidation e Student of Water «As soon as you meet the prerequisites». Vale anche per Scare to Death e Water Sprint.
6. Il ripristino scartava una figlia vuota anche quando si spostava proprio il suo genitore. Ora la copia abbinata segue il genitore, le risposte delle copie indipendenti restano separate. Enigma's Knowledge «You gain the benefits of the Automatic Knowledge skill feat», come le altre concessioni ripetibili.
7. Le regole omettevano la risposta fissa o il GrantItem. errataSystem e featSupplementRules fissano «for woodworking» e le materie di Additional Lore. Il piano salta la domanda fissa. Player Core p. 252 e JSON «At 3rd, 7th, and 15th levels» confermano la progressione esistente. La seconda Sapienza di Jotunborn con Sage resta libera.

## Test visti rossi prima del fix

rimozioneConcessi.test.ts, gruppo «concessioni del piano completo». 13 rossi prima del codice. Paragon, cambio di classe, background, Multitalented e Skill Mastery, i quattro aumenti aggiunti dopo, Automatic Knowledge, Woodworker, scansione delle materie e vecchia risposta Hag. Il primo giro ha dato anche EPERM salvando la cache di Vitest, i successivi usano --no-cache.

Nel giro di critica erano rossi anche Paragon con una copia manuale più tarda, l'avviso al 15° prima della Dedizione al 16°, il lettore diretto di Shadow Magic e la lista «Acrobat, Celebrity, Dandy, or Gladiator Dedication» di Operatic Adventurer. Il seme 3 ha trovato quattro pareggi con copia doppia e un errore nel modello della catena che contava due volte la stessa figlia. Il test Combat Flexibility ha rilevato l'inversione delle righe alla seconda apertura. Ora le copie presenti vengono ricalcolate prima delle nuove a parità di livello e lo specchio temporaneo rimane in fondo.

## Attesi cambiati

- In rimozioneConcessi il caso A «lascia Courtly Graces al 5°» e «senza Società, scelta già data» ora perdono la voce. «Al 5° con Società al 7°» crea anche la copia nuova al 7°. La risposta Società di Gildedsoul può attivarla da sola.
- Anche A e B sulle altre fonti, sostituzione a posto vuoto e Custom, D Svuota, aumento tardivo, perdita e ritorno dell'addestramento, tre copie salvate e matrice degli 810 comandi ora chiedono il livello effettivo (7°, 8° o 10° nei casi fissi), rimozione senza grado e conservazione delle risposte delle copie ancora valide. Woodworker dà woodworking al posto della casella vuota.
- Le sequenze confrontano anche cambi di competenza, Water Sprint, Woodworker e Paragon. Per le prove che isolano un effetto ho messo la Dedizione necessaria nelle schede di prova o usato il posto Custom per isolarlo dai benefici della Dedizione. Questo include Cultivator, Viking, domini, incantesimi e abilità di archetipo. Battle Creed ora porta con sé anche Toughness tramite Battle Harbinger Dedication, quindi il confronto dei PF parte dalla scheda senza dottrina.

- Viking Dedication al 4° dà Sailing e Warfare a esperto. Gladiator passa tra le fonti di Additional Lore fissa. Le schede QA DCP11 e I8d includono Pet e la Sapienza Gladiatorial a maestro. QFA-09 controlla ora che Basic Wizard Spellcasting resti scritto e torni efficace accendendo la variante. Q06, Q18 e varianti, I3b, I3c e I4c isolano con Custom i talenti provati senza Dedizione. Il controllo dei lettori conta due usi di getActiveFeats in archetypeSpellFeats dopo il passaggio degli altri cinque a getEffectiveFeats.

Altri lettori controllati: getFeatPlanChoices, getEffectiveFeats, getSetAsideFeats, getUnmetDedicationFeats, FeatsPanel, getArchetypeFeatFocusGrants, buildWalkContext, prepareStoredCharacter, completeLegacyGrants, syncTemporaryFeats e la conferma di Svuota.

## Materie

La scansione «tutte le Additional Lore» in rimozioneConcessi verifica queste 56 fonti, compresi i casi già gestiti, sul testo inglese, la voce, la domanda del piano e il grado. Non ho imposto una materia alle scelte libere.

| Fonte | Slug | Passo del testo |
| --- | --- | --- |
| Athamaru Lore | `athamaru-lore` | for Athamaru Lore |
| Automaton Lore | `automaton-lore` | for Automaton Lore |
| Awakened Animal Lore | `awakened-animal-lore` | for Awakened Animal Lore |
| Bugbear Lore | `bugbear-lore` | for Bugbear Lore |
| Catfolk Lore | `catfolk-lore` | for Catfolk Lore |
| Centaur Lore | `centaur-lore` | for Centaur Lore |
| Dwarven Lore | `dwarven-lore` | for Dwarf Lore |
| Elven Lore | `elven-lore` | for Elf Lore |
| Faun Lore | `faun-lore` | for Faun Lore |
| Fetchling Lore | `fetchling-lore` | for Netherworld Lore |
| Goblin Lore | `goblin-lore` | for Goblin Lore |
| Gremlin Lore | `gremlin-lore` | for Gremlin Lore |
| Halfling Lore | `halfling-lore` | for Halfling Lore |
| Hobgoblin Lore | `hobgoblin-lore` | for Hobgoblin Lore |
| Jotunborn Lore | `jotunborn-lore` | for Jotunborn Lore |
| Kholo Lore | `kholo-lore` | for Kholo Lore |
| Dragonscaled Lore | `dragonscaled-lore` | for Dragon Lore |
| Kobold Lore | `kobold-lore` | for Kobold Lore |
| Leshy Lore | `leshy-lore` | for Leshy Lore |
| Merfolk Lore | `merfolk-lore` | for Merfolk Lore |
| Minotaur Lore | `minotaur-lore` | for Minotaur Lore |
| Nymph Lore | `nymph-lore` | for Nymph Lore |
| Orc Lore | `orc-lore` | for Orc Lore |
| Ratfolk Lore | `ratfolk-lore` | for Ratfolk Lore |
| Samsaran Lore | `samsaran-lore` | for Samsaran Lore |
| Sarangay Lore | `sarangay-lore` | for Sarangay Lore |
| Sprite Lore | `sprite-lore` | for Sprite Lore |
| Strix Lore | `strix-lore` | for Strix Lore |
| Surki Lore | `surki-lore` | for Surki Lore |
| Tanuki Lore | `tanuki-lore` | for Tanuki Lore |
| Tengu Lore | `tengu-lore` | for Tengu Lore |
| Tripkee Lore | `tripkee-lore` | for Tripkee Lore |
| Changeling Lore | `changeling-lore` | for Hag Lore |
| Vampire Lore | `vampire-lore` | for Vampire Lore |
| Dragon Lore | `dragon-lore` | for Dragon Lore |
| Duskwalker Lore | `duskwalker-lore` | for Boneyard Lore |
| Wayang Lore | `wayang-lore` | for Wayang Lore |
| Sage of Scattered Leaves | `sage-of-scattered-leaves` | for Yaksha Lore |
| Yaoguai Historian | `yaoguai-historian` | for Yaoguai Lore |
| Aldori Duelist Dedication | `aldori-duelist-dedication` | for Dueling Lore |
| Blackjacket Dedication | `blackjacket-dedication` | for Warfare Lore |
| Draconic Acolyte Dedication | `draconic-acolyte-dedication` | for Dragon Lore |
| Eagle Knight Dedication | `eagle-knight-dedication` | for Politics Lore |
| Golden Legionnaire Dedication | `golden-legionnaire-dedication` | for Warfare Lore |
| Hellknight Dedication | `hellknight-dedication` | for Hell Lore |
| Lion Blade Dedication | `lion-blade-dedication` | for Espionage Lore |
| Sister of the Golden Erinys Dedication | `sister-of-the-golden-erinys-dedication` | for Devil Lore |
| Twilight Talon Dedication | `twilight-talon-dedication` | for Espionage Lore |
| Ulfen Guard Dedication | `ulfen-guard-dedication` | for Warfare Lore |
| War Mage Dedication | `war-mage-dedication` | for Warfare Lore |
| Wild Hunter Dedication | `wild-hunter-dedication` | for Hunting Lore |
| Wylderheart Dedication | `wylderheart-dedication` | for Demon Lore |
| Gladiator Dedication | `gladiator-dedication` | for Gladiatorial Lore |
| Heroic Scion Dedication | `heroic-scion-dedication` | Incarnation Lore |
| Viking Dedication | `viking-dedication` | for Sailing Lore and Warfare Lore |
| Hellbreaker Dedication | `hellbreaker-dedication` | for both Devil Lore and Hellknight Lore |

## Verifiche

- ESLint sui 41 file TypeScript e TSX, zero errori e quattro avvisi su righe preesistenti (parametro bonus in errataSystem e tre any in pf2e-loader). Dopo la correzione della dipendenza di useMemo in FeatsPanel, ripetuti i tipi e 35/35 test su pannello e avvisi. git diff --check pulito.
- Giro integrato con due fork su 137 file, 6.449 prove verdi, 3 rosse, 32 saltate dalle fixture QA. Il conteggio include 3 prove temporanee verdi con le Dedizioni, poi rimosse. Nei 136 file permanenti erano quindi 6.446 verdi, 3 rosse, 32 saltate. Le 3 rosse sono state chiuse dopo (vedi «Innati, tre prove chiuse»), senza ripetere questo giro.
- Audit con un fork, prerequisites 7/7 e archetype-testmatrix 12/12, 2.211 talenti senza rilievi. Al primo giro la matrice provava Operatic Adventurer e Trained Swimmer senza una Dedizione valida. Per i talenti condivisi la scheda di prova sceglie una delle alternative. Per Trained Swimmer verifica anche l'assenza del nuoto prima del talento. Nessun cambio a KNOWN_BUGS.
- Banco senza giri PG, un fork, 84/84 (25 rimozione, 18 scenari, 19 apertura, 22 copie), 3 giri esclusi. Separatamente rimozione Ladro 1/1 e copie Bardo 1/1, parti 0 e 56 su 57. Nessun cambio nel banco. Registro eccezioni 170/170, FeatBrowser.offerte.dom 23/23, RestModal.risorse.dom 2/2.
- Sequenze concessioni, seme 1 con 50 casi per famiglia e seme 3 con 100. Ultimo giro mirato con il seme 3, 207/207 (rimozioneConcessi 160, sequenze 8, domainInitiateGrants 17, repeatableGrantsOnOpen 10, loreGrantedDedication 12).
- TypeScript senza errori. Il primo npx tsc -b ha ricevuto TS5033 (EPERM sulla cache sotto node_modules). L'approvazione per il rilancio fuori sandbox è fallita. Ripetuto tsc -b con configurazione temporanea che estende quella del progetto e sposta il solo tsBuildInfoFile in TEMP, poi rimossa.

## Innati, tre prove chiuse

Le tre prove rosse di `src/utils/innateLevelChanges.test.ts` provavano talenti d'archetipo senza la Dedizione che richiedono, ora senza effetti per il punto 4. Codex non poteva scrivere il file. Le schede sono state corrette in una sessione successiva, gli attesi non cambiano e il file è tutto verde (33/33).

- Sostituzione di Esoteric Spellcasting (prerequisito «Palatine Detective Dedication»). Dedizione al 2° in coda alle due voci, conservata anche quando resta solo la prima copia.
- Due copie con Fear. La stessa Dedizione dopo le due copie, così gli indici usati da slice non cambiano.
- Vecchia riga 1/2. Captivator Dedication al 2° prima di Basic Captivator Spellcasting (prerequisito «Captivator Dedication») e Captivating Intensity.

## Non verificato

test:guardie, suite completa, CI e banco completo esclusi dal brief. Non ho eseguito check:delegato, che imposta tre fork e la cache standard. Ho eseguito i controlli mirati con un massimo di due fork. I contratti del banco non sono stati ripetuti dopo le ultime correzioni a pareggi e ordinamento. Nessun controllo manuale nel browser.

## Da ricontrollare nel browser

Desktop 1440 e mobile 375, piano Talenti e scheda Abilità, avviso di Dedizione e nomi italiani delle Sapienze. Controllare anche discesa e risalita di livello.

## Checklist

1. Test rossi prima dei fix, sì per i difetti. La prova supplementare con seconda classe spenta era già verde.
2. Stringhe bilingui, n.a. Nessun testo nuovo nell'app.
3. Italiano, sì per il percorso delle Sapienze e i test dei nomi. Nessun controllo visivo.
4. Slug e _id, sì tramite selettore e migrazione. Non ogni combinazione di gesto e identificatore.
5. Livello, sì. Soglie 3, 7, 15, Dedizione successiva e ripristino.
6. Pannello situazionale, n.a. Nessuna voce aggiunta.
7. Inventario, n.a. Nessun dato di equipaggiamento modificato.
8. Desktop e mobile, no al controllo visivo. Motore condiviso.
9. Doppia applicazione, sì. GrantItem, gradi delle Sapienze, copie coperte e domini.
10. Report, sì. Conteggi per giro, senza sommare le ripetizioni.
11. Manuale, sì per la progressione. Per le soglie condizionate vale la decisione del brief.
12. Giro di critica, sì. Pareggi, catena, riapertura, focalizzazione e alternative sopra.
13. Estensione ad altre voci, sì. Tabella delle materie e fonti descritte per punto.
14. Area, controlli ed eventuali limiti nella sezione Verifiche.
15. Lettori, sì per i percorsi indicati, senza prova manuale di ogni schermata.
16. Collisioni, sì. Copie con e senza chiave, risposte indipendenti e fonti sovrapposte.

## Correzione 4d10 (dopo la revisione indipendente: R1, R2, R3, P1)

- **Scelta fissata** (R1). La copia concessa vuota, o con la risposta presa da un'altra copia, torna al valore di `preselectChoices` prima dell'eredità (`grantOwnership.fissate.test.ts`). Una copia concessa da sola resta com'è salvata.
- **Livello** (R2, P1). Le condizioni sui talenti si leggono al livello di chi concede; `self:level` fa nascere la voce alla soglia (solo Covet Hoard fra i talenti; i privilegi di classe con soglia li gestiscono i loro moduli). `grantOwnership.livello.test.ts`.
- **Rami del piano** (R3). Limite legato alle voci con un ramo, tetto 96 (`planRecalc.rami.test.ts`).
- **Scheda vecchia, copia sola.** L'elenco compatto e le chiavi vuote non sono più risposte (`featChoiceMigration.copiaSola.test.ts`).
- **Vecchia chiave «choice»** (Werecreature, schede prima del 25/10/2026). Una risposta in posizione conta anche se il suo valore sta sotto una chiave di nessuna casella; resta scartata solo se sta sotto un'altra casella del talento, trucchetto psionico compreso (`featChoiceMigration.chiaveVecchia.test.ts`).
- **Giro con schede casuali** (300, stessi ingressi sul codice nuovo e sulla base): senza i casi corretti le schede sono identiche. Ha trovato, ed è corretto, un abbinamento sbagliato fra più copie di Elemental Trade (una copia poteva avere due volte la stessa specializzazione).

## Correzione 4d11 (dopo la verifica del 4d10)

- **Voce superflua a ogni apertura.** Con due Covet Hoard (o due Raging Intimidation) la voce concessa sta al livello dell'altra copia: ora vale `choiceParentId`. All'apertura i gemelli identici già accumulati si tolgono (`repeatableGrantsOnOpen.legame.test.ts`).
- **Scelta fissata in ritardo di un ricalcolo.** Ripristino ed eredità si ripetono finché niente cambia (`settleAnswers`): la copia concessa torna subito al fissato e la risposta del giocatore resta sulla copia a mano (`grantOwnership.fissate.test.ts`).

## Correzione 4d12 (dal banco)

- **Casella di Jalmeri Heavenseeker Dedication.** Compariva anche a chi ha Qi Spells solo dalla Dedizione, e la risposta non dava niente. Ora conta solo un'altra fonte, allo stesso livello o più in basso; aggiungendola o togliendola restano o Qi Spells o il talento scelto, mai tutti e due (`featPlanChoices.jalmeri.test.ts`). Sul catalogo intero nessun'altra casella cambia.

## Correzione 4d13 (Jalmeri e le risorse spese)

- **Solo la prova.** `dedizioneTolta.test.ts` toglieva la Dedizione filtrando l'elenco e lasciava Qi Spells senza chi lo concede. Con Rimuovi, Svuota, un'altra Dedizione nel posto e Archetipo Gratuito spento l'app non lascia mai una voce orfana. Ora la prova prende e toglie i talenti con le funzioni della scheda, conta anche il punto della Dedizione (42 talenti invece di 36) e ha i casi di Jalmeri Heavenseeker e Student of Perfection.
