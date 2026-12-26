# Seguiti del gruppo 4 · scheda

## Esito
Sei interventi sul ramo `claude/codex-s4sch`. Registrati B910–B919, aggiornate MAPPA-APP e la coda dei seguiti. Nessun commit, push o PR.

## File e comportamento
- B910–911. `shieldStats`, `championBlessingChoice`, `characterRecalculator`, `defenseEquip`, `character`, `hardlightBuckler`. Confronto della runa concessa prima e dopo, a parità di materiale e runa propria. Conservati i danni, anche quando il nuovo massimo li porta temporaneamente a zero. Senza storico rispetto i PF salvati entro il massimo. Player Core 2 p. 89, Blessed Shield, «As you go up in level, the shield gains the reinforcing rune of your level». Hardlight Buckler, «has 24 HP, Hardness 6, and BT 12» e «nor can it benefit from runes, talismans, or other enhancements». Non trovato nei manuali locali. Ho seguito il massimo dell'app richiesto nel brief (76 al 7°) anche per il bracciale.

- B912–914. `RestModal` chiama `longRest.endEncounterStatesOnRest` prima del ricalcolo e della cura. Player Core p. 139, le posizioni finiscono con lo scontro. Cascata arcana «While you're in the stance», Stratagemma «before the start of your next turn» (Player Core 2 p. 103), epiteto «immediately after your transcendence action is completely resolved» (War of Immortals p. 34), scudo «until the start of your next turn». Conservati studio, icone, scelte e posizione del Guardiano come richiesto da `CharacterSheetPage.provocazione`.
- B915. Dopo la cura, `mapMinionStates` passa l'id a `restMinionConditions`. Player Core p. 447, Ferito termina a PF pieni dopo almeno 10 minuti di riposo. Uso i PF della carta per compagno e famiglio, quelli condivisi per l'eidolon. Nessuna cura indipendente aggiunta.
- B916–917. `fighterCombatFlexibility`, `featurePlanChoices`, `FighterModal`, `kineticistPlanChoices`. Talenti effettivi al livello della casella, scelta obsoleta conservata e segnalata. Player Core p. 139, «that you meet the prerequisites for and don't already have». Rage of Elements p. 18, «of your level or lower for which you meet the prerequisites».
- B918. `featDailyPicks`, `activeRules`, `errataSystem`. Onda Deviante richiede tipo e spunta, anche nelle vecchie schede col tipo già scelto. Rage of Elements p. 32, «damage from the triggering effect» e «apply the highest resistance, but apply it only once». Il giocatore seleziona il tipo applicabile e spegne la reazione dopo il danno. Il riposo spegne la spunta.
- B919. `oracleExtras`. Player Core 2 p. 142, «If the next action you use is a cursebound ability». Descrizione IT/EN come l'altra risorsa, Divine Effusion, già bilingue.

Altri lettori controllati: `prepareStoredCharacter`, `blessedShieldHp`, `customMaterials`, DefensePanel e scheda del bracciale, `getEffectiveToggles`, danni di Colpo, `turnEffects`, PetsPanel, piano e modale del Guerriero, pannello situazionale, `recalculateResistances`, ResourcesPanel. I quattro pannelli del lavoro parallelo sono rimasti intatti.

## Test visti rossi prima del fix
`CharacterSheetPage.seguitiG4.dom.test.tsx`, scheda vera e pulsanti del giocatore.

- Scudo Benedetto › scelta al 7° (20 invece di 72), variazioni 2°–3° (20/64), 9°–10° (72/84), 7°–6° (5/64 anziché zero), bracciale (24/76 e poi 76/88).
- Riposo lungo › posizione e scudo, Cascata, Stratagemma, epiteti, Monaco, Ferito sui servitori. Restavano gli stati e Ferito anche a PF pieni.
- Prerequisiti nel piano › Guerriero e Cinetista. Mancava il segnale di scelta non valida e il talento futuro sbloccava l'offerta.
- Onda Deviante › resistenza al fuoco 12 già alla scelta del tipo. In `kineticistFeats.test.ts` attivo la reazione prima di provarne i valori, attese numeriche invariate.
- Prevenire la Maledizione › mancava «Una volta al giorno» dopo il riposo.

