# Fix QA delle descrizioni (qa-nomi-descrizioni.md, PR #286)

## Esito
Fatto (PR in bozza). Branch `claude/fix-qa-descrizioni` da `origin/lavoro/migliorie-6` (6b29e5e16, include D1 e D2). Coordinatore: `local_c238f055-0182-4e36-8c0b-f20fad1ce587`.

## File e comportamento
1. **Tomo Radiante** (`equipment.it.json`, `y9qzr4zKfnWg9tpO`): nel Fallimento «La creatura è @UUID[…Blinded]{Accecata}»; nel Fallimento Critico «La creatura è @UUID[…Blinded]{Accecata} … @UUID[…Dazzled]{Abbagliata}» (prima «èAccecata» senza spazio e senza rimando). Stessa forma nelle etichette già in uso (`{Accecata}`/`{Abbagliata}`, 6+7 punti nel file). **Grep di tutti i testi** (`it.json` e descrizioni dei privilegi, script di sola lettura): «è/sei/sono» incollati alla parola successiva, lettera+`@UUID` senza spazio. Un solo altro caso, nello stesso difetto: `BIKe37KMVn8gYkqM` (Fallimento Critico «La creatura è@UUID[…Blinded]») → «è @UUID[…Blinded]{Accecata}», con anche «{Abbagliata}» nel Fallimento. Nessun altro.
2. **Strega, famiglio dei patroni**: «Quando Lanci o Mantieni un hex» → «Lanci o Mantieni un maleficio» in `src/utils/witchPatron.ts` (16 descrizioni delle capacità del famiglio; il difetto era nel modulo, non in `classFeatureDescriptionsIt`). Grep di «hex» come parola nei testi italiani (`it.json`, descrizioni dei privilegi, moduli `.ts` con chiavi `*It`): restano solo nomi propri/chiavi inglesi («Hex Spells», «Hex Blaster»…), e il testo inglese di un'abilità del bestiario (`creatures-bestiary-texts/lotto-2.it.json`, fuori area).
3. **Cicatrice del Sopravvissuto**: «il talento Diehard» → «il talento Tenace» (`src/utils/exemplarIkons.ts`, `immanenceIt`; nome già in `feats.it.json`: «Diehard» = «Tenace»).
4. **Verifica automatica contro i nomi dei talenti**: nuovo test in `src/data/i18n/descrizioniInglesiConNomeIt.test.ts` che cerca nel testo visibile di tutte le descrizioni dei privilegi i nomi inglesi dei talenti (da `feats.it.json`, resa diversa, ≥ 6 lettere), con prova che «Diehard» in chiaro viene visto e un rimando `@UUID` senza etichetta no: **0 casi** in D1/D2. Un secondo test fissa i due difetti dei moduli (nessun «hex» nelle capacità del famiglio, «Tenace» nella Cicatrice).
   Scansione estesa (script di sola lettura) alle stringhe `*It` dei moduli `src/utils`, `src/data`, `src/components/desktop`: i nomi di talenti ancora inglesi trovati sono stati corretti nel punto 5 e la scansione è diventata un test.

5. **Nomi di talenti inglesi nei moduli** (su richiesta del coordinatore, stesso branch): solo i valori italiani, con i nomi di `feats.it.json`/`actions.it.json`:
   - `barbarianTotems.ts`: «Bloodrager Dedication» → «Dedizione del Furiasangue» (1).
   - `exemplarEpithets.ts`: «Energized Spark (…)» → «Scintilla Energizzata (…)» nelle 7 `descriptionIt`.
   - `fighterStanceSystem.ts` (descrizioni e `benefitsIt`, 10 punti) e `translations.ts` (4 `descriptionIt`, solo valori, nessuna chiave toccata): «Reactive Strike» → «Colpo Reattivo» (e «puoi usarla» → «puoi usarlo»), «Double Shot» → «Colpo Doppio», «Triple Shot» → «Colpo Triplo», «Lunge» → «Affondo».
   - `magusHybridStudy.ts`: «Cat Fall» → «Caduta del Gatto», «Quick Jump» → «Salto Rapido», «Shield Block» → «Blocco con lo Scudo».
   Nuovo test nella guardia: scansione dei sorgenti `src/utils/*.ts` e `src/data/*.ts` (stringhe e array di stringhe sotto chiavi `*It`) contro i nomi inglesi dei talenti con resa diversa: 0 casi; **visto rosso** reintroducendo temporaneamente «Reactive Strike» in `benefitsIt` (poi ripristinato). Nessun file in comune con `claude/fix-qa-nomi` (J1): solo le righe necessarie.

