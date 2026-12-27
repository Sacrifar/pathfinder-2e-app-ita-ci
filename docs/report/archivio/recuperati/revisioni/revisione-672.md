# Revisione #672: Riposo del Taumaturgo (Tomo) e testi della Focalizzazione (claude/fix-riposo-tomo-it)

Base b21625187 (merge-base con `origin/lavoro/migliorie-6`), punta c87ed74e4, 18 commit, 22 file. Report del delegato: `docs/report/fix-riposo-tomo-it.md`.

**Verdetto: da correggere. 0 alte, 0 medie, 1 bassa (B1, un refuso di formattazione).** Il resto è corretto.

## Cosa ho verificato

### Abilità del Tomo (FL1) e impaginazione
- `RestModal.tsx` aggiunge `skillLabel`. Per le abilità base usa `nameIt`/`name` di `data/skills`, confrontando i nomi senza maiuscole; per le Conoscenze usa `getLoreLabel` (`knownLore.ts:35`: `getLoreNameIt` in italiano, il nome salvato in inglese).
  - Le opzioni dei due menu e il riepilogo «Abilità: Grado» passano tutti da qui.
  - Il `value` delle `<option>` resta il nome inglese salvato, quindi `setTomeSkill` e `getTomeSkillRanks` non cambiano.
- Impaginazione: il blocco usa ora `rest-section` con un `<h3>` (come le altre sezioni), e per ogni menu un `rest-form-group` con `<label htmlFor>` e `select.rest-select` con `id` (come Curare Ferite). L'etichetta è collegata al menu, che prima la avvolgeva.
- Nessun file `.css` cambiato rispetto alla base. `rest-tome-skill` e `rest-tome-skills` non hanno regole in nessun CSS, quindi non resta niente di orfano; la classe `rest-tome-skills` serve ancora a `secondClassPanels.dom.test.tsx:626`.

### Nomi delle Conoscenze (iniziativa, tiri del GM, pannello situazionale)
- `getLoreNameFromId` (`translations.ts`) ricostruisce dal suo id il nome inglese di una Conoscenza: cerca fra le chiavi di `loreSubtypeTranslations` e in `HYPHENATED_PROPER_LORES`, con un indice che si costruisce una volta sola alla prima chiamata. Una Conoscenza libera torna con le iniziali maiuscole, come faceva prima lo `split`.
  - Se due nomi danno lo stesso id vince il primo, quindi «Fortune-Telling» prima di «Fortune Telling». Il report dichiara che è l'unico caso.
- Lo usano `getInitiativeSkillName`, `gmRollSecrets.skillNames` e `SituationalEffectsPanel.skillName`, al posto di `titleCase(slug)`. Il nome a schermo esce da un solo punto.
- `getLoreSpellings` raccoglie la grafia nuova, quella vecchia (senza trattino e apostrofo) e le traduzioni italiane di entrambe. `gmRollSecrets` e `rollLabel.withoutSkillText` la usano per togliere l'abilità dall'etichetta che vedono i giocatori, anche nei tiri ancora in coda scritti dalla versione precedente: è la correzione 83e4a2efe, che prima di questa PR non c'era.
- Import: `rollLabel.ts` e `gmRollSecrets.ts` importavano già `translations` (direttamente, o tramite `initiativeSkill` che importa `getLoreNameIt`). Nessun modulo nuovo entra nel chunk di avvio, e `test:guardie` verde lo conferma (`startupClosure`).

### «PF» → Punti Focalizzazione (FL-B1)
Le sei chiavi di `it.ts` ora scrivono «Punto/Punti Focalizzazione» per esteso: `wizard.drainBondedItem.curriculum`, `necromancer.refocusNoThrall`, `refocusThrall`, `consumeThrall`, `psychic.amp.button`, `rest.psychicRefocusOnly`. `nomiFocalizzazione.test.ts` lo blocca. L'inglese («FP») è invariato, come chiede il glossario (`PF` = Punti Ferita, GLOSSARIO-IT:51).

### Testo di Rifocalizzare (FL7)
- `focusAfterRefocus(c)` è il calcolo che prima stava dentro `handleRefocus`, spostato in una funzione: stesse voci, stessa precedenza (`Math.max`). `handleRefocus` lo chiama con `updated`, cioè con il ricalcolo e la Maledizione abbassata come prima, quindi il recupero non cambia.
- `refocusDescription()` simula una riserva vuota con il massimo vero (`actualMaxFocusPoints`):
  - 1 o meno → testo di sempre;
  - riserva piena → «tutti i Punti Focalizzazione»;
  - altrimenti → «{n} Punti».
  - Segue le spunte (`spentOnlyOnPsychic`, `notSpent`) perché legge lo stesso stato.
  - Con massimo 1 resta il testo da 1 Punto, che è esatto.
- Due chiavi nuove, presenti in `en.ts` e `it.ts`: `rest.refocusDescSome`, `rest.refocusDescAll`.

### qi/ki e Allievo della Perfezione (FL8 e decisione del coordinatore)
- «Qi del Fulmine» e «Incantesimi Qi del Maestro» (nomi approvati) sono coerenti con «Incantesimi Qi Avanzati» e «Incantesimi Qi del Gran Maestro» già esistenti.
- Tuono Celeste (`qJdbK8vgIqeHU7bu`) dice «incantesimo qi» davanti a Esplosione di Qi.
- **Regola verificata sul manuale.** Player Core 2, talento Qi Spells (riga ~7404): «inner upheaval, qi rush, or another 1st-rank monk qi spell you have access to». La dedizione concede proprio quel talento: il JSON della dedizione ha un `GrantItem` di `Qi Spells`, e il talento ha un `ChoiceSet` per la scelta.
  - Il testo nuovo, in italiano (`eHjqNXgylSuvA887`) e in inglese (`FEAT_DESCRIPTION_FIXES`, senza toccare i JSON di Foundry), dice esattamente quella scelta.
  - «Sconvolgimento Interiore» e «Impeto di Qi» sono i nomi di `spells.it.json` (righe 848 e 1202).
