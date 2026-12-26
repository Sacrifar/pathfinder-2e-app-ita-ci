# Libro del Cultore dell'Esoterismo

## Esito

B1–B8 ed etichetta corretti su `claude/codex-z2b`, senza commit. Verdi le 19 prove sulla scheda e le 11 di utilità. Aggiornate la decisione e la mappa, nessun CSS modificato.

## File e comportamento

Player Core p. 101, Esoteric Polymath. «Add all the spells in your repertoire to this book for free.» «If that spell is already in your spell repertoire, you can treat it as an additional signature spell that day. If it isn't in your repertoire, treat it as though it were until your next daily preparations.» Vedi [decisione del 25/12](../DECISIONI-UTENTE.md). Lette anche le descrizioni di Eclectic, Impossible e Ultimate Polymath.

Concessioni provate in `esotericPolymath.test.ts` (B7), oltre a «Muse Spell» di Polymath e Maestro.

- Faceless Trickster, Feybound p. 37. «You add pest form and animal form to your spell repertoire as occult spells.»
- Deep Lore, Player Core p. 107. «Add one spell to your repertoire of each spell rank you can cast.»
- Sacred Spells, Book of the Dead p. 25. «add two of the spells from the list of sacred spells to your repertoire». Contano le scelte, non l'intera lista.

## Test visti rossi prima del fix

In `CharacterSheetPage.libroBardo.dom.test.tsx` sono fallite 12 prove nel primo giro. Con la decisione definitiva sono state sostituite le sole bozze di B7, senza cambiare gli attesi presenti su HEAD. Viste rosse altre cinque prove fra scheda e `esotericPolymath.test.ts` per il grado sospeso, Servitore Fantasma, il cambio di musa, Faceless Trickster e le concessioni insieme agli oggetti.

| Prova | Causa e correzione |
|---|---|
| B1, Lenire e pergamena poi imparata | I due comandi di rimozione scrivevano nei conosciuti. Ora uno solo toglie le aggiunte e manca sulle scelte di livello. Dopo aver dimenticato la scelta resta l'eventuale copia manuale. |
| B4, aggiunta senza spunta | Anche la conversione in automatico scriveva nel repertorio. Eliminata la conversione, la spunta indica solo la provenienza. |
| B5, imparare e dimenticare Lentezza | Il modale copiava i conosciuti alla prima apertura. Ora legge le scelte correnti e le aggiunte senza doppioni. La scelta di 3° grado esce al 4° livello e torna al 5°. |
| B7, Servitore Fantasma | La musa e alcuni talenti mancavano da `knownSpells`. Il libro comprende il repertorio prima della preparazione. Servitore Fantasma è protetto e preparandolo diventa distintivo. Con la musa Maestro lo sostituisce Lenire. Provate la sospensione e la rimozione di Faceless Trickster e l'esclusione degli oggetti. |
| B6, lentezza e slow | Il filtro leggeva solo il nome inglese. Ora condivide la ricerca di `spellOffers`. |
| Etichetta di distintivo | Il modale la mostrava su tutti i conosciuti. Ora serve anche la preparazione corrente. |
| B2, Invisibilità | Il libro salvava ogni grado superiore anche per il prestito. Ora dà solo la base, senza comandi per mutare il repertorio. |
| B3, vecchia scheda e Lenire dimenticato e reimparato | I gradi sopravvivevano alla scelta. Il ricalcolo elimina solo quelli marcati, conserva i gradi pagati e chiude la preparazione se la voce scompare. |
| B8, 5° → 3° → 5° | I gradi salvati ignoravano il livello. Il distintivo dipende dal talento attivo e torna risalendo. |
| Riposo lungo | Mancava l'azzeramento in `resetUsesOnRest`. Provata una nuova scelta il giorno dopo. |

In `esotericPolymath.test.ts` sono fallite inizialmente anche le prove su concessioni, rimozione e ripresa del talento, lettura diretta dei gradi obsoleti ed Evoca. Il libro resta se si toglie il talento, la preparazione finisce.

Il giro di critica ha trovato altri cinque casi rossi. Nella scheda, Invisibilità **già conosciuta** perdeva il 3° perché manca la progressione nel dato. Ora il distintivo giornaliero vale anche in questo caso. Nelle prove di utilità la stampa mostrava il prestito su entrambe le classi e perdeva la scelta della seconda. Un vecchio distintivo dimenticato potenziava il prestito. Lo slot e la linguetta di evocazione ignoravano la base temporanea, come il Colpo dell'Arciere Mistico. Ora i lettori usano la preparazione del Bardo e i relativi gradi.

