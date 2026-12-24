# Lotto L2: limiti della guardia dei testi localizzati

## Esito
Fatto, in attesa dei controlli del coordinatore. Branch `claude/lotto-l2-guardia` (base `origin/lavoro/migliorie-6` 764ede75c), PR in bozza verso `lavoro/migliorie-6`. Tre guardie nuove o riscritte, 1 difetto d'interfaccia corretto nei componenti e 8 stringhe di `it.ts` ancora inglesi tradotte. Nessun termine di gioco nuovo da approvare, due etichette da confermare (vedi «Decisioni richieste»).

## 1. `localizedEntityTextScan`: ora legge l'AST (non le righe)
Nuovo `src/utils/localizedTextAst.ts` (compilatore TypeScript, `ts.createSourceFile`): trova i ternari sulla lingua (`=== 'it'`, `!== 'it'`, anche su più righe), i letterali di un ramo (stringhe, template, `+`, ternari annidati) e gli accessi di proprietà. `scanSource` è riscritto sopra di esso; stesse voci di prima, più:
- ternari e letterali su più righe (prima la regex per riga non li vedeva);
- `${x.name}` dentro i template, `{\n x.name \n}` a capo;
- un `nameIt` altrove nella riga non esenta più un `{x.name}` nudo (era il limite (a) del lotto I5);
- ramo italiano con parola inglese di gioco (Vessel, Junction, Blast, Gate, Spellcasting, Feat, Impulse, Lore) anche in template e ternari annidati;
- elenchi Lore nudi (`.map(skill => <span>{skill}</span>)`) letti dall'AST.
Falsi positivi evitati apposta: `(language === 'it' ? x?.nameIt : undefined) ?? x.name` e `|| …` (il ripiego è fuori dal ternario).

| | prima | dopo |
|---|---|---|
| voci in whitelist `KNOWN` | 5 | 7 (+2 motivate) |
| voci nuove fuori whitelist trovate dal nuovo rilevatore | 0 | 6: 1 difetto reale corretto, 2 volute in whitelist, 3 falsi positivi tolti affinando la regola |
- Reale, corretto: `AnimistModal.tsx` riga 238, descrizione della classe in italiano: «ottenendo competenze Lore» → «ottenendo abilità di Conoscenza» (il resto del modal usa già «Abilità di Conoscenza»; la regex non lo vedeva perché il letterale è a capo dopo `?`).
- Volute (whitelist con motivo): `ContentBrowser.tsx:item.name` (nome originale inglese accanto al nome italiano, tooltip «nome originale») e `RangerModal.tsx:edgeInfo.edge.name` («Nome italiano (Name inglese)»).
- Test nuovo «lotto L2» sulla guardia: casi rossi (multi-riga, `!==`, template, `nameIt` altrove) e casi che restano puliti.

## 2. `it.ts`: valori rimasti inglesi (`src/i18n/itDictionaryEnglishScan.test.ts`, nuova)
Due controlli bloccanti con whitelist motivata (la scansione esistente `scansioneIt` copre solo > 2 parole, soglia 0):
- valore italiano UGUALE all'inglese di 1-2 parole: prima **78**; dopo **0** fuori whitelist. Tradotti 8 (UI, decisione mia): `magus.spellstrike`, `spellstrike.title` → «Colpo Magico» (come in `actions.it.json`), `spellstrike.double` → «Doppio Colpo Magico» (come in `translations.ts`), `customPack.title`/`customPack.source`/`customPackUi.open` → «Pacchetto personalizzato» (come in `menu.importMissingCustom`), `home.feature.responsive` → «Adattivo», `label.focus` e `customSpellUi.list.focus` → «Focalizzazione» (come «Incantesimi di focalizzazione»). Le altre **70** sono volute e stanno in whitelist per gruppo con motivo: 32 parole italiane identiche (Area, Bonus, Base, Menu, Home, Kit…), 14 sigle (Int, Mod, Tot, Prof…), 14 termini del glossario (round, Background, Racket, eidolon, Panache, Buff, cheat sheet, Aura), 2 «Legacy», 1 «Overflow», 6 nomi propri.
- valore italiano con parola inglese di gioco o parole funzionali inglesi (the, your, with, and…): prima **2** (sottotipo «Conoscenza (Lore)»), dopo **0** fuori whitelist (le due voci sono volute: «Conoscenza (Lore)»).
- Test: `CustomSpellEditor.test.tsx` aspettava «Arcana, Focus» (fotografava il difetto): ora «Arcana, Focalizzazione».