## Comandi eseguiti
- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` sui file mirati e vicini. Ultimo esito per file, senza contare due volte le ripetizioni, 5.287 prove passate in 70 file, 32 saltate da qaFixtures. Ultimo giro di 14 file, 3.697 verdi incluse le 15 nuove.
- Due altri file bloccati alla raccolta per `fast-check` assente, `ResourcesPanel.usiRicordati.dom.test.tsx` e `RestModal.risorse.dom.test.tsx`. Installazione senza salvataggio bloccata (EACCES), richiesta di autorizzazione fallita.
- `tsc -p` su configurazione temporanea per i 23 file TS/TSX e le loro dipendenze, 0 errori con `--lib ES2022,DOM,DOM.Iterable`. Con le librerie ES2020 nel progetto ridotto mancavano le dichiarazioni per API già usate, fra cui `at` e `replaceAll`. ESLint sugli stessi file, 0 errori e avviso preesistente per `bonus` in `errataSystem.ts:705`. `git diff --check` pulito.
- `check:delegato` verificato per parti, lo script imposta tre fork e omette `--no-cache`. Tipi, lint, test vicini e qaFixtures lanciati separatamente. Nessun audit.
- test:guardie: non eseguito. Altri processi Node pesanti attivi alle verifiche ripetute, impossibile confermare PC libero con CIM. Nessuna PR prevista.

## Checklist
1. Sì. Prove rosse sopra, poi ripetute con le correzioni.
2. Sì. Descrizione bilingue e avviso già tradotto `featChoice.staleUnavailable`.
3. Sì. Riga del piano, selezione del Guerriero e Onda Deviante provate in italiano.
4. Parziale. Apertura con id Foundry e conversione in slug, prove vicine sugli id. Non tutte le combinazioni per ogni effetto.
5. Sì. Soglie 3, 7 e 10, danno superiore al massimo ridotto, riapertura, piano al 9°.
6. Sì. Onda Deviante modifica davvero la resistenza, 6 o 12 al 6°.
7. Sì. Nessuna runa virtuale scritta nell'inventario. Separati grado di riferimento e danni sospesi.
8. Parziale. Logica condivisa e DOM desktop. Mobile non provato.
9. Sì. Confronto tra i due massimi con la stessa runa propria. Una resistenza attiva alla volta.
10. Sì. Ricontrollati diff, file, lettori e risultati.
11. Parziale. Fonti sopra. Il bracciale è il dubbio aperto.
12. Sì. Il primo giro di `qaFixtures` segnalava 30 differenze su 15 PG per `shieldHpBlessing: 0`. Corretto il salvataggio, ripetuto senza cambiare fixture.
13. Parziale. Altri stati chiusi al riposo elencati sotto. Mancano prove singole per alcuni contatori.
14. Parziale. Test vicini e limiti sotto.
15. Sì. Lettori sopra, compresi Colpo, copie riposte e modale di classe.
16. Sì. Riusati id e chiavi, spunta separata dalla scelta, ripristinato il Custom Pack di prova.

## Altri stati al riposo
- Monaco e Cinetista. Posizioni fino a fine scontro, inclusa `crowned-in-tempests-fury` (tratto stance, «+10-foot status bonus to all your Speeds»). `furnace-form` dura «up to 1 minute». Prove su Monaco e `impulseStanceEffects`.
- `trace-rune` dura «until the end of your next turn». Restano le rune incise.
- `drilled-reactions` conta «Once per round». Restano le tattiche.
- `relinquish-control` dura «Until the start of your next turn». `circle-of-spirits` è «once per round». Restano le apparizioni.
- Fatture del round, opzioni di un singolo Colpo (`STRIKE_TRAIT_TOGGLES.singleUse`), azioni degli oggetti a fine turno (`tickItemToggles`) e Supporto del compagno. Riusati i lettori della durata e della scadenza.

## Da ricontrollare nel browser
Nessun CSS toccato. A 1440 e 375 px, `Q07-campione-zelo-L16` con scudo d'acciaio equipaggiato. Scendere al 7°, aprire Classe → Benedizioni → Scudo Benedetto, poi Difesa. Attesi 72/72. Sottrarre 5, salire al 10° e tornare al 7°. Attesi 79/84 e 67/72.

## Non verificato
Nessun browser, suite completa, build, audit o `tsc -b`. Il pannello Risorse non mostra il campo descrizione. Verificato il dato bilingue dopo il riposo. Nessuna simulazione automatica del bersaglio o di danni misti. Nessun test DOM dedicato per ciascun contatore di round, singola arma o impulso.

## Decisioni richieste
- Confermare se mantenere il massimo richiesto per la barriera oppure applicare alla lettera il divieto del JSON (24/24).
- Cinesi Estesa resta disponibile. Impulsi concede già l'azione Cinesi Base al 1° (`impulses.json`, Rage of Elements pp. 15 e 20, `builderFixes.test.ts`). Per isolare il difetto ho usato un talento di prova con prerequisito esplicito di **talento** Cinesi Base al 20°. Bloccare anche Cinesi Estesa contraddirebbe questa concessione.

## Candidato strumento
Controllo delle dipendenze di test risolvibili nel worktree prima di avviare i file DOM.

## Secondo giro

Ramo `claude/codex-s4sch` da `34db6c847`. Nessun commit, push o PR.

- B932. `fighterCombatFlexibility` usa il livello attuale alle preparazioni, con i soli temporanei precedenti. Player Core p. 139, «When you make your daily preparations» e «you can use the first feat to meet the prerequisites of the second feat». Restano i limiti 8/14/18. Controllati i chiamanti di `checkPrerequisites`. Espandi il Portale e i posti di talento sono scelte fisse. La casella del 9° del Cinetista continua a ignorare il talento del 20° anche a quel livello.
- B934. `turnEffects` e `longRest` chiudono la posizione del Guardiano. Player Core p. 139, durata delle posizioni. Covering Stance «while you're in this stance». In `CharacterSheetPage.provocazione.dom.test.tsx` cambiata solo l'attesa sulla posizione per Fine incontro e Riposo lungo. Inizio turno la conserva e il protetto resta in tutti e tre i casi.
- Visti rossi i tre casi di Versatilità (12°, 16°, 20°) e i due del Guardiano. Poi 8 prove DOM verdi, incluse le controprove sui talenti futuri.

### File e comportamento

- B933. `longRest.endEncounterStatesOnRest` filtra `activeToggles` con `endsOnLongRest` prima del ricalcolo. In `situationalDuration` la durata può venire da `turnEffects`, Colpi monouso, reazioni, posizioni, libreria degli effetti e progressioni. Gli altri casi hanno una dichiarazione per atomo. Il riposo chiude gli effetti di turno, minuti e scontro. Lascia le scelte del giorno, i permanenti e il contesto, comprese le negazioni `off:`. Un atomo sconosciuto di una vecchia scheda o di un pacchetto personalizzato resta salvato.
- `situationalRowNames.test.ts` usa le righe reali e prova anche la prima sotto-opzione disponibile per ogni menu. Fallisce se una spunta osservata non ha durata. Estendendo la ricerca sono emerse anche due etichette inglesi. In `situationRowNamesIt` ho tradotto la penalità di Furto e il secondo Colpo con arma non agile, senza aggiungere eccezioni al test.
- B935–937. `activeRules.reactionRules` separa la condizione d'uso dalle condizioni del tipo e dell'esito. Senza scelta esclude la difesa, con la scelta richiede la spunta della reazione. Restano gli altri predicati. `featDailyPicks` conserva la scelta del momento se si riposa e spegne la reazione quando si svuota il menu. Rimossa in `errataSystem` l'eccezione di Onda Deviante. Il giocatore disattiva la reazione dopo l'innesco. Nessuna modifica al conteggio degli usi.
- B938. `hardlightVersions` condivide i tre identificatori fra `shieldStats` e `hardlightBuckler` senza introdurre un ciclo. `blessedShieldHp` ignora la proiezione. `ChampionModal` omette la nota della runa sulla barriera. In apertura `prepareStoredCharacter` chiama `restoreHardlightHp` per ricondurre al massimo i PF eccedenti in mano, sul bracciale e sulla copia temporanea. Mantiene i danni entro il massimo, anche a zero.
- B939. `sessionGift.applyGiftToCharacter` indica a `syncBlessedShieldHp` la copia ricevuta. Il confronto parte dalla sua runa propria anche se lo storico del destinatario registra già la benedizione su uno scudo identico. A 15/20 mancano 5 PF e ne mancano ancora 5 a 67/72. Blessed Shield, Player Core 2 p. 89, «the shield gains the reinforcing rune of your level».
- Altri lettori controllati. Piano dei livelli, `FighterModal`, scelta del Cinetista, `RestModal`, `getEffectiveToggles`, pannello situazionale, `recalculateResistances`, CA, danno dei Colpi, Difesa, scheda del bracciale, cambio di scudo, stampa e riapertura. Per il banco, `contratti/stato.ts` resta all'altro incarico.

### Durate ricontrollate

Nella tabella, **R** indica `longRest.test.ts` (varianti salvate), **S** la scheda in `CharacterSheetPage.seguitiG4.dom.test.tsx`, **P** la guardia del pannello. Per gli atomi degli effetti è sottinteso il prefisso `self:effect:`.

| Voce o atomo | Passaggio decisivo della descrizione Foundry | Prova |
|---|---|---|
| Overdrive, successo, critico, fallimento e opzione fuoco | «for 1 minute» per il danno, il fallimento apre l'attesa | R, S critico |
| Dueling Parry | «until the start of your next turn» | R, S |
| Spell Parry | «until the start of your next turn» | R |
| Raise Symbol | «until the start of your next turn» | R |
| Channeled Protection e `-7th` | «until the start of your next turn» | R, S |
| Relinquish Control e `-save` | «Until the start of your next turn» | R, S |
| Smite, `-master`, `-opposed`, `-opposed-master` | «Until the start of your next turn», rinnovabile con azioni ostili | R, S base |
| Unexpected Shift | «against the triggering effect» dopo la prova semplice CD 16 | R, S |
| Song of Glorious Invocation | «for 1 minute» | R |
| Spell Protection Array | «to a maximum duration of 1 minute» | R |
| Void Siphon (Necromancer) | «triggering void damage» | R |
| Briny Beverage | «lasts for 1 minute» | R |
| Divine Weapon e `-opposed` | «Until the end of your turn» | R |
| Defensive Stratagem | «until the start of your next turn» | R |
| Sanctify Armament | «For 1 round» | R |
| Wings of Bone and Sinew | Impossible Magic p. 37, «At 16th level, this action loses its frequency and gains an unlimited duration.» Una volta superata la soglia in `classAbilityProgressions` resta attiva | R al 15° e 16° |
| Hardening Necrosis | «to the triggering damage» | R |
| Shield of Faith | «until the start of your next turn» | R |
| Blessed Counterstrike | «The Strike deals one extra weapon damage die» | R |
| Cardinal Guardians | «until the end of your next turn» | R |
| Deity's Protection | «until the start of your next turn» | R |
| Exalted Reaction (Desecrator) | Exalted Greatness «While you have the benefit» di Selfish Shield, «until the end of your next turn», effetto di 1 round | R |
| Liberating Dive | «Until the end of your turn» | R |
| Return Unto Runes | «against the triggering attack» | R |
| Final Shot | «then Strike with your firearm» | R |
| Pennant of Victory | «until the start of your next turn» | R |
| Flashy Dodge | «against the triggering attack» | R |
| Charmed Life | «to the triggering save» | R |
| Agile Hand, `agile-hand-penalty` | «a –2 penalty to your Thievery check» | P |
| Dual Finisher, `dual-finisher-second` | «If the second Strike is made with a non-agile weapon» | P |
| Hit the Dirt! | «against the triggering attack» | P |
| Watch This! | «on your next turn to make a melee Strike» | P |
| Trailblazing Stride | «for the rest of your turn» | P |

### Ricerca delle reazioni

Ricerca nei JSON di talenti, azioni, privilegi di classe e stirpe, con tipo `reaction` e regola `Resistance` o `FlatModifier` sulla CA. Nessuna regola trovata era del tutto priva di predicato. Per quattro talenti il predicato poteva limitarsi alla scelta del menu o a una condizione del personaggio senza richiedere l'uso della reazione. Sono anche le sole quattro reazioni con sotto-opzioni. La guardia in `kineticistFeats.test.ts`, aggiunta a `scripts/test-guardie.mjs`, confronta CA e resistenze a riposo del PG senza il talento, con il talento e con ciascun valore del menu.

- Resistenze (21 nomi) — Blazing Spirit, Body Shield, Bounce Away, Consume Power, Deflecting Wave, Dodging Roll, Empty Vessel, Equitable Defense, Faultless Defense, Hardening Necrosis, Inked Panoply, Inured to Death, Mystic Aegis, Planar Sidestep, Reactive Resilience, Scars of Steel, Spiritual Scar, Stand for the Fallen, Unexpected Shift, Void Siphon (Necromancer), Withstand the Storm.
- CA (23 nomi) — Aquatic Pirouette, Arc of Destruction, Body Shield, Crane Flutter, Cut From the Air, Dancing Dodge, Deflect Projectile, Deflecting Cloud, Deflecting Jewel, Dodge Away, Farabellus Flip, Flashy Dodge, Hit the Dirt!, Inked Panoply, Nimble Dodge, Pirouette, Recognize Spell, Rune Ward, Scattering in Spring, Sweeping Fan Block, Think Twice, Timely Dodge, Verbose Distraction.

| Talento con menu | Regola | Prova sulla scheda |
|---|---|---|
| Deflecting Wave | Rage of Elements p. 32, «apply the highest resistance, but apply it only once» | Fuoco 12, contundente 6 al 6°, una sola resistenza |
| Consume Power | Rage of Elements p. 30, «choose one eligible type of resistance» | Al 6° fuoco o sonoro 6. Il danno aggiuntivo dell'impulso di metallo ha già il proprio comando |
| Withstand the Storm | Tian Xia Character Guide pp. 80–81, «once per day», «against the triggering damage type» | Freddo o veleno 5 al 5° |
| Dodging Roll | Player Core 2 p. 124, «If your Step moves you out of the triggering effect's area» | Al 12° nessuna resistenza senza scelta, 12 dentro, 12 + modificatore di Destrezza fuori |

### Decisione da registrare a cura del coordinatore

2026-12-26 — La Barriera di Luce Solida esclude anche la runa di Scudo Benedetto. Le tre versioni del brocchiere mantengono sempre PF, Durezza e Soglia di Rottura propri (24/6/12, 40/10/20 e 56/14/28). Il JSON di Hardlight Buckler dice «nor can it benefit from runes, talismans, or other enhancements». Questa decisione chiude il dubbio del primo giro. `DECISIONI-UTENTE.md` lasciato al coordinatore.

### Test visti rossi prima del fix

- `CharacterSheetPage.seguitiG4.dom.test.tsx` › Versatilità al 12°, 16° e 20°. Furious Focus mancava nelle scelte valide della casella e il piano segnalava la scelta già salvata. Restano le controprove sul Guerriero del 9° e su Espandi il Portale, compreso il Cinetista risalito al 20°.
- `CharacterSheetPage.provocazione.dom.test.tsx` › Fine incontro e Riposo lungo lasciavano la posizione attiva. Inizio turno era già corretto. Come richiesto il titolo storico del test è invariato.
- `CharacterSheetPage.seguitiG4.dom.test.tsx` › Riposo lungo, tre bonus alla CA, due danni di Colpo e il caso con Unexpected Shift e Relinquish Control. La CA restava superiore di 1 o 2, il danno di Sovraccarico critico e Smite conservava il bonus e rimanevano difese attive. `longRest.test.ts` › spegne anche varianti, reazioni e posizioni salvate. Prima della regola rimanevano le spunte brevi.
- `situationalRowNames.test.ts` › ogni spunta ha una durata dichiarata. La prima ricerca restituiva 474 righe senza classificazione. Dopo la prima correzione la guardia ha trovato altre quattro durate mancanti e quella dei nomi due etichette inglesi. Risolti entrambi i gruppi, senza escludere righe.
- `CharacterSheetPage.seguitiG4.dom.test.tsx` › Consume Power, Withstand the Storm e Dodging Roll richiedono scelta e spunta. Le prime due producevano già una resistenza alla scelta, l'ultima ne produceva due senza scelta. `kineticistFeats.test.ts` › ora Consumare Potere richiede di spuntare la reazione per ottenere la resistenza 6. Il controllo del catalogo, poi esteso a tutte le opzioni, e lo svuotamento della scelta sono verifiche aggiuntive, senza un rosso separato per ogni combinazione.
- `hardlightBuckler.test.ts` › Blessed Shield never improves the barrier, tre versioni. `CharacterSheetPage.seguitiG4.dom.test.tsx` › il bracciale mostra gli stessi PF della barriera. Corrette le vecchie attese 76/76 e 88/88 in 24/24. Aggiunto anche il controllo sulla nota della runa. La prova dei danni del dono falliva con l'altro scudo (15/72), passava già col primo scudo. Entrambe le prove usano il pulsante dell'inventario e la riapertura.

### Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent` sui file vicini. Primo gruppo 157 file, 5.728 verdi e 32 saltati da `qaFixtures`. Secondo gruppo, dopo la ricerca di nomi e atomi, 66 file, 2.451 verdi e uno saltato da `classFeatureDescriptionsIt`. Senza ripetere `longRest`, `kineticistFeats` e `bugRegistryAreas` (12 prove) sono **220 file, 8.167 verdi, 33 saltate**.
- Nel worktree manca `fast-check`. La richiesta di autorizzazione per l'installazione non è andata a buon fine. Primo gruppo con `--config vitest.s4sch.local.config.ts`, configurazione del repo con un alias temporaneo in sola lettura a `fast-check` 5.0.1 già presente in `../doppio-6-codex/node_modules`. Passati anche `ResourcesPanel.usiRicordati.dom` e `RestModal.risorse.dom`. Rimossa la configurazione temporanea, nessuna modifica alle dipendenze.
- `node node_modules/typescript/bin/tsc -p <scratchpad>/tsconfig-s4sch.json --pretty false` sui 22 file TS/TSX, le dichiarazioni e le dipendenze. Come nel primo giro, esteso il progetto con lib ES2022, DOM, DOM.Iterable. Zero errori. ESLint sugli stessi file, zero errori e avviso preesistente per `bonus` in `errataSystem.ts:705`. Lo script delle guardie è escluso da ESLint di default, ricontrollato con `--no-ignore` e `node --check`. `git diff --check` pulito.
- `check:delegato` verificato per parti come nel primo giro, per rispettare il limite di due fork, `--no-cache` e il controllo tipi mirato.
- test:guardie: non eseguito per intero. Più controlli hanno mostrato altri processi Node sopra 1 GB ciascuno. Accesso negato a `Get-CimInstance Win32_Process`, richiesta di autorizzazione fallita. Impossibile accertare che il PC fosse libero. Eseguite singolarmente entrambe le guardie interessate nel giro mirato. Nessuna PR prevista.

