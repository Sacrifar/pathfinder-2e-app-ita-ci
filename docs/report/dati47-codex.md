# Banco dati, lotto delle 47 segnalazioni

## Esito

Ramo `claude/codex-dati47`. Modifiche locali, nessun commit. I numeri di riga rimandano ai manuali TXT locali. Le citazioni brevi sono dalle description JSON. Per le fonti assenti indico esplicitamente la verifica indiretta.

Corrette 46 voci su 47, di cui 14 alte, 24 medie e 8 basse. Nove verifiche sono indirette. Resta aperto B1645, gravità alta. Le 20 eccezioni legittime sono invariate.

## File e comportamento

- In `src/data/`, `pf2e-loader.ts` e `errataSystem.ts` conservano le categorie e correggono gli aumenti. In `src/utils/`, `spellHeightening.ts` usa il grado effettivo e `spellText.ts` traduce lo spargimento. In `src/components/common/`, `GlobalDiceDisplay.rollPlans.ts` e `GlobalDiceDisplay.tsx` separano i tiri nella finestra.
- In `src/data/`, corretti `i18n/{spells,feats,equipment}.it.json`, `familiarAbilitiesIt.ts`, `heritageDescriptionsIt.ts` e `translations.ts`. In `src/utils/featInlineDamage.ts` la distanza del lancio segue la Forza del personaggio.
- In `src/certificazione/dati/`, aggiornati `danni.test.ts` ed `eccezioni.ts`. In `src/audit/`, tolto da `formulas.audit.test.ts` e `formulas.baseline.json` l’unico caso ammesso di formula di danno illeggibile, Purging Toxins. Il conteggio ammesso scende a zero.
- Prove aggiornate in `GlobalDiceDisplay.tiriDalTesto.dom.test.tsx`, `nomiInglesi.test.ts`, `spellConditionalPersistent.test.ts`, `qaTestiRicontrollo.test.tsx` e `spellDamageHeightenE15.test.ts`. Documentazione in `docs/BUG-REGISTRO.md`, `docs/MAPPA-APP.md` e questo report.

### Danni e aumenti di grado

| Voce | Causa | Riscontro con la fonte | Correzione |
|---|---|---|---|
| Dehydrate | B1640 | Rage of Elements 8264 ss., «persistent fire damage increases by 3d6» | 4d6 persistenti al 3° e al 4°, poi +3d6 ogni due gradi |
| Teeth to Terror | B1640 | #181 assente, «persistent mental damage increases by 1d4», Player Core pp. 406, 445 sul persistente | Al 5° separati 4d4 immediati e 2d4 persistenti, senza moltiplicatore automatico |
| Blinding Foam | B1640 | Firebrands 5678, «persistent acid damage increases to 2d6» | All’8° 9d10 e 2d6 persistenti con tiri distinti anche ×2 e ×3 |
| Dimensional Excision | B1640 | #212 assente, «persistent bleed damage by 1d10», Player Core pp. 409 e 445 sul sanguinamento | Al 10° 16d10 e 3d10 persistenti separati |
| Acid Splash | B1641 | Core Rulebook assente, «plus 1 splash acid damage», Player Core p. 292 e Player Core 2 sulla categoria | 1 da spargimento al 1°, 2 al 5°. Resta anche il persistente solo sul critico |
| Exploding Earth | B1641 | Rage of Elements 6578, «but not the splash damage» | Al 4° solo 6d6 moltiplicabili, 2d6 a parte |
| Percussive Impact | B1641 | Firebrands 5856, «1d4 sonic splash damage» | Al 5° solo 8d8 moltiplicabili, 2d4 a parte |
| Purging Toxins | B1642 | Divine Mysteries 19981, «equal to the spell's rank» (level nel TXT, riferito all’incantesimo) | Formula risolta al grado base e al lancio, 3 al livello 5 e 6 all’11 |
| Breath of Life | B1643 | Player Core p. 319, «Heightened (+2) The healing increases by 1d8» | 5d8 al 6°, 6d8 al 7° |
| Wall of Ice | B1643 | Player Core p. 367, «crossing a destroyed section increases by 1d6» | 2d6 al 6°, 3d6 al 7° |
| Gluttonous Growth | B1643 | Howl of the Wild 3914, «when you Sustain the spell increases by 2d6» | 6d6 al 6°, poi +2d6 per grado |
| Theatrical Throwdown | B1644 | Feybound 3617, «Heightened (+1) The damage increases by 1d6» | 9d6 al 6° |
| Tacky Pine Sap | B1644 | Impossible Magic 12079, «persistent fire damage increases by 1d6» | 2d6 persistenti al 4°, ogni due gradi |
| Lost Things Returned | B1644 | Feybound 5326, «is increased by 1d10» | 6d10 al 5°, poi +1d10 per grado |

