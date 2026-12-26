# Seguiti degli innati, settimo giro

## Esito

Fatti i cinque punti. Branch `claude/fix-innati-7` (da `93a2261e8`), PR in bozza [#724](https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/724) verso `lavoro/migliorie-6`. Revisione senza rilievi; dopo il via, con la base `e8bf4f268` unita (con la #721), `check:delegato` e `test:guardie` sono **verdi**.

| Punto | Commit | Esito |
|---|---|---|
| 1. Tipo di danno nella linguetta Forma | `c0b8b7d77` | corretto |
| 2. Spunte legate a un'abilità | `80c9049ad` | corretto |
| 3. Bonus di Percezione | `80c9049ad` | i quattro talenti valgono sempre: ora automatici |
| 4. Zerk, Cannocchiale, Sciarpa Spettrale | `8797a960b` | Zerk e Cannocchiale modellati come spunte; la Sciarpa era già a posto |
| 5. Due test sul danno spirituale | `547ef96f2` | aggiunti, verdi dalla nascita |
| Fixture QA e mappa | `caf693e61` | fixture `I7a` |
| Dalla revisione: tipo del buff | `505b2bef3` | preso dalla regola |
| Unione della base | `121eca97b` | conflitto nel codice solo sulle importazioni di `BattleFormTab.tsx` |
| Due guardie rosse | `d383e6a84` | corrette, sotto |

## File e comportamento

- `BattleFormTab.tsx`: il tiro del danno di un Colpo di forma nomina il tipo come i Colpi del personaggio («Tiro del danno: Pugno (contundente)», «(spirituale)» con l'interruttore), compresi i dadi extra di un altro tipo.
- `initiativeStatistic.ts` (nuovo), `recalcModifiers.ts`, `initiativeSkill.ts`, `situationalEffects.ts`, `selectorLabel.ts`, `types/character.ts`: un bonus d'iniziativa legato a una statistica ha il selettore `initiative-<statistica>` e conta solo con quella. Senza altre condizioni è automatico (Proximity Alert, Elven Instincts, Ambush Awareness, Eye of Ozem, Harmlessly Cute, Ant Kholo, Escaped from Time); con una condizione resta una spunta (Operatic Adventurer: solo Acrobazia, Intimidire, Intrattenere).
- `initiativeSkill.ts`, `InitiativeSkillSelector.tsx`, `en.ts`, `it.ts`: con il background Evaso dal Tempo l'Occultismo si può sempre scegliere per l'iniziativa, senza casella da confermare.
- `errataSystem.ts`, `pf2e-loader.ts`, `en.ts`, `it.ts`: Zerk (+2 di oggetto all'iniziativa con la Percezione; a parte +2 ai danni in mischia al primo round per chi ne è dipendente) e Cannocchiale della Vedetta (+1 di oggetto) come spunte.
- Test e fixture: `BattleFormTab.damageType.dom.test.tsx`, `WeaponsPanel.zerkDamageTick.dom.test.tsx`, `initiativeStatistic.test.ts`, `initiativeItemTicks.test.ts` (nuovi); `WeaponsPanel.spiritDamageRoll.dom.test.tsx`, `initiativePerceptionOnly.test.ts`, `initiativeSkill.test.ts` (aggiornati); `qaFixturesInnati6.ts` e `I6a` rigenerata, `qaFixturesInnati7.ts` e `I7a` (nuove); istantanea del danno.
- `docs/MAPPA-APP.md`: iniziativa legata a una statistica, regole che stanno solo nel testo di un oggetto, etichetta del tiro di forma.

## Regole

| Fonte | Frase | Dove | Scelta |
|---|---|---|---|
| Proximity Alert | «+2 circumstance bonus to Perception checks made as initiative rolls» | Lost Omens Ancestry Guide p. 72 | automatico |
| Elven Instincts | stessa frase | Lost Omens Character Guide p. 27 | automatico |
| Ambush Awareness | «Perception checks attempted as initiative rolls» | The Mwangi Expanse p. 117 | automatico |
| Eye of Ozem | «to initiative rolls when using Perception» (l'altra frase, sull'Esplorare, riguarda gli alleati) | Lost Omens World Guide p. 47 | automatico |
| Harmlessly Cute | «+1 circumstance bonus to initiative checks when you roll Deception for initiative» | Player Core p. 68 | automatico con Inganno |
| Ant Kholo | «to initiative checks when you roll Deception for initiative» | Player Core 2 p. 17 | automatico con Inganno |
| Escaped from Time | «You can always choose to roll Occultism for initiative; when you do so, you gain a +2 circumstance bonus» | solo `description` del JSON (Revenge of the Runelords) | automatico con Occultismo, scelta sempre aperta |
| Operatic Adventurer | «+3 … if you roll Acrobatics, Intimidation, or Performance», su palco, arena o al centro di una folla | solo `description` | spunta |
| Zerk, stadio 1 | «+2 item bonus to Perception rolls for initiative, and if you have an addiction to zerk, your melee weapon and unarmed attacks deal an extra 2 damage during the first round» | solo `description` (Gamemastery Guide) | due spunte |
| Lookout's Spyglass | «the next time within the next hour that you roll Perception for initiative, you gain a +1 item bonus … if you're still carrying» | solo `description` | spunta |
| Ghost Scarf | «+1 item bonus to all Perception checks and Perception DCs to resolve discovering a haunt or rolling initiative when a haunt triggers» | solo `description` | invariata: la regola sulla Percezione contro le infestazioni vale già per l'iniziativa |

Le pagine vengono dai numeri di piè di pagina dei .txt. Per le righe «solo `description`» il grep sui manuali è senza risultati.

## Comandi eseguiti

Vitest sempre con `--poolOptions.forks.maxForks=2`.

| Comando | Risultato |
|---|---|
| test di tutta l'area (iniziativa, errata, loader, forme, situazionale, i18n, `importCycles`, `qaFixtures`, tiro spirituale) | 79 file, 4132 verdi, 32 saltati |
| `qaFixtures` e istantanea del danno dopo `I7a` | 1 rosso (istantanea), aggiornata: 584 righe aggiunte, 0 tolte |
| `eslint` sui file toccati | 0 errori; 4 avvisi preesistenti (`errataSystem.ts`, `pf2e-loader.ts`) |
| `generate:pf2e-data`, con la base unita | exit 0 |
| `strikeDamageCaratterizzazione.test.ts -u` per risolvere il conflitto | rispetto a entrambi i rami solo voci aggiunte (DCP1-18, `I7a`), nessuna cambiata o tolta |
| `npx tsc -b`, con la base unita | exit 0 |
| `check:delegato --base origin/lavoro/migliorie-6` | **VERDE**; rilanciato dopo le due correzioni: **VERDE**, 30 file, 29 file di test verdi |
| `test:guardie`: esito, primo giro | **rosso**, circa 8 minuti: 2 test (sotto) |
| `test:guardie`: esito, secondo giro (senza `--skip-audit`) | **verde**, circa 8 minuti: 94 + 14 + 3 file; 5925 test verdi, 34 saltati |
| `strikeDamageCaratterizzazione.test.ts` da solo | verde |

I due rossi, entrambi per le modifiche di questo lotto:

- `spellDamageLocalizeScan.test.ts`: la nota dei dadi extra nel tiro di forma chiama `localizeSpellDamage` → aggiunta l'eccezione «non incantesimo» (sono i dadi di un Colpo).
- `backgroundSourceNames.test.tsx`: i background con una spunta sono 18 e non più 19 → il bonus di Evaso dal Tempo è diventato automatico.

## Checklist

| # | Voce | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | sì, con le eccezioni dette sotto |
| 2 | Stringhe in entrambe le lingue | sì: fonte di Evaso dal Tempo, tre condizioni delle spunte, etichette `initiative-<abilità>` |
| 3 | Niente nomi inglesi in italiano | sì per i testi nuovi |
| 4 | Slug e `_id` | sì per i talenti automatici |
| 5 | Livello | sì: Elven Instincts dà +0 al 4° e +2 al 5° (test) |
| 6 | Righe inerti nel pannello | sì: tolte le spunte diventate automatiche; ogni spunta nuova cambia un numero (test) |
| 7 | Dati calcolati non salvati | sì: i buff `feat:` sono ricalcolati, le regole dei due oggetti stanno nel loader |
| 8 | Desktop e mobile | sì per codice comune; ricette a 1440 e 375 |
| 9 | Doppia applicazione | sì: un talento automatico non ha più la spunta; la Sciarpa ha una sola spunta (test) |
| 10 | Il report dice quello che fa il codice | sì |
| 11 | Regola dal manuale | sì dove il libro c'è, sezione «Regole» |
| 12 | Advisor | sì |
| 13 | Estensione ad altri oggetti | sì: una riga per voce nella tabella «Regole» |
| 14 | Test di tutta l'area | sì |
| 15 | Tutte le strade dello stesso dato | sì, vedi «Altri lettori» |
| 16 | Collisioni e doppioni | sì: id del buff `feat:<id>:initiative-<statistica>`, distinto per talento e statistica |

## Test visti rossi prima del fix

- `BattleFormTab.damageType.dom.test.tsx` › i 4 casi (Forma Animale e Forma del Diavolo, EN e IT).
- `initiativeStatistic.test.ts` › 12 casi su 13.
- `initiativeItemTicks.test.ts` › Zerk, Cannocchiale della Vedetta, dipendenza da Zerk (3).

Dopo la revisione (commit a parte): il buff automatico prende il tipo dalla regola invece di «circostanza» fisso. `initiativeStatistic.test.ts` › «il buff automatico ha il tipo della regola» (status, item, senza tipo), 3 casi visti rossi. Su questo commit: il file di test (17 verdi) ed `eslint`; `tsc -b` non rilanciato (sul PC girava un altro controllo).

Nati verdi, e perché: i casi di `initiativeStatistic` sul non cumulo e sul livello sono guardie; la Sciarpa Spettrale era già modellata; i quattro casi nuovi del punto 5 (posizione e arma versatile) passano dal codice del giro precedente; `WeaponsPanel.zerkDamageTick.dom.test.tsx` (+2 in mischia, niente a distanza) e il controllo dei numeri di `I7a` sono nati dopo il codice.

Test che affermavano il disegno vecchio, riscritti sulla regola: `initiativePerceptionOnly.test.ts` (i quattro talenti non hanno più la spunta, il commento dice perché), `initiativeSkill.test.ts` (i selettori del tiro ora comprendono `initiative-<statistica>`), `I6a` (Percezione +19 senza spunte).

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Ogni riga a 1440 e 375, in italiano e in inglese. Le ricette 1 e 2 del giro precedente su `I6a` sono **superate** da queste.

1. Fixture `I6a-goloma-sorveglianza-L8`, iniziativa con Percezione: **+19** senza spunte; tra i «Modificatori opzionali per un tiro» **non** c'è «Consapevolezza dell'Imboscata». Accendere l'interruttore «Campo di Sorveglianza»: resta **+19**. Scegliere «Furtività»: **+2**, con e senza interruttore.
2. Fixture `I7a-kholo-evaso-L8`, iniziativa con Percezione: **+15**. Tra le abilità c'è «Occultismo»: sceglierlo, nessuna casella da confermare, **+13**. «Furtività» (con la sua casella): **+4**.
3. Stessa fixture, «Contesto» → «Duello», abilità «Inganno», spuntare la casella: **+11** (il +1 di Kholo Formica è già dentro). Tra i modificatori resta solo la voce di Kholo Formica sul Mentire: spuntata, il numero resta **+11**.
4. Stessa fixture, «Contesto» normale, Percezione. Nei «Modificatori opzionali per un tiro» spuntare la voce di Zerk «sto subendo lo Zerk (stadio 1)»: **+17**. Toglierla e spuntare quella del Cannocchiale della Vedetta: **+16**. Con entrambe: **+17** (due bonus di oggetto). Con l'Occultismo le stesse spunte non cambiano il +13.
5. Stessa fixture, tiro dei danni del Pugno: c'è la spunta di Zerk «ho dipendenza da Zerk, stadio 1, primo round del combattimento»; accesa, il modificatore del danno è quello di prima **+2**; l'attacco non cambia.
6. Stessa fixture, aggiungere dall'inventario la «Sciarpa Spettrale», indossarla e investirla: nei modificatori opzionali c'è **una sola** voce della Sciarpa; spuntata, Percezione **+16**.
7. Fixture `O3S1-druido-forma-L12`, linguetta «Forma», anteprima Forma Animale (Scimmia), tiro dei danni del Pugno: la finestra e lo storico dicono «Tiro del danno: Pugno (contundente)». Con «Effetti» → «Uno con gli Spiriti» e, in «Effetti situazionali», «Danno spirituale (Uno con gli Spiriti)»: «(spirituale)», formula invariata.

## Non verificato

- Nessuna prova nel browser (da brief). Le ricette 3-7 descrivono percorsi ricavati dal codice e dai test, non provati a schermo.
- Suite completa, `test:isolated` per intero, audit degli effetti per intero, build.
- Operatic Adventurer e i talenti automatici diversi da Ambush Awareness e Ant Kholo non hanno una fixture per il browser: solo test.
- Il tasto del danno persistente o del critico di una forma di battaglia non nomina il tipo.
- Le spunte di Zerk e del Cannocchiale spariscono se l'oggetto esce dall'inventario (per esempio finita l'ultima dose di Zerk, che dura fino a 1 ora).

## Visto di passaggio

- **Probabile rosso già presente sulla base**: `strikeDamageCaratterizzazione.test.ts`. Le 14 fixture `DCP*` (commit `a975f8951`) sono in `scripts/qa/fixtures` ma non nell'istantanea, né a `93a2261e8` né a `9a95eb716`; il test confronta tutte le fixture, quindi lì deve essere rosso (dedotto, non lanciato sulla base). Qui l'istantanea è stata rigenerata (serviva per `I7a`), quindi le comprende: sole aggiunte.
- La spunta di Kholo Formica sul Mentire compare anche sul tiro d'iniziativa con Inganno (era così anche prima): non cambia il numero, perché è dello stesso tipo del +1 automatico.
- Battlefield Surveyor ha lo stesso testo senza condizioni dei quattro talenti, ma resta una spunta (vedi Decisioni).
- Il -2 di Assordato all'iniziativa con la Percezione vale sempre ed è ancora una spunta.
- Gli stadi 2 e successivi dello Zerk (prosciugato) non sono modellati.

## Decisioni

- Automatici anche Harmlessly Cute, Ant Kholo ed Escaped from Time, oltre ai quattro del punto 3: hanno la stessa forma («sempre, con quella statistica»).
- Aggiunta la scelta di Occultismo per Evaso dal Tempo, che il testo concede e l'app non offriva.
- Battlefield Surveyor resta spunta: l'utente aveva segnalato che era sempre attivo (B180, PR #76). The Trumpet resta spunta (dipende dall'udito).
- Zerk ha anche la spunta sui danni in mischia per la dipendenza, separata da quella d'iniziativa.
- La Sciarpa Spettrale resta com'era.
- Fixture `I7a` aggiunta per dare al QA ricette eseguibili.
- L'istantanea del danno si porta dietro anche le 14 fixture `DCP*`, mancanti sulla base: se un altro ramo le aggiunge, all'unione si tiene una sola copia.

## Altri lettori controllati

- Iniziativa: `getInitiativeCheck` → `useInitiativeRoll` (desktop, mobile, dado fisico), `getInitiativeMod` (solo audit), `InitiativeSkillSelector`, `selectorLabel` (etichette di buff e spunte). I buff `feat:` derivati restano fuori dalle liste dei buff.
- Regole degli oggetti: `getActiveRules` → pannello situazionale, finestra dei dadi.
- Etichetta della forma: finestra dei dadi, storico e tiri di sessione (`labelParts`).

## Advisor

Una consultazione prima di scrivere il punto 3 (elenco esplicito delle fonti automatiche, scelta di Occultismo, Sciarpa già modellata, `labelParts`); una prima di chiudere.

## Lezione nuova / Candidato hook / Candidato strumento

Candidato strumento: `check:delegato` lancia solo i test dei file cambiati, quindi non vede le guardie a conteggio esatto (`spellDamageLocalizeScan`, `backgroundSourceNames`): qui le ha viste solo `test:guardie`.

Candidato hook: `cd <sottocartella>` in un comando Bash sposta la cartella di lavoro delle chiamate dopo (Grep e comandi con percorsi relativi falliscono) → `cd` solo verso la radice assoluta del worktree, o percorsi assoluti. Lezione già scritta in `docs/lezioni/qa-browser-4.md`, errore ripetuto.