### Checklist

1. Parziale. Rossi e controprove già verdi elencati sopra.
2. Sì. Nomi inglesi di Foundry e due traduzioni in `situationRowNamesIt`, controllati con la guardia dei nomi.
3. Sì. Pannello in italiano e pulsanti di scheda nelle prove DOM.
4. Parziale. Id Foundry all'apertura e slug dopo migrazione. Non provate tutte le combinazioni per tutte le voci.
5. Sì. Versatilità al 9°, 12°, 16°, 20°, seconda casella, livello fisso del Cinetista. Ali al 15° e 16°. Tre barriere dal 1° al 20°.
6. Sì. Le spunte delle quattro reazioni modificano le resistenze. Il menu cambia tipo o esito.
7. Sì. Nessuna runa virtuale scritta nell'inventario. Conservati i PF correnti della singola copia.
8. Parziale. Logica condivisa e DOM desktop. Mobile non provato.
9. Sì. Una resistenza alla volta, nessuna doppia applicazione della runa al cambio dello scudo o alla riapertura.
10. Sì. Ricontrollati diff, file nuovi, numeri e sovrapposizioni fra le due esecuzioni.
11. Parziale. Fonti e passaggi decisivi sopra. Non reperita una pagina locale per ogni voce del catalogo.
12. Sì. Provati riapertura, scelta cancellata e rifatta, scudi identici, soglia di rottura e un PF sopra. La scansione ampliata ha trovato quattro durate e due traduzioni mancanti.
13. Parziale. Tabella per le voci richieste, elenco delle reazioni e tre versioni del bracciale. Per il resto del catalogo la guardia prova la presenza della durata, non l'esattezza di ogni durata con una scheda dedicata.
14. Sì per i test mirati e vicini sopra. Esclusi gli audit e il banco.
15. Sì. Lettori e percorsi numerici elencati sopra.
16. Sì. Due scudi con lo stesso id, selezione per copia e riapertura. Nessuna nuova chiave di memoria o riga duplicata nel pannello.