6. **Revisione di #288 (cfd1f2bbe): 2 medie, 3 basse.**
   - **M1**: Paradox of Opposites (Famiglio della Perplessità Accoppiata): «diventa stupefatta 1», non «stordita».
   - **M2**: riletto per intero e corretto, contro l'inglese, il testo delle **16 `familiarAbility.descriptionIt`** di `witchPatron.ts` (le mostra il `WitchModal`): «familiare» → «famiglio» (anche nella descrizione del patrono Seneschal), «burst» → «esplosione di 1,5 m» e «spazi» → «quadretti» (Nevicata Oscurante e Brina Gelante; «neve che cada»/«ondata che si abbatta» riscritti senza congiuntivi errati), «al suo CA» → «alla sua CA», «concealed, hidden, undetected» = «occultato, nascosto o non individuato» (prima «nascosto, invisibile, non rilevato»), off-guard = «impreparato» e «distraenti», tremorsense/wavesense = «percezione tellurica»/«percezione delle onde», «prova di Ricordare Conoscenza», «ha una piccola caratteristica raddoppiata», «prova di abilità non di attacco che tenta», «tiro salvezza su Tempra», «terreno difficile». Notati e corretti nello stesso file anche «patrono stregone» (= witch) → «patrono da strega», «enactando» → «compiendo», «gioiello come» → «ingioiellate come», «mondo veglio» → «mondo della veglia».
   - **Guardia sui famigli** estesa a «familiare», «burst», «scoperto», «distracenti», «stordit*» dove l'inglese dice stupefied, e alle presenze obbligatorie di «impreparato» (off-guard), «percezione tellurica» (tremorsense/wavesense), assenza di «al suo CA»: vista rossa riportando «stordita» (`Familiar of Paired Perplexity`).
   - **B1**: la scansione dei nomi di talenti nelle stringhe `*It` dei moduli è ricorsiva su `src/utils`, `src/data`, `src/components` (esclusi test, dati pf2e, generati, codice Foundry legacy `module`/`scripts`/`util`, `__fixtures__`, `__reference__`); asserisce di leggere più di 400 file; nessun falso positivo.
   - **B2**: `glossarioVietati.test.ts` scansiona anche le stringhe `*It` (stringhe e array) di quei moduli (oltre 1500 stringhe). Un solo caso uscito: `translations.ts` «Il compagno recupera HP» → «PF». Nessuna whitelist aggiunta.
   - **B3**: `magusHybridStudy.ts` «(6 / 8 con specializzazione nelle armi / maggiore)» → «con Specializzazione nelle Armi / Specializzazione nelle Armi Maggiore» (3 punti). Grep di «specializzazione superiore/maggiore/migliorata» e «Armi Superiore» nei moduli: `translations.ts` ('Greater Weapon Specialization' nameIt «…Armi Superiore» → «…Armi Maggiore», solo il valore) e `fighterWeaponSpecialization.ts` («(Specializzazione Armi Superiore)» → «(Specializzazione nelle Armi Maggiore)»); restano solo commenti inglesi/italiani nei `__reference__/specs`.

7. **Seconda revisione di #288 (b95878868): 2 basse.** B1: «specializzazione superiore nelle armi» in `feats.it.json` (`tIeVe9jOmxW7NgCK`) → «Specializzazione nelle Armi Maggiore» e in `spells.it.json` (`YtesyvfAIwXOqISq`) → «hanno la Specializzazione nelle Armi o la Specializzazione nelle Armi Maggiore»; merge di `origin/lavoro/migliorie-6` (D2 incluso, nessun conflitto); grep finale su tutto `src` (`.ts`, `.tsx`, `.json`) di «specializzazione superiore nelle armi», «Specializzazione nelle Armi Superiore», «specializzazione nelle armi superiore», «Specializzazione Armi Superiore»: 0 occorrenze. B2: scritto nel commento delle due guardie dei moduli il limite (leggono solo i valori `xxxIt`, non i ternari `it ? '…' : '…'` dei componenti né i `t('chiave')`).

Altri lettori controllati: il difetto 1 è nei JSON bulk letti dal loader (`applyItalian` → `rawDescriptionIt`); il 2 e il 3 sono stringhe dei moduli lette dai modali (`WitchModal`, `ExemplarModal`) e dalle schede di scelta.

## Comandi eseguiti
- test:guardie: esito VERDE, circa 105 s (principale 45 file / 3384 passati, 11 saltati; audit 9 file / 78; isolata 1 file / 2), lanciato con il controllo processi a 0.
- 100 file di test (tutti quelli che citano `*.it.json`, i privilegi, `embedResolver`, apparizioni, totem, patroni della strega, eidolon, ikon, `WitchModal`/`ExemplarModal` + persistenti, `effectNamesIt*`, scansioni delle description, `nomiInglesi`, `nomiModaliParita`, `witchPatronChange`): 2424 passati, 0 rossi (`effectNamesIt.residui`: 1 = Azarim).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<file del lavoro>"` (senza `--audit`): tsc 0 errori, eslint 0 problemi, fixture QA verde; l'unico KO iniziale era la riga «test:guardie: esito» di questo report, ora presente.

## Checklist
1. Test rosso prima del fix: non osservato (il test sul testo visibile e quello sui moduli sono stati scritti dopo i fix; la scansione di sola lettura mostrava i difetti prima: 16 «hex», 1 «Diehard», 2+1 «èAccecata/è@UUID»). Dichiarato.
2. Stringhe in entrambe le lingue: n.a. (solo testi italiani di contenuto).
3. Nomi inglesi nell'interfaccia italiana: corretti «hex» e «Diehard»; restano nei moduli fuori area i nomi elencati sopra.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati salvati: n.a.
8. Desktop e mobile: n.a. (stesso testo).
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: conteggi da scansione.
11. Regola dal manuale: n.a.
12. Advisor: non consultato (correzioni di testo).
13. Estensione ad altri oggetti: il difetto «è@UUID» ha un secondo caso (`BIKe37KMVn8gYkqM`), corretto e dichiarato.
14. Test di tutta l'area: vedi sotto.
15. Tutte le strade dello stesso dato: grep di «hex» e dei nomi di talenti su JSON, privilegi e moduli.
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix
Nessuno osservato: vedi riga 1 della checklist (test scritti dopo i fix; il difetto era confermato dalla scansione).

## Da ricontrollare nel browser
- Tomo Radiante (Sfoglia → oggetti): Fallimento e Fallimento Critico con «Accecata»/«Abbagliata» cliccabili e spazi corretti; Lemure Letterato (`BIKe37KMVn8gYkqM`) idem.
- Pianificatore/modale della Strega: card delle capacità del famiglio con «Quando Lanci o Mantieni un maleficio»; scheda di un Esemplare con la Cicatrice del Sopravvissuto: «talento Tenace».

## Non verificato
Nessun browser. Suite completa, audit, build: a carico del coordinatore.
