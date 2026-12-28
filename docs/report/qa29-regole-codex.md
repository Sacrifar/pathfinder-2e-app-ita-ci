# QA 29 — regole, effetti e stampa

## Esito
Ramo `claude/codex-qa29-regole`, senza commit. Riprodotte e corrette le 13 voci del brief, B1590–B1602. Per il coordinatore sono chiusi D2 e D3 del blocco 1, D4, D5, D7–D10 del blocco 2 e i cinque rilievi fuori lista (classi, intestazioni, tattiche, PF e scudo). Nessuna rimozione in seguiti-in-attesa. Nessun campo nuovo di Character. Il piano dei dadi dell'incantesimo appartiene solo al tiro locale.

## File e comportamento

| Voce | Causa, correzione e riproduzione |
|---|---|
| 1 B1590 | `longRest` lasciava attive le prede fuori da activeToggles. Azzera la lista al riposo, compresa quella creata da addPrey per Ranger e Vendicatore. Hunt Prey dura fino ai preparativi quotidiani (Player Core p. 154). Panache e Cascata Arcana terminano a fine scontro, Psiche Scatenata dopo due round o prima se incosciente. Questi tre stati erano già azzerati a fine incontro e riposo. |
| 2 B1591 | `printCompanions.missingDefinition` saltava countedLine. Recupera le condizioni dal medesimo id di carta. Famiglio, costrutto ed evocazioni la usavano già. effects contiene tiri speciali, non le condizioni. |
| 3 B1592 | `AnimistModal` salvava la nuova sintonia mantenendo la vecchia forma. Al salvataggio, se si rimuove un'apparizione, confronta le forme effettivamente offerte prima e dopo aver ricostruito il repertorio. Ignora l'elenco manuale, mantiene le altre fonti valide, usa endBattleFormAndWildShape e un avviso di 3 s se perde la fonte. Nessuna scadenza per solo livello. La sintonia cambia ai preparativi, la forma della foresta dura fino a un minuto sostenuto (War of Immortals p. 20). |
| 4 B1593 | `errataSystem` allinea due predicati self:effect alla spunta stance già accesa dalla barra e dalla Fusione. Si applicano i benefici passivi anche con un'unica riga nel pannello. Vedi tabella sotto. |
| 5 B1594 | `printStrikes` copiava solo il tratto. Rende la portata di getStrikeLine al posto del tratto, anche numerato, o la aggiunge quando è diversa dal normale senza tratto. Oro Compiacente su arma con portata aumenta di 10 piedi invece di 5 (War of Immortals p. 39). |
| 6 B1595 | La spunta di magusSpellstrikeStrike confluiva nella formula dell'arma. Ora optionalRollStore conserva i dadi per tipo. useDiceRoller e rollFrom3DResults separano i risultati prima del minimo e del critico dell'arma. Il tiro per colpire condiviso moltiplica anche la magia, il TS indipendente lascia il danno dell'incantesimo al suo valore pieno da risolvere sul bersaglio (Impossible Magic pp. 11–12). DamageFormula distingue anche due parti dello stesso tipo. |
| 7 B1596 | GlobalDiceDisplay riusava la lista iniziale. Ascolta il consumo, anche per la vista da lancio, esclude la carica spesa, il Colpo Arcano con slot e gli effetti terminati. Il trucchetto dell'Arciere Arcano non spende slot. Una nuova finestra legge le disponibilità della scheda. |
| 8 B1597 | La spunta e la dicitura del registro avevano solo il nome inglese e i tipi grezzi. magusSpellstrikeStrike e eldritchShotStrike passano anche il nome italiano e usano i tipi del dizionario. |
| 9 B1598 | data/index proiettava tre costanti. Usa getSpellcasterConfig per tipo, caratteristica e tradizione. BrowsePage indica la variabilità per Witch, Summoner e Sorcerer nella lista e nel dettaglio. Le classi personalizzate mantengono i propri dati. Senza configurazione di lancio, anche per il Campione con soli focus, nessuna etichetta inventata. |
| 10 B1599 | printSpellPage ripeteva il nome della fonte delle apparizioni e usava solo il dizionario classi per gli archetipi. Usa localizeArchetypeName e PrintPage4 mostra una sola intestazione breve con tradizione e modalità. |
| 11 B1600 | `commanderTactics` esentava il Comandante dal filtro dei gradi. Filtra prima del limite e conserva le preparazioni sopra livello anche modificando le altre dalla finestra e da sheetCharacterActions. Legendary Tactician apre le leggendarie al 19° (Battlecry! p. 25). |
| 12 B1601 | PetAddModal usava startingHP anziché il massimo della stessa simulazione giovane usata per CA. |
| 13 B1602 | classFeatureChoices lasciava passare la formula grezza shield.ac in aggiunta alle regole dedicate di adept-benefit-shield e sparkling-targe. Escluso solo quel FlatModifier. Nessun bonus mancante, il valore dello scudo alzato resta una volta sui TS contro magia (+2 nella prova, di status per il Taumaturgo, Battlecry! p. 73). |