### Da ricontrollare nel browser

A 1440 e 375 px, `Q07-campione-zelo-L16`, portato al 7° con Scudo Benedetto. Attivare il bracciale e verificare 24/24 in Difesa e assenza della nota in Benedizioni. Riporlo, ricevere uno scudo d'acciaio a 15/20 e impugnarlo accanto alla copia esistente. Attesi 67/72 anche dopo la riapertura. Sul Guerriero del 12° controllare la scelta di Furious Focus con Vicious Swing preso al 10°. Sul Cinetista selezionare un tipo, spuntare Consumare Potere e riposare. Deve restare solo il tipo.

### Non verificato

Nessun browser, app pubblicata, build, suite completa, audit, `tsc -b` o banco di certificazione. La guardia osserva le righe generate dalle schede di prova. Combinazioni che richiedono altre scelte contemporanee o pacchetti esterni possono sfuggire. Nessuna simulazione del colpo nemico, del bersaglio o dell'esaurimento giornaliero dello Yaksha. Nessun CSS modificato.

### Decisioni richieste

Nessuna. La riga per la decisione sulla barriera è sopra. B932–B939 in `BUG-REGISTRO.md` e percorsi aggiornati in `MAPPA-APP.md`.

### Candidato strumento

Far riportare alla guardia della durata la prima scheda che genera ogni atomo mancante, come già fa il controllo delle etichette.

