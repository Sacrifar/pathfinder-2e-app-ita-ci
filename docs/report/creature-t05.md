# Creature T5: testi delle capacità dei Monster Core, livello 4…7, parte 2 di 3

## Esito

Fatto. Branch `claude/creature-t05` (da `origin/lavoro/migliorie-6` 4def7d1bf, che contiene 37c9fdef5), PR in bozza verso `lavoro/migliorie-6`.
- Tradotte tutte le **184 voci** di `src/data/i18n/creatures-mc-texts/t05.it.json`: 55.454 caratteri inglesi → 62.798 italiani (+13,2 %).
- **Prima creatura:** Dig-Widget / Congegno Scavatore (5, `dig-widget`). **Ultima:** Mi-Go (6, `mi-go`). In tutto 75 creature.
- **Confine con T6:** T6 parte da Mummy Guardian (6, `mummy-guardian`) e arriva a Winter Hag (7, `winter-hag`): 76 creature, 180 testi, 54.477 caratteri (righe dell'estrattore, identiche a quelle annunciate nel report di T4).
- **Termini nuovi:** 9 (tabella sotto), con la proposta consigliata già nel file.
- **Glossario:** NON toccato (indicazione del coordinatore: le righe le scrive lui dopo l'approvazione).

## File e comportamento

| File | Cosa cambia |
|---|---|
| `src/data/i18n/creatures-mc-texts/t05.it.json` (nuovo) | 184 testi tradotti. `names` vuoto: l'estrattore non ha trovato nomi di capacità senza resa. |
| `src/data/effectNamesIt.ts` | Una voce: `'Blood Soak': 'Inzuppare di Sangue'` (mappa unica dei nomi degli effetti). Il parser conosceva solo «Effect: Blood» (→ «Effetto: Sangue») e la guardia `creatureTextEffettiIt` dava rosso sul rimando corretto «Effetto: Inzuppare di Sangue» del redcap (nome della capacità approvato nel bestiario). Stesso schema della voce «Unluck Aura» di T1. |
| `docs/report/creature-t05.md` | Questo report. |

Nessun altro file di codice toccato: la traduzione si cerca al momento della resa (`summonTextIt`, `actionTextIt`), come in T1-T4.

Commit: `6b3e617fc` estrazione; `66ec7da55` traduzione; `60849ba04` correzioni #44 e #180; più il commit del report.

### Come è stata fatta
- Script di appoggio nello scratchpad (non nel repo): `prep.ts` (vite-node) scrive per ogni voce il nome italiano della capacità (`abilityNameIt`), i nomi italiani delle creature (`creatureNameIt`) e fino a due testi gemelli GIÀ TRADOTTI trovati per testo (somiglianza delle parole ≥ 0,45 su tutti i `creatures-*-texts`, 2.389 voci); `check.cjs` confronta con il commit di estrazione.
- Traduzione in quattro parti da 46 voci, una dopo l'altra (mai due scritture sullo stesso file insieme), con regole scritte (`regole.md`) prese dal brief, dal glossario e da «Scelte di resa» di T4; scrittura solo con Edit, una per voce.
- Rese come T1-T4: condizioni maiuscole e concordate (nomi del glossario: Maldestro, Privo di Sensi, Infiacchito, Stupefatto…), minuscolo dopo «Successo:»/«Fallimento:» con lo spazio dopo l'articolo, afflizioni «Tiro salvezza di Tempra CD N / Durata massima / Stadio N», counteract = controbilanciare, Stride = Muoversi, Leap = «Salta» (come i 12 casi dei lotti precedenti), status = «di stato», metri e chili, freddo, spirituale. Gemelli ripresi parola per parola (fra gli altri: Veleno degli Uomini Serpente, Attacco di Branco, troll, mannari), cambiando solo creatura e numeri.
- Nomi degli oggetti dai file degli oggetti: Kit da Ladro (Infiltrato) (#1), Coltello Stellare (arma base, #108, #110), Mazzafrusto, Pugnale, Scimitarra, Scudo Robusto, runa Colpo Potente. Incantesimi da `spells.it.json` (Torrente Idraulico, Tempesta di Fulmini, Maledizione del Marinaio, Controllare il Meteo, Riposo Pacifico, Scoppio Solare, Esplosione Sonora, Decreto Divino, Legare alla Terra, Devastazione Magica…). «Choral» resta in originale (`creatures-original.json`): «angelo choral».

### Rese approvate dall'utente dopo l'avvio (riferite dal coordinatore)
Controllate su t05 con un grep, nessuna correzione necessaria: Thievery = «Furto» (#2, nessun «Latrocinio»); Dab, Paint, Sound Body e swarm strider non compaiono nel lotto; Pietrificato e Prono/Prona già maiuscoli dove sono la condizione (#… hodag, Cascata Vivente, sciame); danni persistenti nella forma «danni persistenti da X» (e «1 danno persistente da sanguinamento» al singolare, come T3/T4); nessuna «Conoscenza (sottotipo)» minuscola (Conoscenza (Cielo), Conoscenza (Guerra)).

## Termini nuovi (9)

Ho usato la proposta consigliata nel file.

| inglese | proposta consigliata | alternativa | dove compare |
|---|---|---|---|
| aerial animal | animale volante | animale dell'aria | #27 |
| Lampad (genere nel testo) | la/una lampade (femminile, ninfa) | il lampade | #33, #34 |
| Lost Red Cap (effetto) | Berretto Rosso Perduto | Berretto Rosso Smarrito | #60 |
| proboscis tongue (Colpo) | lingua a proboscide | proboscide linguale | #56 |
| alchemical vat | vasca alchemica | tino alchemico | #58 |
| secondary casters / primary check (rituale) | incantatori secondari / prova principale | lanciatori secondari / prova primaria | #82 |
| forceful quartz bracelet | bracciale di quarzo vigoroso (Forceful = Vigoroso, come Frattura Vigorosa) | bracciale di quarzo di forza | #108, #111 |
| caustic weapon rune | runa d'arma caustica (letterale, il libro MC2 riga 14179 dice proprio così) | runa Corrosiva (l'unica runa d'acido del Remaster) | #153 |
| stump / sever (idra) | moncone / recidere | ceppo / mozzare | #162, #163 |

## Errori dei dati inglesi (confrontati con i manuali in `Manuali txt`)

Come in T1-T4, nell'«it» c'è il senso del libro; l'«en» resta invariato perché è la chiave.

| # · capacità | Dati Foundry | Libro | Italiano scritto |
|---|---|---|---|
| #14 Light of Diligence | «without frst preparing» | MC2 riga 2844: «first» | «senza prima prepararsi ad aiutare» |
| #44 Push or Pull 5 feet (Cascata Vivente) | «succesful» e coda «Push 1 Push Pull 1 Pull» (collegamenti appiattiti) | MC1 riga 12138: il Colpo onda ha «Push or Pull 5 feet», nessuna coda | «…se spingere o tirare la creatura quando la colpisce.» (coda tolta; alternativa fedele ai dati: «… Spingere 1 Spingere Tirare 1 Tirare») |
| #59 | testo senza punto finale | — | frase chiusa col punto |
| #69 | «Bone- Chilling Screech» | MC2 righe 23762-23772: «Bone-Chilling» | «Stridio Raggelante» |
| #88 | «regains 5 void, healing HP» | MC1 riga 21112: «regains 5 HP» | «recupera 5 PF» |
| #101 | «heals 2d6 healing Hit Points (or 4d6…)» | MC2 righe 7484-7485: «regains 2d6 Hit Points» | «recupera 2d6 Punti Ferita (o 4d6…)» |
| #109 | «efect» | MC2 riga 4029: «effect» | «un effetto…» |
| #111 | «efects», «modifer» | MC2 righe 4067, 4071 | «effetti», «modificatore di controbilanciamento +16» |
| #119 Serpentfolk Venom (Aapoph Squamagranito) | «Saving Throw basic fortitude save DC 22» (un'afflizione non ha TS base) | MC1 righe 25085 e 24926: «Saving Throw DC … Fortitude» | «Tiro salvezza di Tempra CD 22» (come i gemelli di T3) |
| #120 | manca il punto dopo «to Lie» | MC2 righe 1492-1494 | due frasi |
| #127 | «staf Strike» | MC2 riga 4952 | «Colpo di bastone» |
| #128 | «stupefed 2» | MC2 riga 4960 | «Stupefatta 2» |
| #130 | «can ft into tight spaces» | MC2 riga 4968: «fit» | «può passare negli spazi stretti» |
| #134 | «caverrn troll» | MC2 riga 27255 (rimanda alla 27182) | «Il troll delle caverne» |
| #141 Divine Destruction (Custode Divino di Pharasma) | «7d6 spirit damage per level» (mescola la regola del modello e il valore calcolato) | MC2 righe 9362 (modello: 1d6 per livello) e 9441 (custode: 7d6) | «infliggendo 7d6 danni spirituali» |

Refusi presenti anche nel libro, resi nel senso corretto: #95 «ingest» (MC1 riga 5835), #97 «The swarm eat… succeed a» (MC1 righe 27822-27825), #136 «they spends» (MC2 riga 27266). #131 non ha la riga Fallimento critico, come il libro (MC2 righe 5254-5262).

## Incoerenze con nomi già approvati (segnalate, non toccate)

- **Astral Blink / Astral Pounce** (Automa Inseguitore, #75 e #76): `abilityNameIt('Astral Blink')` = «Balzo Astrale» (nome del talento in `feats.it.json`), e lo stesso nome è approvato per Astral Pounce (`creatures-bestiary-texts/lotto-1.it.json:227`). Le due capacità della stessa creatura hanno quindi lo stesso nome a schermo e #76 si legge «non ha usato Balzo Astrale… usa Balzo Astrale». Proposta: Astral Pounce = «Assalto Astrale» (oppure una resa propria per la capacità della creatura, es. «Lampo Astrale» per Astral Blink tramite `names` del lotto, che però riempie solo i buchi e qui non vince sul talento).
- **Graveknight's Curse** (#152): intestazione approvata «Maledizione del Graveknight», ma la creatura è «Capitano Cavaliere Tombale» e #150 «Scudo del Cavaliere Tombale». Proposta: «Maledizione del Cavaliere Tombale».
- **Smell magic** (#93): intestazione «Fiuto della Magia (impreciso) 18 m», ma il glossario (Sensi, creature N4) dà «fiutare la magia». Il testo non cita il nome.
- **Infiltration Tools** (#1): intestazione «Attrezzi da Infiltrazione», ma l'oggetto citato nel testo è il Kit da Ladro (Infiltrato) di `equipment.it.json`: nel testo il nome dell'oggetto.
- **Starknife**: «Coltello Stellare» (arma base) e «Stellacoltello Ritornante» (Returning Starknife) in `equipment.it.json` non erano coerenti; in t05 l'arma base. **Corretto nella revisione** (vedi sotto).
- **«doesn't trigger reactions»**: in t05 sempre «non fa scattare reazioni» (come 3 gemelli su 4); nei lotti oscilla con «non attiva»/«non innesca».
- **Focus Gaze** (#54, #147): «tiro salvezza di Volontà» (regola del lotto); il gemello di t01 scrive «su Volontà».

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: dati invariati.
- `npx vite-node scripts/extract-mc-texts.mjs -- --min-level 4 --max-level 7 --first 4 --parts 3 --part 2 --expect-first dig-widget`: «t05: 75 creature, 184 testi, 55454 caratteri; da «Dig-Widget (5, dig-widget)» a «Mi-Go (6, mi-go)»»; t06 da Mummy Guardian a Winter Hag; 0 nomi di capacità senza resa. Commit `6b3e617fc`.
- `prep.ts` (vite-node, scratchpad): 184 voci, corpus di 2.389 testi già tradotti.
- `check.cjs` (scratchpad), dopo `60849ba04`: 184 voci, 0 differenze in `en`/`name`/`creatures` rispetto all'estrazione, 0 «it» vuoti, dadi e CD uguali all'inglese in tutte le voci, nessuna unità imperiale, nessun articolo attaccato, nessuna maiuscola dopo l'esito, nessun «di status»/«gelo».
- Guardie mirate, `npx vitest run … --poolOptions.forks.maxForks=2` su 10 file (`creatureTextGuards`, `creatureChunks`, `creatureTextEffettiIt`, `creatureTextKey`, `creatureTextsFl`, `summonTexts`, `nomiDuplicati`, `glossarioVietati`, `luoghiGolarion`, `creatureD1`), lanciate dopo che il conteggio dei `node.exe` con vitest è sceso a 0:
  - primo giro: 9 verdi, 1 rosso, `creatureTextEffettiIt` («Blood Soak: … (parser: Effetto: Sangue) → Effetto: Inzuppare di Sangue»);
  - dopo la voce in `effectNamesIt.ts`: `creatureTextEffettiIt`, `pf2eAnnotationParser` e `effectNamesIt` verdi (3 file).
- `npx vitest run --config vitest.isolated.config.ts bestiaryTexts.orphans summonTexts.orphans creatureDescriptions.orphans`: 3 file verdi, nessuna chiave orfana.
- Nota sul conteggio dei vitest: il comando del brief (`Get-CimInstance Win32_Process | ? CommandLine -match 'vitest'`) conta anche il proprio processo PowerShell, che ha «vitest» nella riga di comando, quindi non scende mai a 0; ho filtrato `Name='node.exe'`.
- `npm run test:guardie` (dopo il fix di Blood Soak, lanciato con 0 vitest sul PC, 17:04:45-17:10:12): «tutto verde in 307 s» (principale 63 file in 214 s, audit 12 file in 71 s, isolati 1 file in 22 s).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<3 file>"`: VERDE (tsc -b 0 errori, eslint 0 problemi, dati intatti, chiavi i18n allineate, fixture QA e test dei file cambiati verdi).

## Checklist

1. Test rosso prima del fix: n.a. (nessuna logica; le guardie dei testi girano su tutti i file).
2. Stringhe in entrambe le lingue: sì (l'inglese è la chiave).
3. Nomi inglesi nell'interfaccia italiana: sì; metri e chili; in originale solo i nomi già in originale (dig-widget→Congegno Scavatore tradotto; mi-go, choral, gnokesh, lampade, ahuizotl…).
4-7. n.a.
8. Desktop e mobile: stessa funzione di resa; ricette a 1440 e 375.
9. n.a.
10. Il report dice quello che fa il codice: conteggi da estrattore e `check.cjs`.
11. Errori dei dati confrontati con Monster Core 1 e 2 (tabella).
12. Advisor: non consultato (lavoro di traduzione con regole fissate dal brief).
13-16. Nessuna chiave in due file (guardia `creatureTextGuards`); rimandi «Effetto:» (`creatureTextEffettiIt`).

## Test visti rossi prima del fix

- `src/utils/creatureTextEffettiIt.test.ts` › «Effetto: <nome>» e simili…: rosso su Blood Soak (redcap) prima della voce in `effectNamesIt.ts`, poi verde.

## Da ricontrollare nel browser

Archivio del GM in italiano (`/gm/monsters`, lingua italiana), a 1440 e 375. Nessuna fixture: sono creature dell'archivio.

- **Congegno Scavatore** (Dig-Widget, prima creatura).
  - Passi: cerca «Congegno Scavatore» e apri la scheda.
  - Atteso in Vulnerabilità Meccanica: «Una creatura con competenza esperta in Furto può tentare una prova per Disabilitare un Dispositivo per danneggiare un congegno scavatore. La CD è 22 e ogni successo infligge 20 danni senza tipo.»
- **Cascata Vivente** (Living Waterfall).
  - Passi: cerca «Cascata Vivente» e apri la scheda.
  - Atteso in Spingere o Tirare 1,5 m: «La cascata vivente può scegliere se spingere o tirare la creatura quando la colpisce.» (senza code inglesi).
- **Aapoph Squamagranito** (Aapoph Granitescale).
  - Passi: cerca «Aapoph» e apri «Aapoph Squamagranito».
  - Atteso in Veleno degli Uomini Serpente: «(Veleno) Tiro salvezza di Tempra CD 22 Durata massima 6 round Stadio 1 1d4 danni da veleno e Infiacchito 1 (1 round) Stadio 2 2d4 danni da veleno e Infiacchito 1 (1 round)…»; i dadi 1d4 e 2d4 restano cliccabili.
- **Custode Divino di Pharasma** (Divine Warden of Pharasma).
  - Passi: cerca «Custode Divino» e apri quello di Pharasma.
  - Atteso in Distruzione Divina: inizia con «(Divino, Spirito) Quando il custode divino è ridotto a 0 PF, erutta energia divina in un'emanazione di 9 m, infliggendo 7d6 danni spirituali.» e finisce con «Fallimento critico: come fallimento, ma la creatura diventa Infiacchita 2 e Stupefatta 2.»
- **Manticora (Coda di Aculei)** (Manticore, Quill Tail).
  - Passi: cerca «Manticora» e apri «Manticora (Coda di Aculei)».
  - Atteso in Raffica di Spuntoni: contiene «queste devono trovarsi entro 6 m l'una dall'altra» e «Una creatura può liberarsi se Forza lo spuntone o Fugge; in entrambi i casi con CD 23.»
- **Mi-Go** (ultima creatura).
  - Passi: cerca «Mi-Go» e apri la scheda.
  - Atteso in Sviscerare: contiene «Successo critico: il bersaglio subisce 6d6 danni taglienti, è Rallentato 1 per 1 round e diventa Maldestro 1, Infiacchito 1 o Stupefatto 1 (a scelta del mi-go) per 24 ore.» e «Fallimento critico: il bersaglio non subisce danni.»
- **Automa Inseguitore** (Stalker Automaton), incoerenza da vedere.
  - Passi: cerca «Automa Inseguitore» e apri la scheda.
  - Atteso oggi: due capacità entrambe intitolate «Balzo Astrale» (Astral Blink e Astral Pounce): da decidere (vedi «Incoerenze»).

## Non verificato

- Nessuna verifica nel browser.
- Non ho reso con `actionTextIt` tutte le azioni delle 75 creature: le guardie confermano chiavi uniche e non orfane, non che ogni scheda mostri ogni azione in italiano.
- Non lanciati la suite completa, `test:isolated` per intero e gli audit (controlli del coordinatore).
- Advisor non consultato.

## Lezione nuova / Candidato strumento

- Candidato hook/lezione: il conteggio dei vitest del brief va filtrato sui `node.exe` (`Get-CimInstance Win32_Process -Filter "Name='node.exe'" | ? CommandLine -match 'vitest'`), altrimenti conta sé stesso.
- Lezione: in `creatures-mc-texts/tNN.it.json` la voce #k sta alla riga k+7 (l'apertura `"names": {` occupa tre righe): nei brief ai sottoagenti va dato il numero giusto o, meglio, l'ancora sul testo.
- Candidato strumento (già proposto in T1-T4): un'opzione `--glossario` dell'estrattore con nomi di Colpi, tratti, azioni e incantesimi citati e i gemelli per testo; `prep.ts` di questo lotto ne fa una parte (gemelli per somiglianza di parole) e si può portare nel repo.
- Candidato strumento: `abilityNameIt` dà lo stesso nome a due capacità della stessa creatura (Astral Blink / Astral Pounce): una guardia «nomi uguali nella stessa creatura» l'avrebbe vista.

## Misure

- Inizio 16:08 (4/12); estrazione committata alle 16:09:36; traduzione committata alle 16:43:36 (34 minuti, quattro parti da 46 voci in sequenza); correzioni alle 16:44:45; attesa del PC libero e guardie mirate fino alle 16:58; `test:guardie` 17:04:45-17:10:12; poi `check:delegato`, report e PR (fine circa 17:15).
- Caratteri: 55.454 inglesi → 62.798 italiani.

## Revisione della PR #474 (0 alte, 0 medie, 2 basse)

- **B1** (t05:27, Organo d'Acqua Infinita del grodair): «1 gallone / 5 galloni per round» → «circa 4 litri / circa 19 litri per round». Grep su tutto t05 (`gallon`, `galloni`, `pint`, `ounce`, `once`, `oncia`): nessun'altra misura.
- **B2**, tratti minuscoli nel testo come nel resto del file: t05:116 «il tratto mentale»; t05:145 «con il tratto uditivo o sonoro». Un grep di «tratt[oi] + maiuscola» su t05 non trova altro (i tratti tra parentesi all'inizio restano maiuscoli).
- **Fuori PR:** Returning Starknife = «Coltello Stellare Ritornante» (`equipment.it.json:4032`, era «Stellacoltello Ritornante»); nella descrizione della stessa arma in `equipment-combat.it.json` «con lo stellacoltello» → «con il coltello stellare». Grep su tutto il repo (fuori da `src/data/pf2e`): nessun «stellacoltell…» rimasto.
- Graveknight non toccato (lo corregge un'altra sessione).

## Nomi approvati dall'utente (riferiti dal coordinatore)

- I 9 termini nuovi restano come nel file.
- **Astral Blink = «Lampo Astrale»** (Astral Pounce resta «Balzo Astrale», `lotto-1:227`): `src/data/translations.ts:1208` (talento, era «Balzo Astrale»; `innateSpellSources.ts:697` diceva già «Lampo Astrale») e i tre rimandi nel testo di Astral Pounce in t05 (#76). La capacità dell'Automa Inseguitore prende il nome dal talento (`abilityNameIt` → `getContentNameIt('feat')`), quindi ora le due capacità si chiamano «Lampo Astrale» e «Balzo Astrale». Grep di «Balzo Astrale» fuori da `src/data/pf2e`: resta solo `lotto-1:227` (Astral Pounce). Nessuna descrizione in `feats.it.json` lo citava.
- **Smell magic = «fiuto della magia»** nella riga dei sensi (`src/utils/monsterRowsIt.ts`, tabella `SENSE_NAMES_IT`, era «fiutare la magia»), come l'intestazione «Fiuto della Magia». Nessun test la controllava: aggiunto un caso in `monsterRowsIt.test.ts` («darkvision; smell magic (imprecise) 60 feet» → «scurovisione; fiuto della magia (impreciso) 18 m»).
- Glossario non toccato (lo aggiorna il coordinatore all'unione).
- Incoerenza «Astral Blink / Astral Pounce» della sezione sopra: risolta.

Controlli dopo revisione e nomi (con 0 vitest sul PC):
- guardie mirate (`creatureTextGuards`, `creatureChunks`, `creatureTextEffettiIt`, `creatureTextKey`, `creatureTextsFl`, `summonTexts`, `nomiDuplicati`, `glossarioVietati`, `caratteriSospetti`): 9 file verdi;
- `monsterRowsIt`, `monsterRowsItScan`, `creatureTextGuards`, `nomiDuplicati`, `glossarioVietati`, `creatureTextEffettiIt`: 5 file verdi;
- `npx tsc -b`: 0 errori;
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<8 file>"`: VERDE.
- `test:guardie` non rilanciato dopo queste correzioni (solo testi e una voce di tabella, coperti dalle guardie mirate).