Altri lettori controllati: situationalToggles, turnEffects, rangerHuntPrey e Ladro Vendicatore, raccolta delle situazioni e getStanceAcEffects, battleFormTab e repertorio delle apparizioni, getPrintCompanions anche nei rami senza definizione, getStrikeLine e stampa, ClassBrowser (verifica la presenza e usa direttamente la configurazione), TacticsPanel, azioni, preparazione e offerte delle tattiche, SpellstrikeRow, EldritchShotRow, riepilogo del tiro e registro tramite typedExtras. Percorso dei dadi aggiunto alla mappa §2.7.

### Talenti del Monaco
Description complete lette, regole parafrasate secondo il brief. Ogni riga ha una prova omonima in `fuseStance.test.ts` sia da sola sia con Stumbling Stance nella Fusione. La Fusione segue le due posizioni (Player Core 2 p. 126).

| Talento | Effetto all'ingresso e fonte |
|---|---|
| inner-fire-monk | Resistenze freddo e fuoco pari a metà livello, 8 al 16° (Secrets of Magic p. 202). |
| gorilla-pound | Scalare 4,5 m. Demoralizzare e colpire richiedono l'azione a parte (description Foundry, paragrafo Special). |
| mountain-stronghold | Limite Des alla CA +1. Nessuna difesa attiva automatica (Player Core 2 p. 122). |
| mountain-quake | Limite Des +2, nessuna emanazione automatica (p. 126). |
| crane-flutter | Rimane il +1 della posizione. La reazione richiede un attacco (p. 121). |
| dragon-roar | Il ruggito e il beneficio contro spaventato richiedono l'azione (p. 121). |
| tiger-slash | Il Colpo speciale richiede la propria azione (p. 123). |
| wolf-drag | Il Colpo che butta a terra richiede la propria azione (p. 123). |

## Test visti rossi prima del fix
- `qa29Regole.test.ts` preda attiva dopo riposo (1), Prono assente (2), Portata e Reach senza numero (5), Cry Havoc! presente a 1/5/18 (11).
- `selectionRow.dom.test.tsx` Compagni animal-companion, Lupo PF 6 invece di 14 (12).
- `AnimistModal.livello.dom.test.tsx` › salvare senza il Cacciatore lasciava la Fenice e i PF temporanei (3).
- `fuseStance.test.ts` › Inner Fire (Monk) e Gorilla Pound, mancavano le resistenze e la scalata (4). Gli altri sei erano già verdi.
- `GlobalDiceDisplay.tipiDadi.dom.test.tsx` › Colpo Magico Thunderstrike ×1 e ×2, Ray of Frost ×3. Totale cumulativo, niente parziali, opzione ancora presente e nome inglese (6–8). Dadi fisici simulati 4, 9, 3 nel caso con TS, attesi 9 e 3 anche sul critico.
- `qa29Regole.test.ts` › Sfoglia assegnava arcane/prepared/int anche al Bardo, la testata riportava Eldritch Archer e la fonte ripetuta, lo scudo produceva l'avviso su shield.ac (9, 10, 13).
- Aggiunti dopo il fix i controlli di conservazione della seconda fonte, dell'avviso, delle preparazioni al salvataggio e della spesa del Colpo Arcano. Il giro esteso ha trovato tre prove con Cry Havoc! al 10° o al 15°. In fix3dActions e TacticsPanel.use ora la verifica positiva è al 19°, la negativa al 18° o 15°. Piranha Assault conserva la verifica 15 al 15°.
- In TacticsPanel.rolls altre tre prove non trovavano i pulsanti di Insta-Ballista, Sanguine Revitalization e For Talmandor! For Freedom! al 17°. I tre JSON hanno il tag commander-legendary-tactic. Portata al 19° la fixture della suite DOM, lasciando inalterate le aspettative sui tiri e i test delle formule pure.

