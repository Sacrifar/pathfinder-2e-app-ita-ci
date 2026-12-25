# Revisione #500: uniformazioni della notte (claude/uniformazioni-notte)

Commit `684e83b31` (correzioni) e `dba9b7160` (report). Il diff contro `origin/lavoro/migliorie-6` tocca 73 file, con 367 righe aggiunte e 161 tolte.

La revisione è in sola lettura: `git diff --word-diff`, `git grep`, `git merge-tree` e uno script node nello scratchpad (`r500/scan.mjs`) che applica le regex della guardia nuova ai lotti delle PR aperte.

- **Sostituzioni:** le ho lette tutte con il contesto delle 2-4 parole precedenti (`r500/wd.txt`). In tutto sono circa 175: Esibizione → Intrattenere 79, Intimidazione → Intimidire 86, più le forme riscritte.
- **Occorrenze rimaste** di «Esibizione», «Intimidazione» e «esibizione» in `src` sul branch.
- **Forme sgrammaticate:** ho cercato in tutto `src` un articolo davanti al nome dell'abilità («una Intrattenere», «l'Intimidire», «dell'Intrattenere»).
- **Guardia nuova:** applicata ai lotti di tutti i branch `tranche2-*` aperti, l07-l30.

## Esito: 0 alte, 0 medie, 2 basse, più il rischio di unione (punto 4)

## Rilievi

### B1: `lotto-2.it.json:4451` (bestiario, Versatile Performance): «una Intrattenere recitata»
- Ora: «Può anche usare **una Intrattenere recitata** al posto di Inganno per Impersonare».
- Prima: «una Esibizione recitata». La sostituzione automatica ha lasciato l'articolo e l'aggettivo.

Il talento con lo stesso nome (`feats.it.json`, jBp91q4uzwd4FeSX) è stato riscritto bene, mentre la capacità della creatura no.

**Correzione:** «Può anche usare **Intrattenere (recitazione)** al posto di Inganno per Impersonare», come nel talento.

La guardia nuova non vede questo caso, perché cerca solo «Esibizione».

### B2: `it.ts:4950`, `skillAct.viaPerformance` = «tramite esibizione»
- L'inglese è «via Performance» (`en.ts:5050`), cioè il nome dell'abilità. L'etichetta compare in `SkillActionsModal.tsx:538`.
- La chiave accanto (`it.ts:4966`, `skillAct.usingPerformance`) dice già «Usando Intrattenere al posto di {skill}».

La sostituzione l'ha saltata perché è minuscola.

**Correzione:** «tramite Intrattenere».

## (1) Falsi positivi: nessuno
- **Nomi propri intatti:** in `src` sul branch restano solo nomi di talenti e capacità, tutti giusti. Esempi: Esibizione Affascinante, Impressionante, Ingannevole, Ispiratrice, Stordente, Nauseante, Confusionaria, Raccapricciante, Crudele, Seducente, Vibrante, Abbagliante, Obbligata, Stravagante, dei Sette Mutamenti, del Drago Tossente, Minacciosa, Ipnotica, di Comando, Ammaliante, «Effetto: Esibizione Ispiratrice», «Esibizioni Confusionarie» al plurale, Armi Esibizionistiche.
- **Nessun nome proprio è stato sostituito:** nessuna «Intrattenere/Intimidire» è seguita da un nome maiuscolo che ne faccia parte.
- **«Intimidazione»:** in `src` non ne resta nessuna.
- **Grammatica:** le sostituzioni stanno dopo «prova/prove di», «in», «con», «usare», «addestrato/esperto in», o in elenchi di abilità. Lì il nome dell'azione-abilità sta bene come nelle altre abilità della scheda («prova di Intimidire», «esperto in Intrattenere»).
  - `bestiaryFamilies.ts` (`'a Intrattenere'`, `'a Intimidire'`) va bene: «bonus a Intrattenere».
  - Riscrittura nei test: «maestro in Intimidire», «addestrato in Intimidire».
  - `fighterSimpleFeats.ts`: «se maestro in Intimidire».
  - Tutte corrette.
- **l09 Shift Mood** (capritellix): «Arrabbiato Intimidire, Dominare Socievole Intrattenere» è un elenco (umore, abilità, incantesimo) e va bene.