Il loader e i gradi fissi usano la stessa resa delle categorie. La finestra mantiene la formula intera per i clic successivi. La parte separata non consuma le spunte del danno diretto. Le tre voci senza libro specifico beneficiano delle stesse correzioni generali, senza introdurre valori individuali. Il banco ricalcola gli aumenti dei sei casi verificati dal paragrafo inglese, senza importare la tabella delle correzioni.

## Voci lasciate

- B1645, Elemental Annihilation Wave. Rage of Elements riga 3973 rinvia a Secrets of Magic p. 102, riga 9924 e seguenti. Il TXT dà +2d6 ogni due gradi. Il JSON dice «3d6 bludgeoning and 1d6 fire» e i dati strutturati aggiungono 1d6 per tipo. Nessuna modifica, scarto conservato in attesa di Archives of Nethys.

## Test visti rossi prima del fix

`GlobalDiceDisplay.tiriDalTesto.dom.test.tsx`, gruppo «danno da catalogo nella finestra dei dadi», sette rossi. `danni.test.ts`, confronto EN e IT, sei aumenti diversi dal testo. Il primo giro ha anche segnalato EPERM in scrittura sulla cache preesistente, ripetuto con `--no-cache`. Le prove storiche `spellDamageHeightenE15` e `spellConditionalPersistent` richiedevano il tipo ordinario per lo spargimento. Aggiornata solo la categoria, lasciando intatte le quantità e la progressione.

In `qaTestiRicontrollo.test.tsx` rossi Lightning Needles, Impose Order a 10, 13, 17 e 20 e distanza di Whirling Throw. La soglia inferiore di Impose Order era già verde.

Nel primo controllo di chiusura, `GlobalDiceDisplay.manualRoll.test.ts` non riusciva a verificare le traduzioni delle etichette dei nuovi tiri. Più variabili locali avevano nome `key`. La nuova variabile si chiama `separateDamageKey`, verificabile staticamente senza cambiare la prova.

## Testi italiani

