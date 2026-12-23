# Fix lingua (correzioni dal controllo L2)

Sessione delegata (coordinatore "Coordinamento progetto illimitato", id `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`). Branch `claude/fix-lingua-332805` (worktree dedicato, base `test/controlli-audit`, portato in avanti con `git merge --ff-only`). Brief: punti 1-2 applicati, punto 3 solo proposta.

## Esito

| Punto | Esito |
|---|---|
| 1. «negromanzia» → «necromanzia» | Fatto. `grep -ri negromant src/` (escluso `src/data/pf2e/`): restano solo il codice di compatibilità, i controlli e il test sulla regola (vedi sotto). |
| 2. Caratteri corrotti e «HP» | Fatto: 27 voci corrette + 2 «PF» + 1 «rango». Whitelist dei termini ridotta a 2 voci (13 «BT», 1 falso positivo di apostrofo). |
| 3. Proposta nomi duplicati | Scritta in [proposta-nomi-duplicati.md](proposta-nomi-duplicati.md): 24 rinomine (23 gruppi + B007), **non applicate**. |

## Punto 1: necromanzia

Sostituzioni (replace_all, maiuscole preservate):
- `src/data/i18n/feats.it.json` (13 righe), `spells.it.json` (3), `equipment.it.json` (1), `deities/080-159.it.json` (2): «negromanzia» → «necromanzia».
- `deities/240-319.it.json` (`deity-orcus/edicts`): «magia negromantica» → «magia necromantica».
- `src/data/translations.ts` (4 voci): «Negromanzia Ampliata/Esperta/Leggendaria/Maestra» → «Necromanzia …» (il tratto «Necromancy» era già «Necromanzia» a `translations.ts:3891`).
- **File fuori dall'elenco del brief ma necessari al criterio `grep = 0`** (solo stringhe, nessun codice): `src/data/classFeatureNamesIt.ts` (3 nomi dei privilegi del Necromante) e `src/data/classFeatureDescriptionsIt/necromancer.ts` (2 descrizioni). Segnalo la sovrapposizione.
- `src/i18n/it.ts`: nessuna occorrenza.
- Glossario: nuova regola `negromanzia` (`\bnegromanzi\w*`, motivo «decisione utente 2026-11-13», bug B102) in `glossario-vietati.json`; la regola `negromante` già copriva «negromantico/a» e ha il motivo aggiornato. Voce `negromante` tolta da `glossario-whitelist.json`.
- Test (`glossarioVietati.test.ts`): nuovo caso che prova che «negromanzia», «Negromanzia Esperta» e «negromantica» scattano; il caso delle parole corrette ora usa «necromanzia».
- `docs/GLOSSARIO-IT.md`: aggiunta la decisione (sezione «Altri termini») e aggiornata la tabella dei controlli.

**Occorrenze «negrom» che restano in `src/` (volute):** `glossario-vietati.json` e `glossarioVietati.test.ts` (la regola e le sue prove), `necromanteTerminology.it.test.ts` (regex del test esistente), e `src/utils/sharedFeatureClassFilter.ts:32` (`Necromancer: ['Necromante', 'Negromante']`): è **codice** (alias per riconoscere salvataggi con il vecchio nome della classe), fuori area, non toccato. Da decidere con il coordinatore se togliere l'alias.

## Punto 2: caratteri corrotti

Cause controllate sul testo inglese in `src/data/pf2e/`:
- **13 `Intensificato (N?)`** in `spells.it.json` → `(N°)`; **«N? rango»** (11 voci, anche in `equipment-combat.it.json`) → `N° rango`; **«Come 8?, e se»** → «Come 8°»; **`<strong>1?</strong>`, `2?`** in `equipment-combat.it.json` (elenchi di incantesimi per rango) → `1°`, `2°`.
- **Tabella dei Tarocchi Harrow** (`spells.it.json`, rituale `ofAQyLtLEGnOIs3N`): «1?Martelli … 6?Corone» → «1—Martelli … 6—Corone». Il sorgente inglese è `1—Hammers (Str)`, quindi qui il carattere perso era il **trattino lungo, non «°»**. La voce faceva parte dei «20 ordinali» del brief.
- **7 `Attivazione?Nome`** in `equipment-combat.it.json` → `Attivazione—Nome` (stessa grafia di centinaia di altre voci).
- `src/i18n/it.ts`: `druid.companionHP` «HP compagno» → «PF compagno»; `summoner.sharedHp` «HP condivisi» → «PF condivisi» («PF» è già in uso: `stats.hpShort`, `mobileSheet.currentHP`, …).
- **Corretto in più** (era «da non toccare se non chiaro»; qui era chiaro): `actions.it.json` `descriptions/OizxuPb44g3eHPFh`: «in base al grado e alla rarità dell'incantesimo» → «in base al rango e alla rarità dell'incantesimo». La voce è **Borrow an Arcane Spell** (non Identify Magic come diceva la whitelist); il sorgente inglese dice «the spell's rank and rarity». Voce tolta dalla whitelist.
- Whitelist: tolte le voci `interrogativo-in-parola`, le tre `ordinale-perso` e `hp-inglese`.

**Non toccato** (da chiarire): le **13 voci «BT»** in `equipment.it.json` (restano in whitelist: stesso motivo che le identifica, «BT» → «SR» nelle tabelle e nei testi; il brief chiedeva di non toccarle).

## Comandi eseguiti

- `git merge --ff-only test/controlli-audit` (il worktree era 1 commit indietro); `npm install`.
- Scansione di prova (script di sola lettura in scratchpad): 0 corrispondenze `\p{L}\?\p{L}` / `\d\?` residue in `spells.it.json` e `equipment-combat.it.json`.
- `npx vitest run src/i18n src/data/necromanteTerminology.it.test.ts src/data/i18n`: **7 file, 49 test verdi** (inclusi `glossarioVietati`, `caratteriSospetti`, `nomiDuplicati`, `necromanteTerminology`, `i18nParity`, `classModalsItalian`, `data/i18n/index`).
- Verifiche di chiusura (tsc, eslint, `check:delegato`): vedi sezione in fondo.

## Cosa NON è verificato

- Suite completa non lanciata (la lancia il coordinatore).
- Non ho aperto il browser: tutte le correzioni sono testi dentro JSON/stringhe.
- Le 13 «BT» e l'alias «Negromante» in `sharedFeatureClassFilter.ts` restano.
- Nei dati non-JSON (`src/data/*.ts`, `src/utils/*.ts`) non ho cercato altre grafie «negromanzia» oltre a quelle trovate dal grep sull'intero `src/` (0 residue nelle stringhe).

## Da ricontrollare nel browser

- Scheda di un Necromante (livello 5+): nome e descrizione dei privilegi «Necromanzia Esperta/Maestra/Leggendaria» nel modale di classe e nell'elenco dei privilegi → deve leggersi «Necromanzia», non «Negromanzia». (320 px e 1440 px: nessun cambio di layout atteso.)
- Dettaglio dell'incantesimo «Tarocchi Harrow» (rituale `ofAQyLtLEGnOIs3N`) → la tabella deve mostrare «1—Martelli … 6—Corone».
- Dettaglio di uno degli oggetti con «Attivazione—Nome» di `equipment-combat.it.json` (es. `descriptions/fqOcjvpOdIIAx0k5`, «Oscurità per i Miei Nemici») → trattino lungo e nessun «?» visibile.
- Sheet Druido (compagno animale) e Evocatore: etichette «PF compagno» e «PF condivisi».
