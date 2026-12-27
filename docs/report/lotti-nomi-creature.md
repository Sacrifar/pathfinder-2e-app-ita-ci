# Nomi italiani delle creature: divisione in 6 lotti

Branch `claude/nomi-creature-1`, da `origin/lavoro/migliorie-6` (11b8e3aad). **I lotti 2-6 partono dal commit di questa divisione** (o dal branch base dopo il suo merge): i file dei lotti e il codice che li legge nascono qui.

## Conteggio (2026-12-06)
- Archivio GM: **6.121 creature** (`getCreatureIndex`). Le creature evocabili sono un sottoinsieme dell'archivio: sono già comprese.
- **2.634 nomi base senza resa italiana.**
  - Il nome base è senza i gruppi tra parentesi in coda: «Giant Rat (BB)» → «Giant Rat».
  - Senza resa vuol dire che `hasCreatureBaseNameIt(base)` è falso: nessuna voce nelle tabelle e nessun «resta in originale».
  - Una resa con la stessa grafia («Shade», «Jann») conta come decisa. Il primo conteggio del commit b96497a1c le contava ancora come mancanti e dava 2.703 nomi.
  - Weak/Elite e «X Dragon» seguono le regole di `creatureNames.ts`: «Weak Goblin» si traduce da solo se «Goblin» ha una resa.
- **Circa 825 sembrano nomi propri.** Il criterio automatico: creatura solo «unique» e nessuna parola già presente nei nomi inglesi tradotti. È una stima, non un elenco.
  - Esempi di nomi propri: «Abstalar Zantus», «Gref».
  - Restano tra i nomi da tradurre «Captain Salah» (→ «Capitano Salah») e «Alchemist Aspirant».
- **Restano circa 1.810 nomi da tradurre davvero**, più i titoli dei PNG con una parte comune da tradurre.
- **Colpi: 226**, quelli dell'elenco in fondo a `docs/report/fix-qa-n246.md` (tutti nel lotto 1).

| Lotto | Ultima parola inizia per | Nomi base | Solo «unique» | Probabili nomi propri | Da tradurre (circa) |
|---|---|---|---|---|---|
| 1 | s (o senza lettere) + **226 Colpi** | 332 | 99 | 73 | 259 + 226 Colpi |
| 2 | a, b, c | 433 | 137 | 110 | 323 |
| 3 | d, e, f, g | 473 | 168 | 126 | 347 |
| 4 | h, i, j, k, l, m | 543 | 256 | 210 | 333 |
| 5 | n, o, p, q, r | 407 | 171 | 140 | 267 |
| 6 | t, u, v, w, x, y, z | 446 | 214 | 166 | 280 |

## Criterio di divisione
- **Iniziale dell'ULTIMA parola** del nome base: `creatureNameLot()` in `src/utils/creatureNameLots.ts`.
  - L'ultima parola è il nome principale in inglese: «Bone Cultist», «Fire Cultist» e «Cultist» cadono nello stesso lotto e si traducono in modo coerente.
  - Accenti tolti, punteggiatura ignorata: «Austral, The South Wind» → «wind» → lotto 6; «Rhu-Chalik» → «chalik» → lotto 2.
- Un nome appartiene a un solo lotto, quindi due sessioni non decidono mai lo stesso nome.

## File (nessun file in comune tra due lotti)
| Lotto | Unico file da toccare |
|---|---|
| N = 1-6 | `src/data/i18n/creature-names/lotto-N.json` |

Struttura di ogni file:
- `names`: nome base inglese → nome italiano.
- `strikes`: Colpo inglese → nome italiano; **solo lotto 1**, negli altri resta `{}`.
- `original.names`: nomi lasciati in originale per scelta.
- `original.strikes`: Colpi lasciati in originale; **solo lotto 1**.

Più il proprio report: `docs/report/nomi-creature-N.md`.

**Da NON toccare (comuni a tutti):**
- `creatures-summon.json`, compresi `qualifiers` e `dragonKinds`;
- `creatures-original.json`;
- `docs/GLOSSARIO-IT.md`: le righe nuove le scrive il coordinatore all'unione, dai «Nomi DA DIRE» dei report;
- il codice.

Un tipo di drago o un qualificatore che manca va nel report, non nel file comune; il nome intero del drago può stare nel proprio `names`.

**Già pronto (commit di questa divisione):**
- `creatureNames.ts` e `creatureOriginal.ts` leggono i 6 file. Un nome aggiunto lì è subito a schermo: archivio GM, evocazioni, iniziativa.
- L'audit dei testi italiani (`testoItLib.ts`) legge le rese dei lotti.
- La guardia dei doppioni (`creatureNames.unique.test.ts`) guarda tabella storica e lotti insieme.

## Come elencare i nomi del proprio lotto
```powershell
$env:NOMI_LOTTO=3; npx vitest --run src/utils/creatureNameLots.test.ts --poolOptions.forks.maxForks=2
```
- Scrive `audit-out/nomi-creature-lotto-3.txt`. Ogni riga ha: nome base, numero di creature, pack, «unique» se tutte le creature con quel nome sono uniche.
- Senza la variabile il test stampa solo i conteggi per lotto.
- A lotto finito il proprio conteggio deve essere **0**: ogni nome tradotto oppure in `original.names`.
- Per il contesto di un nome (tipo di creatura, testo) usare l'archivio GM o `loadCreature(id)`.