## Da ricontrollare nel browser
In italiano e inglese, 1440 e 375 px. Fixture di scripts/qa/fixtures salvo i due percorsi sotto qa-codex nello scratchpad del brief. I passi non eseguiti in Chromium restano come ricette.
- 1. DCP14-ranger-fitta-lupo-L5 → Stato → Cacciare la Preda → Fine incontro, resta attiva. Riposo → lungo → esegui → ricarica, spenta. Ripetere inserendo «Orco» nella finestra Ranger, zero prede attive.
- 2. C-ranger-compagno-custom → Compagni → Fido → Prono → stampa pagina compagni, avviso e «Prono» / «Prone».
- 3. U1-animista-L16 → Forma → forma della foresta del Cacciatore → Forma Mostruosa, Fenice di grado 8. Attivare, togliere il Cacciatore lasciando Appostato e salvare. Avviso «Forma da battaglia terminata. Non sei più in sintonia con la sua apparizione.» / «Battle form ended. You are no longer attuned to its apparition.» per 3 s. Anche dopo ricarica niente Becco, Sperone, CA o 20 PF temporanei della forma. Ripetere con la Forma Mostruosa del repertorio di Monstrous Inclinations ancora accessibile, la forma resta.
- 4. qa-codex/seguiti-l4-fix2/flameMonk.json → Armi → Posizione della Fiamma Alimentata. Una sola posizione, Scintilla Lampeggiante e resistenze fuoco e freddo 8 in Difesa. Uscendo spariscono. Ripetere in Fusione con Stumbling Stance, stessi benefici.
- 5. O3S2-esemplare-lama-fluente-L12 → stampa → Spira d’Aspide «Portata 4,5 m» / «Reach 15 ft». Trasferire la scintilla sulla Corona del Vincitore, ristampare, una sola «Portata 3 m» / «Reach 10 ft».
- 6. qa-codex/seguiti-l4/L4-magus.json → Attacco → Colpo Magico → Colpo Tonante di grado 1 → Pugno → spuntare Colpo Magico → Danno. Arma 1d4+9 e due parziali, 1d12 elettricità e 1d4 sonoro. Ripartire dalla fixture e fare Critico, raddoppia solo il Pugno.
- 7. Stesso PG e tiro. Nella finestra aperta la spunta scompare e il secondo Danno tira solo 1d4+9. Carica consumata e slot di grado 1 speso.
- 8. Stesso PG e tiro. Dicitura «Colpo Magico: Colpo Tonante» con «elettricità + sonoro» e Riflessi base CD 34. In EN «Spellstrike: Thunderstrike», «electricity + sonic», basic Reflex DC 34.
- 9. Sfoglia → Classi, nessun PG. Bardo Occulto, Chierico Divino, Druido Primevo, Mago Arcano. Per Strega, Stregone e Convocatore «Tradizione variabile in base alla scelta» / «Tradition varies by choice», anche nel dettaglio.
- 10. Q19b-investigatore-L9 e Q15-animista-forest-heart-L16 → stampa incantesimi. «Arciere Arcano · Arcano · Spontaneo» / «Eldritch Archer · Arcane · Spontaneous» e «Apparizioni · Divino · Spontaneo» / «Apparitions · Divine · Spontaneous» una volta, interi.
- 11. css1/CSS1-comandante-cry-havoc-L19 → Armi → Tattiche preparate, Dare il Segnale di Strage! / Cry Havoc! una volta. Livelli 1 e 5 assente, 19 torna.
- 12. C-ranger-compagno-custom → Compagni → aggiungi compagno animale → Lupo, al 1° PF 14 e CA 16 (HP 14, AC 16).
- 13. SC7-taumaturgo-scudo-paragone-L17 → impugnare l'implemento integro, alzarlo, aprire un TS. Una sola opzione +2 contro magia, nessun avviso su @actor.system.attributes.shield.ac. Abbassare lo scudo, il bonus sparisce.