## Terzo giro

### Esito
Ramo `claude/codex-s4sch` da `63f147cb4`. Nessun commit, push o PR.

### Test visti rossi prima del fix
- `CharacterSheetPage.seguitiG4.dom.test.tsx` › conserva il volo di Gremlin Aviator e Hero's Wings, con la stirpe corrispondente. Prima del riposo 30 piedi, dopo la riapertura 25. Nella prova sulle caselle esterne restavano tutti e 14 gli effetti brevi. Fine incontro lasciava sia Point Blank Stance e Mountain Stance sia gli atomi di posizione.
- `situationalRowNames.test.ts` › ogni spunta ha una durata dichiarata. La prima scansione ha trovato anche Raise Haft, le tre caselle personali, l'effetto del Giuramento sul destinatario e valori aggiunti dai prerequisiti di altre spunte.
- Prova di rimozione in un'unica corsa. Tolte le cinque dichiarazioni di Monster Warden, Esoteric Warden e Tomo mentre le cinque del punto 3 mancavano ancora. La differenza della guardia ha elencato **tutti e dieci** gli atomi con la fonte. Ripristinate le durate, la differenza è vuota.
- Versatilità, sostituito Lunge con Vicious Swing. Lunging Stance ancora efficace sia al cambio che alla riapertura, con la seconda opzione disabilitata. Dopo il fix la scelta resta segnalata e torna efficace ripristinando Lunge, anche dopo 15 → 14 → 15.
- Vendita dell'ultimo scudo. Restava `shieldHpBlessing: 2` subito e dopo il giro di livello, riposo e riapertura. Aggiunti anche i controlli sulla copia riposta e sulla rimozione, e le asserzioni di classificazione in `longRest.test.ts` come verifiche complementari dopo la correzione.

### Durate e fonti
La durata descrive il beneficio attivato. La frequenza dell'azione può essere diversa. Le frasi sotto provengono dalle description di gioco. Le pagine dei manuali indicano le regole confrontate.

