# Lotto 1F: background, abilità e bonus (N14, N17, BE-08)

## Esito

- **Corrette:** BE-01, BE-02, BE-03, BE-10 (N14) e BE-27 (N17).
- **BE-08: voluta**, app invariata (default approvato dal coordinatore il 2026-11-29).
- Branch `claude/fix-1f-background` da `origin/lavoro/migliorie-6` (e9dbf93d4).

## Chiavi: prima → dopo (audit di background ed eredità, `AUDIT_FULL=1`)

| Difetto | Chiavi prima → dopo |
|---|---|
| BE-01 Nobile Brevic | 11 → 0 |
| BE-02 Il Braccato | 6 → 0 |
| BE-03 Figlio della Notorietà | 1 → 0 |
| BE-10 Sarangay della Luna Calante | 4 → 0 |
| BE-27 bonus sempre attivi | 3 → 0 |
| BE-08 Season of Ghosts | 6 in `KNOWN_BUGS` → 6 in `EXCEPTIONS` |

Giro completo con l'elenco vecchio: **solo** 25 chiavi «non più trovate» (le righe sopra), 0 difetti nuovi, 0 chiavi con casi cambiati. `KNOWN_CASES` invariato (le sue tre righe sono di altre chiavi).

**BE-08, perché è voluta.** Le description dei 6 background: «You can add one of the following two adjustments to any background» (facoltative) e «Typical: […] don't change your background's skill feat». Dare il talento base senza scelta è il fix del rilievo B3 della revisione #319 (commit 9595fd3df, [fix-qa-e1-2.md](fix-qa-e1-2.md)), fissato da `originChoiceVariants.test.ts` e ricontrollato nel QA E1-5. La guida di Season of Ghosts non è tra i manuali.

## File e comportamento

| File | Cambio |
|---|---|
| `src/data/errataSystem.ts` | `fixSelectionRefCase` (in `fixKnownBackgroundRules`): `rulesselections` → `rulesSelections` nel `GrantItem` di The Hunted. L'unico file dei dati con il refuso; il JSON non è toccato |
| `src/utils/backgroundPickedSkills.ts` | lettore unico delle scelte: abilità dietro predicato `rollOption:valore` (Brevic Noble); `getBackgroundPickedLore` (Brevic Noble e Child Of Notoriety: la Conoscenza è scritta solo nel testo); `getHeritageSkillPick` (elenco proprio del retaggio in `heritageChoices.skill`) |
| `src/utils/ancestryBackgroundEffects.ts` | `resolveLoreSkills`: con `backgroundPickedLore` aggiunge solo quella; senza scelta nessuna |
| `src/utils/recalcAbilitiesSkills.ts` | usa i due lettori |
| `src/utils/skillTrainingSlots.ts` | i posti liberi usano `getHeritageSkillPick`: abilità del Sarangay già data dalla classe = un'abilità in più |
| `src/utils/featurePlanChoices.ts` | niente casella `background-lore` per i due background |
| `src/utils/recalcModifiers.ts` | i FlatModifier senza predicato di background **e retaggio** diventano buff; per questi la Velocità è esclusa (la applica già `resolveSpeed`) |
| `docs/MAPPA-APP.md` §1.1 | i nuovi lettori |

`pf2e-loader.ts`, autorizzato dal coordinatore, **non è stato toccato**. `characterRecalculator.ts` non è servito.

**Schede salvate.** Un Nobile Brevic senza casato perde «Architecture Lore» (prima la riceveva sempre); con il casato riceve la coppia giusta. Una `backgroundLoreChoice` salvata per i due background non conta più (non viene cancellata). Nessuna scelta e nessun talento si cancella.

**Effetto oltre le chiavi (N17).** L'Halfling Osservatore riceve il +1 di circostanza alla sola CD di Percezione («You gain a +1 circumstance bonus to your Perception DC, though not to your Perception checks»): la CD è pubblicata al GM, la scheda del giocatore non la mostra (decisione del 2026-11-22).

### Frasi delle descrizioni

