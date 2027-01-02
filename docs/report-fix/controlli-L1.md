# Controlli L1 — Promozione degli schemi (K5)

Sessione delegata del coordinatore "Coordinamento progetto illimitato" (`local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`). Branch `claude/controlli-l1-b995e5` (base `test/controlli-audit`, stesso commit `08f00e7b`). Tipo: implementazione di un controllo, nessun fix ai bug trovati.

## Esito

Fatto. I tre punti sono implementati in `scripts/audit-class-lib.mjs` / `scripts/audit-class.mjs`, con test; `node scripts/audit-class.mjs --index` rigenera `docs/audit/INDEX.md` e il blocco generato di `docs/audit/RIEPILOGO-APERTI.md`. Due rigenerazioni consecutive danno file identici (sha1 uguali).

## Cosa esisteva già

La sezione "Schemi ricorrenti" (lotto F2) c'era già, ma non vedeva lo schema che interessava: il filtro `SKIP_FRAGMENT` scartava ogni frammento che inizia con "nessun rif…", quindi "nessun riferimento: scelta del talento barbaro … non offerta" spariva, e "solo contatore flag: …" formava uno schema a parte da 3 file. Il lavoro è stato correggere questo, non crearla da zero.

## Punti

1. **Schemi ricorrenti.** `schemaFragment` toglie le etichette di prefisso (`nessun riferimento:`, `solo contatore flag:`, `solo detector…:`) e riduce la nota alla frase nucleo `scelta (del|di un) talento … non offerta` (la coda ", solo il contatore flag" e "di un talento" → "del talento" non separano lo schema); `cineticista` aggiunto alle parole di classe. `--index` ora legge solo i file con intestazione `audit-summary` (prima parsava anche ANALISI-*.md e simili). Prova sui dati reali: l'indice contiene `scelta del talento animista (meta' livello) non offerta | 22 | H | archetype-animist, …` (22 file: animist, barbarian, cleric, commander, druid, exemplar, fighter, guardian, inventor, investigator, kineticist, magus, monk, necromancer, oracle, ranger, rogue, runesmith, sorcerer, summoner, swashbuckler, witch, wizard; l'analisi diceva 26, ma `grep -c "non offerta"` ne trova 22 + gli ANALISI). Il prefisso "solo contatore flag" non è più uno schema separato.
2. **Promozione.** `promotePriority({type, status, priority, note})`: talento (`FEAT`) in stato P o D con nota che contiene `scelta`, `non offerta` o `predicato/i non letto/i` → priorità almeno M (L e `-` salgono, M/H restano, non scende mai). Applicata in `auditOne` (righe E e V, quindi alle prossime rigenerazioni dei report) e in `parseRows` (per l'INDEX). I report per classe NON sono stati riscritti (come da brief): l'INDEX ha la nuova sezione "Voci promosse dalla regola K5" con 18 voci L → M, tra cui **Counterclockwork Focus (archetype-shieldmarshal, D, L → M)**, Stalwart Chant, Soaring Dynamo, Guard's Fury, Force of Nature, Inexorable, Favored Terrain, Fuse Stance…
3. **M/H aperti da più di un ciclo.** Blocco generato tra `<!-- aperti-lunghi:start/end -->` in `RIEPILOGO-APERTI.md` (inserito prima di "(a) Stato per classe"; il resto del file non è toccato). Fonti: `docs/BUG-REGISTRO.md` (Fix `aperto` e Audit `visto`, oppure Classe `testo-non-regole`) e `docs/handoff/INDICE.md`. Un **ciclo** = una fase dell'indice con data strettamente successiva alla scoperta del bug (stessa giornata non conta: l'ordine non è noto); la soglia è "più di un ciclo" (≥ 2). La data è quella del bug, non la data odierna, così l'output è riproducibile. Ogni bug è abbinato alle righe di audit non A il cui nome compare nel sintomo; la priorità effettiva è la scritta alzata ad almeno M ("promozione per conferma": difetto confermato e ancora aperto). Contenuto attuale: B201 (nessuna riga abbinata), B092 **Holy Bloom** (L → M), B107 Chronoskimmer Dedication (M), B108 Golden Dragon's Bounty, B109 Attunement Shift, B110 Malleable Mental Forge, B122 **Claim Cardinal Domains** (L → M).

## Decisione di interpretazione

Holy Bloom e Claim Cardinal Domains sono righe **L** nell'audit e le loro note non contengono "scelta/non offerta/predicato non letto", quindi la regola 2 non le promuove. La prova richiesta (devono comparire nel riepilogo) è soddisfatta perché la sezione 3 parte dal registro dei bug aperti e visti, non dalla sola priorità del report. Se il coordinatore preferiva che fossero promosse anche nel report, serve una regola in più (es. per bug aperto confermato): non l'ho aggiunta.

## File

- `scripts/audit-class-lib.mjs`: `schemaFragment`, `promotePriority`, `parseRows`, `promotedRows`, `renderPromotedSection`, `parseBugRegistry`, `parsePhaseDates`, `cyclesOpen`, `longOpenItems`, `renderLongOpenSection`, `replaceMarkedBlock`.
- `scripts/audit-class.mjs`: promozione in `auditOne`, `renderIndex` restituisce `{text, allRows}`, `updateRiepilogo`.
- `src/utils/auditClassPromotion.test.ts` (nuovo; i test degli script stanno in `src/utils/` perché `vitest.config.ts` raccoglie solo `src/**`, vedi `auditClass.test.ts`): 11 test, tra cui 4 note quasi uguali con prefissi/classi/code diverse → 1 schema da 4 occorrenze; promozione (riga reale di Counterclockwork Focus → M, CF/A/B/H non toccati); registro + indice fittizi → Holy Bloom e Claim Cardinal Domains con effettiva M, chiusi/"fuori"/un solo ciclo esclusi; sostituzione del blocco idempotente.
- `docs/audit/INDEX.md`, `docs/audit/RIEPILOGO-APERTI.md`: rigenerati.
- `docs/LEZIONI-AGENTI.md`: una riga.

## Comandi e risultati

- `npm install`: ok.
- `node scripts/audit-class.mjs --index` due volte, sha1 di INDEX e RIEPILOGO identici: ok.
- `npx vitest run src/utils/auditClassPromotion.test.ts src/utils/auditClass.test.ts src/utils/auditClassScript.test.ts`: 3 file, 22 test verdi.
- `npx eslint src/utils/auditClassPromotion.test.ts`: 0 errori (1 warning `no-explicit-any`, come negli altri test degli script); `scripts/*.mjs` sono ignorati da eslint.
- `npx tsc -b`: exit 0.
- `npm run check:delegato -- --base test/controlli-audit --allow "<7 file>"`: ESITO VERDE (area, residui, stili, i18n, dati, tsc -b 0 errori, eslint 0 problemi).

## Cosa NON è verificato

- I tre test su dati reali (schema ≥ 20, Counterclockwork Focus da `archetype-shieldmarshal.md`, Holy Bloom/Claim Cardinal nel riepilogo) li ho provati a mano sui file attuali (risultati sopra) ma NON sono nella suite: diventerebbero rossi quando quei bug si chiudono. La suite usa solo fixture fittizie.
- Il conteggio "22" dipende da come `groupRecurringPatterns` conta i file; non ho rilanciato `audit-class.mjs <classe>` per rigenerare i report (vedi lezione del 2026-11-12: cambia ~1300 righe estranee), quindi la priorità promossa compare solo nell'INDEX, non nei report per classe.
- Non ho misurato quante voci cambierebbero priorità rigenerando tutti i report (le 18 dell'INDEX sono quelle dei report esistenti).
- Weapon Infusion (kineticist.md, riga L, nota "nessun effetto calcolato…" senza le parole chiave) NON è promosso dalla regola attuale; la prova dell'analisi parlava del report "dell'epoca", che oggi non esiste più in quella forma.

## Da ricontrollare nel browser

Niente: nessuna UI toccata.