| Voce | Causa | Riscontro con la fonte | Correzione |
|---|---|---|---|
| Impose Order (Infernal Pactbreaker) | B1646 | Cheliax, Infernal Inheritance 9517, «6d6 at 20th level» | Ripristinata la formula nel primo tiro, 2/3/4/5/6d6 ai livelli base/10/13/17/20 |
| Charhide Goblin | B1647 | Player Core p. 55, `@Check[flat\|dc:5]` | CD 10, ridotta a 5 con aiuto adeguato |
| Lightning Needles | B1648 | Tian Xia Character Guide 8445, «until the end of their next turn», `1d4[persistent,electricity]` | Fine del prossimo turno delle vittime, persistente con acqua e TS fallito |
| Temporal Ward | B1649 | #173 assente, «Thievery check to disable it», Player Core pp. 246–247 e riga 13460 su Disattivare, glossario § Abilità | Furto |
| Fan Buckler | B1649 | Shining Kingdoms 11944, «Deception DC of the wielder» | Inganno |
| Familiar of Enticing Negotiation | B1650 | Divine Mysteries 20751–52 e 20769, Dark Archive Remastered 12289, «single enemy per round» | Rimossa l’immunità, conservato il limite per round |
| Absorb Familiar | B1651 | Player Core p. 214, «Perception» CD 20 | Prova per Individuare, empatia e concentrazione |
| Tattoo Transformation | B1651 | Grand Bazaar 2174, «Perception» CD 20 | Stessa prova, empatia e concentrazione |
| Animate Object | B1652 | Player Core 30023–30 e 30042 ss., tabella «Creature Creation Rituals» | 1.080–45.000 mo |
| Create Mycoguardian | B1652 | #193 assente, stessa tabella «Creatures Creation Rituals» verificata in Player Core | 1.080–45.000 mo |
| Bacchanalia | B1652 | Dark Archive Remastered 11166–11224, «10,000 people» | 1.000 e 10.000 persone |
| Cloudborne Haven | B1652 | Impossible Magic 13777 ss., «keystone increases to 22,000 gp» | 22.000 e 100.000 mo |
| Create Demiplane | B1652 | War of Immortals 7044, «20,000 gp» | 20.000 mo |
| Imprisonment | B1652 | War of Immortals 7101–03, «2,000 gp», «6,000 gp» | 2.000 e 6.000 mo |
| Raise Runelord | B1652 | #219 assente. Solo convenzione numerica degli importi «3,000 gp» fino a «20,000 gp» confrontata con War of Immortals 9364, 9092, 7137 e 7044 | 3.000, 5.000, 10.000 e 20.000 mo |
| Animal Repellent (Minor) | B1653 | Treasure Vault Remastered 3416 ss., «up to 10 feet square» | 9 m² |
| Animal Repellent (Lesser) | B1653 | Stesso passo, stessa superficie | 9 m² |
| Animal Repellent (Moderate) | B1653 | Stesso passo, stessa superficie | 9 m² |
| Animal Repellent (Greater) | B1653 | Stesso passo, stessa superficie | 9 m² |
| Animal Repellent (Major) | B1653 | Stesso passo, stessa superficie | 9 m² |
| Instant Fortress | B1653 | Core Rulebook assente, «10-foot-square vertical shaft». Misura verificata con Player Core riga 290 e Treasure Vault Remastered 6541 | Pozzo di 9 m² |
| Miraculous Paintbrush | B1653 | Treasure Vault Remastered 6541, «10-foot-square, two-dimensional surface» | 9 m² |
| Quickmelt Slick (Greater) | B1653 | #176 assente, «10-foot-square area». Stessa verifica geometrica di Instant Fortress | 9 m² |
| Freeze Ammunition | B1653 | Treasure Vault Remastered 2729, «5-foot-square surface» | 2,25 m² |
| Cryomister (Major) | B1654 | Guns & Gears Remastered 4658, «20-by-20-foot space» | 6 m per 6 m |
| Mat of Resilience | B1654 | #209 assente, «20-foot by 5-foot line», Player Core 32963–69 sulla larghezza | 6 m per 1,5 m |
| Signal Whistle | B1655 | Player Core 22418, «half a mile» | 750 m |
| Recall Familiar | B1655 | Player Core 16648, «within 1 mile» | 1,5 km |
| Massacre | B1656 | Player Core 26357 ss., «additional @Damage[30[void]]» | Una sola occorrenza per le vittime, restano i 30 per l’incantatore |
| Essence Overflow | B1657 | Draconic Codex 13299, «At 8th level and every 2 levels thereafter» | Ripristinata la frase sul +1d6 |
| Whirling Throw | B1658 | Player Core 2 p. 123, riga 7640, «10 feet, plus 5 feet × your Strength modifier» | Comando ripristinato, distanza calcolata in scheda tramite `evaluateRuleNumber` e `formatDistance` |
| Adopt Persona | B1659 | Hellfire Dispatches 2337, «Your tattoo helps you create a temporary cover» | La voce delle azioni usa Adottare una Persona come il talento |

Per le voci senza TXT dedicato il confronto è limitato alla regola comune, alla convenzione di scrittura o all’unità da tradurre. Nessun nuovo costo, dado o requisito ricavato da un manuale diverso. Il banco confronta per ID i testi inglesi completi e i valori italiani.

## Altri lettori controllati

- Righe, dettaglio, incantesimi innati, stampa e lancio passano da `getHeightenedSpellData`, `getDisplayedSpellDamage`, `resolveSpellDamage`, `localizeSpellDamage` e `buildSpellRollData`. `spellVariants` gestisce varianti specifiche. `spellFlatDamage` e `spellModifications` escludono le parti separate dai bonus diretti. `spellFailurePersistent` conserva i tiri condizionali. `parseSpellstrikeDamage` filtra già le due categorie per Colpo Magico e Colpo Mistico. Verificati anche i pulsanti dei Colpi, le bombe e la sessione GM. Il percorso delle bombe è già separato, come in Player Core 2 riga 17191.
- Nel catalogo degli incantesimi tre fonti con categoria splash e una sola formula di danno strutturata con il grado. Ricontrollati anche i testi di talenti e oggetti. Privacy Ward Fulu (Hallway) dice «10 square feet», quindi conserva 0,9 m². L’unico comando di distanza in piedi con il modificatore di Forza trovato è Whirling Throw. Verificati `descriptionWithEffectiveFrequency`, `characterActions`, `parseDescriptionBlocks`, le tabelle dei costi rituali, le descrizioni del famiglio e del retaggio, il censimento dei nomi e la stampa delle azioni.

## Checklist

