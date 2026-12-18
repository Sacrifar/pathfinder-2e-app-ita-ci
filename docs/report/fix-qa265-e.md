# fix-qa265-e: tre voci basse del QA n265

## Esito

Fatto, tutte e tre le voci. Branch `claude/fix-qa265-e`, base `origin/lavoro/migliorie-6` @19f08b2a3.

1. Avvisi di competenza: **i dati erano giusti**, corretto il validatore.
2. «persistente» di troppo: **l'app era giusta**, corretta solo la riga della ricetta. Nessun codice cambiato.
3. Forma a muro: le righe dei Colpi del costrutto sono nascoste.

Tabella dei casi: 32 (25 sul validatore, 7 sul muro). Rossi prima del fix: 10 al primo giro, 4 al secondo (revisione della PR), 1 al terzo (serie `undefined`).

Terzo giro: una serie facoltativa presente ma `undefined` (per esempio `advanced`) si salta; prima `validateGameRules()` andava in errore, sia nel controllo delle lunghezze sia in `rankArrays`. Test visto rosso: `gameRuleValidator.test.ts` › «una serie presente ma undefined si salta, nelle competenze, nei gruppi d'armi e negli override».

Commit: primo giro `c2800454e`, `2ed809742`; secondo giro `e4523a3e3` più il commit di ritocco che lo segue.

## Regole e casi limite

### 1. Avvisi «[proficiency] … usually level»

- **Vecchia soglia del validatore**: esperto al 7°, maestro e leggendario al 15°. Non è una regola per le competenze date dai privilegi di classe: per quelle non esiste un livello minimo generico. (Gli aumenti di **abilità**, `Player Core` «Skill Increases», arrivano a maestro dal 7° e a leggendario dal 15°.)
- **Barbaro** (`Player Core 2`): Brutalità 5° (armi e attacchi senz'armi esperto), Competenza nelle armature medie 13° (senz'armatura, leggere, medie esperto), Maestria nelle armi 13°, Maestria nelle armature 19°. `classProgressions.ts` coincide.
- **Campione** (`Player Core 2`): armi esperto 5°, armature esperto 7°, armi e armature maestro 13°, armature leggendario 17°. `classProgressions.ts` coincide.
- Conclusione: i dati sono giusti, sbaglia il validatore. L'errore non riguarda solo Barbaro e Campione: 228 avvisi su 16 classi.

| caso | atteso |
|---|---|
| `validateGameRules()` sui dati veri | nessun avviso né errore di competenza |
| serie con maestro o leggendario presto (Guerriero) | nessuna segnalazione |
| serie che scende al salire del livello | segnalata |
| grado fuori da 0-4, o non intero | segnalato |
| grado valido dopo uno fuori scala | nessun falso calo |
| calo dopo un grado non valido (negativo, NaN) | segnalato rispetto all'ultimo grado valido |
| calo in gruppi d'armi, tiri salvezza, Percezione, CD di classe, incantesimi | segnalato come errore |
| calo nell'override di una specializzazione | segnalato, col nome della specializzazione |
| gradi di Barbaro e Campione ai livelli di soglia | come da manuale (tabella nel test) |

### 2. «persistente» di troppo (INV3)

- Il report di QA («Ricette superate o da segnalare») dice che il doppione sta nella **ricetta** (`fix-qa-n264-inventore.md`, riga 148), non nell'app: il tasto mostra «Danno persistente (solo su colpo critico) 1d10 [fuoco] - Infuocata».
- Controllato nel codice (`PersistentStrikeButtons.tsx`, `DamageFormula.tsx`): tasto e `aria-label` dicono «persistente» una volta; a 375 la parola accanto all'icona è il tipo («fuoco»).

### 3. Costrutto in forma a muro (INV4)

- **Regola** (`description` di Revolutionary Innovation, «Wall Configuration»; `Guns & Gears`, stessa voce): finché è un muro il costrutto non può compiere azioni, tranne la stessa attività per tornare normale, è impreparato e ha −2 di stato aggiuntivo alla CA. Quindi **non può colpire**: le righe dei Colpi si nascondono.

| caso | atteso |
|---|---|
| muro acceso, IT ed EN | nessuna riga di Colpo, nessun tasto, resta la nota «Muro: …» |
| muro spento | righe e tasti presenti |
| torretta | righe e tasti presenti |
| muro e torretta salvati insieme | vale il muro: nessuna riga |
| livello 14 con `wallMode` salvato (modifica non ancora attiva) | righe e tasti presenti |
| scheda stampata | invariata: stampa lo stato normale e la riga «Muro» |

## File e comportamento