## 3. Funzioni senza lingua usate dal JSX (`src/utils/jsxEnglishCallsScan.test.ts`, nuova)
AST + risoluzione degli import relativi. Indice: funzioni di `src` (esclusi test, dati pf2e, codice legacy) con un testo inglese nei `return` (anche dentro oggetti/array) e senza parametro lingua né lettura della lingua né coppia `nome/nomeIt`, `en/it` (la scelta è del chiamante). Poi segnala ogni chiamata in `components/`, `pages/`, `hooks/` (figlio JSX, `__html`, attributi di testo, o chiamata in una variabile) non nel ramo inglese di un ternario e senza argomento lingua/`t`.
- Funzioni indicizzate: **34**. Chiamate segnalate: **0** (whitelist `KNOWN` vuota).
- Il primo giro segnalava 3 chiamate (`getCoveringStanceDetails`, `getHamperingStanceDetails` di GuardianModal, `getThrallEnhancement` di NecromancerModal): tutte e 3 falsi positivi (l'oggetto restituito ha già `nameIt`/`descriptionIt` o `en`/`it` e il componente sceglie con la lingua): la regola ora li esclude, con un test.
- Test: il rilevatore vede una chiamata a una funzione inglese senza lingua (figlio, `title`, `__html`) e non una con la lingua tra gli argomenti, nel ramo inglese o fuori dal testo visibile; l'indice prende le funzioni inglesi e salta quelle che localizzano.
- Limite: non segue le chiamate attraverso più funzioni (utility → utility → componente) né i metodi (`obj.fn()`); non vede il testo costruito con variabili (`${a} ${b}`) senza parole funzionali inglesi; il caso `junctionDescription` (concatenazioni su più righe) è provato dal test sul testo reale della cinetica, non da questa scansione.

## Revisione di #235 (1 bassa, corretta)
Il cambio parziale lasciava testi misti nella stessa finestra. `Spellstrike` e `Custom Pack` sono ora in `ENGLISH_GAME_WORD` (senza distinzione di maiuscole: prima parola rossa → test rosso con 9 voci di `it.ts` e 12 testi italiani di `MagusModal`, poi corretti).
- `it.ts`: `magus.spellstrikeCharged` «Colpo Magico carico», `magus.spellstrikeDepleted` «Colpo Magico scarico», `magus.rechargeSpellstrike` «Ricarica Colpo Magico», `magus.spellstrikeFeats` «Talenti Colpo Magico», `spellstrike.supremeNote` «Sempre Rapido (Colpo Magico Supremo): … ricaricare il Colpo Magico.», `customPack.export/import` «Esporta/Importa pacchetto personalizzato», `customPack.import.invalid` «File di pacchetto personalizzato non valido», `customPetUi.missingDefinition` → «Importa il pacchetto (Pacchetto personalizzato > Importa pacchetto)»; per coerenza con quel rimando, nello stesso menu `customPackUi.exportPack/importPack/removePack` → «… pacchetto» e `customPackUi.imported` → «Pacchetto modificato» (prima «pack»; etichetta del menu verificata: `customPackUi.open` = «Pacchetto personalizzato»).
- `MagusModal.tsx`: titoli e pulsanti («Colpo Magico», «Ricarica Colpo Magico», «Talenti Colpo Magico») e i nomi dei talenti nel modal, ora come in `src/data/i18n` (Espansivo, Devastante, Distraente, Dissolvente, Versatile, Supremo) e per gli altri tre «Colpo Magico in Affondo/Meteorico/Travolgente». Anche l'intestazione che era «Spellstrike» nudo in italiano.
- **Un solo nome (decisione del coordinatore): «Incantesimo-Colpo» tolto ovunque.** Grep su `src` e `docs` (JSON, ts, tsx, md; esclusi dati pf2e e generati), una riga per caso:
  - `feats.it.json` riga 2094: Lunging Spellstrike «Incantesimo-Colpo in Affondo» → «Colpo Magico in Affondo»;
  - `feats.it.json` riga 2215: Meteoric Spellstrike → «Colpo Magico Meteorico»;
  - `feats.it.json` riga 2429: Overwhelming Spellstrike → «Colpo Magico Travolgente»;
  - `equipment.it.json` righe 6197, 6681, 7018 (descrizioni delle Munizioni Colpomagico, 2 occorrenze ciascuna, «munizioni/munizione incantesimo-colpo»): → «munizioni/munizione Colpomagico», come il nome degli oggetti («Munizioni Colpomagico (Tipo I)», «Bastone Colpomagico»);
  - nessuna occorrenza nel codice (`it.ts`, componenti) né nelle description dei talenti. Le sole menzioni restanti sono in questo report.
  - Guardia: nuova regola `incantesimo-colpo` in `glossario-vietati.json` (la corsa `glossarioVietati` la applica a `it.ts` e a tutti i `*.it.json`): verde.
  - **«Colpomagico» → «Colpo Magico» negli oggetti** (decisione del coordinatore, stessa struttura del nome, cambia solo la parola). Una riga per oggetto, `equipment.it.json`: Spellstrike Ammunition Tipo I (4706), II (4707), III (4708), IV (4709), IX (4710), V (4711), VI (4712), VII (4713), VIII (4714) → «Munizioni Colpo Magico (Tipo …)»; Spellstriker Staff (4715) → «Bastone Colpo Magico»; (Greater) (4716) → «Bastone Colpo Magico (Superiore)»; (Major) (4717) → «Bastone Colpo Magico (Maggiore)». Descrizioni: righe 6197 e 7018 («munizioni Colpo Magico», 2 occorrenze ciascuna) e 6681 («munizione Colpo Magico», 2); `equipment-combat.it.json` 1047 (descrizione del bastone: «bastone Colpo Magico»). Regola `colpomagico` aggiunta a `glossario-vietati.json`.
- Durata dei tre test nuovi (misurata da sola, maxForks=2): `jsxEnglishCallsScan` 3,45 s (3 test: indicizza e scansiona tutto `src`), `localizedEntityTextScan` 1,08 s, `itDictionaryEnglishScan` 0,04 s.

## Comandi eseguiti (con risultato)
- `npx tsc -b`: pulito. `npx eslint` sui 4 file nuovi/riscritti: pulito.
- `npx vitest run` (maxForks=2): `localizedEntityTextScan` (5 test), `jsxEnglishCallsScan` (3), `itDictionaryEnglishScan` (4), tutto `src/i18n`, `CustomSpellEditor.test.tsx`, `magusSpellstrikeStrike`, `customGear`, `customPets`, `levelSections`, i 3 `AnimistModal.*.dom.test.tsx`: verdi (168 test; il solo rosso, `CustomSpellEditor`, era il test che fotografava «Focus», corretto).
- `scripts/test-guardie.mjs`: aggiunte `itDictionaryEnglishScan` e `jsxEnglishCallsScan` all'elenco. `npm run test:guardie`: NON lanciato (attendo il via del coordinatore).

## Checklist
1. Test rosso prima del fix: sì per la guardia (6 voci nuove, 78+2 valori `it.ts`); per le stringhe corrette il test rosso è la guardia stessa.
2. Stringhe EN/IT: modificate solo le 8 chiavi italiane (EN invariate); parità verificata da `i18nParity`.
3. Nomi inglesi nell'interfaccia italiana: è il lotto stesso (sopra).
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: n.a. (solo testi).
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì (conteggi dai comandi sopra).
11. Regola dal manuale: n.a. (nessuna regola); termini da `actions.it.json`, `translations.ts`, glossario.
12. Advisor: non consultato (nessuna regola di gioco toccata).
13. Estensione ad altri oggetti: le tre guardie coprono tutti i componenti, tutto `it.ts` e tutte le funzioni di `src`, non un solo caso.
14. Test di tutta l'area: lanciati i file elencati sopra.

## Test visti rossi prima del fix
- `localizedEntityTextScan` (nuovo rilevatore, prima dei fix e della whitelist): rosso con `ContentBrowser`, `AnimistModal` (Lore), `RangerModal` (template), 3 falsi positivi (poi tolti).
- `itDictionaryEnglishScan` (prima di tradurre e di mettere in whitelist): rosso con 78 + 2 voci.
- `jsxEnglishCallsScan`: rosso con 3 chiamate al primo giro (falsi positivi, regola affinata); il rilevatore stesso è provato dai test sintetici.

## Da ricontrollare nel browser
- Tab Animista in italiano: frase della classe «…ottenendo abilità di Conoscenza e incantesimi da ciascuna».
- Mago/Magus italiano: riga «Colpo Magico» (e «Doppio Colpo Magico») nella scheda; editor incantesimi personalizzati: lista «Focalizzazione»; home: «Adattivo»; pacchetto personalizzato: «Pacchetto personalizzato».

## Decisioni richieste al coordinatore
- «Legacy» (`feats.legacy`, `battleForm.legacy`) e «Overflow» (`traits.overflow`) restano in inglese in whitelist con motivo «da confermare»: sono termini di gioco; se vuoi una traduzione dimmi quale.

## Non verificato
Suite completa, `test:isolated`, audit, build, `test:guardie`: non lanciati (CI/coordinatore). Nessun controllo nel browser.