Nel secondo giro è fallita anche la prova B7 con il Bardo secondo. Deep Lore finiva nel blocco della prima classe. Ora segue il Bardo insieme alla musa. Le due prove T02 in `lotto2lTesti.dom.test.tsx` hanno mostrato che la lista perdeva Lenire prima dell'inizializzazione degli slot. Il grado massimo del Bardo ora segue il livello.

Altri lettori controllati: `SpellRow`, `SpellsPanel` (desktop e mobile), `spellListData`, `signatureSpellRules`, `printSpells`, `summonSources`, `sheetTabs`, `restrictedSlotSpells`, `eldritchShotStrike`, `effectSuggestions`, `RestModal` e l'import di `canCastAsSignatureFromEsotericPolymath` nel banco.

**Schede salvate.** Restano le pergamene e le voci presenti solo nel libro. Gli incantesimi già nei conosciuti per B4 sono indistinguibili dalle scelte di livello e restano nel repertorio. Anche per Deep Lore in Classe Doppia non si cancellano eventuali copie pregresse nella prima classe. I gradi automatici obsoleti non danno più lanci.

## Comandi eseguiti

Vitest con due fork al massimo. Al primo giro 16 rosse su 21 e `EPERM` sulla scrittura di `node_modules/.vite/vitest/results.json`. Giri successivi senza cache.

- `vitest run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` su 51 file, comprese fixture QA, parità EN/IT e cicli d'importazione. 5.001 prove superate, 32 escluse nelle fixture, 171,70 secondi.
- ESLint sui 19 file TS/TSX e `git diff --check` verdi. `tsc -b` mirato verde con configurazione nello scratchpad che estende quella del progetto. Inclusi i 19 file, `vite-env.d.ts` e i tipi di `type-fest` per ESNext. Senza questi ultimi il controllo parziale segnalava nove errori nelle dipendenze per API successive a ES2020.

## Checklist

1. Rosso prima del fix — sì, casi sopra.
2. EN e IT — sì, modale in entrambe le lingue.
3. Nomi italiani — sì, verificati sulla scheda.
4. Slug e ID — sì, talento tolto e ripreso.
5. Livello — sì, discesa e risalita.
6. Pannello situazionale — non applicabile.
7. Dati derivati — sì, nessun grado del libro salvato.
8. Desktop e mobile — pannello comune, verifica visiva da fare.
9. Doppia applicazione — sì, la musa non dà un secondo posto e i gradi pagati restano.
10. Report — sì, verificato sul diff.
11. Manuale — sì, p. 101 e decisione sul contenuto del libro.
12. Giro di critica — sì, inclusi Bardo secondo e schede senza slot inizializzati.
13. Estensioni ad altri talenti — sì, concessioni elencate sopra.
14. Test dell'area — sì, mirati e vicini.
15. Lettori — sì, elencati sopra.
16. Doppioni — sì, provate riapertura e pergamena poi imparata.

## Da ricontrollare nel browser

A 1440 e 375 px con `Q12-bardo-composizioni-L20.json`, aprire Incantesimi → Preparazione giornaliera. Verificare che su Benedizione manchi «Rimuovi dal libro». Con Aggiungi cercare «lentezza», scegliere Lentezza e controllare che abbia il comando di rimozione. In Preparazione scegliere Benedizione, tornare al libro e verificare che solo Benedizione mostri «Incantesimo distintivo». Controllare che testi e pulsanti siano leggibili.

## Non verificato

Nessun browser, suite completa, build, audit, banco o CI. `test:guardie` non eseguito, il brief limita ai test pertinenti e non prevede PR. `check:delegato` non eseguito perché lo script imposta tre fork per i test vicini, oltre il limite di due. Eseguiti separatamente controlli mirati, lint e fixture. Le regole aggiuntive di Eclectic e Impossible Polymath non rientrano nei difetti di questo giro.

## Decisioni richieste

Nessuna.

## Secondo giro

R1–R5, D1 e falso positivo su «Muse» corretti su `claude/codex-z2b` dalla base `985b7302e`, senza commit, push o PR. Aggiornate la decisione e la mappa.

### Test visti rossi prima del fix

