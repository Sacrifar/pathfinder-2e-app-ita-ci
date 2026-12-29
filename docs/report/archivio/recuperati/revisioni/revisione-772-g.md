# Revisione 772-g: PR #772, punta 783642cac

Diff `30be9684d..783642cac`: cambiano solo `concessioniCoppie.test.ts`, `giaAddestratoPianoScheda.test.ts` e il report del delegato. Il codice di produzione non cambia. Ricontrollo dei 4 rilievi di Gemini sui test di 30be9684d, a cui io avevo dato 0 rilievi.

## Esito

**0 alte, 0 medie, 0 basse, 1 cosmetica.**

- Ogni controllo nuovo diventa rosso con un guasto vero nel codice di produzione, in una copia temporanea ora rimossa.
- Nei test della PR non ci sono altri casi con lo schema del `promoted` che mascherava.
- La cosmetica: due contatori a livello di modulo, che oggi non nascondono nulla.

**Dove avevo sbagliato in 772-f.** Avevo detto che `promoted` non mascherava, perché il test delle promozioni lanciato da solo copriva tutte e sei le concessioni. Era vero, ma solo per i nomi. Xun e Officer non provavano i passaggi trained → expert ed expert → master, e lì ha ragione Gemini. Ora ogni caso dichiara il passaggio atteso (`gives`).

## Guasti veri: ogni test nuovo diventa rosso

Un guasto alla volta, poi tolto; `--poolOptions.forks.maxForks=2`, un comando alla volta. Senza guasti, il test delle promozioni è verde.

| Guasto (produzione) | Dove | Esito |
| --- | --- | --- |
| `raise` arriva al massimo a expert | `featSkillGrantWalk.ts:83`, `Math.min(current + 1, 3)` → `2` | rosso: «Officer's Mastery: box «Mining Lore» does not count (expert → expert)», «is expert, not master» |
| `upgrade` dà sempre trained | `featSkillGrantWalk.ts:84` | rosso: Officer's Expertise (caso Mining Lore trained → expert) |
| Xun, quando le quattro abilità elencate sono già expert, dà trained invece di expert | `featSkillGrants.ts`, `ifAllTrained.rank` | rosso: Golden League Xun Dedication (caso del 10°) |
| Rose Warden con Deception già addestrata dà trained invece di expert | `featSkillGrants.ts`, `already.pick.rank` | rosso: Rose Warden Dedication |
| Sixth Pillar dà trained invece di expert | `featSkillGrants.ts`, `already.pick.rank` | rosso: Sixth Pillar Dedication |
| (da 772-f) Hellknight Preferment dà trained | stesso schema | rosso |

**Che cosa prova adesso il test delle promozioni.**
- `ranked` raccoglie, per ogni scelta, il passaggio «senza → con», e `toEqual(gives)` lo confronta caso per caso.
- Un caso senza casella dà `ranked = []`, quindi diventa rosso.
- L'asserzione finale sui nomi è solo statica, sull'elenco dei casi. Non può più essere riempita da un altro test.

## «Memoria calda»: non è più tautologica

**Il nuovo controllo prova un'altra strada.** Prima di rifare il piano intero, la memoria viene riempita dalle anteprime dei singoli talenti, come fa l'app quando si sceglie un talento.

Due guasti mostrano cosa vede ciascun controllo:

- **Regressione B817 rimessa** (riuso per sola chiave in `sheetWithout`):
  - controllo a memoria fredda: 26 righe «the shared sheets change the plan»;
  - controllo a memoria calda: verde. Le anteprime di un solo talento escono giuste anche con quel guasto, quindi il caldo non duplica il freddo.
- **Un risultato salvato nella memoria del piano viene cambiato dopo averlo salvato** (in `featPlanChoices.ts`, a ogni lettura della scheda senza il talento si toglie un'abilità; la memoria lo vieta: «Results are shared: do not mutate them»):
  - controllo a memoria fredda: verde;
  - controllo a memoria calda: rosso, 12 righe «and from the memo the single previews have filled».

Il vecchio controllo (`plan()` due volte di seguito) avrebbe visto questo secondo guasto, ma non quelli che passano solo dalle anteprime. Il nuovo copre tutti e due.

Un terzo guasto, il confronto della memoria sul solo numero dei talenti, rompe già la scheda riempita: dà 4 rilievi «does not count». Non distingue freddo da caldo e non lo uso come prova.

## Spy con try/finally

`concessioniCoppie.test.ts:152-159` e `giaAddestratoPianoScheda.test.ts:134-141, 151-165` ora rimettono `newSkillBaselines` in `finally`.

Gli altri `vi.spyOn` della PR li ho cercati negli 11 file di test cambiati da `lavoro/migliorie-6`. C'è solo `giaAddestratoPianoScheda.test.ts:105-117`, che aveva già `try/finally`, con anche `resetPlanRecalcMemo()`. Nessun `vi.mock` né `vi.stubGlobal`.

## Titolo

«Conoscenza Aggiuntiva» è il nome di `feats.it.json:39` («Additional Lore»), quindi giusto.

## Stesso schema altrove (accumulatori a livello di modulo)

Ho cercato negli 11 file di test della PR le variabili e gli insiemi a livello di modulo.

- `featLevelReaders.audit.test.ts:33`: una costante.
- `skillTrainingSorcererDedication.dom.test.tsx:29-30`: contenitore e root del DOM.

### C1, cosmetica: `filledPicks` e `dormant` in `concessioniCoppie.test.ts:59-62`

- Sono contatori a livello di modulo. Il test delle coppie li confronta in assoluto (`:127-128`, >300 e >100).
- **Oggi non mascherano.** Quel test è il primo del file che li incrementa. Il test dei tre talenti usa una differenza (`filledPicks - before`, `:142, :176`). `test:shuffle` rimescola solo i file (`--sequence.shuffle.files`), non i test dentro un file.
- **Potrebbero mascherare in futuro.** Se qualcuno spostasse il test delle coppie dopo gli altri, o attivasse il rimescolamento dei test dentro il file, i test dei tre talenti e delle promozioni (che chiamano `filled` e `check`) gonfierebbero i contatori. È lo stesso schema di `promoted`.
- **Rimedio:** leggere i contatori come differenza, come fa il test dei tre talenti, oppure azzerarli all'inizio del test delle coppie.

## Non verificato

- Suite completa, `tsc -b` e lint: in CI.
- Nel browser non ho provato niente (cambiano solo i test).