| Voce | Durata | Passaggio del testo |
|---|---|---|
| Winged Warrior Dedication | permanent | «Any fly Speed granted by ancestry feats and other permanent wings increases by 5 feet.» |
| Gremlin Aviator e Hero's Wings | permanent | «You have a fly Speed of 25 feet at all times.» |
| Monster Warden, CA | turn | «the next time the creature attacks them» |
| Monster Warden, TS | turn | «their next saving throw … (whichever comes first.)» |
| Esoteric Warden, successo | turn | «against the creature's next attack … your next saving throw» |
| Esoteric Warden, critico | turn | «if you critically succeed, these bonuses are +2 instead» |
| Tome, Adept Benefit | turn | «your next attack roll … before the start of your next turn» |
| Raise Haft | turn | «Two-handed weapons you wield gain the parry trait.» La spunta attiva la parata. |
| Oath of the Defender, champions-resistance | turn | «against the triggering damage, the resistance increases by 5» |
| Inhale, Exhale! | turn | «If your next action is to use your Dragonet Breath» |
| Perfected Form | turn | «On your first Strike of your turn» |
| Expanded Splash | turn | «When you throw an alchemical bomb and that bomb has the splash trait» |
| Mimic Protections | encounter | «for as long as the foe remains within 100 feet» |
| Consume Flesh | minutes | «You become satiated for 1 hour.» |
| Glutton for Flesh | minutes | «fully satiated for 3 hours, after which you become satiated for 1 hour» |
| Torch | minutes | «for 1 hour» |
| Fire Poi | minutes | «1 pint of Oil for every 10 minutes» |
| Mechanical Symbiosis, `entity-is-aiding` | turn | «offer you a +1 circumstance bonus to the check» |
| Lieutenant's Sash | turn | «during that reaction» |
| One with the Spirits, danno | turn | «you can choose to have that Strike deal spirit damage» |
| Dual Finisher | turn | «Make two melee Strikes, one with each required weapon» |
| Agile Hand | minutes | «After you Sustain the spell on future turns», legato a Telekinetic Hand |
| Curse Maelstrom Dedication | encounter | «it ends at the end of the encounter» |
| Sanguine Mastery | encounter | «if an enemy within 30 feet of you is bleeding» |
| Telekinetic Slip | encounter | «until either you're no longer grabbed or restrained, or you fall Unconscious» |
| Channel Draconic Essence | encounter | «you Dismiss the effect, the encounter ends» |
| Point Blank Stance | encounter | «while you are in this stance» |
| Mountain Stance | encounter | «While in Mountain Stance» |
| Arcane Cascade | encounter | «While you're in the stance» |
| Claw Stance | encounter | «The only Strikes you can make are frenzied claw unarmed attacks» e tratto stance |
| Fane's Fourberie | encounter | «until the stance ends» |
| Crowned in Tempest's Fury | encounter | «You gain a +10-foot status bonus to all your Speeds» e tratto stance |
| Tenacious Stance | encounter | «while in this stance» |
| Jotun's Battle Stance | encounter | «While in this stance» |
| Hunt Prey | daily | «Your designation lasts until your next daily preparations» |
| Ultimatum of Liberation | world | «Otherwise, your Ultimatum of Liberation has no duration» |
| Multisensory Mask | world | «If you use a hostile action, the concealment ends until you restore the mask» |
| Ranger Weapon Expertise, `ranger-prey-crit-spec` | world | «when attacking your hunted prey» |
| Undersea Privateer | world | «when fighting in or underwater» |
| Mutant Physique, Bestial | minutes | «While you're affected by one of the listed mutagens» |
| Mutant Physique, Juggernaut | minutes | stesso vincolo del mutageno |
| Mutant Physique, Quicksilver | minutes | stesso vincolo del mutageno |
| Dynamo, configurazione | world | «When you use an Interact action to switch configurations» |
| Chimera Flail, testa | world | «Switching between heads requires an Interact action» |
| Grado del mutageno, prima e seconda Magia del Sangue | world | si salva la selezione del menu, l'attivazione ha un proprio stato |
| `large-weapon:no-clumsy`, conferme `rule:` | world | opzioni di equipaggiamento e condizioni confermate dal giocatore |

Rilettura delle description per permanenti, scelte del giorno, contesto e durate dedotte da tratto, reazione, libreria e progressione. `unstable-malfunction` invariato come richiesto. Per le posizioni vale il limite generale di Player Core p. 139, al massimo fino alla fine dello scontro. Non ho trovato eccezioni al limite per le posizioni gestite. Il tempo in cui si può trattenere il respiro in Flood Stance riguarda il respiro. Per le condizioni locali di un avversario (distanza, sanguinamento o presa) ho usato la fine incontro come limite automatico. Se la condizione finisce prima la spunta si può spegnere subito. La categoria `minutes` comprende anche durate di poche ore che non superano le otto ore di riposo.

Confronti sui manuali locali. Howl of the Wild p. 82 (ali), Player Core pp. 139–140, 149, 159, 282 e 292 (posizioni, Guerriero, Monster Warden, parata e torcia), Player Core 2 pp. 67, 89 e 118 (bombe, scudo e Monaco), Battlecry! p. 42 (Raise Haft), Draconic Codex p. 212 (soffio), Dark Archive Remastered pp. 40, 43 e 168 (Tomo, Esoteric Warden e maledizione), Book of the Dead pp. 48–49 (Ghoul). Per Versatilità «You must meet all of the feats' prerequisites», per Scudo Benedetto «In your hands, a shield gains the minor Reinforcing rune».

### File e comportamento
- `situationalDuration.ts`, `longRest.ts`, `turnEffects.ts`. Un solo criterio per classificare le spunte, comprese le negazioni. Le scadenze esplicite precedono la deduzione da reazione. Il riposo e Fine incontro condividono la chiusura delle posizioni di Guardiano, Guerriero, Monaco e Magus. Restano il protetto e lo studio. Fine incontro toglie anche gli atomi di durata incontro. Restano distinti i timer della libreria e le offerte di alleati.
- `situationalRowNames.test.ts`. Ogni voce di `ALLY_BUFF_CATALOG` viene provata sul destinatario. Si raccolgono le chiavi manuali e gli esiti di accensione e spegnimento, incluse le dipendenze. Per le scritture esterne si cercano costanti e letterali del codice, si percorrono i cataloghi di gioco e si eseguono i setter delle scelte composte. La guardia non legge l'elenco delle durate per costruire il campione.
- `fighterCombatFlexibility.ts`. Stessa verifica della finestra a ogni ricostruzione delle concessioni, in ordine di casella. Il piano delle risorse conserva anche le scelte sospese.
- `blessedShieldHp.ts`. Prima dell'uscita a grado invariato si cercano PF di scudi reali in mano e nell'inventario. Senza copie si rimuove il campo. La barriera proiettata è esclusa.
- `CharacterSheetPage.seguitiG4.dom.test.tsx` verifica gli esempi della tabella al riposo e alla riapertura, le posizioni, le scelte e la vendita. `longRest.test.ts` verifica anche le categorie e il confronto tra incontro e riposo. Aggiornati `MAPPA-APP.md` e `BUG-REGISTRO.md` (B950–B956).

