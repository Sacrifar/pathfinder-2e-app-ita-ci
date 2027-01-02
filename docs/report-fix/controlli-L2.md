# Controlli L2: lingua, controlli statici (K1b)

Sessione delegata (coordinatore "Coordinamento progetto illimitato"). Branch di lavoro `claude/controlli-l2-537e7a`, base `test/controlli-audit` (stessa punta, 08f00e7b). Nessuna traduzione modificata: le violazioni presenti sono in whitelist motivata.

## Esito

Tre controlli Vitest verdi, tutti sotto i 2 s (lettura di 14 MB di JSON inclusa), 30 test in totale. Documentazione in `docs/GLOSSARIO-IT.md` (nuova sezione "Controlli automatici di lingua").

| Punto | Test | Prova |
|---|---|---|
| 1. Termini vietati | `src/i18n/glossarioVietati.test.ts` (13 test) | «Negromante» iniettato in una stringa di prova (sia come file JSON sia come valore di `it.ts`, via `findViolations`) → violazione; sul testo attuale verde con 17 voci in whitelist (13 «BT», 2 «HP», 1 «negromantica», 1 «grado e alla rarità») |
| 2. Nomi duplicati | `src/data/i18n/nomiDuplicati.test.ts` (8 test) | Segnala Longsword/Greatsword «Spadone» (B007), in whitelist con stato `bug-aperto`; un duplicato nuovo o una voce di whitelist risolta rendono il test rosso |
| 3. Caratteri sospetti | `src/i18n/caratteriSospetti.test.ts` (9 test) | `?` in parola, `?` dopo cifra, apostrofo per accento (po'/mo'/di'/fa' ammessi), mojibake: casi unitari + testo attuale verde con 28 voci in whitelist (27 bug candidati `?`, 1 falso positivo) |

## File