| file | cosa cambia |
|---|---|
| `src/data/gameRuleValidator.ts` | tolte le soglie (`proficiencyUnlocks`). Il controllo segnala, come errore, un grado fuori da 0-4 o che scende rispetto all'ultimo grado valido (`checkRankProgression`), nelle serie di gradi delle progressioni di classe: armature, armi, gruppi d'armi, tiri salvezza, Percezione, CD di classe, incantesimi e le stesse voci di `classSpecializationOverrides` |
| `docs/QA-PLAYBOOK.md`, `MODULARITY.md` | testi sulla vecchia soglia aggiornati |
| `src/data/gameRuleValidator.baseline.json`, `.ratchet.test.ts` | avvisi 228 → 0, tolto il motivo di `gameRules.proficiency` |
| `src/data/gameRuleValidator.test.ts` | casi nuovi |
| `src/components/desktop/InventorModal.tsx` | a muro non elenca i Colpi del costrutto (la nota «Muro: …» resta) |
| `src/components/desktop/PetAttackRolls.danni.dom.test.tsx` | il caso del muro ora chiede righe nascoste (prima chiedeva righe senza tasti), più IT/EN, muro con torretta, 14° livello |
| `docs/report/fix-qa-n264-inventore.md` | riga 148: tolto il secondo «persistente»; riga 149: nota sulle righe nascoste |

Altri lettori controllati:

- Colpi del costrutto (lettori di `calculateConstructStats`): `InventorModal.tsx` è l'unico a schermo che li elenca (`MAPPA-APP.md`, §4 «Tiri dei Colpi dei compagni»). `printCompanions.ts` stampa lo stato normale (invariato). `sessionMinions.ts` pubblica al GM solo nome e PF. `InventorConstructOptions.tsx` usa i nomi dei Colpi solo nei menu delle modifiche (invariato).
- `validateGameRules()`: `devValidation.ts` e i due test del validatore. `dataValidator.ts` controlla solo la lunghezza delle serie, non i gradi: nessun doppione.

## Comandi eseguiti

| comando | risultato |
|---|---|
| `npx vitest run` sui due file di test nuovi, prima del fix | 10 rossi, 42 verdi |
| `npx vitest run src/data/gameRuleValidator src/components/desktop/PetAttackRolls src/components/desktop/InventorModal src/utils/inventorConstruct.test.ts src/utils/printCompanions.test.ts src/utils/runePersistent.test.ts src/data/classProgressions.test.ts --poolOptions.forks.maxForks=2` | 16 file, 272 test verdi |
| `npx tsc -b` | pulito |
| `npx eslint` sui file toccati | pulito |

`test:guardie`: non lanciato (il brief lo vieta in locale). `check:delegato`: idem, li fa la CI.

## Checklist

1. Test rosso prima del fix: sì per le voci 1 e 3; n.a. per la 2 (solo documento).
2. Stringhe in entrambe le lingue: n.a., nessuna stringa nuova a schermo (i messaggi del validatore vanno solo in console, in inglese come gli altri).
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a., nessun rilevatore toccato.
5. Livello: sì, muro salvato al 14° ignorato, al 15° vale.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: sì, la finestra dell'Inventore è la stessa; da guardare a 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì, in «Regole e casi limite».
12. Advisor: sì.
13. Estensione ad altri oggetti: il controllo dei gradi tocca tutte le classi (erano 16 con avvisi, non 2): stessa causa, un solo controllo.
14. Test di tutta l'area: sì, i file dell'Inventore, della stampa, delle rune e del validatore.
15. Tutte le strade dello stesso dato: sì, vedi «Altri lettori controllati».
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix

- `gameRuleValidator.test.ts` › «sui dati veri il validatore non segnala nulla» (228 avvisi).
- `gameRuleValidator.test.ts` › i sei casi di `checkRankProgression` (la funzione non esisteva).
- `PetAttackRolls.danni.dom.test.tsx` › «it, costrutto a muro (livello 15)», «en, costrutto a muro (livello 15)», «it, costrutto a muro con la torretta salvata (livello 15)».
- Secondo giro, `gameRuleValidator.test.ts` › «dopo un grado fuori scala nessun falso calo», «un calo dopo un grado negativo», «un calo dopo un grado che non è un numero», «armature, armi, gruppi d'armi, tiri salvezza, Percezione, CD di classe, incantesimi e specializzazioni».

I 13 casi sui gradi di Barbaro e Campione erano già verdi: provano che i dati coincidono col manuale. La voce 2 non ha un test: cambia solo un documento.

## Da ricontrollare nel browser

Fixture `DCP1-inventore-costrutto-L3` (Innovazione Costrutto, senza modifiche salvate). Preparazione, come nel QA n265: livello 15 dall'intestazione della scheda; «Privilegi e scelte di classe» → scheda Innovazione; negli slot delle modifiche scegliere «Lanciaproiettili» (iniziale), «Configurazione a Torretta» (7°) e «Configurazione a Muro» (15°). A 1440 e 375, IT ed EN.

