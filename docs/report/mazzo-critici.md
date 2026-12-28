# Mazzo dei critici (Critical Hit Deck / Critical Fumble Deck)

## Esito
Fatto: Fase 1 (dati e traduzione) e Fase 2 (opzione del tavolo e tasto sui tiri), per tutti e due i mazzi (colpi critici e fallimenti critici, «anche i fumble»). Branch `claude/mazzo-critici` da `origin/lavoro/migliorie-6` (1804bec98). Titoli e termini approvati dall'utente il 2026-12-01.

## Decisioni prese («scheda al tavolo»)
1. **Opzione «Mazzo dei critici»** nel pannello delle regole varianti, sotto «Opzioni del tavolo» (non è una regola del Gamemastery Guide: non entra nel conteggio del pannello né in quello del menu). Spenta per default. La chiave `variantRules.criticalDeck` è **facoltativa** e non sta in `DEFAULT_VARIANT_RULES`: schede e fixture esistenti non cambiano.
2. **Quando compare il tasto in evidenza**: stessa regola dei banner della finestra. Con la CA digitata decide il grado (successo critico / fallimento critico); senza CA decide il dado (20 o 1 naturale; 19 con le soglie allargate). Con i dadi 3D in volo resta nascosto.
   - **Decisione utente 2026-12-02 (sostituisce la regola sopra):** il tasto compare solo sul dado naturale tenuto: 20 (o 19 se il Colpo rende critico il 19, per esempio la runa Affilata) per il colpo critico, 1 per il fallimento critico; con la CA digitata il grado deve anche essere critico. Il critico per +10 resta critico (×2) ma non propone la carta. Dettagli: [mazzo-naturali.md](mazzo-naturali.md).
3. **Pesca a mano sempre disponibile** (una riga sotto i tasti d'azione): i tiri per colpire con incantesimo non hanno il campo CA, il GM spesso non dice la CA (un totale ≥ CA+10 è un critico che l'app non può sapere) e c'è chi tira dadi veri.
4. **Posizione**: tasto in evidenza e carta accanto al risultato; a riposo sopra i tasti dell'arma non c'è niente (Danno / Critico / ×3 non vengono spinti giù). Il tasto «×3» resta.
5. **La carta si legge, non si applica**: danni (normali, doppi, tripli) e condizioni restano ai tasti di sempre. Ciò che sulla carta si tira (`@Damage`, `[[/r]]`) ha un pulsante, su tutte le righe visibili; il moltiplicatore di distanza («1d4 × 1,5 m») resta da applicare a mano.
6. **La carta resta** mentre si tirano i danni; un nuovo tiro per colpire la mette via; «Ultima carta» la riapre anche dopo aver chiuso la finestra (gli effetti «finché non viene curato» non si perdono).
7. **Mazzo**: uno per personaggio, senza ripetizioni; finito, si rimescola alla pesca successiva (lo dice la carta). Nel pannello: carte rimaste e «Rimescola i mazzi».
8. **Riga della carta**:
   - Colpo con arma: tipo di danno al momento della pesca (anche quello imposto da una spunta); bomba → «bomba o incantesimo»; arma con danni non fisici → nessuna riga evidenziata, le quattro tutte aperte.
   - Fallimento: attacco senz'armi → «senz'armi» (anche a distanza); altrimenti a distanza (anche l'arma lanciata, secondo l'incremento scelto) o mischia.
   - Incantesimo con tiro per colpire → «bomba o incantesimo» / «incantesimo».
   - Impulsi con tiro per colpire: danni fisici → la riga del tipo, altrimenti «bomba o incantesimo»; fallimento «mischia» o «a distanza» (un impulso non è un incantesimo: la colonna «incantesimo» parla di slot).
   - Colpi della forma da combattimento: tipo di danno / «senz'armi» (Player Core, forme da combattimento: la forma dà «unarmed melee attacks specific to the battle form you choose, which are the only attacks you can use»; `PF 2e - Player Core.txt`, circa r. 24167-24169).
   - «Furia degli Spiriti» del barbaro (raffica con tiro per colpire): «bomba o incantesimo» / «a distanza».
9. Le regole d'uso del mazzo (prodotto Paizo a parte) non sono nei dati né nei manuali letti: l'app non interpreta le righe, le mostra.

## Estensione ad altri tiri (punto 13 della checklist)
| Tiro | Perché | Test |
|---|---|---|
| Colpi della forma da combattimento (`BattleFormTab`) | sono Colpi del personaggio, tirati senza `openDiceBoxWith*` | `BattleFormTab.mazzoCritici.dom.test.tsx` |
| Raffica del barbaro con tiro per colpire (`BarbarianBlastCards`, «blastRollAttack») | tiro per colpire del personaggio, stesso motivo | idem |

