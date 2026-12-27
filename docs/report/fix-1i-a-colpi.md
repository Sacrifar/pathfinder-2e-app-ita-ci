# Lotto 1I-a «effetti d'eredità: Colpi e animali» (ondata 1, giro 3)

## Esito

Fatto. Le cinque chiavi (BE-13, BE-14, BE-17, BE-18, BE-19) non sono più nell'elenco noto. Branch `claude/fix-1i-a-colpi` (base `lavoro/migliorie-6`, 5d42477c8), PR in bozza verso la base; codice finale al commit 33044ff5e (dopo c'è solo il report). **Da unire dopo 1H.**

## Dopo la revisione della #368

Rilievo basso corretto: nella scheda Forma (per esempio Forma Aerea) il Colpo talon si chiamava ancora «Artiglio» (`STRIKE_NAME_IT` in `battleFormTab.ts`), ora «Sperone» (si aggiunge un file ai lettori della decisione 2: la scheda Forma). Test visto rosso: `battleFormTab.test.ts` › «il colpo talon si chiama «Sperone», distinto da claw». Rilanciati i 20 file di test dell'area delle forme più `heritageStrikes1ia`: 331 su 331; `eslint` sui due file pulito. Audit e guardie non rilanciati dopo questo cambio. Creature evocate, `prerequisitePhrasesIt` e `bestiaryFamilies` non toccati.

## Decisioni richieste