Altri lettori controllati. `GuardianModal`, `AlchemistModal`, `InventorModal`, `WeaponsPanel`, `NecromancerModal`, `InnateSpellsTab`, attivazioni di armi e famigli, `collectSituationalEffects`, `setSituationToggle`, `getEffectiveToggles`, `TurnControls` e `useTurnEffects`, riposo e ricalcolo, finestra del Guerriero e piano, equipaggiamento, vendita, doni, statistiche e PF nella difesa.

### Comandi eseguiti
- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 <file>`. Rossi mirati, riprove e 56 file vicini verdi (4.591 test passati, 32 saltati in `qaFixtures.test.ts`). Compresi i 37 test DOM di Seguiti G4. Oltre ai due file di test del diff, tra gli altri `turnEffects`, `encounterEffects`, `allyBuffCatalogC2Oaths`, `situationalGhoulSatiated`, `impulseStanceEffects`, `fighterCombatFlexibility` con piano, assestamento e ID, `defenseEquip`, `sellItems`, `shieldStats` e `hardlightBuckler`.
- Estensione successiva della sola guardia. Interrotta la prova lenta con tutti i talenti per dedizione e tutte le armi insieme. Ora si incrociano i talenti con un'opzione e i lettori della stessa opzione nell'archetipo, e si prova una singola arma alla volta con l'impennaggio. Due asserzioni controllano che il campione includa davvero la sazietà completa e gli atomi per arma.
- Riscontro fuori incarico. Passando anche i nomi delle armi con impennaggio al confronto IT/EN sono emerse 241 segnalazioni, tutte `featherlight-fletching:*` (esempio `acid-flask-greater` → «Acid Flask Greater»). `SituationalEffectsPanel` traduce separatamente il testo sul raddoppio della gittata e il titolo letto da `situationalRowName`. Da verificare i titoli a schermo. Le opzioni per arma sono state aggiunte al campione delle durate, lasciando invariato per queste armi il campione originale dei nomi. Nessun titolo modificato.
- `test:guardie` non eseguito per intero. Più controlli hanno mostrato altri processi Node contemporanei di oltre 1 GB. Accesso negato a `Get-CimInstance Win32_Process`, richiesta di autorizzazione per il conteggio dei processi fallita. Eseguita la guardia interessata con i limiti del brief. Verifiche di `check:delegato` per parti per mantenere il limite di due fork e il controllo tipi mirato.
- Ripetuti `situationalRowNames.test.ts` e `rangeEffetti.test.ts` dopo l'ultima modifica, 26 su 26 passati. `node node_modules/typescript/bin/tsc -p tsconfig.s4-local.json --pretty false` sugli otto file TS/TSX, dipendenze e dichiarazioni del progetto, con ES2022, DOM, DOM.Iterable. Al primo tentativo mancava l'inclusione delle dichiarazioni di dice-box, aggiunte al progetto temporaneo. Zero errori finali. Rimosso il progetto temporaneo. `node node_modules/eslint/bin/eslint.js <otto file>` e `git diff --check` puliti.

### Checklist
1. Rossi e prove complementari indicati sopra. Nessun test esistente adattato al vecchio errore.
2. Nessun testo di interfaccia aggiunto.
3. Righe italiane verificate dalla guardia. Nessun cambio di unità.
4. `getFeatById` gestisce entrambi gli ID. Verifiche con `fighterCombatFlexibility.featIds`, Hero's Wings e Jotun's Battle Stance.
5. Guerriero 15 → 14 → 15, Campione 7 → 6 → 7, sospensione e ripristino delle scelte.
6. Nessuna riga aggiunta. Verificati volo ricalcolato, spunte salvate e posizioni effettive.
7. Lo storico dei PF resta separato dalla personalizzazione. Scudo riposto con 67 PF, 59 al livello inferiore.
8. Dato e ricalcolo comuni alle due schede. DOM desktop, nessun intervento sul layout.
9. `syncTemporaryFeats` evita la seconda concessione di un talento posseduto. `syncBlessedShieldHp` controlla anche le copie e i doni. Il riposo conserva il bonus di 5 piedi senza aggiungerne un altro.
10. Diff, file e risultati ricontrollati. Limiti sotto.
11. Manuali e description nella tabella. Verificati entrambi gli esiti di Esoteric Warden.
12. Giro di critica sulle scritture fuori pannello, sulle dipendenze tra più fonti, sulla vendita a grado invariato e sulle copie riposte.
13. Estensioni motivate in tabella. Le spunte di breve durata sono provate in gruppo, le configurazioni e le posizioni anche nei test del riposo.
14. Ricerca degli atomi e dei moduli nei test, eseguiti i file pertinenti con configurazione ordinaria.
15. Lettori e percorsi elencati sopra. Nessuna modifica alle formule dei tiri.
16. Unione per atomo con indicazione della fonte, controllo delle copie e riapertura dallo stato salvato. Nessuna nuova chiave React o di localStorage.

### Da ricontrollare nel browser
In locale a 1440 e 375, verificare Guardiano e pannello armi dopo riposo, effetto ricevuto dal Campione, Fine incontro con posizione attiva, seconda scelta del Guerriero e vendita dell'ultimo scudo. Test automatici sulla scheda in DOM simulato.

### Non verificato
Nessun browser, suite completa, build, audit, `tsc -b` o PR. Nessun testo utente cambiato, quindi omessi testoIt e testoItEn. Non provate tutte le combinazioni di opzioni, pacchetti personalizzati e partite di rete. La scansione dei letterali non interpreta espressioni arbitrarie. Un nuovo generatore di chiavi dinamiche fuori pannello va esercitato tramite il relativo catalogo o setter. I test sul riposo partono anche da caselle già salvate, senza cliccare ogni singola finestra. Nessuna nuova automazione del consumo di un singolo tiro.

### Decisioni richieste
Nessuna. Per le condizioni legate a un avversario resta la possibilità di spegnere la spunta prima della fine incontro.

### Candidato strumento
Rendere disponibili in un unico punto i produttori delle caselle esterne, così la guardia potrà verificare sistematicamente anche le nuove chiavi composte.

## Quarto giro

### Esito
Ramo `claude/codex-s4sch`, base `77d5c3c04`, senza commit.

### File e comportamento
- B968–969. `recalcProficiencies` estrae da `characterRecalculator` la sequenza comune per attributi, abilità e gradi. In `fighterCombatFlexibility` finestra e concessioni la leggono sulle sole scelte già ammesse. Player Core pp. 139–140 e 149, «you can use the first feat to meet the prerequisites of the second feat». Pain Tolerance, «resistance to mental damage equal to half your level». Inured to Alchemy richiede la stessa Tempra da esperto, Blind-Fight Percezione da maestro.
- Altri lettori controllati: `prepareStoredCharacter`, `prepareCharacterUpdate`, `FighterModal`, piano e risorse. Nessun altro `checkPrerequisites` anticipato trovato nel ricalcolo. Offerte, scelte di talento, Cinetista e Ladro leggono viste di livello. `grantOwnership` ricostruisce già i gradi di abilità per le concessioni condizionali.
- B970. `turnEffects` e `longRest` chiudono insieme posizioni e Panache, compresa quella breve. Player Core 2 p. 160, «when an encounter ends, you lose panache». Controllati `TurnControls`, `useTurnEffects`, finestra dello Spadaccino e stati collegati. Furia, Psiche e posizioni avevano già una chiusura. Scudo, Stratagemma, epiteti, fatture, rune tracciate, reazioni e apparizioni hanno scadenze di azione, turno o round. Le forme hanno timer propri. Nessun altro stato di durata incontro mancante trovato.
- B971. `situationalRowName` usa il nome completo del catalogo e la stessa traduzione della descrizione di `SituationalEffectsPanel`. «A ranged weapon under the effects of a featherlight fletching doubles its range increment for 1 minute». Invariati chiave, durata e calcolo in `weaponRange`.
- B972. `situationalRowNames.test.ts` legge l’albero sintattico TypeScript delle scritture, verifica anche lo scudo alzato dai dati di equipaggiamento e i tre esiti salvabili di Overdrive. Nessuna nuova spunta a schermo.

### Test visti rossi prima del fix
- `fighterCombatFlexibility.settle` › ogni offerta al 9°, 12°, 15°, 18° e 20°, ritorno dal 1° e 5°. Dal solo 8° già verde. `CharacterSheetPage.seguitiG4.dom` › resistenza mentale 4 alla riapertura. Dopo il fix 101 test verdi in 7 file.
- `CharacterSheetPage.seguitiG4.dom` › Panache di incontro e breve. `situationalRowNames` › 224 titoli diversi dal catalogo, scudo e Overdrive assenti, 7 scritture su 11 mancate. Le altre 4 coprono le forme già lette.
- Giro di critica. Viste rosse anche una mappa esportata e una `Map` locale. Prove aggiuntive dopo la correzione per i prerequisiti circolari del pacchetto personale e per tre titoli sulla scheda con riapertura.
- `importCycles` ha rilevato un ciclo fra difese, PF temporanei, piano delle risorse e Versatilità. Ora `characterRecalculator` passa a `recalculateHP` in `recalcDefenses` la funzione che applica i PF temporanei. Ordine invariato, guardia verde senza cambiare la baseline.

### Comandi eseguiti
- Vitest con `--run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Giri intermedi con sovrapposizioni, 101, 207 e 3.540 test verdi, 32 esclusi nelle fixture QA. Con `vitest.audit.config.ts`, `testoIt` e `testoItEn` verdi in 217 secondi, 17 passati e 4 esclusi in modalità ordinaria.
- Giro finale, 569 test verdi in 35 file e 34 in `customTempHp.test.ts` rilanciato a parte. A questo worktree manca `fast-check`. Per quella prova un alias temporaneo ha usato la copia locale di `doppio-6-codex`, versioni del lockfile 5.0.1 e `pure-rand` 8.4.2.
- `tsc -p` sui dieci file TS/TSX, dipendenze e dichiarazioni con lib ES2022, DOM, DOM.Iterable. ESLint sugli stessi dieci file e `git diff --check`. Tutti puliti. Configurazioni temporanee rimosse.

