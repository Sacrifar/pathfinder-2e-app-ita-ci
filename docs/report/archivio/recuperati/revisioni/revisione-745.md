# Revisione PR #745: fix QA n264, mutageni e modale Alchimista (2026-12-13)

PR https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/745, punta `ae7a129c5`, base `83dc09f3f` (`lavoro/migliorie-6`). Report del delegato: `docs/report/fix-qa-n264-mutageni.md`.

## Esito

**Approvabile con una correzione di testo:** 0 alte, 0 medie, 1 bassa (il nome «Scoperta di Campo Maggiore»). Gli altri punti sono a posto.

## Punto 6: il grado del Cognitivo nel ricalcolo

- **Il segno nasce dall'effetto, non da una scrittura fissa.** `processEffectBonuses` (`recalcEffects.ts:83-124`) parte ogni volta dai buff senza quelli degli effetti (`kept = buffs.filter(b => !b.source?.startsWith(EFFECT_BUFF_PREFIX))`) e li ricostruisce dalle regole attive. `grantsTrained` viene messo solo se la regola ha `trainedProficiency`, cioè quella aggiunta dall'errata del Mutageno Cognitivo (`errataSystem.ts:590`). Il Teatrale (`untrainedProficiencyPerSkill`) non ce l'ha.
- **Sparisce con il mutageno.** Spenta la carta, la regola non è più attiva, il buff non viene ricreato e `calculateSkills` torna al grado salvato. Lo copre il test «l'abilità scelta si vede addestrata finché la carta è accesa, senza salvare nulla».
- **Dove agisce.** `sheetStats.ts:301-305` alza solo il grado *mostrato* da `untrained` a `trained` (`shownRank`), sulla riga calcolata. `character.skills` non cambia e un grado già superiore resta com'è. Il numero non cambia: il bonus di competenza c'era già.
- **Per regola.** Con la carta accesa il personaggio è addestrato («You become trained in one skill»), quindi le azioni da addestrato in `SkillActionsModal` diventano usabili. Prerequisiti e riposo leggono `character.skills` e non contano il grado temporaneo: è corretto, il grado non è permanente. Il delegato lo dice in «Visto di passaggio».

## Bordi dei pulsanti: dentro il modale dell'Alchimista?

- **Variabile del colore.** `--ally-color` è definita su `.alchemist-modal-content` (`alchemist-modal.css:10`), quindi vale solo dentro il modale. Pannello situazionale e colonna degli effetti hanno già la loro (`situational-effects.css:16`) e non cambiano.
- **Margine.** Il margine destro è sotto `:where(.alchemist-modal-content) .effect-ally-renew-btn`.
- **Classe aggiunta.** `className="effect-ally-renew-btn"` è aggiunta solo ai pulsanti della Panoramica in `AlchemistModal.tsx`: Formulario, spendi 1 o 2 fiale, Crea ×N, Fiala Rapida, Scarta, recupero delle fiale. Nessun altro file JSX cambia.
- **Telefono.** I 44 px arrivano dalla regola generale `body:has(.mobile-sheet-host) .modal-overlay button { min-height: 44px; min-width: 44px; white-space: normal }` (`mobile-character-sheet.css:130-140`), che batte il `padding: 3px` del bottone.
- **CSS-MAPPA.** Le regole stanno nel file del modale, come chiede la mappa.

Nessun pulsante fuori dal modale cambia aspetto.

## Testi e nomi

| Punto | Esito |
| --- | --- |
| 1, fiala di campo «per 1 minuto» | Il JSON Foundry (`Mutagenist`, Field Vials) dice «for 1 minute». Il `.txt` di Player Core 2 dice «until the beginning of your next turn». Secondo il coordinatore e la nota già presente in MAPPA-APP, AoN dà 1 minuto, quindi decide AoN. In inglese corretto anche «one your» → «one of your». Ok. |
| 2, bordi | Vedi sopra. Ok. |
| 3, «Juggernaut» | Coerente con `equipment.it.json:2780-2783` («Mutageno Juggernaut (…)»). «Colosso» non compare più in `it.ts`. Ok. |
| 3, «Scoperta di Campo Maggiore» | **Non coerente** con il nome del privilegio del Mutagenista: vedi B1. |
| 4, «{button}» | Usa le chiavi del pulsante vero (`survival.addBuff` «+Bonus»/«+Buff», `mobileSheet.addBuff` sul telefono), con la stessa soglia della scheda (`SHEET_MOBILE_MEDIA_QUERY`). Ok. |
| 5, «solo per Ricordare Conoscenza» | «Ricordare Conoscenza» è il nome dell'azione nel glossario e nell'app. La condizione vale solo con il predicato esattamente `['action:recall-knowledge']`: Cognitivo e Cuore di Drake, nei quattro gradi. Le descrizioni del JSON confermano. Gli altri predicati restano «(situazionale)». Ok. |

## Rilievi

### Alte
Nessuna.

### Medie
Nessuna.

### Basse

**B1. «Scoperta di Campo Maggiore» non è il nome che la scheda dà al privilegio del Mutagenista.** `src/i18n/it.ts:6200` (`alchemist.physicalMutagensNote`)
- La nota parla della scoperta del mutagenista. In `classFeatureNamesIt.ts:277` e `:280` quel privilegio si chiama «Scoperta di Campo Superiore» e «Scoperta di Campo Superiore (Mutagenista)».
- «Maggiore» compare solo in `:351` («(Scelta) Scoperta di Campo Maggiore») e in `:503` («… Maggiore (Tossicologo)»).
- Scenario: la nota del modale dice «Scoperta di Campo Maggiore», mentre l'elenco dei privilegi della stessa scheda dice «Scoperta di Campo Superiore (Mutagenista)».
- Fix consigliato: «Scoperta di Campo Superiore». Il testo vecchio «del Campo Superiore» sbagliava solo la preposizione.

### Preesistente fuori ambito

**F1. Greater Field Discovery ha due rese in `classFeatureNamesIt.ts`.**
- «Superiore» alle righe 277-280, «Maggiore» alle righe 351 e 503.
- Fix: una sola resa per tutte e cinque, consiglio «Superiore» (la maggioranza, e la resa di Greater nei nomi di capacità, per esempio Constrict nel glossario a riga 317). Poi una voce nel glossario.
- Per la regola «fuori lista: fix subito» va assegnato.

## Cosa non ho fatto

Non ho lanciato test né suite e non ho aperto il browser. Ho controllato le regole sul JSON Foundry (Mutagenist, Cognitive/Drakeheart) e sul `.txt` di Player Core 2.
