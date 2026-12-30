# Revisione PR #576: fix del QA n253, area GM

- Branch `claude/fix-qa-n253-gm` (punta 641838ea4) verso `lavoro/migliorie-6` (b6da378d7, che è anche la merge-base).
- Merge: pulito (`git merge-tree` restituisce solo l'albero).
- Revisione in sola lettura. Nessun test eseguito e nessuna verifica nel browser.

## Esito
0 alte, 0 medie, 4 basse.

## Rilievi

### Bassa

**B1. Stritolare Superiore: «perde i sensi» invece della condizione** (`src/i18n/it.ts:922`, `gm.glossary.greater-constrict`)
- La capacità fa cadere la creatura nella condizione Unconscious. Nel resto della guida del GM questa condizione è «Privo di Sensi», per esempio a `it.ts:6983` e `:7437`.
- È l'unica condizione del glossario rimasta descritta a parole. Il test nuovo non la vede perché controlla solo le radici delle condizioni.
- Correzione: «…sulla Tempra diventa Privo di Sensi; chi lo supera…».

**B2. «Grab» in inglese resta nella guida del GM** (`src/i18n/it.ts:7318` `gmCheat.combat.action.grapple.note`; `:7349` `gmCheat.combat.action.escape.note`)
- Le due voci dicono «La capacità Grab di un mostro» e «o Grab di un mostro». Il glossario ora usa Afferrare (GLOSSARIO-IT.md:296).
- Il test nuovo (`creatureConditionCase.test.ts:64-72`) controlla solo le chiavi `gm.glossary.*`.
- Correzione: «la capacità Afferrare di un mostro», ed estendere il controllo dei nomi inglesi anche a `gmCheat.*` (con attenzione ai titoli «Nome (English)» di `gmCheat.monster.*.name`, che per scelta contengono l'inglese).

**B3. Il suggerimento dell'editor dice ancora «Atterrare»** (`src/components/desktop/GMMonsterEditor.tsx:499`)
- Il placeholder è «es. Afferrare, Atterrare, Veleno...», ma Knockdown è «Sgambettare» (GLOSSARIO-IT.md:296 e :477, `monsterAbilityGlossary.ts:81`). È lo stesso punto Knockdown della PR, rimasto fuori. Il difetto c'era già prima della PR.
- Correzione: «es. Afferrare, Sgambettare, Veleno...».

**B4. Pulsante «Aggiungi» delle azioni senza oggetto** (`src/components/desktop/GMMonsterEditor.tsx:639`)
- Il pulsante degli attacchi ora dice «Aggiungi attacco» (`gm.addAttack`). Quello delle azioni, poco sotto, resta «Aggiungi» da solo e senza icona.
- Correzione: chiave `gm.addAction`, «Aggiungi azione» / «Add action», con la stessa icona `plus`.

## Controllato e a posto
- **Condizioni del glossario.** Ho letto tutte le 22 voci `gm.glossary.*` cambiate: le maiuscole cadono tutte su condizioni (Nascosto, Impreparato, Prono/Prona, Afferrato, Trattenuto, Rallentato, Ferito, Spaventato, Accecato, Abbagliato, Occultato, Morente, Nauseata/Rallentata). I verbi restano minuscoli («la trattiene», «la afferra», «trattiene il fiato», «resta avvelenata»).
- **Nomi delle capacità.** Grab, Knockdown, Push, Pull e Constrict sono resi come in GLOSSARIO-IT.md:296-297 e come `monsterAbilityGlossary.ts` (Sgambettare, Sgambettare Migliorato). Nel glossario non resta nessun nome inglese.
- **Test del glossario.** Usa le stesse regex `CONDITION`/`AMBIGUOUS` dei testi delle creature; `CONDITION` riconosce solo le minuscole perché non ha il flag `i`. La soglia `> 50` voci impedisce un test vuoto.
- **`stripTrailingAbilityName`.**
  - Toglie il nome solo se chiude il testo e se prima c'è un punto, una parentesi o un numero, quindi le frasi vere restano intatte.
  - È applicato in `GMMonsterStatBlock`, che è lo stesso componente di `SummonCard` e `SummonPickerModal`: le evocazioni del giocatore («…della sua congrega. Congrega» della megera notturna, e07.it.json:15) sono corrette anche loro.
  - `summonLocalization.withGlossaryTailIt` riaccoda apposta il nome: con questo fix diventa invisibile a schermo, senza conflitti.
  - Il dato salvato non cambia, quindi nel campo di testo dell'editor il nome in coda si vede ancora. Accettabile: è il testo grezzo.
- **«Tira per colpire», «1 creatura su N», «Aggiungi attacco».** Chiavi presenti in entrambe le lingue. `gm.archive.count` è usato in un solo posto.
- **«Mostro salvato.» dopo l'eliminazione.** `setStatus('')` non mostra niente (`GMMonstersPage.tsx:495`), e un errore di salvataggio si vede comunque perché `status` lo ricava da `customSaveError` (`:57`).
- **VOLONTÀ.** La regola `.gm-stat-strip .gm-save-label` vince su `.gm-save-label` (`gm-creatures.css:200`) perché è più specifica. «VOLONTÀ» a 0,68rem in maiuscolo grassetto sta intorno ai 55 px, nel limite dei 64 px meno 8 px di padding, ma è stretto. Sotto i 640 px le caselle dei tiri salvezza occupano 2 colonne su 6, cioè circa 100 px. Da misurare nel browser.
- **Dettaglio del navigatore a 375 px.**
  - In `FeatBrowser.tsx:818-911` `.browser-list` e `.browser-detail` sono fratelli dentro `.browser-content`, una colonna flex di altezza fissa, e gli elementi `.browser-item` sono figli diretti della lista. Il selettore `:not(:has(> .browser-item ~ .browser-item ~ .browser-item))` quindi vale solo con 0-2 risultati.
  - L'avviso «lista troncata» è un `.no-results` e non conta.
  - La regola è più specifica di quella B368 e la sostituisce solo in questo caso. `overflow-y: auto` resta dalla regola B368.

## Da ricontrollare nel browser
Sono le stesse righe del report del delegato, per la QA:
- VOLONTÀ nella striscia a 1440 (anteprima dell'editor) e a 375;
- il dettaglio del talento con 1-2 risultati e con 3 o più;
- niente «Congrega» né «Presenza Spaventosa» in coda nello statblock;
- l'eliminazione di un mostro senza «Mostro salvato.».

## RIEPILOGO
0 alte, 0 medie, 4 basse (B1 «perde i sensi» → Privo di Sensi; B2 «Grab» in gmCheat grapple/escape; B3 placeholder «Atterrare»; B4 «Aggiungi» delle azioni). Merge pulito. Nessun test eseguito.