| Voce | Frase | Test |
|---|---|---|
| Brevic Noble | «You're trained in the Crafting skill and the Architecture Lore skill» (una coppia per casato) | BE-01 |
| The Hunted | «You gain your choice of either the Terrain Expertise or the Terrain Stalker skill feat» | BE-02 |
| Child Of Notoriety | «For the former, you're trained in the Diplomacy skill and the Genealogy Lore skill […] For the latter […] Intimidation skill and the Underworld Lore skill» | BE-03 |
| Waning Moon Sarangay | «You become trained in your choice of Acrobatics, Crafting, or Performance» | BE-10 |
| Saved by Clockwork | «You gain a +2 circumstance bonus to initiative rolls» | BE-27 |
| Battle-Trained Human (BB) | «You gain a +1 bonus to initiative rolls» (circostanza nei dati) | BE-27 |
| Ponygait Centaur | «You gain a +1 circumstance bonus to Reflex saving throws» | BE-27 |
| Observant Halfling | frase sopra | BE-27 |

**Regola dal manuale** (Player Core, riquadro «Calculating check results»): con più bonus dello stesso tipo si applica solo il più alto; provato con Salvato dall'Orologeria e Incredible Initiative (due +2 di circostanza = +2).

### Altri lettori controllati

`getBackgroundPickedSkills` (ricalcolo, posti liberi); `heritageSkillChoice` (`originFeatPresets`: presceglie solo i talenti concessi, il Sarangay non ne ha; `featurePlanChoices`: casella «qualsiasi abilità», invariata; `CharacterSheetPage`); `loreOptions` / `trainedLore` (`existingLores` e `knownLore`: cataloghi di nomi; `backgroundItemFeats`: solo Additional Lore; `BrowsePage`: etichetta, vedi «Resta aperto»); `levelSections.ts` (nomina il casato di Brevic solo in un commento sulle caselle); `general.audit.test.ts` (Brevic Noble è nell'elenco di un controllo, esito dentro `audit:effects`); `scripts/obsidian/fonti.mjs` (legge l'elenco noto: `obsidianEsporta` dentro `audit:effects`); Velocità (`recalcMovementSenses`); CD difensive (`defenseDCs`).

## Modifiche sotto `src/audit`

| File | Cambio |
|---|---|
| `backgroundHeritage.known.ts` | tolte le voci BE-01, BE-02, BE-03, BE-10, BE-27; le 6 chiavi di BE-08 passano in `EXCEPTIONS` con la citazione e il rimando a B3/#319 |

Nessuna fotografia riscritta.

## Comandi eseguiti (con risultato)

| Comando | Risultato |
|---|---|
| `originSkillsBonuses.test.ts` prima del fix | 22 rossi, 7 verdi |
| 5 file di test delle origini dopo il fix | 130/130 |
| `AUDIT_FULL=1 vitest … backgroundHeritage` (codice corretto, elenco vecchio) | solo le 25 chiavi attese «non più trovate» (400 s) |
| 38 file di test collegati (compreso `situationalNoChange`) | 38/38 file, 583/583 test; `situationalNoChange.baseline.json` non riscritto |
| test:guardie: esito | **verde**, circa 4 min: 63 file e 3.708 test (11 saltati), 12 file e 159 test di audit, giro isolato 2/2 |
| `npm run audit:effects` | **uscita 1, nessun test rosso**: 60 file su 61 passati (667 test, 5 saltati; `general.audit` e `obsidianEsporta` verdi); `k9Invariants` senza esito per `Timeout calling "onTaskUpdate"` del worker. Rilanciato da solo: **verde**, 19/19 |
| `check:delegato` (senza `--audit`) e `npm run lint` | `check:delegato` verde (11 file in area, `tsc -b` 0 errori, eslint 0 problemi, fixture QA verdi); lint 0 errori, 62 avvisi (il tetto) |
| `originSkillsBonuses.test.ts` finale (con i 3 test aggiunti dopo il parere) | 30/30 |

I tre test aggiunti dopo il secondo parere (etichette italiane, CD pubblicata, cumulo con Incredible Initiative) sono nati verdi, dopo il fix.

Suite completa, `test:isolated`, build: non lanciati (li fa il coordinatore). Il giro completo dell'audit non è stato ripetuto dopo la modifica dell'elenco: il giro normale è dentro `audit:effects`.

## Checklist