### Misure in Chromium
Sessione finta su 127.0.0.1:5193, rete esterna bloccata. Stessi esiti a 1440 e 375 in IT ed EN.
- 9 e 10, prima e dopo. Da 13 etichette Arcano a 12 configurazioni di lancio, 3 variabili. Prima i titoli degli archetipi e delle apparizioni superavano i 351 px disponibili (416/434 e 488/474). Dopo, clientWidth e scrollWidth entrambi 351 per ciascun titolo. Verificata anche la portata 4,5 m / 15 ft della voce 5.
- 6–8, selettore della Dedizione, finestra e tiro da tastiera. Pugno, due parziali per tipo, zero spunte Colpo Magico dopo il tiro in ciascun caso. Critico e secondo tiro verificati nel DOM di test.
- 4 e 12, 8 a freddo e fuoco dopo l'ingresso dalla barra e Lupo 14/16 in tutte le combinazioni. Nessun CSS toccato.

## Comandi eseguiti
Primo gruppo, Vitest senza cache con un fork, 9 file e 181 test verdi.
Secondo gruppo 8 file e 131 test verdi, terzo 6 file e 109 test verdi. I conteggi per gruppo includono i file ripetuti.

`vitest run --config vitest.audit.config.ts` sui 14 audit ruleFields, ruleCoverage, formulas, situational, class, classfeats, tipiDanno, k9Typed, k9Strikes, k9Spells, k9Minions, k9Shield, compagniCarte e loader.fidelity. 135/135 verdi. Esportazioni nello scratchpad.

Giro esteso di 28 file, inclusi importCycles, bugRegistryAreas, situationalToggleCoverage, rollOptionToggleName.coverage, battleFormFeatCoverage e i censimenti spellGrantingItemsForms e itemSpells. 26 verdi, tre prove rosse nei due file di Cry Havoc! descritti sopra.

Giro Comandante, Animista, slot e scudo. Prima 16 file verdi su 17, con tre rossi in TacticsPanel.rolls. Ripetuto dopo l'adeguamento del livello anche con tacticRolls e tacticSignal, 19 file e 269 prove verdi, inclusi tutti e tre i file prima rossi del Comandante.

`npm.cmd run check:delegato -- --base HEAD --allow "<35 percorsi del lotto>"` senza --audit. Area, residui, sezioni, stili, dati, i18n e fixture QA verdi. ESLint sui 32 file TS/TSX, zero errori e nessun nuovo avviso (6 preesistenti). Verdi tutti i 67 file vicini, compresi i due corretti. Un preload nello scratchpad limita le invocazioni Vitest interne a un fork senza cache. Il solo controllo fallito è tsc -b, per EPERM su node_modules/.tmp/tsconfig.app.tsbuildinfo e modulo fast-check assente nel worktree con errori di tipo a cascata. Nessuna installazione. Riga finale integrale del comando, senza esclusioni di banco o emulatore segnalate.

`ESITO: ROSSO (1 controlli falliti)`

Separatamente `tsc --project <scratchpad>/qa-codex/tsconfig-qa29r.json --lib ES2022,DOM,DOM.Iterable` sui 32 file e relative dipendenze, zero errori. La configurazione temporanea estende quella del progetto, usa la cache nello scratchpad e indica i tipi di fast-check 5.0.1 già presenti in doppio-1-codex. Con il solo sottoinsieme e lib ES2020 mancano le dichiarazioni di replaceAll, Object.hasOwn e Error con causa in codice preesistente. Nessun cambio al tsconfig del repo.