### Checklist
1. Sì, rossi indicati sopra.
2. Sì, nomi IT ed EN del catalogo.
3. Sì, confronto esatto sulle 433 armi con gittata.
4. Sì, slug e ID Foundry, apostrofi nei titoli.
5. Sì, livelli 9, 12, 15, 18 e 20, sospensione e ritorno.
6. Non applicabile, nessuna nuova riga.
7. Sì, nessun dato calcolato aggiunto all’inventario.
8. Logica condivisa, DOM desktop verificato.
9. Sì, gradi ricostruiti da zero e confronto fra due ricalcoli.
10. Sì, limiti indicati sotto.
11. Sì, regole e fonti sopra.
12. Sì, coppia di talenti prima valida e poi circolare.
13. Non applicabile, nessuna nuova regola per arma.
14. Sì, test vicini e audit mirati.
15. Sì, lettori indicati sopra.
16. Sì, chiavi conservate, niente doppioni in riapertura.

### Non verificato
Nessun browser o PR. Suite completa, build e `tsc -b` riservati alla CI. Omesse `test:guardie` integrale e `check:delegato` (include `tsc -b`), eseguiti i controlli mirati sopra. Il campione completo dei talenti usa selezione, salvataggio e riapertura tramite le funzioni della scheda. I clic DOM coprono casi rappresentativi. Il parser segue i valori statici, per le chiavi generate a runtime restano necessari cataloghi o prove dei rispettivi setter.

### Decisioni richieste
Nessuna.