- `testoIt.audit.test.ts` › nessun difetto nuovo. I soli due rilievi erano «Prescelto dalle Muse» e «Muse» da sola. In `testoIt.eccezioni.ts` aggiunta solo la parola `muse` in `PAROLE`, perché il plurale italiano è corretto anche come titolo.
- `CharacterSheetPage.libroBardo.dom.test.tsx` › R1 Forma di Melma e Faceless Trickster. La linguetta mancava in entrambi i casi. Provata anche la scomparsa alla rimozione della pergamena.
- `esotericPolymath.test.ts` › R1 Zoofonia e Forma, prerequisiti ed effetti. Mancavano Evoca Animale, il prerequisito per Forma di Melma e il suggerimento per la musa. Il selettore consentiva il 4° e il 5° oltre al 3° del prestito.
- R2 nello stesso file. Cambiando Lenire in Paura dal piano, si perdevano la base e il grado pagato dello Stregone e restavano quelli del Bardo. Ora anche le opzioni del piano vengono dalla voce del Bardo.
- R3 nello stesso file. La stampa del Guerriero con Dedizione non mostrava il prestito se era rimasto salvato il Bardo come seconda classe spenta.
- R4 nello stesso file. La pietra `47FmnpSOE96SJ8H4` («cast 2nd-rank Augury as a divine innate spell once per day») oscurava Profonda Sapienza al ritorno al 18°. La prova di controllo su Augurio già scelto per livello era verde anche prima. Il ricalcolo non marca quella scelta come concessa dall'oggetto.
- R5 sulla scheda e nelle utilità. Il Mago leggeva Raffica di Forza al posto di Lenire. Lo Stregone con due Dedizioni leggeva Palla di Fuoco al posto di Paura e il prestito finiva nella prima classe. Al Guerriero mancava un posto nel repertorio. Provati libro, stella, protezione del prestito, stampa ed evocazione.
- D1 sulla scheda e nelle utilità. Il prestito si fermava al grado base anche al 20°. Verificati Evoca e stampa dal 1° al 10° e Invisibilità in scheda a 20 → 19 → 20. Per la scheda è stato necessario aprire i gradi compressi e tornare alla scheda Libro alla riapertura. Il primo rosso di Invisibilità da solo non distingueva il difetto dal grado chiuso.

### Regole e lettori

Valgono le descrizioni del primo giro per Cultore, Faceless Trickster, Profonda Sapienza e Sacred Spells. Per Zoofonia la voce è «Muse Spell … Summon Animal». Per la Dedizione, Player Core p. 216, «You gain a spell repertoire with two common cantrips from the occult spell list» e «you don't gain the starting feat, spell or any other abilities the choice of muse grants». Il libro usa il repertorio e i gradi della Dedizione senza aggiungere l'incantesimo iniziale della musa. Per Supremo Eclettismo, Player Core p. 107, «All of the spells in your repertoire are signature spells for you.» Applicata la decisione D1 insieme alla regola di p. 101 sul prestito.

**Giro di critica.** Altri tre rossi in `esotericPolymath.test.ts`. Il distintivo della Dedizione mancava in stampa e si perdeva scendendo sotto il grado o sotto la Dedizione. Tolta la Dedizione, il prestito passava allo Stregone. Con Bardo secondo, Supremo Eclettismo potenziava anche Palla di Fuoco dello Stregone e Zoofonia mancava nelle evocazioni. Ora il piano tiene conto delle scelte sospese, la stampa segna il distintivo e la lettura delle fonti usa la voce attiva.

Altri lettori controllati: `characterSpellIds` → `inventorArmor`, `battleFormTab` e `hasSpellOutsideInnates`. Per `heightenedSpells`, controllati i lettori di lancio (`spellHeightening`, `eldritchShotStrike`, `summonSources`, `sheetTabs`, `restrictedSlotSpells`), prerequisiti ed effetti suggeriti. Questi ultimi continuano a considerare anche il resto del libro. `SpellsPanel`, `SpellRow`, `spellsPanelState`, `spellListData`, `signatureSpellRules` e `printSpells` distinguono i posti pagati dai gradi gratuiti. `preparedSlots`, inizializzazione, proiezione della seconda classe e migrazione trattano i dati salvati. Il banco ha un controllo indipendente delle evocazioni in `src/certificazione/strati/comandi.ts` che legge solo i conosciuti e i gradi salvati per lo spontaneo. Non modificato per i limiti del brief.