1. **Pugno dell'Animale Risvegliato.** Lo tolgo quando l'attacco scelto non è il pugno, perché il manuale dice «instead of the fist». I dati Foundry non hanno nessuna regola di sostituzione (Foundry lascia il Pugno). Caso che pesa: un Monaco perde la riga del Pugno con il d6 di Pugno Possente. Se si preferisce tenerlo: si toglie `heritageAttackReplacesFist`.
2. **«Sperone» per talon nelle caselle.** La voce `PF2E.BattleForm.Attack.Talon` (`translations.ts`) ora dice «Sperone», come il Colpo. Cambia solo le caselle di Attacco Animale e Dente e Artiglio (altrove la chiave è solo l'etichetta di un Colpo: `animal-instinct`, `predator-strix`, `taloned-tengu`). Prima diceva «Artiglio», uguale a Claw. Il glossario (lotto E1) dice che nelle descrizioni talon resta «artiglio»: va bene «Sperone» nelle voci?
3. **Aria trattenuta (BE-19).** L'ho messa tra le eccezioni dell'audit invece di aggiungere un promemoria: la scheda non ha un contatore del respiro e i 10 minuti stanno nel testo dell'eredità.
4. **Nomi italiani delle evoluzioni Surki.** La casella di Grande Metamorfosi, che ora è dove l'audit vede le evoluzioni, in italiano mostra ancora i nomi inglesi ricavati dallo slug («Digging Wedge»). C'era già. Seguito: `glowing-wings`, `resonating-membranes`, `strengthened-carapace`, `dampening-field`, `lantern-beam`, `lantern-strobe`, `digging-wedge` («cuneo da scavo», approvato), `claw-spikes` («speroni magici di ancoraggio», approvato).

## File e comportamento

| Chiave | Che cosa cambia sulla scheda |
|---|---|
| BE-13 | L'Anadi ha nel pannello situazionale la riga «Forma di ragno». Accesa, compaiono le Zanne (prima non comparivano mai, con nessuna eredità); con l'Anadi Intrappolatrice hanno anche Afferrare e Sbilanciare. È l'unico posto della spunta (`situationalEffects.ts`). |
| BE-14 | Le quattro eredità dell'Animale Risvegliato offrono la casella «Attacco senz'armi» con 11 voci (`heritageChoices.animalAttack`). Il Colpo scelto compare e **prende il posto del Pugno**; il Pugno resta senza scelta e quando un attacco scelto è il pugno (dell'eredità o di Dente e Artiglio). I Colpi di Dente e Artiglio si sommano. `activeRules.ts` (`heritageGrantedStrikeFeatures`), `originGrants.ts`, `grantedUnarmedStrikes.ts` (`heritageAttackReplacesFist`, «Lingua»), `strikeData.ts`, `translations.ts`. |
| BE-19 | Animale Nuotatore acquatico con l'effetto Combattimento Acquatico acceso: nessun −2 sui Colpi senz'armi; sulle armi resta (`weaponOptionalModifiers.ts`). L'interruttore è l'effetto di libreria che c'era già. |
| BE-18 | Sullo schermo non cambia niente: il tipo scelto compariva già nel tiro di Emanazione di Energia (italiano e inglese). Ora lo legge dalla regola dell'eredità (`dwarfEnergyEmanation.ts`). |
| BE-17 | Con Grande Metamorfosi: Armoniche Smorzanti arriva tra le Azioni (Surki Guscio Duro, evoluzione `dampening-field`); preso due volte valgono tutte e due le evoluzioni (prima solo l'ultima); la riga «Cuneo da scavo attivo» compare solo con quell'evoluzione (prima c'era sempre ed era inerte). Il cuneo (artiglio 1d6, magico, radente, versatile forza, non agile) funzionava già. `featGrantedActions.ts`, `activeRules.ts`, `situationalEffects.ts`. |

Nomi: «Forma di ragno» / «Spider form», «Cuneo da scavo attivo» (approvato in `proposte-nomi-fix.md`), «Lingua» (come nelle forme di battaglia), «Attacco senz'armi» per la domanda della casella. La voce `PF2E.BattleForm.Attack.Talon` nelle caselle ora dice «Sperone», come il Colpo: prima diceva «Artiglio» come Claw e le due voci erano uguali. Il glossario (lotto E1) dice che nelle **descrizioni** talon resta «artiglio»: se per le voci si preferisce altro, serve un nome distinto da Claw.

## Regole e manuali

- *Howl of the Wild*, Animale Risvegliato (pp. 24-26): «one animal attack of your choice»; p. 26: «Your heritage gives you a special unarmed attack **instead of the fist** unarmed attack humanoids typically gain. This attack is in the brawling weapon group.» Nuotatore acquatico: «your bludgeoning and slashing unarmed Strikes don't take the usual –2 penalty for being underwater»; legato all'acqua: «You can hold your breath underwater for 10 minutes».
- *Howl of the Wild*, Surki (pp. 48-50): Frantumatore, «increase your claw unarmed attack's damage to 1d6; grant it the magical, razing, and versatile force traits; and remove the agile trait»; Grande Metamorfosi: «You gain one of the evolutions from your surki heritage. […] You can take this feat multiple times, gaining a new evolution each time».
- Anadi Intrappolatrice (description): «Your fangs attack gains the grapple and trip traits». Zanne: Colpo solo nelle forme `change-shape:spider` / `hybrid` (dato Foundry); la stirpe offre le forme umana e ragno.
- Nano Cuore Elementale (description): «Choose one of the following damage types […] Once chosen, this can't be changed.»
- Combattimento Acquatico: la regola Foundry del Nuotatore non nomina armi; il limite ai Colpi senz'armi viene dal manuale. La regola dice «contundenti e taglienti», che è già il limite del −2.

## Chiavi: prima → dopo (`backgroundHeritage.known.ts`)

| Chiave | Prima | Dopo |
|---|---|---|
| BE-13 (2) | aperta | corretta |
| BE-14 (4) | aperta | corretta |
| BE-17 (10) | aperta | corretta |
| BE-18 (5) | aperta | corretta |
| BE-19 `AdjustModifier(strike-attack-roll)` | aperta | corretta |
| BE-19 `ActiveEffectLike(flags.system.remainingAir.rounds)` | aperta | **eccezione**: la scheda non ha un contatore del respiro per nessun personaggio; i 10 minuti stanno nel testo dell'eredità |

BE-16 (4 chiavi, lotto 1K) resta aperta: concedo solo l'azione di `evolution:dampening-field`. Per chiuderla 1K aggiunge i quattro atomi a `EVOLUTION_ACTIONS_READ` in `featGrantedActions.ts` (`evolution:claw-spikes`, `resonating-membranes`, `lantern-beam`, `lantern-strobe`).

## Modifiche sotto `src/audit`

- `backgroundHeritage.known.ts`: tolte le righe BE-13, 14, 17, 18, 19; aggiunta l'eccezione dell'aria.
- `backgroundHeritageChecks.ts`: stati nuovi, uno per ogni evoluzione Surki con Grande Metamorfosi (e con le spunte accese); per un `AdjustModifier` sul tiro dei Colpi, l'effetto acceso anche sulle altre scelte (la prima voce, Palco, è perforante e non mostrava niente).
- `backgroundHeritageLib.ts`: la superficie «concessioni» confronta anche il testo di Energy Emanation; «scelte» anche le voci offerte da Grande Metamorfosi.
- `ruleCoverage.json`: tolta l'eccezione «la scheda non applica quella penalità» per il Nuotatore.
- `adjustModifierCoverage.ts`: `Swimming Animal` tra le regole lette da codice dedicato.
- **K16 per occorrenza** (in comune con 1H, da rigenerare sullo stato integrato):
  - `k16Occorrenze.baseline.json`: due righe aggiunte **a mano** in testa a `effetto`: `ancestry-features:anadi/Fangs#0:Strike` e `ancestry-features:anadi/Fangs#1:ItemAlteration` (erano «niente»: ora la spunta «Forma di ragno» fa comparire le Zanne). `inventario` invariato.
  - `k16OccorrenzeGruppi.ts` e `k16Occorrenze.known.ts`: gruppo `stirpe:anadi-cambia-forma` (2 casi) chiuso per intero e tolto.
  - `KNOWN_SPLIT['non-osservabile']`: 1054 → 1052 (**delta −2**; riga aggregata, probabile conflitto con 1H).
- `testoIt.known.ts`: tolta a mano la riga `inglese|Spider` (nessun `TESTO_IT_WRITE`, totali nei commenti non toccati).
- Fuori da `src/audit`: tolte da `PENDING` di `situationalRowNames.test.ts` le righe `change-shape:spider` (ora ha il nome italiano) e `digging-wedge-active` (nome aggiunto; la riga non compare più sulle schede senza l'evoluzione).

L'eccezione gemella di `Underwater Marauder` in `ruleCoverage.json` dice ancora che la scheda non applica la penalità: è superata, ma non è di questo lotto.

## Comandi eseguiti

- Audit background ed eredità sulle 10 eredità del lotto (`BH_ONLY`): verde.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- Test dell'area (160 file): 1 rosso (`situationalRowNames`, due righe da togliere da `PENDING`), corretto; rilanciato con `heritageStrikes1ia` e `situationalNoChange`: 27 su 27. `situationalNoChange.baseline.json` invariato.
- `test:guardie` finale su 33044ff5e: **tutto verde in 244 s** (63 file, 3708 test passati e 11 saltati; audit 12 file, 159 test; isolato 2 test). Il primo giro aveva un rosso in `ruleCoverage` (l'`AdjustModifier` del Nuotatore), corretto.
- `audit:effects` finale su 33044ff5e: **61 file su 61, 685 test passati e 5 saltati**. Il primo giro aveva 3 rossi attesi (base K16, contatore K16, riga `testoIt`) e un file senza esito (`k9Invariants`, «Timeout calling onTaskUpdate»); nel giro finale ha esito.
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`): verde (tsc, lint, fixture QA, i18n, test dei file cambiati).
- Revisione dell'advisor, due difetti corretti con test visti rossi: l'esenzione acquatica leggeva anche la regola di Predone Subacqueo (toglieva il −2 ai soli Colpi senz'armi); con Dente e Artiglio = pugno e attacco dell'eredità diverso il Pugno spariva. Dopo questi due fix `heritageStrikes1ia.test.ts` è 20 su 20.

## Checklist

1. Test rosso prima del fix: sì.
2. Stringhe in entrambe le lingue: sì (due chiavi in `en.ts`/`it.ts`; le voci delle caselle nei due dizionari esistenti).
3. Nomi inglesi nell'interfaccia italiana: no per le voci nuove. Restano le voci di Grande Metamorfosi (vedi «Non verificato»).
4. Slug e `_id`: i talenti dei test sono per `_id`; il rilevatore di Grande Metamorfosi passa dal nome del talento risolto.
5. Livello: sì per Armoniche Smorzanti (8° no, 20° sì). L'Attacco Animale è dell'eredità, senza soglia.
6. Righe inerti nel pannello: tolta quella del cuneo senza evoluzione; la «Forma di ragno» fa comparire un Colpo.
7. Dati calcolati non salvati: sì (si salva solo la scelta `heritageChoices.animalAttack`).
8. Desktop e mobile: stessi lettori; da ricontrollare nel browser.
9. Doppia applicazione: il Pugno scelto non si raddoppia (test); il −2 acquatico ha un solo produttore.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì (sopra).
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì (160 file).
15. Tutte le strade dello stesso dato: sì (vedi sotto).
16. Collisioni e doppioni: la casella usa `animalAttack`, diverso da `swimmingAnimal`; gli id dei Colpi (`granted-animal-attack-claw`) non coincidono con quelli di Dente e Artiglio.

Altri lettori controllati: `getOriginChoices` (finestra delle scelte `CharacterChoiceModal`, caselle del piano), `getEquippedStrikeItems` (scheda e stampa), `getHeritageGrantedActionNames` (solo `getCharacterActions`), `getFistWeapon` (anche `battleFormView`, che lo usa come base dei Colpi di forma: invariato).

## Test visti rossi prima del fix

`src/utils/heritageStrikes1ia.test.ts`:
- BE-13 › in forma di ragno le Zanne ci sono e hanno Afferrare e Sbilanciare.
- BE-14 › i primi 9 test del blocco; «con il pugno come secondo attacco il Pugno resta» (dopo la revisione).
- BE-19 › «Predone Subacqueo non cambia le spunte» (dopo la revisione).
- BE-19 › un acquatico non ha il −2 con i Colpi senz'armi taglienti, ma lo ha con la spada lunga. (L'altro test del blocco è di controllo.)
- BE-17 › la spunta del cuneo non compare; preso due volte; Armoniche Smorzanti. («il cuneo acceso porta l'artiglio a 1d6» era già verde: prova che funzionava.)
- BE-18: nessun test nuovo; il risultato a schermo non cambia ed è già coperto da `r3K16.test.ts`. La prova del cambio è la chiave dell'audit.

## Da ricontrollare nel browser (1440 e 375)

- Scelta di un'eredità dell'Animale Risvegliato: la finestra delle scelte mostra «Attacco senz'armi» con 11 voci in italiano; scelto «Artiglio», nel pannello Armi compare l'Artiglio e sparisce il Pugno; la stampa fa lo stesso.
- Anadi Intrappolatrice: pannello situazionale, riga «Forma di ragno» (nome della fonte in italiano); accesa, le Zanne con Afferrare e Sbilanciare.
- Surki Frantumatore con Grande Metamorfosi (cuneo): riga «Cuneo da scavo attivo».
- Surki Guscio Duro con Grande Metamorfosi (campo smorzante): Armoniche Smorzanti tra le Azioni.

## Non verificato

- Le voci di Grande Metamorfosi si vedono con il nome inglese ricavato dallo slug («Digging Wedge»): c'era già e non è tra le chiavi. Seguito da fare, con i nomi da approvare per le evoluzioni che non ne hanno uno.
- Gli effetti solo testuali delle evoluzioni (Volare innato è già gestito dagli incantesimi innati; la prova piatta del carapace e gli speroni restano testo).
- Un Monaco Animale Risvegliato con un attacco diverso dal pugno perde il Pugno e quindi il d6 di Pugno Possente su quella riga: segue il testo «instead of the fist».
- Un Animale Risvegliato con eredità versatile e Late Awakener non riceve l'Attacco Animale.
- Browser: non provato.

## Candidato strumento / hook

- Candidato hook: `npx vitest run --config vitest.audit.config.ts … --poolOptions.forks.maxForks=2` senza `minForks=1` → `RangeError minThreads/maxThreads` (già nella lista breve, ripetuto).

## Advisor

2 consultazioni. La prima: riprodurre ogni chiave sulla scheda prima di scrivere, un solo messaggio al coordinatore con file e confine BE-16/BE-17, il Pugno da verificare sul manuale, la trappola della prima voce Palco nell'audit. La seconda (prima della PR): i due difetti sopra, audit completo e guardie da rifare sulla versione finale, report e mappa da completare.

`MAPPA-APP.md` aggiornata (§1.3, ricalcolo): capacità concesse dall'eredità, Pugno sostituito, evoluzioni dei Surki, forma di ragno.
