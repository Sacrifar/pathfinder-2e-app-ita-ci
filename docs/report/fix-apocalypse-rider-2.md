# Seguiti dell'Apocalypse Rider

## Esito

Fatti i cinque punti. Branch `claude/fix-apocalypse-rider-2`, da `origin/lavoro/migliorie-6` (2e6f0c988), PR in bozza verso `lavoro/migliorie-6`.
Dopo la revisione (approvata senza rilievi), su richiesta del coordinatore: la guarigione rapida di Rubare la Morte anche per il cavaliere, e due righe della mappa col nome «cavalcatura apocalittica» (commit separati).
Unita la base `lavoro/migliorie-6` (fda6752fa, con la #717 e la #718) senza conflitti: `check:delegato` verde, `test:guardie` verde. Il tiro dei danni dei compagni (#716) non è toccato.

## File e comportamento

1. **Rovina Immortale.** La cavalcatura apocalittica mostra «Tratti: Daemon, Immondo, Empio» sulla carta Compagni e nelle finestre di classe (`companionStage.ts`, `companionStats.ts`, `petStats.ts`, `PetsPanel.tsx`, `ClassCompanionPanel.tsx`). Solo la cavalcatura, solo dal 20°.
2. **Rubare la Morte.** Comando (`utils/stealDeath.ts`, `pets/StealDeathControl.tsx`) sulla cavalcatura e, per il cavaliere, in cima al pannello Difesa (`DefensePanel.tsx`, desktop e telefono): «Usa» avvia la guarigione rapida 5; poi «Inizio del turno: +N PF a te» / «alla cavalcatura», «Usata di nuovo (+1)», «Il minuto è finito». Un solo conteggio sul personaggio (`character.stealDeathUses`): attivare, rinnovare o chiudere da una parte vale per tutte e due; ognuno si cura col suo bottone. Il cavaliere si cura con `applyHpChange`: a 0 PF perde Morente e Privo di Sensi e ottiene Ferito. Il riposo azzera.
3. **Finestre di classe.** Componente comune `pets/CompanionMountControls.tsx`, usato dalla carta (`CompanionView.tsx`) e da `ClassCompanionPanel.tsx`: menu «Energie daimoniche», interruttori di Terrore Notturno, «Consuma l'anima» e Rubare la Morte. Il pannello è la linguetta del compagno di Ranger, Druido, Campione e Comandante.
4. **Velocità.** In italiano `pets.speed.fly/swim/climb/burrow` sono «volo», «nuoto», «scalata», «scavo», come nel famiglio; nell'editor del compagno su misura «Terreno», «Scalata», «Scavo».
5. **Nome della cavalcatura.** In `feats.it.json` «cavalcatura apocalittica» ovunque (8 occorrenze in 3 talenti); regola `cavalcatura-apocalittica` in `glossario-vietati.json`, riga in `GLOSSARIO-IT.md`.

Di contorno: fixture `AR5-ranger-rovina-immortale-L20` e `AR6-druido-rovina-immortale-L20` (e le loro righe in `strikeDamage.json`, solo aggiunte), `testoItComponenti.ts`, `docs/MAPPA-APP.md` §2.14, `docs/audit/overrides/archetype-apocalypse-rider.json` (Steal Death e Immortal Ruin a «P»; il `.md` non è rigenerato).

### Regole (War of Immortals, archetipo Apocalypse Rider; il txt non riporta il numero di pagina)

- Steal Death, riga ~4753 del txt, uguale alla description JSON: «For the next minute, you and your apocalypse mount gain fast healing 5 as long as you are within 10 feet of each other.» Il seguito: usandola di nuovo entro quel minuto la guarigione sale di 1 e la durata non si allunga.
- Immortal Ruin, riga ~4815: «You gain the daemon, fiend, and unholy traits, and so does your apocalypse mount».
- La guarigione rapida si applica all'inizio del turno (glossario di Book of the Dead).
- L'effetto Foundry `feat-effects/effect-steal-death.json` dice lo stesso: contatore che parte da 5, guarigione rapida finché cavaliere e cavalcatura sono entro 10 piedi, 1 minuto.

### Altri lettori controllati

- L'effetto Foundry non è in `effect-library.json`: da «Aggiungi buff» non si può accendere una seconda guarigione.
- Il valore non entra in `character.fastHealing`: l'elenco delle Difese e la stampa non lo mostrano.
- La carta di classe della cavalcatura non entra mai in `pets[]` quando si cura (provato).
- Riposo: `endSoulSurgesOnRest` (chiamata da `RestModal`) azzera anche `stealDeathUses`.
- Maledizione dell'Oracolo (Vita): la penalità vale per le guarigioni magiche; Steal Death ha solo i tratti morte e mitico, quindi il bottone non la applica.
- Le etichette di Velocità passano da `speedLabel.ts` e dai dizionari; verbi restano in `monsterSpeedsTextIt`, `battleForm.speed.*` e `customPackUi.opt.*`, che non sono compagni.
- Tratti aggiunti: li leggono la carta e il pannello di classe.

## Comandi eseguiti

- Dopo ogni punto: test mirati con `--poolOptions.forks.maxForks=2`, `npx tsc -b` ed `npx eslint` sui file toccati: puliti.
- Audit `testoIt` e `testoItEn` (`vitest.audit.config.ts`): 17 verdi, 4 saltati. Audit `compagni` e `compagniCarte`: verdi.
- Test dell'area (file che toccano compagni, anima, riposo, cavalcatura, fixture, più `src/i18n`): 143 file verdi, 5935 test, 34 saltati.
- Dopo l'ultimo ritocco ai test: `ClassCompanionPanel.apocalypse.test.tsx` 9 verdi, `tsc -b` ed eslint puliti.
- Guarigione del cavaliere (PC occupato da un'altra sessione: solo i file toccati, non di nuovo i 143 dell'area): 11 file (Rubare la Morte, pannello Difesa, finestre di classe, `apocalypseMount`, cicli di import, ordine di inizializzazione, anima, migrazione e azioni di scheda) con 86 test, tutti verdi dopo aver corretto un'attesa di `stealDeath.test.ts` (Ferito entra col suo `_id`); audit `testoIt` e `testoItEn` 17 verdi, 4 saltati; `tsc -b` ed eslint puliti.
- Poi, aggiunto `stealDeathUses` alla fixture «stato massimo» (`maxState.ts`): `stateRoundTrip`, `recalcIdempotent`, `dormantSlots`, `bf2Parcheggio`, `chunkCycles`, i test di `RestModal`, `DefensePanel`, scudo e gli altri che li montano: 25 file, 296 test verdi; `tsc -b` ed eslint puliti.
- Sullo stato unito con fda6752fa: `generate:pf2e-data` e `tsc -b` puliti.
- `check:delegato --base origin/lavoro/migliorie-6`: VERDE (35 file cambiati, `tsc -b` 0 errori, eslint 0 su 24 file, fixture QA e 12 file di test cambiati verdi; «area» saltata perché senza `--allow`). Un avviso: uno `style={{` nuovo in `PetsPanel.tsx`, la riga «Tratti», scritta come le righe vicine della stessa carta; lasciata così.
- test:guardie (con gli audit): tutto verde in 568 s (principale 94 file / 5494 test, 32 saltati; audit 14 / 195, 3 saltati; isolati 3 / 14).

## Checklist

1. Test rosso prima del fix: sì, vedi sotto.
2. Stringhe in due lingue: sì, le sette chiavi `pets.stealDeath.*` sono in `en.ts` e `it.ts`.
3. Niente inglese in italiano: sì; distanze in metri (9 m, 3 m).
4. Slug e `_id`: sì per Steal Death e Immortal Ruin (stessa tabella degli altri talenti della cavalcatura).
5. Livello: sì per Rovina Immortale e Rubare la Morte (sotto la soglia non compaiono).
6. Pannello situazionale: niente di nuovo lì; i comandi stanno sulla cavalcatura e nel pannello Difesa.
7. Dati calcolati non salvati: si salva solo il numero di usi nel minuto in corso; guarigione e tratti sono derivati.
8. Desktop e mobile: stessi componenti (`DefensePanel` è montato da `SheetTabContent` e dai pannelli mobili, una volta per layout); bottoni nuovi alti almeno 44 px sotto i 768 px; da ricontrollare alle due larghezze.
9. Doppia applicazione: sì; un solo conteggio, ogni bottone di inizio turno cura solo il suo; l'effetto Foundry non è accendibile da altre parti.
10. Report = codice: sì.
11. Regola dal manuale: sì (sopra); secondo uso, cura limitata al massimo, cavaliere a 0 PF, fine e riposo hanno un test.
12. Advisor: sì (sotto).
13. Estensione ad altri oggetti: «Consuma l'anima» (Soul Vessel Mount) portato anche nelle finestre, stesso buco; coperto da `ClassCompanionPanel.apocalypse.test.tsx`. Effetto e testo invariati.
14. Test dell'area: sì, vedi «Comandi eseguiti». Cambiate per ordine del brief le attese «volare» → «volo» in `PetsPanel.nightTerror.test.tsx`.
15. Strade dello stesso dato: sì, vedi «Altri lettori controllati».
16. Collisioni: sì; chiavi nuove uniche, classe CSS nuova `.pet-steal-death`.

## Test visti rossi prima del fix

- `src/i18n/glossarioVietati.test.ts` › «nessun termine vietato fuori dalla whitelist».
- `src/components/desktop/PetsPanel.nightTerror.test.tsx` › «AR3: sul cavallo solo il buio…» e «le Velocità del compagno si chiamano come quelle del famiglio».
- `src/components/desktop/ClassCompanionPanel.apocalypse.test.tsx`: i sei test iniziali (menu in AR5 e AR6, buio in AR5 e AR6, due interruttori in AR4, bottone dell'anima), poi «Rovina Immortale…» e «Rubare la Morte…».
- `src/utils/apocalypseMount.test.ts`: i tre test di Rovina Immortale.
- `src/utils/stealDeath.test.ts`: rosso solo perché il modulo non esisteva.
- Guarigione del cavaliere: `src/components/desktop/DefensePanel.stealDeath.dom.test.tsx` › «un solo stato per cavaliere e cavalcatura…» e «in inglese» (il comando non c'era); i sette test riscritti di `stealDeath.test.ts` (funzioni nuove). «sotto il 16° non c'è» non è mai stato rosso: senza comando passava già.
- Mai stati rossi, aggiunti a lavoro finito per fissare i testi delle ricette: il test in inglese e le asserzioni su «entro 9 m» e sulle Velocità con l'anima consumata.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `pet-attack-rolls.css` perché il componente lo importa ed è così caricata ovunque compaia. Nessun `!important`, nessuno stile inline.
- Elementi toccati: `.pet-steal-death` (carta Compagni, linguetta del compagno nelle finestre di classe, cima del pannello Difesa). Per il pannello Difesa nessuna regola nuova; cercati selettori generici `.defense-panel` / `.defense-section` su `button` e `span`: nessuno.

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.pet-steal-death button` | non esisteva | non misurato: nessun browser (regola: alto almeno 28 px) | non esisteva | non misurato: nessun browser (regola: alto almeno 44 px) |
| `.pet-steal-death` | non esisteva | non misurato: nessun browser | non esisteva | non misurato: nessun browser |

## Da ricontrollare nel browser

Tutte a 1440 e a 375, in italiano, fixture riaperta da capo. La finestra di classe si apre a 1440 con un clic sul nome della classe in alto («Meccaniche di classe»), a 375 dalla linguetta «Creazione» col bottone «Privilegi e scelte di classe»; poi linguetta «Compagno» (Campione: «Destriero»).

1. `AR5`, finestra del Ranger, linguetta Compagno: «Tratti» = «Daemon, Immondo, Empio»; PF 208 / 208; Zoccolo danni 2d6+7; menu «Energie daimoniche»; un interruttore del buio spento; Velocità «12 m, volo 12 m»; Rubare la Morte con un solo bottone «Usa Rubare la Morte (guarigione rapida 5)» e il testo «…entro 9 m…».
2. Stessa finestra: nel menu scegli «Zoccolo (d6 → d8)». Atteso: danni 2d8+7. Chiudi, linguetta Compagni della scheda: la carta del cavallo mostra 2d8+7 ed è una sola.
3. Stessa finestra: accendi l'interruttore del buio. Atteso: «volo 15 m», anche sulla carta e dopo la ricarica.
4. `AR5`, finestra: premi «-1 PF» 20 volte (188 / 208), poi «Usa Rubare la Morte». Atteso: «…guarigione rapida 5 per te e la cavalcatura per 1 minuto, finché siete entro 3 m l'uno dall'altra.» e tre bottoni. «Inizio del turno: +5 PF alla cavalcatura» → 193. «Usata di nuovo (+1)», poi «Inizio del turno: +6 PF…» → 199. «Il minuto è finito»: torna il solo bottone «Usa».
5. `AR5`, finestra: usa Rubare la Morte, ricarica (lo stato resta, anche sulla carta), poi fai il riposo dalla scheda. Atteso: torna il solo bottone «Usa».
6. `AR5`, carta Compagni: stessa riga «Tratti: Daemon, Immondo, Empio» e stesso comando di Rubare la Morte, coerente con la finestra.
7. `AR6`, finestra del Druido, linguetta Compagno: come le ricette 1, 2 e 3.
8. `AR6`, piano di livello, 18°, slot «Archetipo gratuito» (vuoto nella fixture; lo slot di classe del 18° ha Terrore Notturno): scegli «Cavalcatura del Vaso dell'Anima»; finestra del Druido, linguetta Compagno. Atteso: bottone «Consuma l’anima (+40 PF)», Velocità «12 m, volo 12 m»; premuto, «18 m, volo 18 m».
9. `AR4`, finestra del Campione, linguetta «Destriero»: due interruttori, il secondo «Manovrare in Volo: bonus di circostanza +2 ad Acrobazia»; accesi, restano accesi anche sulla carta.
10. `AR5` in inglese, finestra e carta: «Traits» = «Daemon, Fiend, Unholy»; «Steal Death (reaction): when a creature within 30 ft…», «Use Steal Death (fast healing 5)»; attivo: «Steal Death: fast healing 5 for you and your mount for 1 minute, while you are within 10 ft of each other.», «Start of turn: +5 HP to the mount», «Used again (+1)», «The minute is over».
11. Compagno su misura (editor): in italiano le Velocità si chiamano «Terreno», «Scalata», «Scavo».
12. Aggiornamento delle ricette 16, 17 e 19 di `fix-apocalypse-rider.md`: dove dicono «volare N m» ora si legge «volo N m».
13. A 375, ricette 1 e 4: testo e bottoni vanno a capo dentro la finestra e la carta, bottoni alti almeno 44 px, niente scorrimento di lato.

Cavaliere (linguetta «Difesa», a 1440 e a 375). Il riquadro è in cima al pannello «Difesa»: a 1440 è la prima cosa della linguetta; a 375 il pannello sta più in basso, dopo PF, tiri salvezza, buff, il bottone «Riposo e recupero degli slot», le condizioni e gli effetti situazionali (si scorre). A 375 i PF si gestiscono dalla barra PF della stessa linguetta.

14. `AR5`: in cima al pannello Difesa c'è un solo riquadro di Rubare la Morte, con il testo «…entro 9 m…» e il bottone «Usa Rubare la Morte (guarigione rapida 5)». PF 288 / 288.
15. `AR5`: dai PF in alto («Gestisci punti ferita») togli 20 (268), poi nel pannello Difesa premi «Usa». Atteso: tre bottoni, il primo «Inizio del turno: +5 PF a te». Premilo → 273. «Usata di nuovo (+1)», poi «Inizio del turno: +6 PF a te» → 279. I PF della cavalcatura non cambiano.
16. Stessa scheda, linguetta Compagni: la carta del cavallo è già attiva con «Inizio del turno: +6 PF alla cavalcatura». Premi lì «Il minuto è finito»: anche nel pannello Difesa torna il solo «Usa».
17. `AR5`: usa Rubare la Morte dalla carta della cavalcatura: il pannello Difesa è attivo. Ricarica (resta attivo), poi fai il riposo dalla scheda: torna il solo «Usa» in tutti e due i posti.
18. `AR5`, a 0 PF: togli tutti i PF e aggiungi la condizione «Morente» 1; nel pannello Difesa «Usa», poi «+5 PF a te». Atteso: PF 5 / 288, niente più Morente né Privo di Sensi, «Ferito 1».
19. `AR5` in inglese, linguetta Defense: «Use Steal Death (fast healing 5)»; attivo: «Steal Death: fast healing 5 for you and your mount for 1 minute, while you are within 10 ft of each other.», «Start of turn: +5 HP to you», «Used again (+1)», «The minute is over».
20. `AR1` (Guerriero senza Rubare la Morte), linguetta Difesa: nessun riquadro.

## Non verificato

- Nessuna prova nel browser (come da brief): numeri e testi delle ricette vengono da test, fixture e dizionari.
- Ricetta 8: bottone e Velocità sono provati nel test sulla finestra del Ranger (AR5) con il talento aggiunto a mano; la scelta dal piano su AR6 non l'ho provata.
- Aspetto dei comandi nelle finestre di classe e nel pannello Difesa: mai visto a schermo.
- La guarigione rapida non si somma con altre (vale la più alta): la scheda non confronta quella di Rubare la Morte con le voci dell'elenco Difese.
- Ricetta 18: la cura a 0 PF è provata sui dati (Morente 1 e Privo di Sensi già salvati), non aggiungendo la condizione dalla scheda.
- Il ciclo vero tra i chunk lo vede solo `vite build`, non lanciata.
- La suite completa, `test:isolated` per intero, gli altri audit degli effetti e la build non li ho lanciati (li fa il coordinatore prima del merge).

## Decisioni

1. Tutte e quattro le Velocità dei compagni diventano nomi (volo, nuoto, scalata, scavo), come nel famiglio, anche nell'editor su misura.
2. Nelle finestre di classe ho portato anche «Consuma l'anima» (stesso buco); i comandi valgono pure per Campione e Comandante, che usano lo stesso pannello.
3. Rovina Immortale mostra solo i tratti aggiunti, in una riga «Tratti», solo sulla cavalcatura apocalittica, senza voce di promemoria.
4. Rubare la Morte: 5, più 1 per ogni riuso, senza tetto; usarla non cura, cura il bottone di inizio turno (fino al massimo); la distanza di 3 m è scritta nel testo, senza un interruttore a parte; finisce con «Il minuto è finito» o col riposo.
5. Il comando sta sulla cavalcatura e in cima al pannello Difesa, non nel pannello situazionale né tra i buff. Il conteggio è uno, sul personaggio, perché la reazione è una: così i comandi del cavaliere funzionano anche senza la scheda del compagno e non c'è da scegliere se le cavalcature sono due. L'advisor consigliava di tenerlo sulla cavalcatura e mettere sul cavaliere solo la cura; non l'ho seguito perché il brief chiede anche la fine del minuto sulla scheda.
6. Nell'elenco dell'audit ho aggiornato solo i due talenti di questo lotto.

## Visto di passaggio (non fatto)

- `ClassCompanionPanel` chiama `toggleCompanionSpecialization` senza lo `scope` del compagno, `PetsPanel` lo passa: con «Ecco, un Cavallo Pallido» un compagno di classe che non è la cavalcatura potrebbe accettare una scelta poi ignorata.
- Gli altri benefici di Rovina Immortale per la cavalcatura (non può essere uccisa entro 9 m, si stabilizza) non hanno promemoria sulla carta.
- Velocità dei mostri, forme da battaglia e opzioni dei pacchetti in italiano usano ancora i verbi.
- `docs/audit/archetype-apocalypse-rider.md` e le voci di Dedizione, Ecco un Cavallo Pallido, Terrore Notturno e Soul Vessel nell'elenco sono ferme a prima della #715.
- Testo italiano di «To War!» (`feats.it.json`, `1fH3M3XaUWWOJZFM`): «fino a una taglia più piccolo» è sgrammaticato.
- I tratti di cavalcature auspicali e unicorni non si vedono sulla carta.
- La nota della linguetta «Destriero» (`champion.companion.note`) dice «sacro o profano», ma il glossario vuole «empio» per unholy; con Rovina Immortale la stessa linguetta mostra «Empio».

## Advisor

Cinque consultazioni.

1. Prima del codice: ordine 5, 4, 3, 1, 2; componente comune per carta e finestre; stato di Rubare la Morte sul compagno; la guarigione del cavaliere fuori ambito; fixture nuove.
2. A lavoro finito: disegno a posto; fissati con un test i testi delle ricette (inglese, «entro 9 m», anima consumata), corretto lo slot della ricetta 8, aggiunta la nota sul «profano». Nessuna guardia confronta il `.md` dell'audit con gli override.
3. e 4. Prima della guarigione del cavaliere: curare con `applyHpChange`, non passare dalla libreria degli effetti, provare il caso a 0 PF. Sul posto del conteggio ho deciso diversamente (Decisione 5).
5. A lavoro finito: il conteggio unico va bene; aggiunti il campo alla fixture «stato massimo», i test di riposo e Difese e le precisazioni sulle ricette.