- Resistenza Perfetta: «Student of Perfection» diventa «Allievo della Perfezione», come nel nome della dedizione (`feats.it.json:3387`). «incantesimo ki» resta, per la decisione sui contenuti Legacy.
- `nomiQi.test.ts` controlla che i nomi con «Qi» in inglese non dicano «ki» in italiano e che le descrizioni che rimandano a un oggetto «Qi» non scrivano «incantesimo ki» o «colpo ki». Più due casi puntuali sulla dedizione.

## Rilievi

### B1 (bassa): manca lo spazio dopo `=` in `RestModal.tsx`
Alla riga ~86 la PR ha riscritto la riga così:
`const medicineProficiency =character.skills.find(...)`

Prima era `const medicineProficiency = character…`. È un refuso nato inserendo `skillLabel` sopra; eslint non lo segnala perché nel progetto non c'è nessuna regola sugli spazi attorno agli operatori.

Rimedio: rimettere lo spazio.

## Fuori lista (preesistenti, non di questa PR)
- `it.ts` usa «PV» per i Punti Ferita in 3 punti, contro le 126 occorrenze di «PF» e il glossario (PF = Punti Ferita). Due sono qui accanto: `psychic.amp.strain` «Sforzo Mentale (PV)» e `psychic.amp.strainHint` «perdi {hp} PV». Proprio questa PR fissa la regola «in italiano PF = solo Punti Ferita», quindi conviene allinearle.
- «Qi Spells» = «Incantesimi del Qi», mentre i fratelli dicono «Incantesimi Qi Avanzati / del Maestro / del Gran Maestro». È una piccola disomogeneità nel nome del talento base. Se si allinea a «Incantesimi Qi», è un nome nuovo da far approvare.
- I follow-up del delegato restano validi: Conoscenza con lettere accentate nel menu dell'iniziativa, pulsanti di Prosciugare l'Oggetto Legato senza forma di pulsante, `describeCustomRequirement` in inglese, «solo colpo critico» ripetuto, «Attacco furtivo» e «Bonus ladro» senza maiuscole.

## Non verificato da me
- Che nella scheda la dedizione mostri davvero la scelta dell'incantesimo qi (il `ChoiceSet` del talento concesso). Il delegato dice che c'era già, e io ho controllato solo i JSON.
- Nessun test lanciato (il PC è occupato dalle guardie di un altro delegato). Mi affido a `check:delegato` e `test:guardie` verdi riportati dal delegato.

## Comandi eseguiti
- `git fetch origin claude/fix-riposo-tomo-it lavoro/migliorie-6`, `git merge-base`, `git log`, `git diff b21625187 c87ed74e4` (RestModal, translations, initiativeSkill, gmRollSecrets, rollLabel, SituationalEffectsPanel, i18n, feats.it.json, errataSystem), `git show` del report, di `nomiQi.test.ts`, di `knownLore.ts` e dei JSON di dedizione e Qi Spells.
- `git grep`: classi `rest-tome*` nei CSS, nomi qi in `feats.it.json`/`spells.it.json`, «PV»/«PF» in `it.ts`, glossario.
- Manuale: `01_PF2R - Player Core 2.txt`, talento Qi Spells e riquadro degli incantesimi qi (righe ~7402-7421).

## Da ricontrollare nel browser
| Dove | Passi | Atteso |
|---|---|---|
| 1440 e 375, IT ed EN | fixture `TOM1-taumaturgo-tomo-L5` → Riposo → Riposo lungo → menu del Tomo | voci in italiano («Atletica», «Conoscenza (…)») / in inglese; etichette sopra i menu, menu a tutta larghezza; riepilogo «Atletica: Esperto» / «Athletics: Expert»; clic sull'etichetta = focus sul menu |
| 1440 IT ed EN | Contesto dell'iniziativa «Altra abilità consentita dal GM» con Hero-God Lore / Fortune-Telling Lore | «Conoscenza (Dei Eroi)» / «Hero-God Lore», «Fortune-Telling Lore» col trattino |
| sessione GM, 1440 | giocatore con iniziativa su una Conoscenza col trattino → tiro | il giocatore e gli altri non vedono il nome dell'abilità nell'etichetta; il GM sì |
| 1440 e 375, IT | Mago + Druido 12° con Focalizzazione Primordiale → Riposo | «Recupera tutti i Punti Focalizzazione…» |
| 1440 IT | Mago + Psichico 5° → Riposo → spunta «Ho speso Punti Focalizzazione solo per amp…» sì/no | «Recupera 2 Punti…» ↔ «Recupera 1 Punto…»; il pulsante recupera lo stesso numero |
| 375 IT | Necromante (Schiavi), Psichico (Amp), Mago (Focalizzazione Collegata) | «Punto/Punti Focalizzazione» per esteso, a capo dentro la finestra |
| 1440 IT | Sfoglia → Talenti: Tuono Celeste, Qi del Fulmine, Incantesimi Qi del Maestro, Dedizione dell'Allievo della Perfezione, Resistenza Perfetta | nessun «ki» nelle prime quattro; la dedizione elenca Sconvolgimento Interiore, Impeto di Qi o un altro incantesimo qi; Resistenza Perfetta dice «Allievo della Perfezione» |
| 1440 IT | PG con la Dedizione dell'Allievo della Perfezione → talento concesso Incantesimi del Qi | compare la scelta dell'incantesimo qi |