| # | Voce | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | sì |
| 2 | Stringhe in due lingue | n.a.: nessuna stringa nuova |
| 3 | Niente inglese nell'interfaccia italiana | le 8 Conoscenze si mostrano come «Conoscenza (…)» (testato); 7 hanno la traduzione in `loreSubtypeTranslations`, «Brevoy» è un nome proprio; vedi «Resta aperto» per i buff |
| 4 | Slug e `_id` | n.a.: le tabelle sono per nome di background; i talenti arrivano dal lettore comune |
| 5 | Livello | talento di The Hunted provato al 1° livello; nessun effetto di questo lotto dipende dal livello |
| 6 | Righe inerti nel pannello | n.a.: nessuna riga nuova |
| 7 | Dati calcolati non salvati | abilità e buff ricostruiti a ogni ricalcolo; spariscono togliendo l'origine (testato) |
| 8 | Desktop e telefono | stessa logica; non verificato nel browser |
| 9 | Doppia applicazione | Velocità dei retaggi contata una volta (test su 3 retaggi) |
| 10 | Report = codice | sì |
| 11 | Regola con frase | tabella sopra |
| 12 | Advisor | sì |
| 13 | Estensione ad altri oggetti | il lettore generico dei bonus tocca i 10 FlatModifier senza predicato di background e retaggi: 4 nuovi buff (Saved by Clockwork, Battle-Trained, Ponygait, Observant), gli altri sono Velocità escluse (o la Velocità di nuoto, selettore non letto) |
| 14 | Test dell'area | 38 file collegati |
| 15 | Tutte le strade | «Altri lettori controllati» |
| 16 | Collisioni | un buff per regola e per origine (`feat:<id>:<selettore>:<tipo origine>:<indice>`); ricalcolo ripetuto testato |

## Test visti rossi prima del fix

`src/utils/originSkillsBonuses.test.ts`: tutti i blocchi BE-01 (9), BE-03 («intimidation dà Underworld Lore», «senza scelta…»), BE-02 (i due talenti), BE-10 (le tre abilità e l'abilità in più), BE-27 (i cinque bonus): 22. I 7 verdi fin dall'inizio sono guardie: Diplomazia → Genealogy, The Hunted e Sarangay senza scelta, la casella assente dove non c'era, le tre Velocità non raddoppiate.

## Da ricontrollare nel browser

A 1440 e 375:

1. Piano, Nobile Brevic: c'è solo la casella del casato (niente casella della Conoscenza); scelto Surtova compaiono Inganno e Conoscenza (Politica), e cambiando casato cambiano.
2. Piano, Figlio della Notorietà: nessuna casella della Conoscenza; Intimidire dà Conoscenza (Malavita).
3. Piano, Il Braccato: scelto il talento, compare tra i talenti.
4. Sarangay della Luna Calante: scelta l'abilità, risulta addestrata.
5. Salvato dall'Orologeria: iniziativa +2; Centauro Andatura da Pony: Riflessi +1. Nel telefono, l'elenco dei bonus: controllare il nome della fonte (vedi «Resta aperto»).

## Non verificato

- Niente nel browser.
- CI di GitHub non lanciata.
- Umano Addestrato in Battaglia: la description dice solo «+1 bonus»; il tipo «circostanza» viene dai dati (il Beginner Box non è tra i manuali).

## Resta aperto (non di questo lotto)

- I buff che vengono da talenti, e ora da background e retaggi, portano il nome inglese della fonte (`getBuffDisplayName` traduce solo privilegi di classe e ikon); la scheda desktop li nasconde dall'elenco dei bonus attivi. Comportamento preesistente.
- La pagina Sfoglia mostra per Nobile Brevic e Figlio della Notorietà solo la prima Conoscenza (`trainedLore`).
- Le scelte di abilità che il manuale dà a un retaggio quando l'abilità è già addestrata (retaggi con abilità fissa) non danno un'abilità in più: come prima.

## Decisioni richieste

Nessuna.

## Lezione nuova

- docs/lezioni/test-tipi-lint.md — `audit:effects` con uscita 1 e nessun test rosso (`Timeout calling "onTaskUpdate"`): trovare il file senza esito e rilanciarlo da solo.

## Advisor

- Prima di scrivere codice: BE-08 da non toccare (contraddice un fix documentato), trappola della Velocità in N17, un solo meccanismo per BE-01/BE-03, estensione di `getBackgroundPickedSkills` invece di `buildSheetFacts`.
- A lavoro committato: nessun cambio al codice; aggiunti i test sulle etichette italiane, sul valore della CD di Percezione pubblicata e sul cumulo con Incredible Initiative, corretta la riga della mappa sui retaggi, dichiarato il tipo di Battle-Trained.