## (2) Casi riscritti: corretti
- **Versatile Performance** (talento): «Puoi anche usare Intrattenere (recitazione) invece di Inganno per Impersonare». La capacità della creatura con lo stesso nome è invece B1.
- **Bamboozling Performance:** «puoi usare Intrattenere (recitazione) invece di Inganno per Impersonare o Mentire». La forma «(recitazione)» rende «acting Performance» senza articolo ed è coerente tra i due talenti.
- **Bullhorn:** «alle prove di Costringere e alle prove uditive di Intrattenere in un grande locale». È fedele («auditory Performance checks») e grammaticale.
- **Blocco con lo Scudo:** `GuardianModal.tsx:655` e `ThaumaturgeModal.tsx:538` ora coincidono con il resto dell'app (la nota della revisione-495).
- **Strega delle Zanzare:** cambia nel nome del patrono (`classFeatureNamesIt.ts:99`, `witchPatron.ts:413`) e nella descrizione (`witch.ts:75-78`). Coincide con `ritualTextsIt.ts:163`. Nei testi delle capacità delle creature resta «Mosquito Witch», come dice il glossario aggiornato (riga 11).
- **Conoscenza (X):**
  - 4 «Conoscenza (Navigazione)»;
  - 1 «Conoscenza (Dimensione del Tempo)», scritta prima su due frammenti del word-diff; il risultato è giusto.

## (3) Glossario e translations.ts: coerenti
- `GLOSSARIO-IT.md:110` dice già Performance = Intrattenere e Intimidation = Intimidire.
- Le etichette di `it.ts` (`featChoice.performanceSkillFeat`, `situational.offerLingeringRounds`) usano Intrattenere.
- La riga 11 del glossario ora registra la Strega delle Zanzare come patrono.

**Preesistenti, fuori delta, facoltativi:**
- `feats.it.json:8984`: «Questa azione **non è una Intrattenere**». Era già così sulla base. Resa consigliata: «non è un'azione di Intrattenere».
- `backgrounds.it.json:635`: «{Virtuoso dell'Intrattenere (Commedia)}». Il talento si chiama «Esecutore Virtuoso» (`feats.it.json:3807`). Resa consigliata: «Esecutore Virtuoso (Commedia)».
- `equipment.it.json:6405`: «bonus di oggetto +3 all'Intimidire». Si capisce; la forma piena è «alle prove di Intimidire».

## (4) Rischio di unione con le PR delle traduzioni ancora aperte
**`git merge-tree`:** con tutti i branch `tranche2-*` aperti (l10-l12, l13-l15, l16-l18, l19-l21, l22-l24, l25-l27, l28-l30) dà 0 conflitti di testo. Il branch l07-l09 ha solo un merge della base in più.

**Guardia nuova sui lotti delle PR aperte** (stesse regex, testo italiano): la guardia controlla tutti i file delle creature. Se la #500 entra prima, queste PR la fanno diventare rossa nel momento in cui vengono unite:

| PR (branch) | Voce | Forma | Correzione |
|---|---|---|---|
| l13-l15 | l13 #152 Chart a Course | Conoscenza della Navigazione | Conoscenza (Navigazione) |
| l13-l15 | l15 #24 War Ready | Conoscenza della Guerra | Conoscenza (Guerra) |
| l13-l15 | l15 #50 In Balance | Conoscenza delle Montagne | Conoscenza (Montagne) |
| l16-l18 | l16 #34 Capsize | Conoscenza della Navigazione | Conoscenza (Navigazione) |
| l19-l21 | l21 #85 Devour | prove di Intimidazione | prove di Intimidire |
| l22-l24 | l23 #40 Capsize | Conoscenza della Navigazione | Conoscenza (Navigazione) |
| l25-l27 | l26 #2 Shoddy Blunderbuss | Conoscenza dell'Ingegneria | Conoscenza (Ingegneria) |

- Le PR l10-l12 e l28-l30 sono pulite.
- Nella l25-l27 la «Intimidazione» di l27 #125 (B2 della revisione-499) sul branch è già corretta.
- La l07-l09 non porta niente: la «Intimidazione» di l09 c'è anche sulla base, e la #500 la corregge.

**Ordine consigliato:**
- Correggere le 7 voci nei rispettivi branch (sono sostituzioni di una parola) e poi unire in qualsiasi ordine.
- In alternativa, unire prima tutte le traduzioni e per ultima la #500, con un commit che corregge le 7 voci.

Non conviene allargare `LORE_KNOWN` della guardia: è un elenco chiuso che deve solo scendere.

**Limiti della guardia,** non rilievi:
- controlla solo i file `creatures-*`;
- vede «Esibizione/Intimidazione», ma non le frasi rotte dalla sostituzione (B1);
- lascia passare «Esibizione» seguita da una parola maiuscola, perché la considera un nome proprio. È voluto, ma lascerebbe passare anche un elenco senza virgola («Esibizione Religione»).

## Non verificato
- Guardie, `test:guardie`, tsc e lint non li ho eseguiti: il report del delegato dà verdi la guardia nuova, i test vicini, tsc ed eslint.
- Nessuna prova nel browser.
- La guardia sulle PR aperte l'ho riprodotta con le stesse regex in uno script, non con vitest sullo stato unito.