`test:guardie` tramite `node scripts/test-guardie.mjs`, un fork, dati locali già generati. Riga finale originale «test:guardie — ROSSO: principale in 1367 s». Nella principale 98/99 file verdi, 6214 prove verdi, 33 saltate e un rosso in spellDamageLocalizeScan. Il titolo dell'arma passava anche la parte incantesimo a localizeSpellDamage. Separata la traduzione della singola parola del tipo con damageTypeIt, come nella spunta. Il parser esclude già le cure. Nessuna eccezione aggiunta alla guardia. Fase audit 14/14, 195 verdi e 3 saltate. Fase isolati 3/3, 15 verdi.

Ripetizione mirata dopo l'ultima correzione, 30/30 verdi su 5 file, compresi tutti i nove test di spellDamageLocalizeScan, GlobalDiceDisplay.tipiDadi con verifica dei titoli normale e critico, importCycles, bugRegistryAreas e RestModal.tacticUses. Non ho ripetuto tutta la corsa delle guardie.

Chiusura sullo stato finale. `tsc --project <scratchpad>/qa-codex/tsconfig-qa29r-final.json --pretty false` sui 33 file TS/TSX, con le stesse impostazioni temporanee ES2022, exit 0. Poi `npm.cmd run check:delegato -- --base HEAD --no-tsc --allow "<36 percorsi del lotto>"`, senza --audit. 68 file di test verdi, fixture QA verde, ESLint zero errori e nessun nuovo avviso su 33 file (6 preesistenti). Il tsc standard resta non validato per i problemi sopra. Righe finali integrali del secondo controllo.

```text
NOTA tsc: SALTATO (--no-tsc)
ESITO: VERDE
```

## Checklist
1. Sì, riproduzioni prima delle correzioni. Casi di controllo aggiuntivi distinti sopra.
2. Sì, chiavi IT e EN, avviso e opzioni di tiro.
3. Sì, tipi e nomi italiani del tiro, portata in metri.
4. N.a. per nuovi registri di ID. Le due errata usano lo slug al caricamento. Prove con talenti dei dati reali.
5. Sì, Cry Havoc! 19 → 1 → 5 → 18 → 19 e salvataggio al 5°. Sintonia conservata al cambio livello.
6. Sì, nessuna nuova riga inerte. Fuoco Interiore e scalata seguono la posizione.
7. Sì, nessuna scrittura di statistiche derivate nell'inventario.
8. Sì per i percorsi comuni di scheda e stampa provati a entrambe le larghezze. Limiti indicati sotto.
9. Sì, bonus dedicato dello scudo una sola volta e danni dei sortilegi fuori dal totale dell'arma.
10. Sì, conteggi separati per esecuzione e ricette distinte dalle prove svolte.
11. Sì, fonti e parafrasi sopra secondo il divieto del brief di copiare testi. Per Gorilla Pound usato il JSON, senza riscontro nel TXT.
12. Sì, il giro esteso ha trovato le tre fixture di tattica sotto livello. Riprovata la stampa a server riavviato per evitare la precedente versione in memoria.
13. Sì, otto talenti verificati separatamente. Colpo Arcano e Sparkling Targe controllati nei rispettivi percorsi.
14. Sì, ricerca di atomi, nomi e slug, test correlati e censimenti. Sei verifiche delle tattiche leggendarie adeguate alla soglia.
15. Sì, dall'origine del dato a scheda, tiro, registro e stampa secondo la voce. Lettori sopra.
16. Sì, chiavi distinte per parziali dello stesso tipo, una sola fonte delle apparizioni in stampa e una sola opzione per posizione.

## Non verificato
La finestra separata ClassBrowser, fuori perimetro, legge cfg.tradition direttamente ed esclude il solo Stregone. Può ancora mostrare la tradizione predefinita per Strega e Convocatore. La voce 9 riguarda Sfoglia → Classi, lista e dettaglio, verificati entrambi.

In Chromium non ho ripercorso tutti i salvataggi, il riposo del Ladro, la stampa di Fido, il cambio di livello del Comandante, il TS dello scudo o tutte le combinazioni di Fusione. Per questi percorsi ho usato prove di logica e DOM. Nessun accesso cloud o login, nessun giro completo del banco, build o suite completa.

## Decisioni richieste
Nessuna.