Nuovi (nessun file esistente toccato tranne i due documenti):
- `src/i18n/glossarioLib.ts` (motore: funzioni pure + lettura dei JSON; non era nell'elenco dei file modificabili, ma è la parte condivisa dei tre test: lo segnalo)
- `src/i18n/glossario-vietati.json` (regole `terms` e `chars`, motivo e bug per ciascuna), `src/i18n/glossario-whitelist.json`
- `src/i18n/glossarioVietati.test.ts`, `src/i18n/caratteriSospetti.test.ts`
- `src/data/i18n/nomiDuplicati.test.ts`, `src/data/i18n/nomi-duplicati-whitelist.json`
- `docs/report-fix/controlli-L2.md` (questo), `docs/GLOSSARIO-IT.md` (sezione aggiunta), `docs/LEZIONI-AGENTI.md` (righe aggiunte)

## Comandi eseguiti

- `npm install` (all'inizio; già presente `src/data/generated/pf2e-data.generated.js`).
- `npx vitest run src/i18n/glossarioVietati.test.ts src/i18n/caratteriSospetti.test.ts src/data/i18n/nomiDuplicati.test.ts src/data/necromanteTerminology.it.test.ts` → verde (39 test con quello esistente, che resta com'è).
- `npx tsc -b` pulito; `npx eslint` sui 4 file `.ts` nuovi pulito.
- `npm run check:delegato -- --base test/controlli-audit --allow "<elenco>"`: vedi sotto.

## Come ho raffinato le euristiche (zero falsi positivi noti)

- **«Grado»**: la regex grezza «grado» dà 681 righe, quasi tutte legittime («grado di competenza», «grado di successo», «in grado di», «Grado standard» dei materiali). Regola finale: solo `N° grado`, `incantesimo|slot|trucchetto [di] grado` e `grado dell'incantesimo|e alla rarità`. Il tentativo con `\d+\s*grado` dava 7 falsi positivi sulle tabelle «5 20 10 Grado elevato»: tolto.
- **«Negromante»**: ho adottato la regola già documentata nel glossario («mai Negromante, anche aggettivi e nomi comuni»), quindi `negromant\w*` senza distinguere maiuscole. «negromanzia» (20 occorrenze nei dati) non scatta: il glossario non la decide.
- **Apostrofo**: la regex `[a-z][aeiou]' ` dava 99 hit (tutte «po'»). Regola finale: troncamento in vocale+apostrofo con eccezioni esplicite (po', mo', be', to', di', da', fa', va', sta'). Un solo falso positivo reale: un apice di chiusura di citazione in `spells.it.json` (in whitelist come `falso-positivo`).
- **`?`**: le ~100 righe grezze erano quasi tutte punti interrogativi veri («…loro? Potresti»). Le due regole giuste sono `lettera?lettera` («Attivazione?Oscurità») e `cifra?` («3? rango», «Intensificato (5?)»): le uniche forme che non sono mai italiano corretto.
- Le annotazioni `@UUID[...]{...}` (che contengono «3rd Rank», nomi inglesi di effetti) e i tag HTML si tolgono prima della scansione.

## Bug candidati trovati (nessuno corretto)

Tutti in whitelist con `stato: bug-candidato`; chiavi complete nei due file di whitelist.

1. **Ordinale `°` perso, 20 voci** (stessa famiglia di B195, residuo): `src/data/i18n/spells.it.json` 13 descrizioni («Intensificato (5?)»; es. `descriptions/qdfV4y8B6mbg4Fnm`, `.../zPVJI8Jltt3ERkaU`) e `src/data/i18n/equipment-combat.it.json` 7 descrizioni («Trucchetto 1?», «incantesimi di 3? rango»; es. `descriptions/65AFuvFvmR0xnhhs`).
2. **Trattino lungo perso, 7 voci** in `equipment-combat.it.json`: «Attivazione?Oscurità per i Miei Nemici» (es. `descriptions/fqOcjvpOdIIAx0k5`, `.../4MVVw0ExHFqLvKXL`).
3. **«BT» invece di «SR», 13 voci** in `equipment.it.json` (tabelle e testi di oggetti: es. `descriptions/B0gbs7xKQc2J7AiV`, `.../BWQzaHbGVqlBuMww`): B130 aveva corretto solo `it.ts`.
4. **«negromantica»** in `src/data/i18n/deities/240-319.it.json`, `deity-orcus/edicts` («padroneggiare la magia negromantica»): viola la decisione del glossario; sfugge a `necromanteTerminology.it.test.ts` perché legge solo la cartella `i18n/`, non `i18n/deities/`.
5. **«grado e alla rarità dell'incantesimo»** in `actions.it.json`, `descriptions/OizxuPb44g3eHPFh` (Identify Magic): è il rank, andrebbe «rango».
6. **«HP compagno» / «HP condivisi»** in `src/i18n/it.ts`: chiavi `druid.companionHP` (riga 2703) e `summoner.sharedHp` (riga 2853); la UI usa «PF» (B085).
7. **Nomi italiani duplicati, 29 gruppi** (`src/data/i18n/nomi-duplicati-whitelist.json`): 1 `bug-aperto` (B007), 5 `coppia-legacy-remaster` (stesso livello, uno legacy e uno remaster: Manette ×2, Spinta Potente, Continuare la Buona Battaglia, Patto Demoniaco; rinomina probabile, non verificata sul testo), 23 `bug-candidato` con voci distinte che condividono il nome (es. «Lancia» = Lance e Spear, «Flagello» = Bane/Flail/Scourge, «Sicurezza» = Assurance e Security, «Calmare» = Calm e Soothe, «Raffica di Vento» = Gale Blast e Gust of Wind). I livelli citati nei motivi vengono dai JSON Foundry (8.6.1).

## Decisioni terminologiche che servono (non prese da me)

- «negromanzia» (scuola di magia Necromancy, 20 occorrenze) resta; se la scelta del progetto è «necromanzia» va decisa nel glossario e la regola estesa.
- Per i 23 duplicati `bug-candidato` serve un nome italiano nuovo per una delle due voci; nessuno scelto qui.

## Cosa NON è verificato

- Non ho letto una per una le 29 coppie di duplicati sul testo delle descrizioni: `coppia-legacy-remaster` si basa solo su livello uguale + flag legacy/remaster dei JSON Foundry.
- I controlli coprono `it.ts` e i `*.it.json`; non coprono `translations.ts`, le stringhe `it:` dentro i `.ts` (modali di classe, `graveSpellEffects.ts`, ecc.) né l'inglese a schermo (resta K1a, scansione del DOM, lotto L3).
- Il confronto «duplicati per `_id`» è per nome inglese (le chiavi di `names`): due `_id` con lo stesso nome inglese condividono già la stessa chiave e non sono rilevabili dai JSON.
- Suite completa non lanciata (la lancia il coordinatore); lanciati solo i 4 file di test pertinenti.

## Da ricontrollare nel browser

Niente: nessun codice dell'app toccato.