1. Accendere «Forma a muro». Atteso: nel blocco del costrutto nessuna riga «Schianto», «Lama» (o «Spunzone» se perforante) né «Lanciatore» e nessun tasto di tiro; restano la Velocità a 0 m con «(forma a muro)» e «Muro: nessuna azione se non tornare normale; Impreparato e penalità di stato −2 alla CA» (EN: «Speed 0 ft (wall form)», «Wall: no actions except turning back; off-guard and -2 status penalty to AC»).
2. Spegnere «Forma a muro». Atteso: tornano le righe dei tre Colpi con i tasti.
3. Stampa (`/sheet/:id/print`) con la forma a muro accesa. Atteso: invariata (Colpi stampati, riga del muro con la CA).
4. Console di sviluppo al caricamento di una scheda qualsiasi. Atteso: nessun avviso `[proficiency]`.

## Non verificato

- Nessuna prova nel browser (il brief la lascia al QA): testi delle velocità e nome del secondo Colpo ripresi dal QA e dal codice.
- Suite completa, audit, `test:guardie`, build: li fa la CI.

## Visto di passaggio

- In console resta, a ogni caricamento in sviluppo, l'informazione `[spells] Spell slot validation not yet implemented` (segnaposto del validatore).
- Le ricette in `fix-inventore-seguiti.md` («Colpi elencati senza pulsanti di tiro») sono superate da questo lotto; il documento è storico e non l'ho toccato.
- `OFFICIAL_RULES.spellSlotsPerLevel` non è letto da nessun controllo.
- `scripts/smoke-build.mjs` ha ancora un commento sulle «centinaia» di note dei validatori in sviluppo (nessun filtro apposta per `[proficiency]`): fuori dall'elenco, non toccato.

## Secondo giro (revisione della PR #779)

| voce | correzione | rosso prima |
|---|---|---|
| A1 | caso con progressione finta che entra da `validateGameRules()` e controlla gli errori, messaggio per messaggio; `checkRankProgression` confrontata per `level`, `value`, `problem`; titoli col conteggio atteso, «non addestrato, poi addestrato» | il caso finto (mancavano 7 serie su 9) |
| A2 | confronto con l'ultimo grado valido | 3 casi (falso calo dopo un 5; calo non visto dopo −1 e dopo NaN) |
| A3 | controllate anche le altre serie di gradi e gli override; la baseline resta a 0 sui dati veri | il caso di A1 |
| A4 | intestazione di `gameRuleValidator.ts`, `QA-PLAYBOOK.md`, `MODULARITY.md` (l'esempio e, nello stesso file, le due righe «Proficiency unlocks» sulla stessa regola tolta), commento del test | n.a. |

Non coperto, fuori dall'elenco: le serie di gradi di `FIGHTER_WEAPON_MASTERY_GROUP` e `FIGHTER_WEAPON_LEGEND_GROUP` (esportate, lette da `classProficiency.ts`), `NECROMANCER_REAPER_OVERRIDE` e la progressione di ripiego (costanti interne).

Verifiche del secondo giro: `gameRuleValidator.test.ts`, ratchet, `classProgressions.test.ts`: 53 test verdi (4 rossi prima del fix); `tsc -b` ed `eslint` sui file toccati puliti.

## Decisioni

- **Voce 1:** niente eccezione per Barbaro e Campione. La soglia era sbagliata per ogni classe (228 avvisi su 16 classi), quindi è tolta e sostituita da un controllo che vale sempre (gradi 0-4, mai in discesa).
- **Voce 2:** il brief chiedeva di correggere il «testo generato», ma il report di QA dice che il doppione è nella ricetta e il codice lo conferma. Corretta la ricetta.
- **Voce 3:** righe nascoste (la regola vieta ogni azione). Sostituisce la scelta del 2026-12-12 (rilievo B1: righe senza tasti), su richiesta del brief.

## Advisor

Tre consultazioni: prima di scrivere (soglie sbagliate per tutte le classi e non solo due; aggiornare baseline e motivi; voce 2 solo documento), prima del primo push (nel test gli id di classe scritti a mano sostituiti con `getClassIdByName`; ricontrollati i lettori del costrutto; testi della ricetta presi dal codice) e dopo il secondo giro (titoli dei casi per intero; tolto il richiamo agli aumenti di abilità da commento, `MODULARITY.md` e PR; frase del `QA-PLAYBOOK.md` controllata sullo script; report allineato).

La skill `diagnosing-bugs` non è stata usata: le cause erano leggibili direttamente (una soglia nel validatore, una condizione mancante sulle righe) e ogni difetto ha avuto il suo test rosso prima della correzione.