## Regole per tutti i lotti
1. **Prima di inventare, cercare.**
   - `docs/GLOSSARIO-IT.md`: famiglie e regole N2/N3/N5, tranche 2 l37-l51.
   - Le chiavi di `creatures-summon.json` e i testi delle creature (`src/data/i18n/creatures-*-texts/`): molte creature di avventura hanno già un nome scelto nei testi delle tranche, per esempio «Wereant Disciple = discepolo formica mannara». Nella tabella dei nomi va **la stessa resa**, con le maiuscole dei nomi.
   - Per le parole d'arma o di oggetto: `equipment.it.json`, `spells.it.json` e `translations.ts`.
2. **Forma dei nomi nella tabella: come le 2.055 voci esistenti.**
   - Iniziali maiuscole, preposizioni e articoli minuscoli («Guardia dell'Ape Gigantesca»).
   - Ruolo prima della stirpe («Guerriero Coboldo», «Cacciatore Orco»).
   - Famiglie come nel glossario: Megera X, X Mannaro, X a Orologeria, Progenie dell'X.
   - Nei TESTI delle creature (fuori da questo lavoro) i nomi comuni restano minuscoli con l'articolo, come oggi.
3. **Restano in originale (`original.names`):**
   - nomi propri di PNG, divinità, organizzazioni, bande, clan;
   - mostri che il glossario lascia così (Gargoyle, Kraken, Lich, Wight, Wraith, demoni, diavoli e daemon come Babau, Vrock);
   - stirpi e tratti già prestito (ghoul, troll, goblin, bugbear…).

   Un nome di **tipo di creatura** che resta uguale («Zoaem», «Chuul») può anche andare in `names` con la stessa grafia: le N2/N5 hanno fatto così. Basta non metterlo in entrambi i posti.
4. **I PNG con un titolo si traducono solo nelle parole comuni:**
   - «Captain Salah» = «Capitano Salah», «Abbot Tsujon» = «Abate Tsujon», «Aspect of Hunger» = «Aspetto della Fame»;
   - i titoli soli restano in originale (King of Biting Ants, Red Queen), salvo quelli già in italiano nell'app (glossario, riga l37-l39);
   - i luoghi di Golarion si traducono con i nomi già in uso (riga 11 del glossario).
5. **Remaster:** nomi Remaster per i mostri rinominati (glossario: Pit Fiend = Nessari, Azure Worm = Verme Bentonico); distanze in metri nei nomi che le contengono.
6. **Nessun nome tradotto due volte in modo diverso**, e nessun nome italiano dato a due nomi inglesi diversi senza motivo.
   - Lo controlla la guardia `creatureNames.unique.test.ts`, su tutti i file.
   - Un doppione voluto si aggiunge a `SAME_NAME_OK` solo con l'ok del coordinatore. È un file comune: va chiesto nel report, non scritto.
7. **Scelte nuove** (parole che non stanno né nel glossario né nei testi già tradotti): nella sezione **«Nomi DA DIRE»** del report, con il formato «inglese → proposta». Il coordinatore le approva in blocco sulla scelta consigliata.
8. **Controlli prima della PR:**
   - `npx vitest --run src/utils/creatureNameLots.test.ts src/utils/creatureNames.unique.test.ts src/utils/creatureOriginal.test.ts src/utils/summonLocalization.test.ts --poolOptions.forks.maxForks=2`;
   - poi `npm run test:guardie -- --skip-audit`, da solo sul PC.
9. **Solo Edit/Write** per i file del repo (niente sed, heredoc o redirezioni).
   - Lista dei passi aggiornata.
   - Push del solo proprio branch e PR in bozza verso `lavoro/migliorie-6`.
   - Report `docs/report/nomi-creature-N.md`.
   - Se il budget finisce, dirlo subito al coordinatore.

## Guardie dei lotti (`src/utils/creatureNameLots.test.ts`)
- Ogni nome, tradotto o in `original`, sta nel file del suo lotto. Se no, il messaggio dice in quale file va.
- Una chiave inglese dei lotti sta in un posto solo: non in due lotti, né già in `creatures-summon.json` o `creatures-original.json`, né insieme tradotta e «original».
- I Colpi stanno solo nel lotto 1.
- Le rese non sono vuote e le chiavi sono nomi base.

## Comandi eseguiti per la divisione
- Conteggio con uno script nello scratchpad e poi con il test `creatureNameLots.test.ts`, che scrive i 6 elenchi: 2.634 nomi (correzione delle rese uguali all'inglese).
- `npx vitest --run src/utils/creatureNameLots.test.ts src/utils/creatureNames.unique.test.ts src/utils/creatureOriginal.test.ts --poolOptions.forks.maxForks=2`: verde.
- `npx vitest --run --config vitest.audit.config.ts src/audit/testoItOriginale.audit.test.ts`: verde.