1. Rosso prima della correzione, parziale. Le prove nuove fallivano sui difetti, il banco precedente li registrava nominalmente.
2. EN e IT, sì. Riutilizzate le etichette dei tiri esistenti.
3. Interfaccia italiana, sì. Glossario, misure metriche e censimento nomi.
4. Slug e ID, sì per Whirling Throw.
5. Soglie, sì. Danno dal grado base al 10° e Impose Order ai passaggi di livello.
6. Pannello situazionale, non applicabile.
7. Inventario, non applicabile.
8. Desktop e mobile, finestra condivisa verificata nel DOM. Dimensioni reali non verificate.
9. Doppia applicazione, sì. Formula iniziale, tiri separati e tiri condizionali distinti.
10. Conteggi, sì. 46 scarti rimossi, uno conservato, 20 eccezioni legittime invariate.
11. Manuali, parziale. Fonti e limiti indicati nelle tabelle.
12. Giro di critica, sì. Clic alternati, persistenza delle opzioni, cambio di Forza, gradi intermedi. Corrette le vecchie aspettative di Acid Splash.
13. Estensione ad altri oggetti, nessuna voce individuale aggiunta.
14. Area, prove mirate e censimenti. Esclusi gli audit e le suite pesanti.
15. Percorsi del dato, vedi lettori controllati.
16. Collisioni, pulsanti distinti per parte e moltiplicatore, nome condiviso fra azione e talento.

## Comandi eseguiti

- Vitest con uno o due fork, un processo alla volta e cache disattivata. Primo giro integrato di 29 file, 551 prove verdi, 98,84 s. Include banco dati, danni, tiri, censimenti di oggetti e nomi, prove sui testi, bombe e Colpi.
- Secondo giro su 38 file dopo aver spostato la separazione delle formule in `planSpellDamage`, 2.140 prove verdi e una saltata in `classFeatureDescriptionsIt.test.ts`, 133,33 s. Include i titoli dei pulsanti, la finestra dei dadi, gli incantesimi innati, le traduzioni e le scansioni dei testi. I giri si sovrappongono.
- Primo `npm run check:delegato -- --base HEAD --allow …` sui 25 file, senza audit, rosso. Mancava `fast-check` nel worktree e falliva il controllo delle etichette. Ripetuti i 44 file con log ridotti insieme al resto del banco dati, al registro, alle bacchette e a `exemplarExtras`. In 128,37 s, 558 prove verdi e il solo errore sulle etichette.
- Per rispettare il limite di due fork anche nello script di chiusura, usata una configurazione temporanea nello scratchpad tramite `NODE_OPTIONS`. Vitest senza cache, cache TypeScript nello scratchpad. Al secondo giro TypeScript legge le dichiarazioni di `fast-check` 5.0.1 dal worktree `doppio-1-codex` in sola lettura, con `pure-rand` 8.4.2, versioni del lockfile. Nessuna installazione o modifica agli script del progetto.
- Secondo `npm run check:delegato -- --base HEAD --allow …` sui 25 file, senza audit, **ESITO: VERDE**. TypeScript senza errori, ESLint senza errori né nuovi avvisi su 18 file (sette avvisi già sulla base), fixture QA verde e 44 file di test verdi. `git diff --check` pulito. Rimossi dallo scratchpad configurazione, script temporaneo e cache TypeScript. Le cache preesistenti del progetto sono invariate.
- `test:guardie` non eseguito. Nessuna PR prevista. Il conteggio preventivo dei processi con CIM è stato negato, anche la richiesta di autorizzazione non è andata a buon fine.

## Da ricontrollare nel browser

Su desktop a 1440 px e mobile a 375 px, aprire Incantesimi, poi la finestra dei dadi. Con Exploding Earth al 4° verificare che Critico e Triplo moltiplichino solo 6d6 e che i 2d6 da spargimento abbiano un pulsante separato. Con Blinding Foam all’8° controllare la leggibilità dei pulsanti dei 2d6 persistenti dopo un tiro dei 9d10 diretti. Le due formule sono coperte dai test DOM. Per gli aumenti ogni due gradi, la fixture `U1-animista-L16.json` contiene Wall of Ice, da provare al 6° e al 7°.

## Non verificato

Nessuna suite completa, build, audit completo, CI o sessione nel browser. Nessun CSS modificato. La verifica manuale di Elemental Annihilation Wave resta al coordinatore.

## Decisioni richieste

Per B1645 resta da verificare su Archives of Nethys l’incremento di ciascun tipo di danno ogni due gradi. Il brief riserva questa verifica al coordinatore.
