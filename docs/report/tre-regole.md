# Tre regole di condizioni e danni

## Esito

Corrette le tre regole sul branch `claude/tre-regole`, base `5d89cbaba`, nessun commit. Banco verde sui tre PG richiesti. Tutte le 14.023 chiavi giudicate dall'oracolo coincidono.

## File e comportamento

1. **Maldestro e Sovraccarico**. [Player Core p. 442 con errata](https://2e.aonprd.com/Conditions.aspx?ID=61), pp. 400–401 e 443. Il manuale locale (riga 33912) dice «checks», il JSON aggiornato di Clumsy dice «Dexterity-based rolls and DCs». Encumbered concede «Clumsy 1». Thief (pp. 166–167, `class-features/thief.json`) permette «add your Dexterity modifier to the damage roll instead of your Strength modifier» in mischia con arma o attacco senz'armi accurato. La penalità segue la caratteristica del danno. Di due penalità di stato vale la peggiore. I tiri a distanza senza caratteristica restano invariati.
2. **Accurata e Infiacchito**. [Player Core p. 282](https://2e.aonprd.com/Traits.aspx?ID=602) e [p. 443](https://2e.aonprd.com/Conditions.aspx?ID=71). «You can use your Dexterity modifier instead of your Strength modifier on attack rolls». Enfeebled include «Strength-based damage rolls». L'attacco automatico confronta i modificatori dopo le penalità delle condizioni, conservando For a parità. Restano le scelte manuali e la caratteristica separata per il danno. La riga mostra il totale d'attacco senza etichetta della caratteristica.

3. **Cerbottana e Inno Coraggioso**. [Player Core p. 280](https://2e.aonprd.com/Weapons.aspx?ID=424), [p. 370](https://2e.aonprd.com/Spells.aspx?ID=1763), [pp. 405–406](https://2e.aonprd.com/Rules.aspx?ID=2301). La cerbottana ha base 1 perforante (`blowgun.json`, `dice: 1`, `die` vuoto). L'Inno per un round dà «a +1 status bonus to attack rolls, damage rolls, and saves against fear effects». Foundry azzera i dadi e applica comunque i modificatori (`src/data/module/system/damage/weapon.ts` 105 e 445). Fra bonus dello stesso tipo vale il più alto. Le rune di colpo e la progressione automatica non generano dadi su una base fissa.

| Regola | App, righe in `src/utils/` | Banco e oracolo, righe in `src/certificazione/` |
|---|---|---|
| Danno Des | `pf2e-math.ts` 353–356, 654–656, 686, `strikeData.ts` 127 | `strati/situazioni.ts` 268–274, 283, 291, `oracolo/condizioni.ts` 46–49 |
| Accurata | `pf2e-math.ts` 319–335 e 400–404, `strikeData.ts` 112–121 | `strati/situazioni.ts` 253–267, 321–325, `strati/tiriSituazioni.ts` 447–450. L'oracolo confrontava già i due attacchi. |
| Base fissa | `pf2e-math.ts` 545–547, 566, 599–616, 650, 692–695, `strikeDamageSources.ts` 42–50, `damageBreakdown.ts` 127–140, 325–327, 499–509, `weaponCalculations.ts` 79–80, `strikeRuleDice.ts` 30–40 | `strati/situazioni.test.ts` R15, `oracolo/tipi.ts` 26–28 e 70–71, `oracolo/calcola.ts` 138–139, 163, 193–204 |

Altri lettori controllati: `getStrikeLine` e `getStrikeRows`, `WeaponsPanel` anche con `touchControls`, `buildWeaponStrikeViews`, `getStrikeExistingBonuses` e tiro da `GlobalDiceDisplay`. Letti anche l'anteprima delle opzioni, `getGripWeaponDamage`, `getStrikeRuleDice`, `investigatorDeviseStratagem` e `battleFormView` (Colpo proprio con dado). Nessun cambiamento ai componenti.

**Altra base fissa provata**. Fiala di Acido inferiore, `acid-flask-lesser`, «1 acid damage, 1d6 persistent acid damage, and 1 acid splash damage». Il bonus riguarda il Colpo, persistente e schizzo restano separati. La Specializzazione nelle Armi (`weapon-specialization`) dice «You deal an additional 2 damage with weapons and unarmed attacks in which you are an expert». `sf2StrikingUnDado.test.ts` 241–246 prima pretendeva 1 per il Guerriero esperto al 12° anche dopo la specializzazione. Adesso richiede 3, con e senza runa. Al 6° la cerbottana resta a 1.

## Test visti rossi prima del fix

- `WeaponsPanel.treRegole.dom.test.tsx` ha riprodotto tutti e tre gli errori in italiano, in stampa, riga e tiro. Pugno del Thief +4 anziché +2 ai danni, Pugno del Ladro con For +5 e Des +4 a +6 anziché +7 per colpire, cerbottana con Inno a 1 anziché 2.
- `damageBreakdown.test.ts` ha riprodotto gli stessi tre errori su stocco e cerbottana. Nel banco, N1 non richiedeva le tre variazioni, il Pugno perdeva 2 e R15 segnalava il +1 mancante. Nell'oracolo mancavano i due delta ai danni Des e la base fissa. Il confronto delle caratteristiche dell'attacco era già corretto nell'oracolo.

- Riferimenti delle prove. `WeaponsPanel.treRegole.dom.test.tsx` 65, 76 e 86. `damageBreakdown.test.ts` 89, 101 e 163. `sf2BonusFisso.test.ts` 153 prima imponeva `null` anche per la base 1, ora lo riserva a una formula illeggibile. `strati/situazioni.test.ts` N1, accurata e R15 (mantenute le simulazioni di guasto). `oracolo/situazioni.test.ts` Clumsy 2 ed Encumbered, `oracolo/calcola.test.ts` 43. Tutte queste prove sono poi passate.

- Caso limite aggiuntivo, `oracolo/situazioni.test.ts` 128. Thief con For +3, Des +4 e Maldestro 2. Nel primo giro il confronto automatico era circoscritto all'attacco. Il correttivo 1 supera questa scelta. L'oracolo cambiava anche la caratteristica del danno e dava −1. Il primo intervento in `oracolo/profili.ts` 49–55 manteneva il danno Des a −2 mentre l'attacco passa a For e perde 1. `oracolo/situazioni.ts` 4 documenta il limite. `docs/MAPPA-APP.md` 225–227 registra i lettori.

## Comandi eseguiti

Vitest da `node node_modules/vitest/vitest.mjs run` con `--poolOptions.forks.minForks=1` e `--poolOptions.forks.maxForks=2` (1 per le parti 3 e 37). Un comando alla volta. Piano del seme 1 verificato con vite-node e script di sola lettura nello scratchpad.

| PG | CERT_PARTE su 57 | numeri, situazioni, scheda | viste IT/EN | testi | scarti scheda | durata |
|---|---:|---|---:|---:|---:|---:|
| rogue-06 Avenger | 5 | 44 + 18 + 13 verdi | 40 | 23.861 | 0 | 114,56 s |
| rogue-04 Thief | 3 | 44 + 18 + 13 verdi | 40 | 24.873 | 0 | 119,80 s |
| bard-01 Enigma | 37 | 44 + 18 + 13 verdi | 40 | 22.889 | 0 | 125,19 s |

- `--config vitest.cert.config.ts` con i tre file `src/certificazione/strati/{numeri,situazioni,scheda}.cert.test.ts`. I casi per PG di situazioni sono nel test dei numeri. Il terzo file controlla venti livelli per lingua.
- Stessa configurazione con `CERT_ORACOLO=1 CERT_ORACOLO_SEVERO=1 CERT_ORACOLO_PG=rogue-04,rogue-06,bard-01` e `src/certificazione/confronto/oracolo.cert.test.ts`. Verde in 56,80 s, 14.023 uguali, 2.096 mascherate, 594 fuori dominio, zero differenze, assenze, discordanze o avvisi. Nessun import dell'app nell'oracolo.

- Vitest mirato su Colpi, condizioni, danni, oracolo, confronto e situazioni, incluse le regressioni su Doppia Classe e varianti. Superati 2.133 test su 2.133 in 113 file, 114,68 s.
- `npm run test:guardie` ha concluso in 692 s con esito verde. Superati 6.048 test principali, 195 negli audit inclusi nel comando e 14 nei file isolati. In totale 6.257 superati e 35 saltati dalla suite.
- `npx eslint` sui 20 file TypeScript e TSX modificati, `npx tsc --noEmit -p tsconfig.json` e `git diff --check` superati.
- Ho eseguito separatamente i controlli statici di `check:delegato` tramite `scripts/check-delegato-lib.mjs`. Superati i controlli su perimetro dei 22 file, report, residui di debug e test esclusivi o disattivati, aspetto e parità delle traduzioni. Gli 11 test vicini individuati rientrano nel giro mirato. Il comando integrale imposta tre fork anche con `--no-tsc` e supera il limite di due del brief.

## Checklist

1. **Rosso prima del fix**. Sì per ciascuna regola, sia unità sia DOM. Il caso inverso nell'oracolo era già verde. Critico e non regressioni aggiunti dopo.
2. **EN e IT**. Nessuna stringa nuova nell'app. DOM in italiano e scheda nelle due lingue.
3. **Nomi inglesi**. Nessuna nuova etichetta.
4. **Slug e ID**. Condizioni per slug nei test dell'app e ID Foundry nel banco. Nessun rilevatore nuovo.
5. **Livello**. Controlli dal 1° al 20° e specializzazione sotto e sopra la soglia. Nessun aggiornamento dello stato.
6. **Pannello situazionale**. Nessuna riga aggiunta.
7. **Inventario**. I dati calcolati restano nei lettori.
8. **Desktop e mobile**. Stesso pannello nei test DOM con e senza controlli touch.
9. **Doppia applicazione**. Controllati il cumulo in `combineSelectedBuffs`, i modificatori già presenti nella finestra, l'Inno, il bonus manuale e le rune.
10. **Riscontro del report**. Righe verificate sui file e risultati ricavati dai comandi.
11. **Manuale**. Fonti e casi limite sopra. Controllato anche il critico da 4 senza dadi. Le durate continuano a dipendere dalle condizioni e dagli effetti attivi.
12. **Advisor**. Non disponibile.
13. **Altri oggetti**. Fiala di Acido e specializzazione sopra. Nessuna nuova regola per singolo oggetto.
14. **Area**. Ricerca per funzioni, nomi e slug, comprese le aspettative precedenti sulla base fissa.
15. **Lettori**. Elencati sopra.
16. **Collisioni e doppioni**. Verificate le fonti della penalità di stato e il mantenimento delle chiavi dei Colpi. Nessun cambio a salvataggi o traduzioni.

## Advisor

Nessuna consultazione, strumento non disponibile.

## Da ricontrollare nel browser

Nessuna modifica di layout. Verifiche DOM con happy-dom sul pannello e sulla finestra reali. Nessun browser avviato.

## Non verificato

Niente suite completa, build, audit autonomi, `tsc -b` o giro intero. I copioni scelti non impugnano la cerbottana. Il confronto automatico riceve il Pugno dall'adattatore esistente. La cerbottana è provata direttamente con il Bardo del banco, con l'ingresso indipendente dell'oracolo e nel DOM.

## Decisioni richieste

Nessuna.

ESITO: regole corrette 3 su 3, banco riallineato sì, oracolo riallineato sì, guardie verdi sì

## Correttivo 1

PR #821, punta iniziale `80e68841c`, confronto con `5d89cbaba`. Le decisioni qui sotto aggiornano quelle del primo giro.

**K10**. Prima della modifica alla griglia ho misurato tutte le 764 celle con un fork. Solo `m.pugnale.atk|indebolito2` differiva (−1 invece di −2). In modalità estesa il Ladro si fermava prima della misura con For 10 anziché 12. In `src/audit/k10Lib.ts:77–80` ho sottratto l'aumento iniziale dalla Des del Ladro per ottenere esattamente i punteggi dichiarati. In `k10Matrix.ts:102–107` il Pugnale accurato ora passa a Des +2 quando For scende da +3 a +1 (regola 2, PC pp. 282, 443). Danno −2 invariato. In `k10Matrix.known.ts` il conteggio corretto era già zero per entrambe le modalità e resta zero.

### Scelta della caratteristica

**C-B1** — Il racket Thief consente la scelta sul danno in mischia con arma accurata («you can add your Dexterity modifier to the damage roll instead of your Strength modifier», PC pp. 166–167, righe 12983–12984). In `src/utils/pf2e-math.ts:363–412` il confronto comprende i modificatori applicabili a ciascuna alternativa. L'attacco e il danno sono indipendenti. A parità rimane For. Per le prove con una condizione isolata, `src/certificazione/strati/situazioni.ts:257–291` controlla anche il passaggio da una voce di caratteristica all'altra. L'oracolo valuta entrambe le opzioni in `oracolo/profili.ts:52` senza importare l'app.

Rosso in `damageBreakdown.test.ts:105–122`, stocco con For +3, Des +4 e Maldestro 2, danno 1d6+2 invece di 1d6+3. Anche banco e oracolo applicavano −2 anziché −1. Verde con For +3, anche nel dettaglio della finestra. Provato il caso inverso con Infiacchito 2. `strati/situazioni.test.ts:477–489` rileva ancora un danno alterato di −2.

**R3** — Accurata permette di usare Des per colpire (PC p. 282, riga 21637). Il Mutageno di Argento Vivo Moderato dà +2 di oggetto ai «Dexterity-based attack rolls» per 10 minuti (PC2 p. 290, riga 17749). In `pf2e-math.ts:316–356,428–448` il confronto usa gli stessi selettori e lo stesso cumulo del tiro, compresi potenza, progressione automatica ed effetti dell'arma. La scelta manuale prevale. Per il danno, `conditionModifiers.ts:827–830` seleziona anche i modificatori specifici di For o Des. L'allineamento comprende `types/character.ts`, `recalcModifiers.ts`, `strikeData.ts`, `damageBreakdown.ts`, `investigatorDeviseStratagem.ts` e `strati/tiriSituazioni.ts`.

Rosso in `WeaponsPanel.treRegole.dom.test.tsx:88–99`, stocco del Thief con il mutageno e Maldestro 2, attacco +6 e danno 1d6+2. Verde in stampa, riga e tiro con +7 per colpire (Des) e 1d6+3 ai danni (For). In `damageBreakdown.test.ts:124–143` il bonus sintetico +2 ai soli danni Des porta il modificatore da +2 errato a +4. Provati anche la concorrenza della runa +2 e il cumulo con un'altra penalità di stato.

**R5** — Distorto dalla Furia applica Ingrandire di 4° rango salvo rinuncia (War of Immortals p. 39, righe 1776–1779, JSON `warped-by-rage` e `enlarge`). In `grantedConditions.ts:119–121` l'immanenza concede Maldestro 1. `exemplarImmanence.ts` conserva la logica di attivazione e perde le sei penalità separate. La condizione effettiva segue così lo stesso percorso di quelle manuali, concesse e derivate da Sovraccarico. Resta distinto il bonus di stato di Ingrandire ai danni in mischia.

Rosso in `exemplarImmanence.test.ts:244–255` sul personaggio a doppia classe, nessuna condizione e 0 ai danni Des. Verde con −1, −2 con Maldestro 2 manuale e 0 dopo rinuncia. Verificata anche la discesa di livello senza perdere la scelta. I test di area hanno poi segnalato le sei vecchie voci nella fixture. Aggiornati `exemplarLabelsIt.test.ts`, `__fixtures__/qaFixturesO3S2.ts` e `scripts/qa/fixtures/O3S2-esemplare-spunte-L12.json`. Il confronto delle fixture è tornato verde.

### Danni e dadi

**C-B2** — Per contare i dadi dell'arma (PC p. 406, righe 31244–31248) la convenzione per la base fissa positiva è quella di Foundry confermata dal coordinatore. `strikeRuleDice.ts:4–14` distingue il conteggio per le regole dai dadi da lanciare. Lo usano i privilegi in `pf2e-math.ts:687` e `strikeDamageSources.ts:27–44`. Il calcolo è indipendente dai lettori per evitare importazioni circolari.

Rosso in `damageBreakdown.test.ts:189–206`, il privilegio leggeva 0 sia per la cerbottana sia per la Redpitch Bomb (Major), la cui descrizione separa i 4 danni diretti dal persistente e dallo spargimento. Verde con 1 in entrambi i casi e zero dadi effettivamente tirati. Con un implemento impugnato, il Taumaturgo aggiunge «2 additional Damage per weapon damage die» (`implements-empowerment`), totali 3 e 6 in formula e dettaglio.

**R4** — Anche `weaponOptionalModifiers.ts:264`, `strikeData.ts:336`, `fighterStrikeModifiers.ts:29`, `swashbucklerStrike.ts:36`, `eldritchArcherFeats.ts:31`, `printStrikes.ts:66` e `weaponDiceText.ts:17` usano `countStrikeRuleDice`. Fonti per i lettori del Guerriero e dello Spadaccino, `advantageous-assault` (PC p. 144, riga 11303) ed `exemplary-finisher` del Ginnasta («double the number of weapon damage dice», PC2 p. 162, riga 9905).

Rosso nello stesso test, il tratto Forceful aggiunto per la prova dava +4 sulla bomba, il lettore del Guerriero restituiva 0 e mancava la spunta del Ginnasta. Verde con +1, 1 e +2 rispettivamente su entrambe le armi.

**R1** — Prima della modifica ho letto i 21 JSON senza danno diretto. I quattro gradi di `glue-bomb` usano un «harmless explosive mechanism» che riduce la Velocità (PC2 p. 285, riga 17374). `bioluminescence-bomb` emette luce. I quattro gradi per famiglia di `atrophy-bomb`, `spider-satchel`, `steelscour` e `tallow-bomb` producono danni persistenti rispettivamente da vuoto, veleno, acido e fuoco, con spargimento dove previsto. Questi effetti restano separati dal danno diretto.

`strikeRuleDice.ts:4–6`, `pf2e-math.ts:558–560,623–626`, `strikeDamageSources.ts:74–82`, `strikeData.ts:126`, `damageBreakdown.ts` e `weaponStrikeView.ts:79` escludono base, dadi e modificatori diretti quando manca il danno. `GlobalDiceDisplay.tsx:989–1005` disabilita i tre pulsanti senza formula. Rosso con Inno, «1 bludgeoning» sulla Bomba di Colla e tiri abilitati. Verde con riga vuota e tutti e tre disabilitati (`WeaponsPanel.treRegole.dom.test.tsx:139–149`). Anche con un bonus manuale, nessuna base per l'intero gruppo in `damageBreakdown.test.ts:209–220`.

**R2** — `PF 2e - Player Core.txt`, p. 406, Damage Rolls, righe **31226–31227**. Se le penalità portano il danno di un attacco a zero o meno, si infligge 1. Il minimo si applica prima della moltiplicazione. `pf2e-math.ts:561`, `weaponStrikeView.ts:79–96` e `damageBreakdown.ts:326–328,510–516` lo applicano al fisso. Il critico era già corretto. La prova ha invece mostrato un errore anche nel tiro ordinario con dado e nel ricalcolo 3D. Ora usano lo stesso minimo di `diceFormula.ts:32–54` in `useDiceRoller.tsx:325` e `rollFrom3DResults.ts:168`. `GlobalDiceDisplay.tsx:667` contrassegna il tiro dei danni del Colpo. I tiri per colpire restano esclusi.

Rosso con cerbottana 1−2 e con 1 sul d4 del Pugno e penalità −2, risultato −1. Verde con 1 per entrambi, anche dopo l'atterraggio del dado 3D, e 2 sul critico della cerbottana. Prove in `damageBreakdown.test.ts:222–233` e `WeaponsPanel.treRegole.dom.test.tsx:101–124`.

La prima correzione applicava il minimo troppo presto con un extra di +3 o una spunta di +3 su 1−2. Nuovo rosso in `WeaponsPanel.treRegole.dom.test.tsx:120–137`, 4 anziché 2 e 8 anziché 4 sul critico con extra. `types/dice.ts:22–24,66` e `thrownStrike.ts:16` conservano la formula prima del minimo quando serve. `GlobalDiceDisplay.tsx:644–647,902–908` passa la formula alla stessa funzione per l'anteprima e il tiro. Verde con 2 e 4. Il danno senza extra resta 1 e il suo critico resta 2.

### Banco, oracolo e glossario

**R6** — `src/certificazione/strati/situazioni.ts:282–290` richiede entrambe le letture di `statusDamage` e `buffDamage` quando si attende una penalità. Rosso in `situazioni.test.ts:470–475`, nessuno scarto eliminando `statusDamage` sia prima sia dopo. Anche il primo tentativo con `manca` lasciava vuoto l'elenco interrogato. Verde con `richiedi`, la chiave persa compare negli scarti di copertura. Verificati anche la caratteristica a zero e il caso del Thief che cambia caratteristica.

**R7** — `src/certificazione/oracolo/calcola.ts:239–240` giudica pari a zero il numero dei dadi e le facce quando l'app li trasmette per un'arma senza dado. In assenza delle chiavi non pretende nuove misure. Rosso in `calcola.test.ts:43–59`, entrambe fuori dominio. Verde con valore atteso 0. In `confronto/confronto.test.ts:12–20` nessuna assenza per la base 1 e due differenze distinte iniettando 1d4.

**R8** — Inno Coraggioso conferisce per un round «a +1 status bonus to attack rolls, damage rolls, and saves against fear effects» (`courageous-anthem`, PC p. 370). In `oracolo/calcola.test.ts:43–59` i valori attesi sono indipendenti dal codice di calcolo. Ho tolto temporaneamente i due addendi `+ inno` in `calcola.ts:163,196`. Rosso su entrambi gli attacchi, 5 anziché 6 con la cerbottana e 6 anziché 7 con incantesimi. Ripristinati gli addendi, verde su entrambi, sul danno 1 → 2 e sulla CD ferma a 16.

**R9** — Riscontro testuale sul diff complessivo contro `5d89cbaba`, secondo `docs/GLOSSARIO-IT.md:161`. Prima risultavano dieci occorrenze nei test di `damageBreakdown` e una in `strati/situazioni.test.ts`, oltre alla griglia e alla documentazione. Aggiornati i testi con Infiacchito e Maldestro, inclusi `k10Matrix.ts:75–83`, `docs/MAPPA-APP.md` e il report. Ricerca finale per parola intera su tutti i file del lotto, zero occorrenze. Le chiavi tecniche storiche della matrice restano stabili.

### Verifiche del correttivo

- Test di area con Vitest, massimo due fork. In 302 file, 7.876 prove superate e 32 saltate. Altri 33 file adiacenti con 870 prove superate.
- `src/audit/k10Matrix.audit.test.ts` con un fork. Normale, 10 prove verdi in 86,01 s. Con `AUDIT_FULL=1`, 12 prove verdi in 91,21 s. Ricontrollati i due JSON, 602 e 764 celle rispettivamente, zero differenze, zero variazioni dei dadi.
- Banco con `vitest.cert.config.ts`, un fork, `CERT_PARTI=57`, parti 5, 3 e 37. Per ogni PG sono passati 44 test di numeri, 18 di situazioni e 13 di scheda. Su 40 viste IT/EN per PG, zero scarti. `rogue-06` Avenger, 23.861 testi in 130,55 s. `rogue-04` Thief, 24.873 testi in 132,73 s. `bard-01` Enigma, 22.889 testi in 137,37 s.
- Confronto severo sugli stessi PG con `CERT_ORACOLO=1`, `CERT_ORACOLO_SEVERO=1`, `CERT_ORACOLO_PG=rogue-04,rogue-06,bard-01`. In 60,84 s, 14.023 misure giudicate tutte uguali, 2.096 mascherate e 594 fuori dominio. Zero differenze, assenze, discordanze o avvisi.
- Dopo l'ultimo intervento su R2, ripetute 727 prove in 60 file, tutte verdi, incluse le otto DOM di `WeaponsPanel.treRegole`. I tre copioni e il confronto severo precedono questa rifinitura. I tre PG non impugnano la cerbottana.
- `npm run test:guardie` verde in 640 s. Superate 6.048 prove principali, 195 negli audit inclusi e 14 negli isolati. Totale 6.257 superate e 35 saltate dalla configurazione.
- ESLint su tutti i 45 file TS/TSX del lotto, zero errori e quattro avvisi `react-refresh/only-export-components`. Gli export segnalati in `GlobalDiceDisplay.tsx:131,227,235` e `useDiceRoller.tsx:95` sono invariati rispetto a `5d89cbaba`. `npx tsc --noEmit -p tsconfig.json` concluso senza errori.
- `git diff --check 5d89cbaba` pulito. Controlli statici di `scripts/check-delegato-lib.mjs` superati su 48 file, comprese parità delle traduzioni, area, aspetto, residui e sezioni del report. I 62 file di prova associati sono tutti nei giri eseguiti, compreso `situazioni.cert.test.ts` nel banco. Verificata anche `qaFixtures.test.ts`. Il comando integrale `check:delegato` imposta tre fork anche con `--no-tsc`, quindi ho eseguito i controlli separati entro il limite di due.

Altri lettori controllati: riga e stampa dei Colpi, pannello con controlli touch, dettaglio, anteprima e tiro con spunte, critico, dadi 3D, conteggio per proprietà e capacità, munizioni, Doppia Classe e varianti. Nessuna modifica alle scelte salvate o ai JSON di Foundry.

Nessuna suite completa, build, `tsc -b`, CI, giro intero del banco o browser. Da ricontrollare nel browser a 1440 e 375 px il pannello Armi e i pulsanti dei danni nella finestra di tiro. Nessun commit, push o cambio di branch.

Ripetuto K10 sul codice definitivo dopo R2 e le guardie. Normale, 10 prove verdi in 100,80 s. Completa, 12 prove verdi in 107,66 s. Nei due JSON la cella del Pugnale ha atteso e osservato −1. Zero scarti su 602 e 764 celle, nessun cambio dei dadi.

ESITO: rilievi corretti 11 su 11, K10 verde sì, guardie verdi sì

## Correttivo 2

PR #821, branch `claude/tre-regole`, partenza `2cbff798a`, confronto con `5d89cbaba`. Il primo giro verde dei sei file mirati ha superato 140 prove in 51,19 s.

### Test visti rossi prima del fix

- **R10**. In `WeaponsPanel.treRegole.dom.test.tsx` la prima ricerca della spunta nell'intera pagina selezionava quella di un altro Colpo. Circoscritta la ricerca alla finestra, il tiro con Stratagemma dava +9 invece di +7. Ora dà +7 come la riga e il tiro ordinario. In `investigatorDeviseStratagem.test.ts` con Maldestro 2 e Istupidito 1 la spunta valeva sempre +2. Ora vale +1 senza runa e +3 con potenza +2. `attackContribution` in `pf2e-math.ts` calcola totale e modificatori per la caratteristica effettiva. `strikeData.ts` e `investigatorDeviseStratagem.ts` li usano per attacco ordinario e sostituzione. `situationalEffects.ts` e `optionalRollStore.ts` fanno competere le altre spunte con i bonus rimasti. Selettori in `types/character.ts` e `recalcModifiers.ts`. PC2 p. 103, riga 6448, `devise-a-stratagem` dice «you can add your Intelligence modifier to your attack roll instead of your Strength or Dexterity modifier». Resta la spunta per tiro. Argento Vivo Moderato vale solo per «Dexterity-based attack rolls» (PC2 p. 290, riga 17749).
- **R3**. `strati/situazioni.test.ts` con Argento Vivo, stocco e Pugno dava sei scarti. Il banco pretendeva For e −1. In `strati/situazioni.ts` confronto le due alternative a partire dalla scheda iniziale con potenza, effetti e penalità. Ora esige Des e −2, intercetta ancora il −1 simulato. Fonti di Accurata e del Thief nel primo giro.
- **R6**. Nello stesso test del Thief con Maldestro 2, eliminando entrambe le letture di `statusDamage:fist-0` gli scarti erano vuoti. `verificaPenalita` richiede entrambe le misure anche nel passaggio a For. Ora esce lo scarto di copertura atteso.
- **R11**. `WeaponsPanel.treRegole.dom.test.tsx` mostrava «+1d6 Attacco Furtivo» sulla Bomba di Colla. `weaponOptionalModifiers.ts` esclude le spunte di solo danno diretto dopo aver separato gli altri tiri. Verde anche con `atrophy-bomb-lesser`, «1d4 persistent void damage and 1 void splash damage», che conserva entrambi i pulsanti. `glue-bomb-lesser` ha un «harmless explosive mechanism» (PC2 p. 285, riga 17374). Il danno di precisione di `sneak-attack` è extra. Il banco in `strati/tiriSituazioni.ts` continua a chiedere le spunte applicabili.
- **R12**. `strati/situazioni.test.ts` dava due scarti sul fisso, NaN contro 3 e NaN contro 0. `strati/numeri.ts` legge il segno iniziale di `-1+4 piercing` e segnala separatamente l'assenza del tiro. `strati/tiriSituazioni.ts` controlla anche la presenza della formula e `strati/situazioni.ts` distingue il tiro assente da un tiro con modificatore zero. Verde anche simulando un danno spurio sulla Bomba di Colla, che il banco respinge.
- **R13**. `oracolo/calcola.test.ts` dava 3 senza Inno, 4 con Inno e una variazione di −2 con Infiacchito. In `oracolo/calcola.ts` e `oracolo/profili.ts` senza dado né base fissa il danno resta zero in tutti e tre i casi. Attacco +1 con Inno. Nessun import dell'app nell'oracolo.
- **N1**. PC2 p. 79, righe 4938–4940. `giants-stature` dice «gaining the … Clumsy 1 condition until you stop raging». [Maldestro con errata, PC p. 442](https://2e.aonprd.com/Conditions.aspx?ID=61). In `barbarianFeatEffects.test.ts` mancava la condizione e lo stocco del Barbaro con seconda classe Ladro Thief dava +14 e 7 danni fissi. Verde con +13 e 6, CA 21, Riflessi +13 e abilità Des +3/+11/+11 come prima. `featSupplementRules.ts` concede la condizione con GrantItem in memoria, letta da `grantedConditions.ts` e `withDerivedConditions` come Distorto dalla Furia. `barbarianRage.ts` spegne la scelta di taglia alla fine della Furia. Provati slug con apostrofo e ID, livello 6 → 5 → 6, Maldestro manuale 2 e fine Furia.

### Riscontri sul codice

| Rilievo | Modifica | Prova |
|---|---|---|
| R10 | `pf2e-math.ts` 336–393, `strikeData.ts` 109–115, `investigatorDeviseStratagem.ts` 106–120, `optionalRollStore.ts` 33, `situationalEffects.ts` 1864, `recalcModifiers.ts` 153–156, `character.ts` 642 | `investigatorDeviseStratagem.test.ts` 31, `WeaponsPanel.treRegole.dom.test.tsx` 102 |
| R3 | `strati/situazioni.ts` 258–305 | `strati/situazioni.test.ts` 224, 239 |
| R6 | `strati/situazioni.ts` 307–313 | `strati/situazioni.test.ts` 534 |
| R11 | `weaponOptionalModifiers.ts` 388–392, `strati/tiriSituazioni.ts` nel controllo delle spunte di classe | `WeaponsPanel.treRegole.dom.test.tsx` 152, 161 |
| R12 | `strati/numeri.ts` 182–194, 816, `strati/situazioni.ts` 154, `strati/tiriSituazioni.ts` 359, 415 | `strati/situazioni.test.ts` 251 e prova dell'Inno R15 |
| R13 | `oracolo/calcola.ts` 197–204, `oracolo/profili.ts` 48, 90 | `oracolo/calcola.test.ts` 61 |
| N1 | `featSupplementRules.ts` 275, `barbarianRage.ts` 391 | `barbarianFeatEffects.test.ts` 125 |

Altri lettori controllati: riga, stampa e finestra del Colpo, attacco e danno con tratti, rune, effetti e scelta manuale, spunte armate, anteprima e tiro, controlli touch, condizioni derivate, CA, Riflessi, abilità Des, Doppia Classe, varianti, banco e oracolo. Aggiornata `docs/MAPPA-APP.md` nelle sezioni 2.1 e 2.4.

### Verifiche del correttivo 2

- Altre due prove rosse e poi verdi. R3 con penalità di stato −3 ai danni Des già attiva, `statusDamage` non deve perdere altri 2. R12 con un delta generico di +1 ai danni, la Bomba di Colla deve restare a 0 e la cerbottana passa da 3 a 4.
- Vitest con massimo due fork. Nel giro di 401 file, 400 verdi e una prova rossa su 12.015 (33 saltate). Il nuovo caso dell'Inno passava una lista vuota di spunte, perdendo quelle contro la paura su Tempra, Riflessi e Volontà. Ho passato le spunte effettive come nel banco. Ripetuto l'intero file con altri 35 vicini, 907 prove verdi su 907 in 61,84 s. Incluse nel giro di area le prove dell'Investigatore, delle condizioni, delle armi e delle fixture QA.
- K10 in `vitest.audit.config.ts` con un fork. 10 prove verdi in 84,00 s e 12 con `AUDIT_FULL=1` in 90,23 s. Nei due JSON 602 e 764 celle, zero scarti e zero cambi dei dadi, variazione −1 per il Pugnale con Infiacchito 2.
- Banco con `vitest.cert.config.ts`, un fork e `CERT_PARTI=57`. Per ciascun PG, 44 prove di numeri, 18 di situazioni e 13 di scheda. Nessuno scarto sulle 40 viste IT/EN di ciascuno.

| PG | Parte | Testi | Durata |
|---|---:|---:|---:|
| rogue-06 Avenger | 5 | 23.861 | 121,36 s |
| rogue-04 Thief | 3 | 24.873 | 127,28 s |
| bard-01 Enigma | 37 | 22.889 | 150,57 s |

- Confronto severo sugli stessi tre PG con `CERT_ORACOLO=1`, `CERT_ORACOLO_SEVERO=1` e `CERT_ORACOLO_PG=rogue-04,rogue-06,bard-01`. In 60,06 s, 14.023 chiavi giudicate tutte uguali, 2.096 mascherate, 594 fuori dominio. Zero differenze, assenze, discordanze o avvisi.
- Primo giro di `npm run test:guardie` rosso in 576 s. `ruleFields.audit.test.ts` ha contato 61 campi `inMemoryOnly` anziché 60. Il lettore dei GrantItem dei talenti deriva la condizione dal predicato e non usa quel campo. Rimosso dalla sola regola aggiunta, senza cambiare la soglia. Dopo questa pulizia, 184 prove verdi su 184 in 9 file, 53,69 s, incluse due asserzioni aggiuntive per escludere sia il salvataggio della condizione sia il vecchio modificatore. K10, i tre copioni e il confronto severo precedono questa pulizia e non usano Statura del Gigante.

- `npm run test:guardie` verde in 647 s. 6.048 prove principali, 195 negli audit inclusi e 14 isolate. Totale 6.257 superate e 35 saltate dalla configurazione. Tutte le 25 prove di `ruleFields.audit.test.ts` sono verdi.
- ESLint sui 53 file TS e TSX del diff contro `5d89cbaba`, zero errori e quattro avvisi `react-refresh/only-export-components` su export invariati in `GlobalDiceDisplay.tsx` 131, 227 e 235 e `useDiceRoller.tsx` 95. `npx tsc --noEmit -p tsconfig.json` e `git diff --check 5d89cbaba` superati.
- Controlli statici di `scripts/check-delegato-lib.mjs` su 56 file del diff, compresi perimetro, sezioni, residui, aspetto e parità delle traduzioni. Verificati i 71 file di prova associati, inclusi i due del banco e `qaFixtures.test.ts`. Come nel primo correttivo ho eseguito separatamente i controlli di `check:delegato` perché il comando integrale imposta tre fork e il brief ne consente al massimo due.

### Checklist del correttivo 2

1. Sì, ogni rilievo ha una prova rossa e poi verde. I controlli aggiuntivi su salvataggio e vecchio modificatore sono successivi.
2. N.a., nessuna stringa UI nuova. Finestra provata in italiano e banco nelle due lingue.
3. Sì, riusati i nomi tradotti di azioni e condizioni.
4. Sì, Statura del Gigante con ID Foundry e slug del loader con apostrofo.
5. Sì, discesa sotto il 6° livello e risalita con la scelta conservata.
6. Sì, nessuna nuova riga nel pannello. Rimosse le spunte di solo danno diretto dove manca il tiro.
7. Sì, condizione derivata e modificatori del tiro restano fuori dall'inventario.
8. Sì, pannello comune con e senza controlli touch. Nessun CSS modificato.
9. Sì, coperti il cumulo con potenza, la spunta di oggetto, il valore manuale di Maldestro e il limite delle penalità di stato.
10. Sì, riscontri dai file e dai risultati dei comandi sopra.
11. Sì, fonti del primo giro e del correttivo, inclusa la durata fino alla fine della Furia.
12. N.a., Advisor non disponibile.
13. Sì, seconda bomba provata per conservare i due tiri separati. Nessuna tabella per singolo oggetto.
14. Sì, ricerca per nomi, slug, lettori e file vicini. Nessuna aspettativa preesistente allentata.
15. Sì, lettori indicati sopra.
16. Sì, la spunta conserva il suo ID per arma. Controlli su doppie fonti e sul cambio di caratteristica indipendente tra attacco e danno.

### Da ricontrollare nel browser

Controllo supplementare a 1440 e 375 px. Con `scripts/qa/fixtures/Q19b-investigatore-L9.json`, aprire Armi (Offesa sul telefono). Il Pugno parte a +16 e l'Arco Corto con Int manuale a +18. Attivare da +Bonus, Effetti, il Mutageno di Argento Vivo (Moderato). Il Pugno passa a +18 e l'Arco Corto resta a +18. Aprire il Pugno, spuntare lo Stratagemma e tirare per colpire senza penalità per attacchi multipli. Atteso +18, inclusa la competenza +13.

Con `scripts/qa/fixtures/Q29-ladro-rissoso-L5.json`, da Armi usare Aggiungi arma per la Bomba di Colla (Inferiore), impugnarla e aprire il tiro. Atteso attacco disponibile, tre pulsanti del danno disabilitati e nessuna spunta Attacco Furtivo nella finestra. Ripetere con la Bomba d'Atrofia (Inferiore). Restano i tiri separati da 1d4 persistente e 1 di schizzo.

### Non verificato e note operative

Nessun browser, suite completa, build, `tsc -b`, audit generale, giro integrale del banco o CI. Nessun commit, push o cambio di branch. Nessuna decisione richiesta.

Candidato hook per il controllo dei processi prima delle guardie. In sandbox `Get-CimInstance` ha dato accesso negato e la richiesta di autorizzazione non è riuscita. Applicata la procedura di `docs/lezioni/shell-comandi.md` riga 24 con due letture di `Get-Process` per escludere processi pesanti concorrenti.

ESITO: rilievi corretti 7 su 7, guardie verdi sì

## Correttivo 3

PR #821, punta iniziale `8b4443740`, diff contro `5d89cbaba`.

### Test visti rossi prima del fix

- **N2**. PC2 p. 103, riga 6448, `devise-a-stratagem` dice «you can add your Intelligence modifier to your attack roll instead of your Strength or Dexterity modifier». PC2 p. 107, riga 6669, `certain-stratagem` richiede «a Strike that you're adding your Intelligence modifier to … and miss». In `WeaponsPanel.treRegole.dom.test.tsx` il Pugno con Argento Vivo passava da +8 a +7 spuntando lo Stratagemma. In `investigatorDeviseStratagem.test.ts` veniva offerta Int anche a parità. La sostituzione ora richiede un vantaggio effettivo. Il promemoria a zero resta disponibile con Stratagemma Certo senza cambiare le fonti del tiro. La prova DOM R10 usa Int +5 per esercitare ancora una sostituzione vantaggiosa (+7 → +8).
- **N3**. PC2 p. 107, righe 6665–6666, `athletic-strategist` dice «You can also use your Intelligence modifier instead of Strength for the Athletics check when you substitute your Devise a Stratagem roll». PC pp. 443 e 446, righe 34017–34019 e 34226–34229, Infiacchito penalizza le prove For, Istupidito quelle Int. In `investigatorVials.test.ts` la spunta dava sempre +1. Ora dà +3 con Infiacchito 2, +2 se c'è già un −1 di stato su Atletica e scompare con Istupidito 1 o 2. `hydra-mutagen` concede «a +3 item bonus to all Intelligence- and Wisdom-based skill checks» per 10 minuti. Con +2 di oggetto su Atletica la sostituzione vale +2 e con un'altra spunta di oggetto +4 il guadagno complessivo è +3. Verdi 208 prove in 7 file, comprese le prove DOM di N2.
- **R6**. PC p. 406, righe 31261–31271. L'Arco Corto non somma una caratteristica al danno, ma riceve i bonus di stato. In `strati/situazioni.test.ts` il banco non rilevava la perdita di entrambe le letture di `statusDamage:arco`, né il +1 dell'Inno registrato come 0. Ora richiede entrambe le misure e confronta il saldo di bonus e penalità. Le due prove sintetiche preesistenti di Inno e magia includono anche la misura di stato.
- **R12**. PC p. 406, righe 31220–31227. `effect-weapon-tampered-with-success` dice «a -2 circumstance penalty to attack rolls and damage rolls with that weapon» fino all'inizio del prossimo turno dell'Inventore o a Interagire. `courageous-anthem` concede «a +1 status bonus to attack rolls, damage rolls, and saves against fear effects» per un round. Rosso in `strati/situazioni.test.ts` su `inno/damage:tubo` e `inno/fisso/damage:tubo`, entrambi +1 contro 0. Si parte dal valore prima del minimo. 1 − 2 + 1 dà 0, portato a 1. Con +3 si arriva a 2, prima il banco attendeva 4. Verdi tutte le 64 prove del file, compresi i guasti simulati.
- **R14**. Interpretazione adottata per l'extra personalizzato «on a hit». Player Core p. 292, righe **22460–22466**, una bomba si lancia con un Colpo a distanza e può produrre solo effetti. PC p. 418, righe **32135–32140**, un Colpo a segno risolve il danno secondo l'arma. PC p. 406, righe **31231–31248**, i dadi aggiuntivi con una fonte propria restano distinti dal conteggio dei dadi dell'arma. PC p. 409, righe **31468–31476**, la precisione aumenta il danno indicato dell'attacco. PC2 p. 285, riga **17374**, `glue-bomb-lesser` parla di «a harmless explosive mechanism» e «When you hit a creature with a glue bomb». Il bersaglio può dunque essere colpito anche senza ricevere danno dalla bomba. Il manuale non disciplina il campo personalizzato dell'app. Ho considerato un importo positivo con tipo proprio come effetto autonomo del colpo a segno. Un bonus al tiro, la precisione, zero e un valore vuoto o negativo da soli non generano danno. Nessuna runa, specializzazione o dado proprio della bomba. Il critico raddoppia l'extra ordinario (PC p. 407, righe 31321–31342).
- Rosso in `damageBreakdown.test.ts`, `WeaponsPanel.treRegole.dom.test.tsx` e `strati/situazioni.test.ts`. Stampa, riga e formula vuote, tipo contundente con un 1d4 da fuoco rimasto nelle etichette. Verde con 1d4 da fuoco una volta sola, 1 sul risultato minimo del dado e 2 sul critico. Il fisso personalizzato di 3 da fuoco compare anche da solo. 101 prove verdi in 3 file. Altri due rossi simulando nel banco un cambio del tipo in freddo e la scomparsa dello stato nel controllo dei selettori.
- Ultimo confronto con `misura(pg)` in `strati/situazioni.test.ts` 294 e 328. Nel percorso dei talenti la stampa perdeva il valore prima del minimo e l'origine del solo extra. Visti 4 invece di 2 e 1 invece di 0. Ora le due prove sono verdi anche partendo dalla sola stampa. `misuraSituazione` controlla queste informazioni contro la finestra e la personalizzazione.
- Altri riferimenti letti per i due effetti sono Howl of the Wild p. 110, righe 7674–7675, e Guns & Gears Remastered p. 25, righe 1591–1603. Per R14 ho confrontato anche [Player Core, Damage](https://2e.aonprd.com/Rules.aspx?ID=2301) e [Alchemical Gear](https://roll20.net/compendium/pf2/Alchemical%20Gear).

### File e lettori

I percorsi partono da `src/utils`, salvo indicazione. Le righe si riferiscono al worktree del correttivo.

| Rilievo | Modifica | Prova sul risultato |
| --- | --- | --- |
| N2 | `pf2e-math.ts` 336–376, `investigatorDeviseStratagem.ts` 112–126 | `investigatorDeviseStratagem.test.ts` 41, `components/desktop/WeaponsPanel.treRegole.dom.test.tsx` 102 e 115 |
| N3 | `types/character.ts` 675, `recalcEffects.ts` 113–124, `investigatorVials.ts` 71–90, `pf2e-math.ts` 336–350, `situationalEffects.ts` 1865 e 2189, `optionalRollStore.ts` 33–34 | `investigatorVials.test.ts` 48–67, valore della spunta e cumulo effettivo |
| R6 | `certificazione/strati/situazioni.ts` 71–95, 166–179 e 314–333, `tiriSituazioni.ts` 159–162, 183–199 e 480–481 | `situazioni.test.ts` 251–274 |
| R12 | `damageBreakdown.ts` 39 e 349, `printStrikes.ts` 27 e 62, `certificazione/strati/numeri.ts` 175–177, 807–813 e 826–832, `situazioni.ts` 173 e 326–327, `tiriSituazioni.ts` 162 e 482–484 | `situazioni.test.ts` 275–295 |
| R14 | `strikeDamageSources.ts` 41, 60 e 78–89, `damageBreakdown.ts` 130–139, `weaponStrikeView.ts` 64–65, 100, 119 e 136, `printStrikes.ts` 63, `certificazione/strati/tiriSituazioni.ts` 428–436, `numeri.ts` 175 e 826, `situazioni.ts` 163 e 325 | `damageBreakdown.test.ts` 222, `components/desktop/WeaponsPanel.treRegole.dom.test.tsx` 182, `situazioni.test.ts` 320–348 |

Altri lettori controllati: `getStrikeExistingBonuses`, `getWeaponOptionalModifiers`, `getOptionalRollModifiers` e `stackOptionalBonus` per le spunte. `getStrikeLine` e `formatDamageInline` servono `WeaponsPanel` di `SheetTabContent` e la sezione Offesa del telefono in `DesktopCharacterLayout`. `getStrikeRows` serve stampa e banco. `buildWeaponStrikeViews` passa formula, tipo e dadi a `GlobalDiceDisplay` e al tiro. Il primo extra autonomo compare nella formula e non si ripete in `extraTypedDice`. I test dei dadi includono `useDiceRoller` e `rollFrom3DResults`. Nessun import aggiunto nell'oracolo.

### Verifiche

- Vitest con massimo due fork, comandi in sequenza. Ricerca per nomi e slug di Stratagemma, mutageni, Arma Manomessa, Inno, cerbottana, arco corto e Bomba di Colla, più i lettori di Colpi, danni, condizioni, varianti, Doppia Classe, banco e oracolo. Passate 11.542 prove in 448 file, 32 saltate, 295,82 s. Questo giro precede le ultime due asserzioni su `misura` e il passaggio dei dati dalla stampa.
- Dopo il cambio alla stampa, ripetuti i cinque file di situazioni, dettaglio, caratterizzazione del danno, stampa e DOM dei Colpi insieme ai 34 file associati al diff fuori dalla ricerca precedente. 392 prove verdi in 39 file in 88,01 s. Istantanea del danno invariata. In `vitest.isolated.config.ts` verdi 37 prove in 2 file in 45,95 s (`foundryCreatureToGMMonster` e `monsterRowsItScan`).
- K10 con `vitest.audit.config.ts`, un fork. 10 prove verdi in 98,47 s, 12 con `AUDIT_FULL=1` in 101,72 s. Controllati entrambi i JSON. Zero scarti e nessun cambio dei dadi su 602 e 764 celle. `m.pugnale.atk|indebolito2` ha atteso e osservato −1. Fra le celle non applicabili, 56 e 92 restano classificate come non provate dalla matrice.
- Banco con `vitest.cert.config.ts`, un fork e `CERT_PARTI=57`. Per ciascun PG sono passate 44 prove di numeri, 18 di situazioni e 13 di scheda. Nessuno scarto sulle 40 viste IT/EN di ciascuno.

| PG | Parte | Situazioni | Testi | Durata |
| --- | ---: | ---: | ---: | ---: |
| rogue-06 Avenger | 5 | 69 | 23.861 | 127,19 s |
| rogue-04 Thief | 3 | 70 | 24.873 | 127,85 s |
| bard-01 Enigma | 37 | 71 | 22.889 | 133,20 s |

- Confronto severo in 61,99 s con `CERT_ORACOLO=1`, `CERT_ORACOLO_SEVERO=1` e `CERT_ORACOLO_PG=rogue-04,rogue-06,bard-01`. Tutte le 14.023 chiavi giudicate coincidono. 2.096 mascherate e 594 fuori dominio. Zero differenze, assenze, discordanze o avvisi.
- Prima delle guardie `Get-CimInstance` ha restituito accesso negato e la richiesta di autorizzazione non è riuscita. Come prescritto da `docs/lezioni/shell-comandi.md` riga 24, due letture di `Get-Process` hanno mostrato solo tre processi Node precedenti alla sessione con CPU invariata. Usato `npm.cmd` perché la politica di PowerShell blocca `npm.ps1` privo di firma. La rigenerazione iniziale non ha cambiato i dati.
- `npm run test:guardie` verde in 672 s. 6.048 prove principali, 195 negli audit previsti e 14 isolate. In tutto 6.257 superate e 35 saltate.
- ESLint sui 56 file TS e TSX del diff contro `5d89cbaba`, zero errori e quattro avvisi `react-refresh/only-export-components` già presenti in `GlobalDiceDisplay.tsx` 131, 227 e 235 e `useDiceRoller.tsx` 95. `npx tsc --noEmit -p tsconfig.json` e `git diff --check 5d89cbaba` superati.
- Controlli statici di `scripts/check-delegato-lib.mjs` superati sui 59 file del diff, compresi perimetro, sezioni, residui, aspetto e parità delle traduzioni. Coperti i 72 file di test associati, inclusi i due del banco. Eseguiti separatamente i controlli di `check:delegato` perché il comando integrale imposta tre fork. Il correttivo 3 modifica 21 file rispetto a `8b4443740`, compresi questa sezione e `docs/MAPPA-APP.md`.

### Checklist

1. **Sì.** Visti i cinque difetti in rosso, incluse le regressioni aggiuntive nel percorso di stampa. I controlli negativi nello stesso test proteggono anche comportamenti già corretti.
2. **Sì.** Etichette del dettaglio EN/IT, `1d4 fire` nel test unitario e `1d4 fuoco` in quello DOM. Nessuna nuova chiave UI.
3. **Sì.** Restano la traduzione della spunta e la nota «Stratagemma Certo». Nessuna nuova unità o chiave Foundry a schermo.
4. **Non applicabile a nuovi rilevatori.** Resta la risoluzione esistente dei talenti. Stratega Atletico è provato con slug e `Tu1hOEr6Ko9Df54L`, Stratagemma Certo con slug nei nuovi casi.
5. **Non applicabile a nuove soglie.** Nessun cambio a livello, salvataggi o scelte. Il banco percorre i livelli dei tre PG. Non ho aggiunto un ciclo di livello specifico dell'Investigatore.
6. **Sì.** Nessuna riga aggiunta al pannello. Nella finestra la spunta a zero è riservata alle note in caso di fallimento o fallimento critico.
7. **Sì.** `skillAbility` deriva dall'effetto. Tipo a segno e importo prima del minimo restano nei dati di lettura. Nessuna scrittura in inventario.
8. **Sì per il percorso condiviso.** Desktop e telefono usano `WeaponsPanel`. DOM e banco eseguiti, verifica visiva rimasta al coordinatore.
9. **Sì.** `recalcEffects` espande l'effetto sulle abilità. Stratega Atletico raccoglie la fonte una volta e `stackOptionalBonus` confronta le altre spunte con le fonti effettive. Il primo dado personalizzato non torna negli extra successivi.
10. **Sì.** File, righe e conteggi controllati sul diff e sugli esiti dei comandi.
11. **Sì.** Riferimenti e frasi sopra. Coperti parità, perdita, cumulo, minimo, tiro ordinario e critico, precisione, campo vuoto, zero e negativo. Nessuna modifica alle durate o allo scadere degli effetti.
12. **Non applicabile.** Advisor indisponibile.
13. **Non applicabile.** Nessuna eccezione o lista nuova di oggetti. R14 riguarda la personalizzazione del giocatore su una base assente.
14. **Sì.** Ricerca nell'area e prove associate al diff, comprese `qaFixtures.test.ts` e varianti. R10 è stato aggiornato per provare un guadagno vero. N2 copre a parte la parità e la perdita.
15. **Sì.** Lettori elencati sopra e mappa aggiornata. Nessun cambiamento a incantesimi, danni persistenti o schizzo.
16. **Sì.** Invariati ID delle spunte, chiavi delle righe, dizionari e localStorage. Verificati conteggio dei dadi, fonte ripetuta e cumulo per tipo.

### Da ricontrollare nel browser

Controlli supplementari a 1440 e 375 px in italiano e inglese.

- Armi / Offesa, finestra del Pugno. Questo sostituisce l'ultima istruzione per Q19b del correttivo 2. Con Argento Vivo e parità a +18 non deve essere offerta la sostituzione con Int. Aggiungendo Stratagemma Certo, il promemoria deve lasciare +18 e mostrare le note sull'esito pertinente.
- Abilità, tiro di Atletica con Stratega Atletico, For +3 e Int +4. Con Infiacchito 2 la spunta vale +3, con il solo Istupidito 1 sparisce.
- Armi / Offesa, Bomba di Colla (Inferiore) in Q29. Aggiungere 1d4 da fuoco come danno extra. Riga, dettaglio, stampa e tiro devono mostrare un solo 1d4 da fuoco. Togliendo l'extra tornano disabilitati i tiri del danno diretto.

### Advisor

Nessuna consultazione. Strumento non disponibile.

### Non verificato

Nessun browser, suite completa, build, `tsc -b`, audit generale, giro integrale del banco o CI. Nessun commit, push, stash, reset o cambio di branch. Nessuna decisione richiesta.

ESITO: rilievi corretti 5 su 5, guardie verdi sì

## Correttivo 4

PR #821, branch `claude/tre-regole`, partenza `af9040393`, confronto con `5d89cbaba`.

### Test visti rossi prima del fix

- **X1**. Player Core p. 271, Check Penalty, righe 20843–20850, «Strength- and Dexterity-based skill checks, except for those that have the attack trait». Breastplate, riga 21016, −2 sotto For +3. Player Core 2 p. 107, righe 6665–6666 e JSON `athletic-strategist`, «use your Intelligence modifier instead of Strength for the Athletics check». La spunta parte dal valore generico di Atletica, che include la penalità. In `src/utils/investigatorVials.ts` il confronto delle due caratteristiche usa ora `armorCheckPenaltyForSkill` con l'armatura effettiva. La manovra con Int non subisce la penalità e non occorre un secondo rimborso per il tratto attacco. In `investigatorVials.test.ts` l'Investigatore di 2° con For e Int +2, Infiacchito 2 e Breastplate dava +4. Ora Atletica ordinaria +2 e spunta +4 danno +6. Con For sufficiente o armatura flessibile il totale resta +6. Verdi 49 prove in 3 file.
- Altri lettori controllati: `calculateSkills`, `statContext`, `getOptionalRollModifiers` e `stackOptionalBonus`. La spunta cambia solo la prova selezionata. Verifiche su penalità e CD di difesa senza modificare la scheda base.

- **R15**. Player Core 2 p. 103, righe 6447–6449, e JSON di Devise a Stratagem. Sul primo Colpo contro la creatura scelta entro l'inizio del prossimo turno si usa il d20 già tirato. «You can add your Intelligence modifier to your attack roll instead of your Strength or Dexterity modifier». Usare Int è facoltativo. [Archives of Nethys, Investigator](https://2e.aonprd.com/Classes.aspx?ID=59) conferma questa distinzione anche nel testo aggiornato con il tratto fortuna. Strategic Strike, pp. 104–105, righe 6508 e 6515, «a Strike that adds your Intelligence modifier» per lo Stratagemma. Certain Stratagem, p. 107, riga 6669, «a Strike that you're adding your Intelligence modifier to due to Devising a Stratagem and miss». I due JSON richiedono entrambi Int. Usare il solo d20 con For o Des non dà diritto alla metà del danno. A parità la spunta a zero sceglie davvero Int e ne usa le fonti per il cumulo, anche se Int è già impostata manualmente. La spunta conferma lo Stratagemma su quel Colpo. Se Int peggiora il tiro automatico, niente spunta d'attacco né nota. Il tiro manuale separato dei danni dopo un mancato rimane disponibile per chi ha tirato al tavolo.
- In `investigatorDeviseStratagem.test.ts` e nel DOM di `WeaponsPanel.treRegole.dom.test.tsx` compariva la nota mantenendo Des +2 con Argento Vivo +2 contro Int +3. A parità il bonus di oggetto su Des assorbiva un'altra spunta da +2, che ora conta su Int. Aggiornata l'aspettativa del correttivo 3 su questo caso. In `strikeOutcomeNotes.test.ts` la prova delle traduzioni usava punteggi ricostruiti che non garantivano Int. Ora imposta Int 18, For e Des 10, conservando entrambe le asserzioni.
- Altri lettori controllati: `getWeaponOptionalModifiers`, `stackOptionalBonus`, `OptionalModifierTicks`, `buildCheckRollDegree`, `GlobalDiceDisplay` e i finalizzatori sul mancato. La nota resta associata all'attacco selezionato per fallimento e fallimento critico.

- **R12**. Player Core p. 406, righe 31220–31227, e p. 409, righe 31470–31477. La precisione incrementa il danno dell'attacco prima di applicare il minimo di 1. `blowgun.json` ha `dice: 1` e nessun dado, «used for shooting blowgun darts». La stampa distingue `1 piercing +2 precision`. Il tiro corretto da 3 (6 sul critico) era già verde nel DOM. In `strati/situazioni.test.ts` il banco leggeva 1 prima del minimo e prevedeva 2 col bonus di +1. Ora misura 3 e prevede 4, di cui 2 di base e 2 di precisione.
- Altri lettori controllati: `getStrikeRows`, `misura`, `deltaDanno`, `applicaDelta`, `controllaEffetto`, `verificaSelettori` e `misuraSituazione`. Controllati anche la cerbottana penalizzata con Inno e i danni extra con dado. La misura `damage` resta quella del primo termine.

- **R16**. Questa lettura sostituisce R14 del correttivo 3 e la decisione iniziale del correttivo 4. Player Core p. 292, righe 22460–22472. Il lancio di una bomba è un Colpo a distanza. Lo schizzo ha un’esclusione esplicita dal raddoppio. Player Core p. 407, «Doubling and Halving Damage», righe 31321–31345. Il critico raddoppia il danno normale con modificatori, bonus e penalità. I benefici specifici del critico si aggiungono dopo. Il campo personalizzato è dell’app. L’importo a segno con tipo proprio costituisce il danno del Colpo. Riceve anche il minimo di 1 dopo il cumulo (p. 406, righe 31220–31227).
- Player Core p. 409, righe 31468–31477. La precisione aumenta il danno dell’attacco e ne usa il tipo. Resta identificabile per le immunità. Da sola non crea un danno di base. Il JSON `sneak-attack` include «a ranged weapon attack» contro un bersaglio impreparato e «an extra 1d6 precision damage» (pp. 166–167, righe 12989–13004). La spunta del Ladro al 7° dà 2d6. `weapon-specialization` dà «an additional 2 damage with weapons and unarmed attacks in which you are an expert» (p. 167, righe 13045–13050). `courageous-anthem` dà «a +1 status bonus to attack rolls, damage rolls, and saves against fear effects» per un round (p. 370, riga 28482).
- Player Core 2 p. 285, riga 17374 e JSON `glue-bomb-lesser`, «a harmless explosive mechanism» e «When you hit a creature with a glue bomb». Senza importo positivo con tipo proprio, niente danno diretto né spunte di danno. Il primo dado valido, altrimenti il primo fisso positivo, determina il tipo e compare una volta. Si conserva così la priorità già usata per più extra. I dadi dell’arma restano zero. Schizzo e persistente conservano i tiri separati.
- Rosso nel DOM con il Ladro di 7° e l’Inno. La riga mostrava 1d4 da fuoco, mancava Attacco Furtivo e i tre pulsanti davano 1. Verde con `1d4+3 fuoco` in riga e stampa. Con Attacco Furtivo spuntato e tutti i dadi a 1 si ottengono 6, 12 e 18. Sul critico i due importi 3 da fuoco e 2 da freddo diventano 6 e 4 separati. Verde anche il minimo prima del critico, 2, e con la spunta da +3, 3. Nel dettaglio 3 da fuoco con stato +1, −1 e −2, circostanza −2 e precisione +2 dava 3. Ora il saldo dei modificatori è −3 e la formula è `0+2`.
- Altri lettori controllati: `getStrikeDamageSources`, `calculateDamageBreakdown`, `formatDamageInline`, `getStrikeRows`, `getStrikeExistingBonuses`, `getWeaponOptionalModifiers`, `getGripWeaponDamage`, `countStrikeRuleDice`, `buildWeaponStrikeViews`, `pickStrikeView`, `resolveWeaponStrike`, anteprima, tiro, ricalcolo 3D e registro. Eliminato il percorso di tiro separato. I pulsanti usano il moltiplicatore ordinario.

- **N4**. Il banco esclude dai modificatori solo i Colpi senza tiro diretto. `soloExtra` indica la provenienza del danno. Rosso sul Bardo con Bomba di Colla da 3 e Inno, ancora 3 e nessuna misura di stato. Verde con 4, +1 all’attacco e +1 di stato ai danni. Due guasti simulati verificano che il banco segnali sia un danno fermo a 3 sia la perdita della spunta dell’Inno a monte della finestra. Per il dado da fuoco il delta dell’Inno era zero e ora è +1 anche dalla sola stampa.
- Nell’oracolo al 7° il Ladro dava 0 di modificatore sul dado e 3 sul fisso, con e senza Inno. Ora dà 2 e 5 senza Inno, 3 e 6 con Inno. Restano 1d4 e il tipo effettivo, nessun dado sul fisso. L’oracolo usa i propri profili e le proprie tabelle di competenza, senza importare l’app.
- Altri lettori controllati: `misura`, `misuraSituazione`, `verificaDannoColpo`, `verificaSelettori`, `controllaEffetto`, `verificaPenalita`, `applicaDelta`, `profilo`, `calcola`, `esitoDi` e `variazioni`. Incrociando R12 e N4 ho visto altri quattro falsi scarti. Con 3 − 5 + 2 di precisione, la riga mostra il minimo 1 e nasconde la precisione. Con l’Inno il totale resta 1 ma la riga distingue −1 e +2 di precisione. La stampa conserva la precisione nascosta per permettere al banco di verificare entrambi i passaggi.

### File e percorsi verificati

Righe del correttivo nel worktree, percorsi relativi a `src/` salvo la mappa.

| ID | Implementazione | Prove |
| --- | --- | --- |
| X1 | `utils/investigatorVials.ts:81–94` | `utils/investigatorVials.test.ts:52–63` |
| R15 | `utils/investigatorDeviseStratagem.ts:113–123` | `utils/investigatorDeviseStratagem.test.ts:41–57`, `utils/strikeOutcomeNotes.test.ts:75–76,147`, `components/desktop/WeaponsPanel.treRegole.dom.test.tsx:115–140` |
| R12 | `utils/printStrikes.ts:30,56–57,67`, `certificazione/strati/numeri.ts:174–181,189–204,814–820,835–840`, `certificazione/strati/tiriSituazioni.ts:390–395` | `certificazione/strati/situazioni.test.ts:297–311,359–374`, `components/desktop/WeaponsPanel.treRegole.dom.test.tsx:262–274` |
| R16 | `utils/pf2e-math.ts:589–600,614,650,664–667,728,743`, `utils/strikeDamageSources.ts:41,78–90`, `utils/damageBreakdown.ts:83,127–144`, `utils/strikeData.ts:112`, `utils/weaponOptionalModifiers.ts:388`, `utils/weaponStrikeView.ts:99,120` | `utils/damageBreakdown.test.ts:209–248`, `components/desktop/WeaponsPanel.treRegole.dom.test.tsx:181–260` |
| R16 | `types/dice.ts:25–26,68`, `utils/thrownStrike.ts:16`, `utils/weaponDamageLabel.ts:4–29`, `components/common/GlobalDiceDisplay.tsx:655–663,898–900,993–1009` | Stesso DOM, `utils/weaponDamageLabel.test.ts:16–20` |
| N4 | `certificazione/strati/tiriSituazioni.ts:159,433–455`, `certificazione/strati/numeri.ts:175–181,835`, `certificazione/strati/situazioni.ts:163,325`, `certificazione/oracolo/tipi.ts:29–30`, `certificazione/oracolo/profili.ts:48–56`, `certificazione/oracolo/calcola.ts:197–215` | `certificazione/strati/situazioni.test.ts:336–405`, `certificazione/oracolo/calcola.test.ts:71–88` |

- R15 sostituisce la decisione N2 del correttivo 3. Nel DOM a parità mancava l'indicazione di Int perché `OptionalModifierTicks` mostra `source`. Ora la fonte indica Int anche a +0. L'ID resta invariato.
- R16. Se l’ultimo attacco della stessa arma ha un esito noto di mancato, i tre pulsanti del danno a segno sono disabilitati. Senza esito noto il tiro resta manuale. Un test di cambio lingua ha trovato «freddo» nel registro inglese dopo un tiro in italiano. Le etichette del tiro ordinario conservano entrambe le lingue.
- N4. L’adattatore automatico dell’oracolo sui tre PG copre i pugni. Per le armi assenti dai copioni ho usato prove dedicate. Il campo facoltativo `extraASegno` dell’oracolo descrive il primo importo del Colpo personalizzato, fisso o con dadi. Il DOM verifica i moltiplicatori del tiro. Aggiornata la mappa in `docs/MAPPA-APP.md:225–231`.

### Checklist del correttivo 4

1. **Rosso prima del fix**. Sì. X1, R15 e R12 risultano anche nel log del giro interrotto. R16 e N4 sono stati riprodotti sulla versione che trattava il danno come effetto autonomo. La prova del passaggio attraverso il minimo è stata aggiunta dopo il primo verde e ha rivelato quattro falsi scarti.
2. **EN e IT**. Sì. Test sul registro in entrambe le lingue e schede IT/EN. Nessuna nuova chiave UI.
3. **Nomi inglesi**. Sì. In italiano il DOM controlla «fuoco», «freddo», «precisione» e «Stratagemma Certo».
4. **Slug e ID**. Sì. Nessun rilevatore nuovo. Prove di Stratega Atletico e Stratagemma Certo con slug e ID.
5. **Livello**. Nessuna soglia nuova. Specializzazione assente per il Bardo all’11° e presente per il Ladro al 7°. Nessuna modifica alle scelte salvate.
6. **Spunte**. Sì. Nessuna riga nuova nel pannello. La spunta a zero sceglie Int e porta le note solo sul Colpo selezionato. Nessuna spunta di danno diretto per la bomba senza extra.
7. **Inventario**. Sì. Il calcolo separa il primo extra su liste derivate. Nessuna modifica ai dati memorizzati.
8. **Desktop e mobile**. Sì sul pannello condiviso, anche con controlli touch. Nessun CSS modificato.
9. **Doppia applicazione**. Sì. Nessun secondo recupero della penalità d’armatura, nessun doppio conteggio dell’extra o della precisione. Controllati anche Inno e bonus già attivi.
10. **Riscontro del report**. Sì. Ricontrollati diff, log, numeri e file delle prove.
11. **Manuali**. Sì. Riferimenti, righe e descrizioni sopra. Provati cumulo per tipo, campo vuoto, zero, valore negativo, minimo, tiro ordinario, critico, triplo e mancato. Nessuna modifica alle durate.
12. **Advisor**. Non applicabile. Strumento indisponibile, nessuna consultazione.
13. **Altri oggetti**. Nessuna nuova eccezione per singolo oggetto. Restano le prove della Bomba d’Atrofia per schizzo e persistente.
14. **Area**. Sì. Ricerca per funzioni, nomi, slug e percorsi, comprese varianti e Doppia Classe. Aspettative aggiornate per R15, R16 e N4 secondo le fonti sopra.
15. **Lettori**. Sì. Elenco per rilievo e mappa aggiornata. Istantanea di caratterizzazione del danno invariata.
16. **Collisioni e doppioni**. Sì. Verificate fonti di cumulo, consumo della spunta, modalità di lancio, tipi distinti e ordine dei dadi. ID e chiavi di salvataggio invariati.

### Da ricontrollare nel browser

Controlli supplementari a 1440 e 375 px. Le prove automatiche usano happy-dom.

- Con `scripts/qa/fixtures/Q29-ladro-rissoso-L5.json`, in Armi (Offesa sul telefono), aggiungere e impugnare la Bomba di Colla (Inferiore). Senza extra i tre pulsanti del danno sono disabilitati. In Opzioni arma aggiungere 3 da fuoco. Attesi 3 da fuoco, spunta Attacco Furtivo da 2d6 e critico da 6 a spunta spenta. Da +Bonus, Effetti, attivare Inno Coraggioso. Attesi 4 e critico da 8 a spunta spenta. Rimuovere l’extra e verificare di nuovo i tre pulsanti disabilitati.
- Con `scripts/qa/fixtures/Q19b-investigatore-L9.json`, ripetere il controllo del Pugno del correttivo 3 con Argento Vivo. A parità a +18, aggiungendo Stratagemma Certo, la spunta indica Int. Inserire una CA di 1 superiore al totale con un risultato naturale da 2 a 19. La nota sul mancato compare solo se la spunta era accesa al tiro.

### Verifiche dopo la decisione aggiornata

Comandi in serie. Vitest con massimo due fork per l’area, uno per K10, banco e oracolo. Le prove rosse di X1, R15 e R12 sono documentate anche nel log della sessione interrotta. I numeri che seguono riguardano il completamento.

- Prima di cambiare il calcolo della bomba, 7 prove rosse e 125 verdi su 4 file. Dopo la correzione, 185 prove verdi in 8 file. Aggiunto poi il caso del minimo con precisione, rosso e successivamente verde nelle 68 prove di `situazioni.test.ts`.
- Ricerca dei test per Colpi, danni, condizioni, Investigatore, Stratagemma, armature, Inno, bombe, Attacco Furtivo, Specializzazione, oracolo, varianti e Doppia Classe, inclusi i file adiacenti al diff e `qaFixtures.test.ts`. In 603,30 s, 541 file verdi su 542, 14.680 prove superate, una rossa e 33 saltate. `spellDamageLocalizeScan.test.ts` ha registrato tre chiamate di traduzione in `GlobalDiceDisplay` contro quattro attese. Ho riportato la traduzione della nota tipizzata nella finestra. Il registro riceve entrambe le versioni. Nessun cambio alla guardia o alle sue eccezioni.
- Ripetuti il controllo rosso, i test modificati in questo correttivo e quelli della finestra. 495 prove verdi in 42 file in 95,94 s, inclusi i 17 casi DOM di `WeaponsPanel.treRegole` e la verifica delle due lingue sulla nota di precisione. Non ho ripetuto i 542 file per intero.
- `src/audit/k10Matrix.audit.test.ts` con `vitest.audit.config.ts`. Normale, 10 prove e 602 celle in 100,27 s. Con `AUDIT_FULL=1`, 12 prove e 764 celle in 116,22 s. Ricontrollati i due JSON. Zero scarti e zero variazioni di dado. `m.pugnale.atk` con `indebolito2` dà −1 in entrambi. Restano 56 e 92 celle non applicabili senza prova nella matrice.
- Banco con `vitest.cert.config.ts`, `CERT_PARTI=57` e parti 5, 3 e 37. Per ciascun PG 44 prove di numeri, 18 di situazioni e 13 di scheda. Nessuno scarto. N indica i confronti e M i casi senza atteso.

| PG | Numeri N / M | Situazioni N / M | Viste IT/EN | Testi | Durata |
| --- | ---: | ---: | ---: | ---: | ---: |
| rogue-06 Avenger | 4.828 / 17 | 9.452 / 48 | 40 | 23.861 | 143,21 s |
| rogue-04 Thief | 4.945 / 8 | 11.363 / 49 | 40 | 24.873 | 142,92 s |
| bard-01 Enigma | 6.651 / 19 | 62.779 / 49 | 40 | 22.889 | 151,75 s |

- Oracolo con `CERT_ORACOLO=1`, `CERT_ORACOLO_SEVERO=1` e `CERT_ORACOLO_PG=rogue-04,rogue-06,bard-01`. In 68,31 s, 14.023 chiavi giudicate e uguali, nessuna differenza, assenza, discordanza o avviso. 2.096 mascherate e 594 fuori dominio.
- Controlli statici del delegato sui 62 file del diff da `5d89cbaba`. I 74 test vicini comprendono 72 file nell’area e due nel banco. Ho eseguito la parte statica separatamente tramite `scripts/check-delegato-lib.mjs` nello scratchpad e le prove a parte perché `scripts/check-delegato.mjs:202` imposta tre fork.
- Prima delle guardie `Get-CimInstance` ha dato accesso negato e la richiesta di autorizzazione è fallita. Applicata la procedura di `docs/lezioni/shell-comandi.md` riga 24. Due letture di `Get-Process` hanno mostrato solo il PID 22712, avviato il 13 dicembre e con CPU invariata. La rigenerazione dei dati non ha cambiato alcun file di gioco.
- `npm run test:guardie` verde in 676 s. Corsa principale con 6.048 prove superate, audit inclusi con 195 e isolati con 14. Totale di 6.257 prove superate e 35 saltate.
- `npx tsc --noEmit -p tsconfig.json` ha rilevato due TS18047 sullo stesso accesso all’esito in `GlobalDiceDisplay.tsx:899`. Ho reso esplicito il controllo di presenza di `outcomeState` prima di leggere il grado. TypeScript verde alla ripetizione. Ripetuti anche i 42 file mirati, 495 prove verdi in 77,88 s, compresi i pulsanti con esito ignoto, mancato e a segno.
- ESLint ripetuto sui 59 file TS/TSX del diff contro `5d89cbaba`, zero errori e quattro avvisi preesistenti `react-refresh/only-export-components` agli export invariati di `GlobalDiceDisplay.tsx:131,227,235` e `useDiceRoller.tsx:95`. Superati `git diff --check 5d89cbaba` e i controlli statici del delegato. Il correttivo 4 interessa 29 file rispetto ad `af9040393`, compresi mappa e report.

### Non verificato

K10, banco, oracolo e guardie precedono il controllo esplicito dell’esito nullo nella finestra. Dopo quel ritocco ho ripetuto le verifiche mirate sopra. Nessun browser, suite completa, build, `tsc -b`, audit generale, giro integrale del banco o CI. Nessun commit, push, stash, reset o cambio di branch. Nessuna decisione richiesta.

ESITO: rilievi corretti 5 su 5, guardie verdi sì

## Correttivo 5

PR #821, branch `claude/tre-regole`, partenza `d778a720c`, confronto complessivo con `5d89cbaba`. Percorsi relativi a `src/`. Aggiornati i percorsi comuni in `docs/MAPPA-APP.md:225,230–231`.

### Test visti rossi prima del fix

**R17 — Ondata dell’Arma.** Player Core p. 292, righe 22460–22466 e p. 381, righe 29339–29352. La bomba impugnata è un’arma a distanza. `weapon-surge.json` dice «On your next Strike with that weapon before the start of your next turn» e «the weapon deals an additional 1d6 spirit damage». L’effetto finisce al completamento del Colpo o quando si perde il possesso dell’arma. Il critico raddoppia i danni ordinari, p. 407, righe 31321–31345. La Bomba di Colla inferiore di suo ha «a harmless explosive mechanism» (`glue-bomb-lesser.json`, Player Core 2 p. 285, riga 17374). Vale la decisione del correttivo 4b sul campo personalizzato.

In `utils/strikeDamageSources.ts:84–90` separo la base dal resto degli extra del giocatore e aggiungo i dadi e i fissi di regola una volta. In `components/desktop/WeaponsPanel.treRegole.dom.test.tsx:229` la stampa dava solo `1d4 fuoco`, la carta perdeva il d6 e con dadi a 1 i due tiri davano 1 e 2. Verde con `1d4 fuoco +1d6 spirituale`, tipi fuoco e spirituale nel tiro, 2 ordinario e 4 critico. In `utils/damageBreakdown.test.ts:235` il dettaglio perdeva sia +2 da freddo sia +1d6 spirituale. Ora conserva anche +1 di precisione. Senza personalizzazione il danno resta vuoto.

Altri lettori controllati: `weaponChoiceEffects`, `strikeData.applyWeaponEffects`, `customStrikeBase`, `calculateDamageBreakdown`, `getStrikeLine`, `getStrikeRows`, `buildWeaponStrikeViews`, `GlobalDiceDisplay` e `verificaDannoColpo`. La scelta dell’istanza, il conteggio dei dadi dell’arma e la durata dell’effetto restano invariati.

**R18 — Stratagemma Certo.** Player Core 2 pp. 103–105 e 107, righe 6448, 6508, 6515 e 6669. `strategic-strike.json` dà «an additional 1d6 precision damage» al 2°. `certain-stratagem.json` richiede «a Strike that you're adding your Intelligence modifier to due to … Devising a Stratagem and miss» e dice «you deal half of your … Strategic Strike damage to the target». Il tipo è quello del Colpo. Sia fallimento sia fallimento critico sono mancati.

`utils/optionalRollStore.ts:454–492` condivide tra anteprima e consumo la ricerca per arma, selettore e grado. `utils/investigatorDeviseStratagem.ts:139–140` e `utils/situationalEffects.ts:1903` indicano che per sbloccare Danno su un mancato noto serve la nota della stessa fonte sull’attacco. `components/common/GlobalDiceDisplay.tsx:898–914,996–1000` mostra la formula del mancato e lascia disabilitati ×2 e ×3. In `components/desktop/WeaponsPanel.treRegole.dom.test.tsx:247` con CA superiore di 1 e di 10 erano disabilitati tutti e tre i pulsanti. Ora, con Int scelta e la spunta del mancato, si tira solo `½ 1d6 fuoco` (4 dà 2). Riga e stampa restano `1d4 fuoco` per il Colpo a segno.

Altri lettori controllati: `getWeaponOptionalModifiers`, `buildCheckRollDegree`, `resolveWeaponStrike`, `rollMissedStrike`, `endStrike`, `useDiceRoller`, `rollFrom3DResults` e le prove dei finalizzatori. Il danno manuale con esito ignoto resta disponibile.

**N5 — Scelta di Int.** Player Core 2 p. 103, righe 6447–6449. `devise-a-stratagem.json` dice «you can add your Intelligence modifier to your attack roll instead of your Strength or Dexterity modifier». La scelta riguarda il primo Colpo idoneo contro la creatura prima del turno successivo. Sostituisce la limitazione di R15 del correttivo 4. In `utils/investigatorDeviseStratagem.ts:112–123` la spunta sul tiro conferma lo Stratagemma per quel Colpo, come già avveniva con Int migliore. L’app consente di tirare il d20 al tavolo. L’indicatore della finestra di classe non è un prerequisito. Il modificatore è la differenza con segno e la riga conserva la caratteristica ordinaria.

In `utils/investigatorDeviseStratagem.test.ts:41` e nel DOM `WeaponsPanel.treRegole.dom.test.tsx:115` la spunta risultava assente. Verde con −1 e 0 anche senza il talento. Con Argento Vivo, Des +8 senza nota, Int +7 con nota, poi di nuovo +8. Aggiornate le aspettative di assenza precedenti, anche in `utils/strikeOutcomeNotes.test.ts:152`, conservando il vincolo sulla nota.

Altri lettori controllati: `getWeaponAttackAbility`, `attackContribution`, `stackOptionalBonus` con le fonti di Int, `OptionalModifierTicks`, `getStrikeRows` e la finestra del tiro. La sostituzione di Stratega Atletico è indipendente.

**R12 — Precisione e Infuocata.** Player Core p. 406, righe 31220–31227, p. 409, righe 31468–31477 e p. 370, riga 28482. Il minimo di 1 riguarda il risultato comprensivo della precisione. `courageous-anthem.json` dà «a +1 status bonus to attack rolls, damage rolls, and saves against fear effects». GM Core p. 237, riga 13757, `flaming.json` dice «The weapon deals an additional 1d6 fire damage on a successful Strike». Il persistente sul critico resta separato.

In `certificazione/strati/situazioni.test.ts:359` la cerbottana con −3 manuale, +2 precisione e Infuocata accesa dava tre falsi scarti in `verificaDelta` all’attivazione dell’Inno. In `utils/damageBreakdown.ts:330` il totale fisso tiene conto dei dadi attivi nel determinare se il minimo ha nascosto la precisione. Ora il banco legge una sola volta +2 precisione seguito da +1d6 fuoco. Nessuna variazione al tiro o alla regola del minimo.

Altri lettori controllati: `formatDamageInline`, `printStrikes` (`beforeMinimum` e `hiddenPrecision`), `numeri.ts` (`misura`, `danni`, `applicaDelta`, `verificaDelta`), `tiriSituazioni.ts` (`misuraSituazione` e `verificaSelettori`) e `situazioni.ts` (`controllaEffetto` e `verificaPenalita`).

**R19 — Stupefatto.** `docs/GLOSSARIO-IT.md:161` e `data/translations.ts:4514` concordano su «Stupefatto». In `utils/investigatorVials.test.ts:64` il controllo testuale trovava una denominazione errata. Dopo la sostituzione il titolo coincide con il glossario e le 12 prove passano. Il test numerico era già verde.

Altri lettori controllati: titolo Vitest, traduzione della condizione e controllo di Stratega Atletico. Nessuna modifica alla logica o alle stringhe dell’interfaccia.

### Verifiche del correttivo 5

- Primo giro mirato prima delle modifiche funzionali, 7 prove rosse e 5 verdi. Dopo i fix, 260 prove verdi in 9 file in 94,67 s. Aggiunti poi i controlli con Des sul mancato, con Infuocata spenta e sull’inventario invariato.
- Vitest d’area in serie con le altre verifiche, massimo due fork. Tutti i 286 file verdi, 10.339 prove superate e 33 saltate in 320,50 s. Inclusi Investigatore, Stratagemma, bombe, Colpi, condizioni, danni, finalizzatori, rune, Inno, varianti, Doppia Classe, oracolo, `qaFixtures` e tutte le 20 prove DOM di `WeaponsPanel.treRegole`. Sul mancato con Des e Stratagemma Certo spuntato i tre pulsanti restano bloccati. Con Infuocata spenta il totale prima del minimo è 0, quello stampato è 1, con una sola precisione recuperata dal banco.
- K10 con `vitest.audit.config.ts` e un fork su `src/audit/k10Matrix.audit.test.ts`. Verde normale in 117,96 s, 10 prove e 602 celle. Verde con `AUDIT_FULL=1` in 130,89 s, 12 prove e 764 celle. Verificati i JSON, zero differenze e zero variazioni di dado. `m.pugnale.atk` con `indebolito2` dà −1. Restano rispettivamente 56 e 92 celle non applicabili senza prova.
- Banco con `vitest.cert.config.ts`, un fork, `CERT_PARTI=57` e parti 5, 3 e 37. Per PG 44 prove di numeri, 18 di situazioni e 13 di scheda. Nessuno scarto. N indica i confronti e M i casi senza atteso.

| PG | Numeri N / M | Situazioni N / M | Viste IT/EN | Testi | Durata |
| --- | ---: | ---: | ---: | ---: | ---: |
| rogue-06 Avenger | 4.828 / 17 | 9.452 / 48 | 40 | 23.861 | 161,03 s |
| rogue-04 Thief | 4.945 / 8 | 11.363 / 49 | 40 | 24.873 | 171,30 s |
| bard-01 Enigma | 6.651 / 19 | 62.779 / 49 | 40 | 22.889 | 172,95 s |

- Oracolo in 77,26 s con `CERT_ORACOLO=1`, `CERT_ORACOLO_SEVERO=1` e `CERT_ORACOLO_PG=rogue-04,rogue-06,bard-01`. Tutte le 14.023 chiavi giudicate coincidono. 2.096 mascherate, 594 fuori dominio, nessuna differenza, assenza, discordanza o avviso. `confronto/adattatore.ts:69–84` mappa il Pugno. `oracolo/profili.ts` e `calcola.ts` hanno prove sintetiche su base fissa e danno a segno. L’oracolo non descrive gli effetti sull’arma, i tiri opzionali sul mancato o la sequenza dei termini di precisione, verificati dalle prove dedicate. Nessun import dell’app nell’oracolo.
- Candidato hook per PowerShell. `Get-CimInstance` ha dato accesso negato, richiesta di autorizzazione non riuscita. Prima delle guardie ho confrontato due letture di `Get-Process` come in `docs/lezioni/shell-comandi.md:24`. Nessun altro lavoro pesante rilevato. PowerShell ha bloccato l’avvio di `npm.ps1` per firma mancante. Usato `npm.cmd run test:guardie` come da riga 27 dello stesso documento.
- test:guardie: verde in 630 s. Principale 6.048 prove, audit inclusi 195, isolati 14. In tutto 6.257 superate e 35 saltate. Nessuna modifica ai dati dopo la generazione.
- `npx.cmd eslint` sui 59 file TS/TSX del diff contro `5d89cbaba`, zero errori e quattro avvisi già presenti per `react-refresh/only-export-components` in `GlobalDiceDisplay.tsx:131,227,235` e `useDiceRoller.tsx:95`. `npx.cmd tsc --noEmit -p tsconfig.json` verde.
- `git diff --check 5d89cbaba` e controlli statici di `scripts/check-delegato-lib.mjs` sul diff complessivo. Verifiche separate perché `scripts/check-delegato.mjs:202` imposta tre fork. Le prove adiacenti sono nel giro d’area e nel banco.

### Checklist del correttivo 5

1. **Rosso prima del fix**. Sì per i quattro difetti funzionali. Per R19 confronto testuale col glossario.
2. **EN e IT**. Sì, riuso di `dice.onMissDamageOnly` in entrambe le lingue, DOM italiano e scheda bilingue.
3. **Nomi italiani**. Sì, verificati «spirituale», «fuoco», «Escogitare uno Stratagemma (Int)» e «Stupefatto».
4. **Slug e ID**. Sì, Stratagemma Certo con slug nel DOM e ID Foundry nelle prove di cumulo.
5. **Livello**. Nessuna nuova soglia. Restano le prove della progressione di Colpo Strategico e dei talenti attivi. Scelte invariate.
6. **Spunte**. Sì, nessuna nuova riga del pannello situazionale. La spunta Int usa il valore effettivo, anche negativo.
7. **Inventario**. Sì, controllata la personalizzazione dopo il tiro. I danni temporanei restano derivati.
8. **Desktop e mobile**. Sì sul pannello condiviso, con e senza controlli touch. Nessun CSS modificato.
9. **Doppia applicazione**. Sì, un solo dado spirituale e un solo termine di precisione. Controllati anche i modificatori sostituiti.
10. **Riscontro del report**. Sì, file, righe ed esiti confrontati con diff e registri dei comandi.
11. **Manuali**. Sì, righe e descrizioni riportate sopra. Provati successo, critico, entrambi i mancati, spunta assente, zero, perdita e parità.
12. **Advisor**. Non applicabile, strumento indisponibile. Nessuna consultazione.
13. **Altri oggetti**. Nessuna eccezione nuova per oggetto. Restano i controlli su bombe senza base, schizzo e persistente.
14. **Area**. Sì, ricerca per nomi, slug, lettori e file vicini. N5 modifica le aspettative sulla disponibilità della spunta indicate sopra.
15. **Lettori**. Sì, descritti per ciascun punto, inclusi i limiti dell’oracolo.
16. **Collisioni e doppioni**. Sì, invariati ID, chiavi e salvataggi. La spunta del mancato si consuma sul tiro e la nota dipende dall’attacco eseguito.

### Da ricontrollare nel browser

Controlli supplementari a 1440 e 375 px in Armi (Offesa sul telefono). Le prove automatiche della finestra usano happy-dom.

- `scripts/qa/fixtures/Q29-ladro-rissoso-L5.json`. Aggiungere e impugnare la Bomba di Colla (Inferiore). In Opzioni arma aggiungere 1d4 da fuoco. Da +Bonus, Effetti, scegliere Ondata dell’Arma di rango 1 su quella bomba. Con Attacco Furtivo spento, riga e stampa mostrano `1d4 fuoco +1d6 spirituale`. Il critico raddoppia la somma. Togliendo l’extra personalizzato sparisce il danno diretto.
- `scripts/qa/fixtures/Q19b-investigatore-L9.json`. Con Argento Vivo Moderato ripetere il Pugno del correttivo 4. A parità la spunta Int è offerta anche senza Stratagemma Certo. Con il talento aggiunto, impugnare la Bomba di Colla (Inferiore) con 1d4 da fuoco. Spuntare Int, tirare un attacco e, con naturale da 2 a 19, inserire una CA di 1 o 10 superiore al totale. Spuntare Stratagemma Certo. Al 9° il titolo di Danno indica ½ 3d6 da fuoco. Critico e triplo rimangono disabilitati. Ripetendo con Des, i tre pulsanti rimangono disabilitati.

### Non verificato

Nessun browser, suite completa, build, `tsc -b`, audit generale, giro integrale del banco o CI. Nessun commit, push, stash, reset o cambio di branch. Nessuna decisione richiesta.

Candidato strumento per il banco. Una prova che alterna runa e Inno sulla stessa arma con precisione e penalità potrebbe confrontare la sequenza dei termini di stampa e tiro anche quando il minimo nasconde un termine.

ESITO: rilievi corretti 5 su 5, guardie verdi sì