### Checklist

1. Rosso prima della correzione — sì, con i controlli positivi e il dettaglio su D1 indicati sopra.
2. EN e IT — riusate le chiavi esistenti, incluse quelle del distintivo.
3. Nomi italiani — verificati sulla scheda, eccezione limitata al plurale «muse».
4. Slug e ID — Supremo Eclettismo con entrambi, nessun nuovo identificatore di talento.
5. Livello — provate discesa e risalita per classe e Dedizione.
6. Pannello situazionale — nessuna nuova riga.
7. Inventario — nessun dato derivato salvato negli oggetti.
8. Desktop e mobile — componenti comuni, nessun CSS, verifica visiva non eseguita.
9. Doppia applicazione — provato lo stesso incantesimo da pietra e repertorio.
10. Report — confrontato col diff.
11. Manuali e descrizioni — riferimenti sopra.
12. Giro di critica — tre casi aggiuntivi riprodotti.
13. Estensioni — nessuna modifica alle regole dei singoli oggetti.
14. Area — prove vicine riportate nei comandi.
15. Lettori — elencati sopra.
16. Collisioni — stessa scelta in due classi e due Dedizioni sullo stesso personaggio.

### Comandi e limiti del secondo giro

- Vitest senza cache, `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Verdi 54 file in 249,45 s, 4.719 prove superate e 32 saltate nelle fixture QA. Incluse le 23 prove della scheda e le 23 di utilità, i cicli d'importazione e le 79 prove sulla base delle Dedizioni.
- ESLint sui 20 file TS/TSX, incluso il nuovo `deepLoreGrants.ts`, e `git diff --check` verdi.
- `tsc -b` mirato verde sui 20 file tramite `tsconfig.z2b2.json` nello scratchpad. Il primo tentativo non includeva la dichiarazione di `lingua-regole.mjs` richiesta da `testoItLib.ts`. Aggiunta al controllo la dichiarazione esistente `lingua-regole.d.ts`, in sola lettura.
- `vitest run --no-cache --config vitest.audit.config.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1 src/audit/testoIt.audit.test.ts` da solo. Prima 1 rossa con due segnalazioni, dopo 10 verdi e 3 saltate in 199,66 s.
- Nessun intervento nei quattro file riservati, nei dati Foundry o nel banco. Nessun browser, suite completa, build, CI o audit generale. `test:guardie` non eseguito perché il brief limita ai controlli mirati senza PR. `check:delegato` imposta tre fork e il controllo tipi completo, quindi verifiche separate entro i limiti locali.

### Da ricontrollare nel browser

A 1440 e 375 px su `Q12-bardo-composizioni-L20.json`, aprire Incantesimi → Preparazione giornaliera → Aggiungi, cercare «Forma di Melma», aggiungerla e sceglierla in Preparazione. Chiudere e controllare che compaia Forma. Tornare in Preparazione giornaliera → Libro, rimuovere Forma di Melma e verificare che la linguetta scompaia. Le prove automatiche verificano i comandi e il risultato nel DOM, senza misure visive.

Nessuna decisione richiesta.

## Terzo giro

Base `b8f4927ef` su `claude/codex-z2b`. Nessun commit, push o PR.

### Test visti rossi prima del fix

- N1 in `CharacterSheetPage.libroBardo.dom.test.tsx` e `esotericPolymath.test.ts`. Dopo apertura e ricarica il Mago aveva ancora Respirare Fuoco preparato e Palla di Fuoco nel libro. Lo Stregone stampava Palla di Fuoco sotto il Bardo. La prima correzione riordinava una pergamena, ora resta al suo posto.
- N2 negli stessi file. Sul Mago con Advanced Muse's Whispers mancavano il libro popolato e le stelle nella voce del Bardo. Sullo Stregone le forme finivano nel repertorio di classe e in stampa. Forma offriva dal 2° all'8° grado anziché 2° e 3°. Senza Lancio di Base restavano tra gli effetti suggeriti. Sul Guerriero occupavano due posti.
- Giro di critica in `esotericPolymath.test.ts`, N2 «la preparazione sopravvive sotto la Dedizione». Scendendo al 1° e riaprendo, la preparazione si azzerava. Il selettore consentiva di salvare una copia della concessione. Provata anche la stessa Forma di Animale scelta indipendentemente dallo Stregone.

### Regole e lettori

N1. In `f818cfdbc` il selettore di `EsotericPolymathModal` richiedeva sempre `traditions.includes('occult')`, anche con Impossible Polymath. `readBook` scarta dalla vecchia copia della prima classe solo i non occulti senza segno da pergamena, conservando anche gli incantesimi non identificabili. Resta invariato il formato nuovo. **Raffica di Forza è arcana e occulta** nei dati caricati. Per la decisione esplicita di N1 resta selezionabile, diversamente dall'esempio. La prova della preparazione da chiudere usa Respirare Fuoco, di 1° grado e non occulto.

N2. Player Core pp. 101 e 216, «Add all the spells in your repertoire to this book for free» e «your bard level is equal to half your character level». Al 16° si può ottenere Faceless Trickster (`faceless-trickster`, Feybound p. 37), «You add pest form and animal form to your spell repertoire as occult spells» e «you can't swap out or retrain them». La scheda italiana chiama i due incantesimi **Forma Minuscola** e **Forma di Animale**. Le forme sono distintive gratuite nella voce del Bardo, derivate senza salvare alcuna scelta. Il limite viene dagli slot della Dedizione.

Profonda Sapienza è di 18° (Player Core p. 107), oltre il massimo di 10° di Advanced Muse's Whispers. Sacred Spells (Book of the Dead p. 25) appartiene alla Dedizione del Necromante Consacrato. La clausola «If you're a spontaneous spellcaster with the signature spells class feature» richiede il privilegio di classe. I distintivi della Dedizione non lo concedono. Le scelte dello Stregone restano sue. Nessuna modifica a questi due talenti.

Altri lettori controllati: `spellListData` e `ArchetypeSpellEntry` per posti, righe e protezioni, `spellPanelStats` per la tradizione, `spellsPanelState` per selezione e conferma, `printSpells` per le stelle, `spellHeightening` e `SpellRow` per la prima classe. `characterSpellIds` alimenta Forma e l'armatura dell'Inventore. `battleFormTab` limita le forme della sola Dedizione ai suoi slot. `effectSuggestions`, `sheetTabs`, `summonSources`, `prereqValidator` ed `eldritchShotStrike` leggono le concessioni dalla voce corretta. Nessuna delle forme concede un'evocazione. Aggiornata la sezione 2.2 della mappa.

### Checklist

1. Rosso prima della correzione — sì, sei prove nuove, comprese le due sul DOM.
2. EN e IT — nessuna nuova stringa, riusato il distintivo esistente.
3. Nomi italiani — verificati i nomi nel libro sulla scheda.
4. Slug e ID — provati il talento diretto e quello concesso, anche dopo migrazione.
5. Livello — 16 → 15 → 16 e 16 → 1 → ricarica → 16.
6. Pannello situazionale — nessuna nuova riga.
7. Inventario — nessuna scrittura.
8. Desktop e mobile — lettori comuni, nessun CSS, nessuna misura visiva.
9. Doppia applicazione — controllati distintivo del giorno e concessione insieme.
10. Report — confrontato con diff e risultati.
11. Manuali e descrizioni — riferimenti sopra.
12. Giro di critica — due problemi aggiuntivi riprodotti e corretti.
13. Estensioni — verificati i requisiti degli altri due talenti, nessuna estensione.
14. Area — prove vicine incluse nel giro mirato.
15. Lettori — elencati sopra.
16. Collisioni — stessa forma da due classi, vecchia pergamena e doppia aggiunta dal selettore.

### Comandi e limiti del terzo giro

- Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Verdi 27 file in 127,45 s, 4.046 prove superate e 32 saltate nelle fixture QA. Incluse le 25 prove della scheda e le 27 del libro, stampa, evocazioni, Forma, selettore, talenti, distintivi e cicli d'importazione.
- Verdi `tsc -b` mirato tramite `tsconfig.z2b3.json` nello scratchpad ed ESLint sui 12 file TS/TSX modificati. Verde anche `git diff --check`.
- Nessun intervento nei file riservati. Nessun browser, suite completa, build, CI o audit. `test:guardie` non eseguito per il limite ai controlli mirati senza PR. Controlli separati al posto di `check:delegato`, che imposta tre fork e il controllo tipi completo.

## Impossible Polymath

Corretto su `claude/codex-z2b`, base `ab1f92f23`. Nessun commit, push o PR.

### Regola e comportamento

Player Core p. 107, Studioso dell'Impossibile. La description dice «As long as you're trained in Arcana, you can add arcane spells to your book», «as an occult spell each day» e «you can't retain any spells from another tradition when you prepare again». Natura abilita i primevi e Religione i divini. Basta una delle tradizioni dell'incantesimo. Gli occulti rimangono disponibili. Advanced Muse's Whispers (p. 216) usa «half your character level», quindi al 20° la Dedizione arriva al 10° e non può prendere questo talento di 18°.

`EsotericPolymathModal.tsx` e `esotericPolymath.ts` condividono `polymathTraditionFilter`, che legge il talento attivo e i gradi ricalcolati. Se manca un requisito, l'aggiunta e la preparazione spariscono dal libro visibile, dal pannello e dalla stampa. Restano salvate per tornare quando il requisito è ripristinato. Una nuova scelta sostituisce la precedente. Le concessioni indipendenti del repertorio restano valide. `readBook` continua a riconoscere le vecchie copie solo nei libri senza `additionsOnly`.

Altri lettori controllati: `SpellsPanel`, `SpellRow`, `spellPanelStats` (l'avviso di tradizione riguarda le Dedizioni), `buildSpellRollData`, `printSpells`, `spellHeightening`, `summonSources`, `eldritchShotStrike`, `prereqValidator` e `characterSpellIds`. `effectSuggestions` legge anche il libro salvato, senza concedere il lancio. `resetUsesOnRest` azzera la scelta, anche con Sapiente Eclettico. Lo scambio di Eclectic Polymath non è gestito dall'app e resta fuori dall'intervento.

### Test visti rossi prima del fix

- `CharacterSheetPage.libroBardo.dom.test.tsx` — «Aggiungi filtra le tradizioni» falliva per Arcano, Natura e Religione. Erano già verdi i controlli senza addestramento e senza talento. In «fireball entra come occulto» mancava Palla di Fuoco. In «il prestito si sospende» la riga, il pulsante e i preparativi la mostravano al 17° e alla riapertura senza Arcano.
- `esotericPolymath.test.ts` — «Impossible Polymath sospende anche la pergamena» stampava e consentiva di preparare Palla di Fuoco anche dopo la rimozione del talento.

### Checklist

1. Rosso prima della correzione — sì, sei casi sopra.
2. EN e IT — nessuna nuova stringa, ricerca inglese e italiana.
3. Nomi italiani — verificati sulla scheda in italiano.
4. Slug e ID — provati entrambi con il talento tolto e rimesso.
5. Livello — 18 → 17 → 18 e perdita e ripristino di Arcano dal piano.
6. Pannello situazionale — nessuna riga aggiunta.
7. Inventario — nessuna scrittura.
8. Desktop e mobile — modale condiviso, nessuna modifica visiva.
9. Doppia applicazione — una sola riga al 3° grado, un solo slot speso.
10. Report — confrontato con diff e prove.
11. Manuale e description — riferimenti sopra.
12. Giro di critica — provati ricarica durante la sospensione, ritorno con Natura al posto di Arcano, preparazione diretta senza talento e riposo con Sapiente Eclettico.
13. Estensioni — nessuna.
14. Area — prove vicine incluse nel giro mirato.
15. Lettori — controllati anche i dati inviati ai dadi, attacco e CD del Bardo e danno 6d6.
16. Collisioni — regressioni N1 e N2, pergamena e incantesimo di due tradizioni.

### Comandi e limiti

- Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Verdi 26 file in 92,20 s, 3.961 prove superate e 32 saltate nelle fixture QA. Incluse 32 prove della scheda e 28 del libro.
- Verdi `tsc -b` mirato tramite `tsconfig.z2b4.json` nello scratchpad, ESLint sui quattro file TS/TSX e `git diff --check`.
- Scheda vera montata nel DOM con salvataggio e ricarica. Nessun browser, suite completa, build, CI o audit. `test:guardie` non eseguito per il limite ai controlli mirati senza PR. Verifiche separate perché `check:delegato` imposta tre fork e il controllo tipi completo.
- Aggiornati la mappa e `docs/audit/bard.md` (56 A, 30 B, 11 C). Fuori dai file assegnati, `docs/audit/overrides/bard.json` contiene ancora B per Impossible Polymath. Alla prossima generazione `scripts/audit-class.mjs` ripristinerebbe quella classificazione.
