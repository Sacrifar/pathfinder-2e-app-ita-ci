# Lotto 3D-eccezioni: i motivi «eccezione» dell'elenco dei campi non letti

Branch `claude/3d-eccezioni`, base `claude/fix-v02-c` (`b93fa6bdf`): il branch nasce sopra V02-c (#425), che poi è stata unita: la PR mostra solo i due file di questo lotto, ed ha un commit «wip» nella storia. Dai triage [triage-3d-v02.md](triage-3d-v02.md) e [triage-3d-v01-v03.md](triage-3d-v01-v03.md). Solo `src/audit/ruleFields.known.ts` e questo report: **nessun codice dell'app, nessun conteggio di `KNOWN_CASES`, nessuna chiave aggiunta o tolta**.

**Che cosa sono i «motivi»:** il brief diceva «solo commenti». I motivi non sono commenti `//` ma i **valori di testo** dell'elenco (`UNREAD_FIELDS`, `DEFAULT_ON_KNOWN`) che l'audit legge e che lo script di Obsidian riporta; cambia anche qualche costante del file (sotto). Nessuna riga di codice dell'app.

## Esito

Fatto. Le righe che i triage hanno trovato innocue **e provate** passano da «da verificare (media|bassa): …» a «eccezione: …», ognuna col suo motivo breve. Le righe il cui «nessun effetto» poggia su un controllo non fatto, o su un caso in cui la scheda differisce, restano «da verificare (bassa)» col limite scritto nel motivo.

| Elenco | Prima | Dopo |
|---|---|---|
| `UNREAD_FIELDS` (68 righe) | 2 già eccezione, 47 «bassa», 19 «media» | **57 eccezioni, 11 «da verificare (bassa)», 0 «media»** |
| `DEFAULT_ON_KNOWN` (26 righe) | 26 da verificare (`H2`, `OWN_CONTROLS`, `SPELLSHAPE`, `NO_DEFAULT`) | **26 eccezioni** |

**81 righe riscritte** (55 di `UNREAD_FIELDS` e 26 di `DEFAULT_ON_KNOWN`). Il brief diceva «circa 74» (47 di V01 + 27 di V03 del triage): in più ci sono **19 righe «media» del triage V02** (le requiresEquipped, `requiresInvested`, `CraftingAbility.predicate`, `DamageDice.toggleable`, `FlatModifier.ability`, `requireInvestment`, `allowDuplicate`, `Resistance.override`, `RollOption.alwaysActive` / `disabledValue` / `domain`, `SubstituteRoll.required` / `selectors`), di cui 6 sono rimaste «da verificare». Se il coordinatore vuole solo il perimetro del brief, le righe di V02 sono separabili (un commit solo, tutte nel blocco `UNREAD_FIELDS`). Le 26 di V03 sono una in meno delle 27 del triage perché una è già stata corretta da un altro lotto.

## Come ho verificato

- **Triage già fatti**, con le loro prove (S = scheda di prova, C = codice, D = giudizio sui dati): ogni motivo è quello del triage, accorciato.
- **Riletti per questo lotto**, contro la fonte:
  - **Bussole** (`AdjustModifier.requiresEquipped`): la description di Compass dice «Without a compass, you take a -2 item penalty»; `adjustModifierRules.ts` e `adjustModifierCoverage.ts` dicono che la scheda non genera la penalità `no-compass`: non c'è niente da togliere.
  - **`requiresInvested` / `requireInvestment`:** nel codice di Foundry (`rule-element/base.ts`) il campo si chiama `requiresInvestment`; il nome dei dati non c'è nello schema, e nel codice dell'app nessuno li legge.
  - **`DamageAlteration.priority`:** Energized Spark (110: tipo del danno spirituale degli Esemplari) e Ceremony of Sun's Gift (150: dadi di Sunlight Healing) alterano valori diversi: la priorità non decide nessun numero. Prima era una delle sei righe lasciate aperte dal triage; ora è chiusa.
  - `Resistance.override` (The Devil Inside: «fuoco 6» e «fuoco 16» al 12°, provato nel triage V02).
- **Non rifatte, fidandosi del triage:** le prove S dei 27 di V03 e il giudizio sui dati (D) dei 47 di V01: «non ho provato fonte per fonte», e così resta.

## Righe lasciate «da verificare (bassa)» (11)

Il motivo di ogni riga dice che cosa manca. Le prime cinque sono quelle che il triage V01 stesso non chiude senza un controllo; le ultime sei sono righe «media» del triage V02 che qui scendono a «bassa» (il triage non ha trovato una differenza) ma restano aperte, perché il controllo è per gruppi o la scheda differisce in un caso.

| Riga | Che cosa manca |
|---|---|
| `Aura.radius` (133) | confrontare i raggi dei dati con le portate scritte a mano nelle offerte agli alleati |
| `ChoiceSet.allowedDrops` (15) | confrontare i filtri di trascinamento con le opzioni dei selettori dell'app |
| `ItemAlteration.priority` (155) | letta in parte (recupero dai persistenti); le 155 regole non sono state controllate una per una |
| `RollOption.count` (8) | non provato per Sea Gremlin, Fully Flighted e la seconda scelta tattica di Tactical Excellence |
| `SubstituteRoll.effectType` (3) | non provato se l'app lascia combinare due fortune |
| `GrantItem.allowDuplicate` (201) | controllato per gruppi di destinazione: non verificati i privilegi di classe uno per uno, il cumulo di due fonti di condizioni, Read the Land → Commune |
| `RollOption.alwaysActive` (109) | per gruppi: non verificati i 43 privilegi di classe, le interfacce di scelta delle singole fonti, che la scelta mancante sia visibile |
| `RollOption.disabledValue` (57) | per gruppi: non controllati uno per uno i moduli dedicati con un interruttore proprio |
| `RollOption.domain` (194) | per famiglie di tiri, non le regole senza selettore |
| `FlatModifier.requiresEquipped` (8) | la scheda differisce in un caso: la penalità del liuto sparisce se si toglie «in uso» |
| `GrantItem.requiresEquipped` (2) | la scheda differisce in un caso: Shadowpiercer portato e non segnato in uso non dà le condizioni |

## Tabella «chiave: prima → dopo»

Tutte le chiavi restano; cambia solo il tipo di motivo e il testo. Conteggi di `KNOWN_CASES` **invariati** (nessuna riga di quel blocco è stata toccata).

- 55 chiavi di `UNREAD_FIELDS`: «da verificare (bassa|media)» → «eccezione: …» (compresa `DamageAlteration.priority`, prima aperta); 11 restano «da verificare (bassa)» (tabella sopra); le altre 2 erano già eccezioni. Nessuna «media» o «alta» resta.
- 26 chiavi di `DEFAULT_ON_KNOWN`: «da verificare» → «eccezione: …».
- Costanti del file: tolti `media`, `NOT_EQUIPPED`, `CRAFT`, `H2`, `OWN_CONTROLS`, `NO_DEFAULT`, `PRIORITY` (non più usati: un `media` inutilizzato avrebbe fatto un avviso in più al tetto del lint); `EPHEMERAL`, `FOUNDRY_PHASE`, `SPELLSHAPE` ora sono eccezioni; nuovi `TOKEN_LIGHT` e `OWN_RAGE`. Le priorità hanno un motivo per tipo (una sola regola, ordine delle spunte o delle domande, condizioni diverse), non una frase unica.
- **Base:** la copia del file in `origin/lavoro/migliorie-6` usa ancora gli helper tolti e ha due righe che V02-c toglie (`GrantItem.preselectCoices`, `Strike.otherTags`); un merge di prova (`git merge-tree`) è pulito. V02-c (#425) è stata unita prima di questa PR, come doveva: se si fosse unita questa prima, il file della base avrebbe avuto ancora le righe di V02-c.
- **Lettori dei motivi:** `ruleFields.audit.test.ts` (formato `eccezione: …` / `da verificare (gravità): …`) e `scripts/obsidian/fonti.mjs` (stesse due forme). Nessun altro contatore per gravità nel repo.

## Comandi eseguiti (con risultato)

Uno alla volta, a PC libero (le code sono state lunghe: altre sessioni usavano l'audit).

- Audit dei campi (`ruleFields.audit.test.ts`, `ruleFieldsLib.audit.test.ts`): **2 file, 79 test, verde**, sul testo finale dei motivi.
- `eslint src/audit/ruleFields.known.ts`: 0 problemi. Il lint intero dell'ultimo stato del base era 62 avvisi / 0 errori; qui non cambia nessun import né costante usata fuori dal file, e il file non ha costanti inutilizzate (tolto `media`).
- `npm run check:delegato` (senza `--audit`): **VERDE** (`tsc -b` 0 errori, eslint 0 problemi sul file, fixture QA verde, residui e i18n a posto; nessun test vicino da eseguire).

test:guardie: esito non lanciato. Il diff tocca solo i motivi (stringhe) in `src/audit/ruleFields.known.ts` e il report: nessun codice dell'app, nessun conteggio, nessun file i18n; come da brief, niente guardie complete. Ho controllato chi legge i motivi: `ruleFields.audit.test.ts` e `scripts/obsidian/fonti.mjs` (stesse due forme di motivo), nessun altro contatore per gravità.

## Checklist (DELEGA)

1 test rosso prima: n.a. (nessun comportamento cambia; il controllo «ogni motivo è scritto» e quello dei conteggi sono già nell'audit). 2-3 stringhe EN/IT: n.a. (testi dell'audit, non dell'app). 4 slug e `_id`: n.a. 5 livello: n.a. 6 righe inerti: n.a. 7 dati calcolati salvati: n.a. 8 desktop e mobile: n.a. 9 doppia applicazione: n.a. 10 il report dice quello che fa il codice: sì. 11 regola dal manuale: Compass (description) e lo schema di Foundry; per le altre il triage. 12 advisor: sì, una consultazione sul lavoro committato (sotto). 13 estensioni in blocco: no, un motivo per riga. 14 test dell'area: l'audit dei campi. 15 strade del dato: n.a. 16 collisioni: nessuna (un solo file; base V02-c che toccava le stesse righe).

## Test visti rossi prima del fix

Nessuno: non c'è un comportamento da correggere. Il test che garantisce il formato del motivo (`eccezione: .{10,}` oppure `da verificare (alta|media|bassa): .{10,}`) è già verde.

## Da ricontrollare nel browser

Niente: nessun effetto sull'app.

## Non verificato

- I motivi rimasti con prova D (giudizio sui dati) del triage V01: non rifatti uno per uno.
- Il codice di Foundry per le colonne «in Foundry» dei triage (tranne `requiresInvestment`).
- Niente browser.

## Decisioni richieste

Nessuna.

## Advisor

Una consultazione, sul lavoro già committato (prima del push): ha bloccato perché diversi motivi dicevano più di quanto i triage avessero provato. Chiuso così:
- **Un solo criterio per V01 e V02:** le righe controllate solo per gruppi (`allowDuplicate`, `alwaysActive`, `disabledValue`, `domain`) e quelle in cui la scheda differisce in un caso (`FlatModifier.requiresEquipped`, `GrantItem.requiresEquipped`) sono rimaste «da verificare (bassa)», col limite scritto.
- **Priorità:** un motivo per tipo (una sola regola, ordine delle spunte o delle domande, condizioni diverse), non una frase unica.
- **Cose dette su altri lotti** (Head Gem accesa di partenza, `itemRuleChoices.ts` che legge la `selection` di The Brass Dwarf): controllate in `fix-3d-a.md`, e il motivo cita il lotto.
- **Caveat ripristinati:** `Immunity.definition` (non provata a schermo; il ramo delle immunità non passa `definition`) e `FlatModifier.tags` (Baluardo Possente non provato).
- **Altri lettori dei motivi e confronto con la base:** controllati (sopra). La base ha ancora gli helper tolti, ma il merge di prova è pulito e l'ordine giusto è unire prima V02-c.
- **Dichiarato:** i motivi sono valori di testo e non commenti, le 19 righe di V02 vanno oltre il brief, la PR è impilata su V02-c con un commit «wip» nella storia.