Controllati e senza tiro per colpire: `ItemActivationsSection` (prove di abilità / Percezione), bacchette (danni e prova secca), `PsychicBlastsPanel` (danni), scheda mobile (TS, abilità, Percezione), `StatsHeader` (TS, Percezione), `PetsPanel` (non tira: compagni, famiglio ed eidolon non hanno un tiro per colpire nell'app).

## Proposta per il GM (non fatta)
I tiri dei mostri non offrono la carta (`GMMonsterStatBlock` non passa `deckAttack` e la pagina GM non ha un mazzo). Se serve: (a) passare `deckAttack` dagli attacchi delle schede mostro (tipo di danno noto), (b) un mazzo del GM salvato in locale con la sua opzione. Un **mazzo unico del gruppo** e la **carta pescata nel registro della sessione** richiedono dati condivisi in Firestore (regole comprese): lavoro a parte, da decidere.

## File e comportamento
- Dati: `scripts/generate-pf2e-data.mjs` (categoria `criticaldeck`, 106 file), `gameDataStore.ts`, `pf2e-data.generated.d.ts`, `src/data/i18n/criticaldeck.it.json` (pezzo a parte, caricato solo con una carta in italiano).
- Logica: `src/utils/criticalDeck.ts` (modulo foglia: carte, testo, tiri, riga, pesca), `criticalDeckHost.ts` e `hooks/useCriticalDeckSheet.ts` (la scheda presta il mazzo alla finestra), `types/character.ts` (`variantRules.criticalDeck?`, `criticalDeck?`, migrazione), `types/dice.ts` (`bomb`, `unarmed`, `deckAttack`).
- Interfaccia: `CriticalDeckGate.tsx` + `CriticalDeckSection.tsx` (pezzo pigro), `GlobalDiceDisplay.tsx` (slot e sezione), `VariantRulesPanel.tsx`, `MainMenu.tsx` (conteggio), `CharacterSheetPage.tsx`, `WeaponsPanel.tsx`, `BattleFormTab.tsx`, `BarbarianBlastCards.tsx`, `useDiceRoller.tsx`, `styles/critical-deck.css`, `i18n/en.ts` e `it.ts` (chiavi `criticalDeck.*`).
- Documenti: `docs/MAPPA-APP.md` (area 2.7), `docs/CSS-MAPPA.md` (riga del file nuovo).

## Altri lettori controllati
- `variantRules`: lettori di tutto l'oggetto solo `VariantRulesPanel` (conteggio) e `MainMenu` (conteggio), allineati; ricalcolo, livelli e stampa leggono chiavi precise. Ricalcolo, `migrateCharacter` e import del JSON conservano opzione e mazzo (`criticalDeck.test.ts`).
- Tiri: `deckAttack`, `bomb`, `unarmed` non arrivano alla sessione (`SessionRoll` prende solo i campi elencati in `gmSessionLogic.ts`).
- `weaponData`: costruito solo in `WeaponsPanel`.

## Comandi eseguiti (con risultato)
- `npm run generate:pf2e-data`: 106 file `criticaldeck` nel blob.
- `npx tsc -b`: 0 errori.
- test:guardie: esito — corsa completa (349 s): principale 63 file / 3712 test verdi; audit 1 rosso (`tipiDanno`: `HIT_COLUMNS|bombspell`) e isolati 1 rosso (`gameDataModuleScan`: import pigro senza motivo), entrambi del branch. Corretti con le due motivazioni qui sotto e rilanciati da soli: verdi (`tipiDanno.audit.test.ts`, `gameDataModuleScan.test.ts`), insieme a `criticalDeck.test.ts` e `glossarioVietati.test.ts` dopo l'ultima modifica ai testi. La corsa completa non è stata ripetuta.
- Test mirati: finestra dei dadi, pannelli, forme da combattimento, migrazione ed export (37 file, poi 34 e 33 dopo le correzioni): verdi.
- `npm run audit:effects` (461 s): 62 file / 693 test verdi, 2 rossi del branch (`inventarioCopertura`: categoria `criticaldeck` senza getter; `testoIt`: i due componenti nuovi né montati né elencati). Corretti e rilanciati da soli: `inventarioCopertura.audit.test.ts` e `testoIt.audit.test.ts` verdi (12 test, 3 saltati nel modo campione). Il giro completo non è stato ripetuto.
- `npm run qa:lingua-layout -- --solo regole-varianti` (sola lettura): VERDE a 1440 e 375, 0 voci. La finestra dei dadi non è fra le schermate del giro.
- `npm run lint`: 0 errori, 62 avvisi (tetto 62; nessuno nuovo).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow …` (senza `--audit`), ultimo giro sull'ultimo codice: **VERDE** (35 file cambiati; area, residui, stili, misure CSS, sezioni di consegna, i18n, dati, `tsc -b` 0 errori, eslint 0 problemi su 27 file, fixture QA, test dei file cambiati 40 + 2 file). Il giro precedente era rosso solo per la riga «test:guardie» mancante nel report.
- Dopo le ultime correzioni: `stateRoundTrip`, `recalcIdempotent`, `barbarianRageBlasts`, forme da combattimento e i test del mazzo (14 file) verdi. `test:guardie`, `audit:effects` e il QA della schermata sono di prima di quelle correzioni (`ChunkSuspense`, italiano caricato in anticipo, una chiave i18n in due lingue, un test).

## Modifiche ai controlli (da guardare in revisione)
- `src/audit/tipiDanno.known.ts` (sotto `src/audit`): una eccezione, `criticalDeck.ts#HIT_COLUMNS | bombspell` (colonna della carta, non un tipo di danno).
- `src/gameDataModuleScan.test.ts`: una voce `SAFE` per l'import pigro `CriticalDeckGate → CriticalDeckSection` (si carica solo con una scheda aperta, dentro `GameDataRoutes`).
- `src/audit/testoItComponenti.ts` (sotto `src/audit`): `CriticalDeckSection` è **montata** (rilievo basso della revisione: la prima consegna la teneva in `NON_MONTATI` con un motivo sbagliato, perché l'audit fissa già `Math.random`). Due scenari (`colpo critico`, `fallimento critico`): tiro con d20 naturale e `degreeRoll` contro la CA, arma tagliente, spazio per il risultato creato in `prepara`; il mazzo è prestato da un involucro del solo scenario (`avvolgi`) e tolto allo smontaggio (non in `dopo`, che nell'audit gira prima della lettura). In `NON_MONTATI` resta solo l'involucro pigro `CriticalDeckGate`. Con una sonda temporanea (poi cancellata) si è visto che la scansione legge il tasto «Pesca la carta del colpo critico» e quello del fallimento, la riga della pesca a mano, il testo delle carte con le altre righe aperte e i pulsanti «Tira…»: nessun difetto, e il mazzo non resta prestato dopo gli scenari. `testoIt` completo e `testoItEn` completo (`AUDIT_FULL=1`) sullo stato finale: verdi (12 superati e 1 saltato in 861 s; 8 su 8 in 676 s); `tsc -b` 0 errori; lint 0 errori, 62 avvisi.
- `scripts/audit/inventario-copertura.mjs`: `criticaldeck: ['getDeckCard']` in `CATEGORY_GETTERS`.
- Nessuna fotografia o fixture riscritta; nessuna chiave di elenco noto abbassata; `lingua-layout-noti.json` e `flussi-noti.json` non toccati.

## Da ricontrollare nel browser
- Menu → «Configura regole varianti» (1440): in fondo «Opzioni del tavolo» → «Mazzo dei critici», accesa mostra «Carte rimaste… 53/53» e «Rimescola i mazzi» (spento a mazzi pieni). Voce lingua-layout: schermata `regole-varianti`.
- Colpo con un'arma tagliente / perforante / contundente, bomba, pugno, arma lanciata (incremento 1-6), incantesimo con tiro per colpire, Esplosione del cineta (1440 e 375): con CA digitata che dà successo critico compare «Pesca la carta del colpo critico», con fallimento critico quella del fallimento; la riga è quella dell'attacco.
- Tab «Forma» (desktop): attacco di una forma → la finestra offre il mazzo; una prova di abilità tirata dopo non lo mostra.
- Barbaro con la «Furia degli Spiriti»: tiro per colpire → mazzo.
- Con l'opzione spenta la finestra dei dadi è come prima.
- Carta lunga con tiri (es. «Calcio al Volo», «Ondata Selvaggia») a 375: pulsanti e testo dentro il pannello.

## Non verificato
- Nel browser: solo il Pugno (colpo critico con CA digitata, pesca a mano, quattro righe) e l'opzione nel pannello, a 1440 e 375. Bomba, incantesimo, impulso, forma, barbaro e fallimento critico: solo nei test. Il tasto su un 20 naturale non è stato forzato nel browser (i dadi 3D sostituiscono il valore): coperto nei test.
- Sincronizzazione cloud del mazzo (si salva come il resto della scheda; non provata con l'accesso). Due schede dello stesso personaggio aperte insieme: vale l'adozione della copia più recente, non provata col mazzo.
- Refusi dell'originale inglese lasciati come sono in inglese («until healer», «deals and additional», «You take and 1d6 bleed»…).

## Seguiti (non fatti, preesistenti)
- L'intestazione del pannello delle regole varianti dice «Attive: n/6» in italiano e «n/7» in inglese.

## Advisor
3 consultazioni. (1) Prima di scrivere: interruttore e stato tramite un ponte dalla scheda, tasto agganciato all'ultimo tiro per colpire, pesca a mano, chiave facoltativa. (2) A lavoro committato: lint e guardie, conteggio del menu, test sul percorso dello schermo e sul salvataggio, caricamento pigro, pulsanti d'azione non spinti giù, regola unica per i senz'armi, mappe. (3) Alla chiusura: `ChunkSuspense` per il pezzo pigro; controllo della cache offline (l'italiano delle carte, `criticaldeck.it-*.js`, è fuori dalla precache come le altre tabelle `*.it-*` ed entra nella cache al primo uso: ora si carica appena l'opzione è accesa, e se manca la carta esce in inglese con un avviso); test di stato; tolto il `vi.mock` delle raffiche del barbaro.

## Offline
La sezione (`CriticalDeckSection`, JS e CSS) è nella precache della PWA; le carte inglesi sono nel blob dei dati (cache dei dati di gioco). Le carte italiane: cache `pf2e-it-translations` al primo caricamento, che avviene aprendo una scheda con l'opzione accesa. Non provati: la build di produzione offline e il ripiego in inglese (nessun test: servirebbe far fallire l'import).

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione già scritta, errore ripetuto: dado 3D nei test della finestra dei dadi (`docs/lezioni/test-tipi-lint.md`, «Esito (RollOutcome)…»: attendere prima di tirare). Candidato hook: nessun comando da bloccare; un helper di test condiviso `apriFinestraDadi()` lo eviterebbe.
- Candidato strumento: un tiro per colpire nuovo che non passa da `openDiceBoxWith*` non offre la carta → scansione dei `rollDice('1d20…')` di attacco senza `deckAttack` né `degreeRoll` contro `ac`.

## Checklist (DELEGA.md, «Prima di aprire la PR»)
| # | Voce | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | in parte: vedi «Test visti rossi»; dichiarati lì i test mai stati rossi |
| 2 | Stringhe in entrambe le lingue | sì: chiavi `criticalDeck.*` in `en.ts` e `it.ts`; 424 righe in italiano |
| 3 | Niente inglese nell'interfaccia italiana | sì: test sulle 424 righe (percorso dello schermo) e sulla finestra in italiano; metri. Restano i nomi propri dei libri («Pathfinder Bestiary») |
| 4 | Slug e `_id` | n.a. (nessun rilevatore di talenti o oggetti) |
| 5 | Livello | n.a. (nessun effetto di livello) |
| 6 | Righe nel pannello situazionale | n.a. (pannello non toccato) |
| 7 | Dati calcolati non salvati | sì: si salvano solo i numeri delle carte uscite e l'ultima carta; `bomb` / `unarmed` / `deckAttack` stanno nei dati del tiro |
| 8 | Desktop e mobile | sì: finestra dei dadi e opzione nel pannello provate a 1440 e 375 (dal telefono si apre dal Menu della scheda) |
| 9 | Doppia applicazione | n.a. (la carta non applica nulla) |
| 10 | Il report dice ciò che fa il codice | sì |
| 11 | Regola dal manuale | forme da combattimento (sopra); le regole del mazzo non sono nei manuali letti |
| 12 | Advisor | sì, vedi «Advisor» |
| 13 | Estensione ad altri tiri | sì, tabella sopra |
| 14 | Test di tutta l'area | sì: file di test di finestra dei dadi, pannelli, forme, migrazione, export |
| 15 | Tutte le strade dello stesso dato | sì: testo EN e IT, tiri della carta, salvataggio / ricalcolo / import, sessione (campi locali) |
| 16 | Collisioni e doppioni | sì: la carta è legata al tiro per colpire (un tiro nuovo la toglie); una scheda sola presta il mazzo; un tiro di forma non resta valido dopo una prova successiva |

## Test visti rossi prima del fix
- `GlobalDiceDisplay.mazzoCritici.dom.test.tsx`, `VariantRulesPanel.mazzoCritici.dom.test.tsx` › tutti (i moduli non esistevano).
- `WeaponsPanel.mazzoCritici.test.ts` › le tre prove (`deckWeaponKind is not a function`).
- `BattleFormTab.mazzoCritici.dom.test.tsx` › le due prove; `GlobalDiceDisplay.mazzoCritici` › «un tiro per colpire fatto dalla scheda…» e «con le altre righe aperte, anche il loro danno si tira».
- `criticalDeck.test.ts`: il file è stato scritto prima del modulo, ma il primo giro utile è avvenuto col modulo già scritto. Rossi veri visti: «i numeri scritti nel testo…» (CD 10 e CD 20 di «Nailed in Place» mancanti in italiano). «Ricalcolo, migrazione e import…» è una guardia, mai stata rossa.
- Mai viste rosse: «a riposo niente spinge giù i tasti dell'arma» (scritta insieme allo spostamento) e la seconda versione di «Colpo di forma… anche quello a distanza».

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole in un file nuovo, `src/styles/critical-deck.css`, importato dai due componenti che usano le classi (`CriticalDeckSection`, `VariantRulesPanel`); nessuna regola esistente toccata, niente `!important`.
- Elementi toccati (tutti nuovi, «prima» non esiste); misure con `getBoundingClientRect()` nel browser integrato (fixture `A-guerriero-hardlight-buckler-L6`, italiano):

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.critical-deck-suggest` | — | 749×44 | — | non misurato |
| `.critical-deck-card` (una riga) | — | 749×136 | — | 324×171 |
| `.critical-deck-section` (pesca a mano) | — | 789×45 | — | 348×61 |
| `.critical-deck-manual-hit`, `.critical-deck-all-rows` | — | altezza ≥ 28 | — | 55×44, 135×44 |
| `.critical-deck-option-toggle` / `-status` / `-shuffle` | — | 642×95 / 642×28 / 123×28 | — | 278×173 / 278×88 / 157×44 |
| `.weapon-actions-grid` (Pugno) | non misurato | 749×28 | non misurato | 308×148 |

A 375 px: nessun elemento del mazzo oltre il bordo, pannello senza scorrimento orizzontale. Nessun errore in console.

## Termini (APPROVATI dall'utente il 2026-12-01)
| Inglese | Italiano | Dove / nota |
|---|---|---|
| Critical Hit Deck / Critical Fumble Deck | Mazzo dei colpi critici / Mazzo dei fallimenti critici | in `docs/GLOSSARIO-IT.md`; nome dell'opzione: «Mazzo dei critici» (dato dal brief) |
| Crit Effect: | Effetto critico: | 87 righe del mazzo dei colpi; in glossario |
| Normal / Double / Triple damage | Danni normali / doppi / tripli | testo delle carte; in glossario |

«Grab» (capacità dei mostri, fumble 29) = «Afferrare», come nel glossario; nella stessa riga Grapple è «l'azione Afferrare» e Grab «la capacità da mostro Afferrare» (la proposta «Ghermire» è ritirata).

Dal resto dell'app: condizioni (`conditionNameTranslations`), incantesimi e azioni (`*.it.json`), «Febbre della Sozzura» (filth fever), «tiro puro» (flat check, resa del parser), distanze in metri.

## Titoli delle carte: «inglese → italiano» (approvati in blocco dall'utente il 2026-12-01; correzioni dopo averli visti nell'app)
Il numero è la carta in cui il titolo compare la prima volta; «anche N» = stesso titolo (e stessa resa) in altre carte. Un titolo si cambia in `src/data/i18n/criticaldeck.it.json` (stesso titolo inglese = stessa resa: lo controlla `criticalDeck.test.ts`).

L'originale ha refusi, tradotti secondo il senso: «Never Cluster» (Nerve Cluster), «Care your Initials» (Carve), «Don't pick it It» (Don't pick at it).

### Mazzo dei colpi critici (204 titoli diversi)

| Carta | Inglese → proposta |
|---|---|
| 1 | Crunch → **Crac** · Forearm Piercing → **Avambraccio Trafitto** · Surprise Opening → **Apertura Inattesa** (anche 2, 3) · Allergic reaction → **Reazione Allergica** |
| 2 | Where Am I? → **Dove Sono?** · Missing Ear → **Orecchio Mancante** · Mind Cloud → **Nebbia Mentale** |
| 3 | Tongue Piercing → **Lingua Trafitta** · Brow to Chin → **Dalla Fronte al Mento** · Olfactory Overload → **Sovraccarico Olfattivo** |
| 4 | Cracked Rib → **Costola Incrinata** · Momentum → **Slancio** (anche 7, 9) · Gory → **Raccapricciante** · Stunned → **Stordito** |
| 5 | Feeble Parry → **Parata Debole** · Shoulder Wound → **Ferita alla Spalla** · Hamstring → **Garretto Reciso** · Cut off from Magic → **Tagliato Fuori dalla Magia** |
| 6 | Cracked Knee → **Ginocchio Incrinato** · Calf Jab → **Stoccata al Polpaccio** · Ugly Wound → **Brutta Ferita** · Now you see me... → **Ora Mi Vedi...** |
| 7 | Bell Ringer → **Suono di Campane** · Skewered → **Infilzato** · Petrified → **Pietrificato** |
| 8 | Split Open → **Spaccatura** · Send 'em Reeling → **Da Barcollare** · Shattered Jaw → **Mascella Frantumata** · Protective Charm → **Incanto Protettivo** |
| 9 | Blowback → **Sbalzato** · Tangled → **Avvinghiato** · Pretty Colors → **Bei Colori** |
| 10 | I See Stars → **Vedo le Stelle** · Pinhole → **Forellino** · Disembowel → **Sventramento** · Conduit → **Condotto** |
| 11 | Broken Nose → **Naso Rotto** · Two in a Row → **Due di Fila** · Weapon Strike → **Colpo all'Arma** · Nerve Damage → **Danno ai Nervi** |
| 12 | Crushed Toe → **Dito del Piede Schiacciato** · Stinger → **Stilettata** · Missing Digits → **Dita Mancanti** · Strange Goo → **Strana Melma** |
| 13 | Crumpling Blow → **Colpo che Piega le Gambe** · Pierced → **Trafitto** · Throat Slash → **Gola Squarciata** · Life Leech → **Sanguisuga Vitale** |
| 14 | Shattered Hand → **Mano Frantumata** · Right in the Ear → **Dritto nell'Orecchio** · Stand Aside → **Fatti da Parte** · Vampiric Feedback → **Riflusso Vampirico** |
| 15 | Numbing Blow → **Colpo Intorpidente** · Sucking chest Wound → **Ferita Aspirante al Torace** · Overhand Chop → **Fendente dall'Alto** · Knockback → **Spinta all'Indietro** (anche 17, 39, 44) |
| 16 | Two for One → **Due al Prezzo di Uno** · Pinned Arm → **Braccio Inchiodato** · Cut Straps → **Cinghie Tagliate** · Electrocuted → **Folgorato** |
| 17 | And stay Down → **E Resta Giù** · Ventilated → **Arieggiato** · Frozen → **Congelato** |
| 18 | Rattled → **Frastornato** · Guarded Strike → **Colpo Guardingo** · Severed Tendon → **Tendine Reciso** · Power Surge → **Picco di Potere** |
| 19 | Nighty Night → **Sogni d'Oro** · Painful Poke → **Puntura Dolorosa** · That'll Leave a Mark! → **Questa Lascerà il Segno!** · Devastating Strike → **Colpo Devastante** |
| 20 | Brained → **Botta in Testa** · Kidney Piercing → **Rene Trafitto** · Fingertipped → **Polpastrelli Mozzati** · Eyeburn → **Occhi Ustionati** |
| 21 | Collapsed Lung → **Polmone Collassato** · Never Cluster → **Fascio di Nervi** · Rupture Abdominal Cavity → **Addome Squarciato** · Transposition → **Trasposizione** |
| 22 | Bone Masher → **Spaccaossa** · Punctured Lung → **Polmone Perforato** · Pain and Simple → **Dolore Puro e Semplice** · Hypnotic Link → **Legame Ipnotico** |
| 23 | Overwhelming Smash → **Schianto Travolgente** · Nicked an Artery → **Arteria Intaccata** · Care your Initials → **Incidi le Tue Iniziali** · Distraction → **Distrazione** |
| 24 | Ruptured Spleen → **Milza Lacerata** · Muscle Severed → **Muscolo Reciso** · Lean into the Blow → **Con Tutto il Peso** · Funny Bone → **Nervo del Gomito** |
| 25 | Off Balance → **Sbilanciato** · Chipped Bone → **Osso Scheggiato** · Hack and Slash → **Taglia e Squarta** · Shrink Aftereffect → **Postumi Rimpicciolenti** |
| 26 | Crushed Intestines → **Intestini Schiacciati** · Lodged in the Bone → **Conficcato nell'Osso** · Severed Spine → **Spina Dorsale Recisa** · Psychic Overflow → **Trabocco Psichico** |
| 27 | Crushed Trachea → **Trachea Schiacciata** · Pierced Elbow → **Gomito Trafitto** · Long Gash → **Lungo Squarcio** · Vulnerability → **Vulnerabilità** |
| 28 | Skull Crush → **Cranio Pestato** · hand Wound → **Ferita alla Mano** · Broad Swipe → **Ampia Falciata** · Lingering Damage → **Danno Prolungato** |
| 29 | Caved Skull → **Cranio Sfondato** · Overreaction → **Reazione Eccessiva** · Paper Cut → **Taglio di Carta** · Unnatural Selection → **Selezione Innaturale** |
| 30 | To your thinky Bits → **Dritto alle Rotelle** · Clean Through → **Da Parte a Parte** · Wide Open → **Guardia Spalancata** · Hoarder's Wrath → **Ira dell'Accumulatore** |
| 31 | Dazing Thud → **Tonfo Stordente** · Cheek Pierced → **Guancia Trafitta** · Across the Eyes → **Sugli Occhi** · Slowed Down → **Al Rallentatore** |
| 32 | Clocked! → **Centrato in Pieno!** · Head Shot → **Colpo alla Testa** · From chops to Groin → **Dal Mento all'Inguine** · Doomed! → **Spacciato!** |
| 33 | Broken Ribs → **Costole Rotte** · Spinal Tap → **Puntura Spinale** · Nerve Slice → **Nervo Tranciato** · Forceful Blast → **Scoppio di Forza** |
| 34 | Staggering Blow → **Colpo da Capogiro** · Heart Shot → **Colpo al Cuore** · Leg Swipe → **Falciata alle Gambe** · Terrifying Display → **Spettacolo Terrificante** |
| 35 | Thunder Strike → **Colpo di Tuono** · Nailed in Place → **Inchiodato sul Posto** · Decapitation → **Decapitazione** · Returning Spell → **Incantesimo di Ritorno** |
| 36 | Box the Ears → **Schiaffo alle Orecchie** · Javelin Catcher → **Acchiappagiavellotti** · Lip Cut → **Labbro Spaccato** · Call of the Wild → **Il Richiamo della Foresta** |
| 37 | Concussion → **Commozione Cerebrale** · Infection → **Infezione** · Flay → **Scorticato** · Corrosive → **Corrosivo** |
| 38 | Armor Dent → **Armatura Ammaccata** · Eye patch for you → **Una Benda sull'Occhio per Te** · Flat-Blade Thwack → **Colpo di Piatto** · Magical Glow → **Bagliore Magico** |
| 39 | Soul-Crushing Blow → **Colpo Spezza-Anima** · Armor Damage → **Armatura Danneggiata** · Draining Strike → **Colpo Prosciugante** |
| 40 | Breathless → **Senza Fiato** · Spun Around → **Fatto Girare** (anche 50) · Sliced Hand → **Mano Affettata** · Combustion → **Combustione** |
| 41 | Broken Leg → **Gamba Rotta** · Grazing Hit → **Colpo di Striscio** · Swing Through → **Fendente Passante** · Maximum Effect → **Massimo Effetto** |
| 42 | Shield Smack → **Botta allo Scudo** · Penetrating Wound → **Ferita Penetrante** · Muscle Wound → **Ferita Muscolare** · Intense Strike → **Colpo Intenso** |
| 43 | My Teef! → **I Miei Denfi!** · Gusher → **Fiotto** · Terrible Cut → **Taglio Terribile** · Excruciating → **Straziante** |
| 44 | Deep Hurting → **Dolore Profondo** · Gut Slash → **Squarcio al Ventre** · Intense Splash → **Schizzo Intenso** |
| 45 | Low Blow → **Colpo Basso** · Hobbled → **Azzoppato** · Bad Parry → **Parata Maldestra** · Planar Rift → **Squarcio Planare** |
| 46 | Busted Shin → **Stinco Fracassato** · Perfect strike → **Colpo Perfetto** · Sapping Slash → **Taglio Sfiancante** · Light Blast → **Lampo di Luce** |
| 47 | Back Breaker → **Spezzaschiena** · Deep Wound → **Ferita Profonda** · Brow Cut → **Taglio al Sopracciglio** · Mystical Thwart → **Blocco Mistico** |
| 48 | Earth Rumble → **Rombo della Terra** · Vulnerable Spot → **Punto Debole** · Shield Cleave → **Fendente allo Scudo** · Wild Surge → **Ondata Selvaggia** |
| 49 | Solid Blow → **Colpo Solido** · Tenacious Wound → **Ferita Tenace** · Parrying Strike → **Colpo di Parata** · Phased → **Fuori Fase** |
| 50 | Tiring Blow → **Colpo Spossante** · Leg Wound → **Ferita alla Gamba** · Time Vortex → **Vortice Temporale** |
| 51 | Foot Smash → **Piede Pestato** · Organ Scramble → **Organi in Subbuglio** · Wing Tear → **Ala Strappata** · Energy Might → **Potenza dell'Energia** |
| 52 | Lights Out → **Buio Totale** · Bicep Wound → **Ferita al Bicipite** · Bewildering Display → **Dimostrazione Disorientante** · Roaring Blast → **Esplosione Ruggente** |
| 53 | Roundhouse → **Colpo Rotante** · Ragged Wound → **Ferita Frastagliata** · Delayed Wound → **Ferita Ritardata** · Concussive Blast → **Scoppio Concussivo** |

### Mazzo dei fallimenti critici (206 titoli diversi)

| Carta | Inglese → proposta |
|---|---|
| 1 | Meant to do That → **L'Ho Fatto Apposta** · Misjudged the Distance → **Distanza Sbagliata** · Not the Weak Point → **Non Era il Punto Debole** · How did that Happen? → **E Questo Come È Successo?** |
| 2 | Wrong End → **Dalla Parte Sbagliata** · Phantom Wind → **Vento Fantasma** · Overthink It → **Pensarci Troppo** · Power Down → **Calo di Potere** |
| 3 | Bad Fall → **Brutta Caduta** · Spraining Shot → **Tiro da Slogatura** · Bad Jam → **Brutta Botta** · Exploding Skull → **Cranio Esplosivo** |
| 4 | Wait, What? → **Aspetta, Cosa?** · Don't hit Me! → **Non Colpite Me!** · Pinched Nerve → **Nervo Schiacciato** · Mental Slip → **Cedimento Mentale** |
| 5 | Bad Grip → **Presa Sbagliata** · Huh? → **Eh?** · Eye Strain → **Occhi Affaticati** · Blastoff → **Decollo** |
| 6 | Eat Dirt → **Mangia la Polvere** · Overcompensate → **Troppa Correzione** · That tastes Awful! → **Che Saporaccio!** · Strange Transference → **Strano Trasferimento** |
| 7 | Vibration → **Vibrazione** · Recoil → **Rinculo** · Punctured Foot → **Piede Forato** · Mental Backlash → **Contraccolpo Mentale** |
| 8 | Who was That? → **Chi Era Quello?** · Seeing Double → **Vedere Doppio** · Broken Tooth → **Dente Rotto** · Fragmented Magic → **Magia Frammentata** |
| 9 | Attack the Darkness → **Attacco al Buio** · Aim Carefully Next Time → **La Prossima Volta Mira Meglio** · Brutal Collision → **Urto Brutale** · Power Transfer → **Trasferimento di Potere** |
| 10 | Off Balance → **Sbilanciato** (anche 31) · Friendly Fire → **Fuoco Amico** · Something's Broken → **Qualcosa si È Rotto** · Power Drain → **Potere Disperso** |
| 11 | Slipped → **Scivolone** · Backfire → **Ritorno di Fiamma** · Bruised Ego → **Orgoglio Ferito** · Nosebleed → **Sangue dal Naso** |
| 12 | Second Thoughts → **Ripensamenti** · Mix it Up → **Cambia Tattica** · Hangnail → **Pellicina** · Magic Vacuum → **Vuoto Magico** |
| 13 | Butterfingers → **Mani di Pastafrolla** · Snapped String → **Corda Spezzata** · Torn Muscle → **Strappo Muscolare** · Magic Fatigue → **Fatica Magica** |
| 14 | Notched → **Intaccata** · Notched Fingers → **Dita Intaccate** · Hit the Wall → **Contro il Muro** · Electrical Feedback → **Ritorno Elettrico** |
| 15 | Broken Weapon → **Arma Rotta** · My Spleeny Bits! → **La Mia Povera Milza!** · Frustration → **Frustrazione** · Beastly Rift → **Squarcio Bestiale** |
| 16 | Fling → **Lancio Involontario** · Head Rush → **Giramento di Testa** · Overextended → **Troppo Proteso** (anche 18) · Reflection → **Riflesso** |
| 17 | Pulled Muscle → **Muscolo Stirato** · Awkward Attack → **Attacco Goffo** (anche 19, 20) · Bit your Tongue! → **Ti Sei Morso la Lingua!** · Spontaneous Combustion → **Combustione Spontanea** |
| 18 | Aching Back → **Mal di Schiena** · Upset Stomach → **Stomaco Sottosopra** · Critical Backlash → **Contraccolpo Critico** |
| 19 | Shot your eye Out → **Ti Sei Cavato un Occhio** · Tiring Attack → **Attacco Spossante** · Acidic Backlash → **Contraccolpo Acido** |
| 20 | This sword is Heavy → **Quanto Pesa Questa Spada** · Errant Aim → **Mira Errante** · Bleeding Eyes → **Occhi Sanguinanti** |
| 21 | Backswing → **Colpo di Ritorno** · Wide Open → **Guardia Spalancata** (anche 22) · Tripped → **Inciampo** · Tangled in your Gear → **Impigliato nell'Equipaggiamento** |
| 22 | Cracked → **Crepata** · Fist meet Face → **Pugno, Ti Presento Faccia** · Distance Rift → **Squarcio Spaziale** |
| 23 | Strained → **Stiramento** · Whoops! → **Ops!** · Out of Position → **Fuori Posizione** · Mind Drain → **Mente Prosciugata** |
| 24 | Too much Stuff! → **Troppa Roba!** · Sprain → **Slogatura** (anche 36) · Bleeding Fist → **Pugno Sanguinante** · Vertigo → **Vertigini** |
| 25 | Spinning Swing → **Giravolta** · Nicked → **Graffiato** · Twisted Up → **Aggrovigliato** · Apprentice Move → **Errore da Apprendista** |
| 26 | I told you it's Sharp! → **Te l'Avevo Detto che Taglia!** · Klutz → **Imbranato** · Stop hitting Yourself → **Smettila di Picchiarti** · Not me, you Fool! → **Non Me, Idiota!** |
| 27 | Pin Prick → **Puntura di Spillo** · Spilled Ammo → **Munizioni Sparse** · Just a Taste → **Solo un Assaggio** · Tiring Spell → **Incantesimo Spossante** |
| 28 | Armor Smash → **Botta all'Armatura** · Lost Grip → **Presa Persa** · Battered → **Pesto** · Unexpected Blast → **Esplosione Imprevista** |
| 29 | Catch your Breath → **Riprendi Fiato** · Wrong Weapon → **Arma Sbagliata** · Got too Close → **Troppo Vicino** · You made 'em Stronger → **L'Hai Reso più Forte** |
| 30 | Grave Miscalculation → **Grave Errore di Calcolo** · Kickback like a Mule → **Calcio di Mulo** · Can't find an Opening → **Nessuna Apertura** · Drawing a Blank → **Vuoto di Memoria** |
| 31 | Stuck → **Incastrata** · Archer's Elbow → **Gomito dell'Arciere** · Spell Shield → **Scudo contro la Magia** |
| 32 | Bent → **Piegata** · Double Miss → **Doppio Spreco** · Caught your Attack → **Attacco Intercettato** · Left Reeling → **Barcollante** |
| 33 | Funny Bone → **Nervo del Gomito** · Not my Pony! → **Il Mio Pony No!** · Bad Headbutt → **Testata Sbagliata** · Caster's Block → **Blocco dell'Incantatore** |
| 34 | Weapon Tangle → **Arma Impigliata** · Amazing Miss → **Mancato Clamoroso** · Bone Bruise → **Contusione Ossea** · You made 'em Bigger → **L'Hai Reso più Grande** |
| 35 | Bonk! → **Bonk!** · Shot your Foot → **Ti Sei Sparato a un Piede** · Overexertion → **Sforzo Eccessivo** · Side Effect → **Effetto Collaterale** |
| 36 | Sorry! → **Scusa!** · Lost the Target → **Bersaglio Perso** · Weakened → **Indebolito** |
| 37 | Better to Give → **Meglio Dare...** · Weapon Problem → **Problema all'Arma** · Sneeze → **Starnuto** · Spell Rush → **Scarica Magica** |
| 38 | Rang your own Bell → **Ti Sei Suonato le Campane** · Lowered Guard → **Guardia Abbassata** · Ferocious Fumble → **Fallimento Feroce** · The magic is Gone → **La Magia È Finita** |
| 39 | On the receiving End → **Dalla Parte di chi le Prende** · In the line of Fire → **Sulla Linea di Tiro** · Head, meet wall → **Testa, Ti Presento Muro** · Can you hear me Now? → **Mi Senti Adesso?** |
| 40 | Creeping Hesitation → **Esitazione Strisciante** · Insecure → **Insicurezza** · Great Roar → **Gran Boato** · Error! → **Errore!** |
| 41 | All or Nothing → **Tutto o Niente** · Close to the Ear → **Vicino all'Orecchio** · Pins and Needles → **Formicolio** · Why Me? → **Perché Proprio a Me?** |
| 42 | Winded → **Fiatone** · Bad Alignment → **Allineamento Sbagliato** · It bit your Fist → **Ti Ha Morso il Pugno** · Poor Trade → **Pessimo Scambio** |
| 43 | Shield Crash → **Schianto sullo Scudo** · Everything you Got → **Tutte le Tue Forze** · Hard-edged Adversary → **Avversario Spigoloso** · You made 'em Tougher → **L'Hai Reso più Coriaceo** |
| 44 | Hand it Over → **Dalla Mano alla Sua** · Broken → **Rotta** · Smash the Floor → **Colpo al Pavimento** · You made 'em Faster → **L'Hai Reso più Veloce** |
| 45 | This is Bad → **Si Mette Male** · What are the Odds? → **Quante Probabilità C'erano?** · Whirlwind of Shame → **Turbine di Vergogna** · Jumbled Components → **Componenti Ingarbugliate** |
| 46 | Clipped your Hand → **Ti Sei Ferito la Mano** · Oopsie! → **Opplà!** · Ingrown Nail → **Unghia Incarnita** · Clatto Verata Necktie → **Clatto Verata Cravatta** |
| 47 | Decision Paralysis → **Paralisi Decisionale** · Torn Tendon → **Tendine Strappato** · Stinging Failure → **Fallimento Bruciante** · Cursed → **Maledetto** |
| 48 | Catastrophic Failure → **Fallimento Catastrofico** · Overthrow → **Tiro Troppo Lungo** · Don't pick it It → **Non Stuzzicarla** · Magical Smackdown → **Batosta Magica** |
| 49 | Pointy End goes There → **La Punta Va di Là** · Tunnel Vision → **Visione a Tunnel** · Head First! → **A Capofitto!** · Wild Magic → **Magia Selvaggia** |
| 50 | Broken Haft → **Asta Spezzata** · All Thumbs → **Mani di Ricotta** · Whiff → **Colpo a Vuoto** · Draining Magic → **Magia Logorante** |
| 51 | Fog of War → **Nebbia di Guerra** · Bull's Eye → **Centro Perfetto** · Jam a Finger → **Dito Insaccato** · Everything to Fear → **Tutto da Temere** |
| 52 | Go for the Eyes → **Mira agli Occhi** · Pinch a Finger → **Dito Pizzicato** · Winds of Change → **Venti di Cambiamento** · Now I see You... → **Ora Ti Vedo...** |
| 53 | Punt → **Calcio al Volo** · So much Blood → **Quanto Sangue** · Unintentional Move → **Mossa Involontaria** · It's so Sparkly! → **Come Luccica!** |
