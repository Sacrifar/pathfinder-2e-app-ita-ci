# Revisione #665 — Ladro senza Racket: privilegi di classe, avviso e «Scegli il Racket» (BRIEF W)

Branch `claude/fix-qa2-ladro`, 1 commit (75526d814) su 97f2b434a. Fonte: `qa-ricontrollo-97f2b434a.md` (N-4).

## Esito

**Non approvata: 1 bassa (B1), il testo dell'avviso. Il codice va bene: senza racket non compare nessun effetto che dipende dal racket.**

## Rilievi

### B1 (bassa): l'avviso dice che Colpo Debilitante «vale già» anche prima del 9°

`rogue.racketMissingWarning` (IT: «Non hai ancora scelto il Racket. Attacco Furtivo, Colpo Debilitante e gli altri privilegi del Ladro valgono già; il Racket aggiunge le sue abilità e capacità.»; EN equivalente) compare a ogni livello. Colpo Debilitante però arriva al 9°: un Ladro dal 1° all'8° senza racket legge che ha un privilegio che non ha, e infatti non lo trova né nella finestra né sull'arma (`hasDebilitatingStrike` = livello ≥ 9).
- Ricetta: Ladro 3° senza racket → finestra Ladro → Panoramica: l'avviso cita Colpo Debilitante, che non c'è da nessuna parte.
- Rimedio: un testo che non dipende dal livello, per esempio «Non hai ancora scelto il Racket. I privilegi del Ladro, come Attacco Furtivo, valgono già; il Racket aggiunge le sue abilità e capacità.», e lo stesso in EN. In alternativa, due testi scelti in base al livello.

## Punto per punto

### Motore (`rogueRacket.ts`)
- `isRogue` ora guarda solo la classe: prima classe, oppure seconda classe con la Classe Doppia accesa (`classViewOf`). Prima voleva anche il racket. È giusto per la regola: Attacco Furtivo (1°), Colpo Debilitante (9°) e Colpo Maestro (19°) sono privilegi del Ladro e non dipendono dal racket.
- `getCharacterRacket` restituisce `null` se manca la specializzazione: nessun racket di default.
- Tutti i chiamanti di `isRogue` (8) e di `getCharacterRacket` (5), letti uno per uno:
  - Attacco Furtivo: 6 dadi senza racket; condizioni standard (agile o accurata in mischia; a distanza, le armi da lancio solo se agili o accurate), senza le eccezioni del Rissoso e del Vendicatore.
  - `canUseDexToDamage`: falso senza racket, quindi niente Destrezza ai danni del Ladro.
  - Specializzazione critica: Trucchi con l'Arma dal 5° (privilegio di classe); il Rissoso non c'è (`?.` su `null`).
  - Abilità del racket (`specializationSkills.ts`): `racket?.grantedSkills ?? []`, quindi nessuna.
  - Debilitazioni e Colpo Maestro: dal 9° e dal 19°, con i talenti come prima.
- Gli effetti legati a un racket preciso confrontano l'id (`racket_thief`, `racket_ruffian`, `racket_avenger`, `racket_eldritch_trickster` in `rogueSneakAttack`, `rogueAvenger`, `rogueEldritchTrickster`, `rogueSimpleFeats`, `classProgressions`). Con la specializzazione assente nessuno corrisponde: niente armatura media del Rissoso o del Vendicatore, niente arma preferita, niente Imbroglione Arcano.
- Il talento d'archetipo Sneak Attacker resta escluso per chi ha la classe Ladro (`hasClassFeatureOf`), con o senza racket.

### Finestra Ladro
- Senza racket la Panoramica mostra l'avviso con il pulsante «Scegli il Racket» e sotto Attacco Furtivo (prima tutta la Panoramica era sostituita dal messaggio «Nessun Racket selezionato»). La linguetta Racket mostra lo stesso avviso. Le debilitazioni compaiono dal 9° perché seguono `isRogue`.
- Il pulsante apre `PlanChoiceModal` con la scelta `classSpecialization` del piano, cioè la stessa card del piano.
  - Prima classe: si usa il `select` del piano, quindi con gli stessi effetti (talenti concessi, abilità).
  - Seconda classe (la finestra gira sulla proiezione): il `select` cambia solo `classSpecializationId` della vista. Poi `applySecondaryClassModalChange` nel host la scrive nella seconda classe con `applySecondaryClassSpecializationSelection`, la stessa funzione della riga di seconda classe del piano.
  - Ho controllato che nessun'altra finestra scriva `classSpecializationId` (`git grep` in `src/components`): l'aggiunta a `ClassModalHost` cambia il comportamento solo qui.
- CSS: due regole sotto `:where(.rogue-modal-content)` con le variabili del tema, nessuna larghezza fissa.

### Test
- `rogueSenzaRacket.test.ts`: casi senza racket per Ladro puro (8°, 9° e 19°), Guerriero + Ladro e Classe Doppia spenta; con racket resta tutto come prima.
- `RogueModal.senzaRacket.dom.test.tsx`: avviso e pulsante, scelta salvata, nessun avviso con racket, seconda classe con il racket scritto nella seconda classe.
- `classFeatureOfDC.test.ts`: allineato al nome EN «DC n» e a `sourceIt` «CD n» di #659. Era rosso alla base, e il delegato lo dichiara.

### Note (non rilievi)
- Le chiavi `rogue.noRacketSelected` e `rogue.selectARacketFromThe` (en.ts, it.ts) non hanno più lettori. Da togliere insieme a B1.
- Pre-esistente, fuori da questa PR: `rogueSneakAttack.ts` (~185-260) e `rogueSimpleFeats.ts:45` leggono `character.classSpecializationId` invece della vista del Ladro. Con il Ladro come seconda classe e un racket scelto, quelle righe vedono la specializzazione della prima classe. Senza racket non cambia niente. Lo segnalo come fuori lista, perché riguarda la Classe Doppia con racket.

Non ho lanciato test. Il delegato ha lanciato i file pertinenti, `tsc -b` e `check:delegato`, tutti verdi; `test:guardie` non è stato lanciato.

## Delta 75526d814..7eb1ae327 (1 commit)

**Approvata: B1 risolto, 0 rilievi.**

- **B1**: IT «Non hai ancora scelto il Racket. Il Racket aggiunge le sue abilità e capacità; gli altri privilegi del Ladro non ne dipendono e valgono già.», EN equivalente. Nessun privilegio legato al livello è nominato, quindi il testo vale dal 1° al 20°. OK.
- **Chiavi orfane**: `rogue.noRacketSelected` e `rogue.selectARacketFromThe` tolte da en.ts e it.ts. Nessun lettore rimasto (`git grep` a 7eb1ae327).
  - Nota: `rogue.selectRacketHint` non ha lettori già alla base 97f2b434a. È preesistente e fuori da questa PR.
- **Racket letto dalla vista del Ladro** (fuori lista):
  - `getSneakAttackTooltip`, `getSneakAttackDescription` e `validateSneakAttackConditions` ora usano `getCharacterRacket(character)?.id`;
  - `getRogueClassFeatures` usa `hasAvengerRacket` (vista del Ladro e classe Rogue).
- **Ladro prima classe: nessun cambiamento.**
  - `getCharacterRacket` legge `viewForClass(character, 'Rogue')`, cioè il personaggio stesso.
  - Per gli id salvati `racket_*` restituisce il racket con lo stesso `id`, quindi i confronti con `racket_ruffian`, `racket_thief` e `racket_avenger` danno lo stesso esito di prima. Differenze solo in casi che prima erano sbagliati e ora vanno: id salvato in forma array (primo elemento) e chiave breve (`thief` → `racket_thief`).
  - Senza racket `?.id` è `undefined`, come prima la specializzazione assente.
  - Personaggio non Ladro (Sneak Attacker d'archetipo): `null`, quindi nessun testo di racket. Prima la specializzazione di un'altra classe non era mai `racket_*`: stesso esito.
- **Variante Classe Doppia spenta: il racket della seconda classe non si legge.**
  - `isRogue` → `classViewOf` → nessuna vista attiva della seconda classe → `getCharacterRacket` = `null`.
  - `hasAvengerRacket` → `viewForClass` ricade sul personaggio, la cui classe non è Rogue, quindi `isAvenger` è falso.
  - `secondaryClassSpecializationId` non viene mai letto.
- **Effetto pratico**: le quattro funzioni hanno un solo chiamante, `RogueModal`, che con il Ladro seconda classe gira già sulla proiezione, dove `classSpecializationId` è il racket del Ladro. Nella finestra quindi il difetto non si vedeva. La correzione rende le funzioni giuste anche se chiamate con il personaggio intero, e non cambia niente di visibile.
- **Test** `rogueRacketVista.test.ts`: per la prima e la seconda classe (Classe Doppia accesa) controlla descrizione IT/EN, suggerimento, validazione dell'arma da mischia (solo Rissoso) e Attacco a Sorpresa assente per il Vendicatore. Manca il caso con la variante spenta, che però è già coperto per `isRogue` e le debilitazioni da `rogueSenzaRacket.test.ts` («con la Classe Doppia spenta il Ladro non c'è»). Lo segnalo come suggerimento, non come rilievo.

Non ho lanciato test.

## Comandi eseguiti

`git fetch`, `git diff 97f2b434a...origin/claude/fix-qa2-ladro`, `git grep` dei chiamanti di `isRogue`, `getCharacterRacket`, `hasSneakAttack` e degli id `racket_*`, `git show` di `rogueRacket.ts`, `rogueSneakAttack.ts`, `rogueDebilitations.ts`, `rogueAvenger.ts`, `specializationSkills.ts`, `secondaryClassView.ts`.

## Da ricontrollare nel browser

- Fixture Q06 (Ladro senza racket) al 12°: finestra Ladro → Panoramica con l'avviso e «Scegli il Racket», sotto Attacco Furtivo; linguetta Attacco furtivo con le debilitazioni; sull'arma (Armi) la spunta «Colpo Debilitante: Infiacchito 1» dopo averla scelta. Nessuna Destrezza ai danni del Ladro, nessuna abilità del racket. 1440 e 375, IT ed EN.
- Stesso personaggio al 3°: avviso (testo dopo B1), Attacco Furtivo 1d6 (2d6 al 5°), nessuna debilitazione.
- «Scegli il Racket» → Ladro → conferma: l'avviso sparisce, compaiono le informazioni del racket, la Destrezza ai danni e le abilità del racket; il piano mostra lo stesso racket.
- Guerriero + Ladro 12°, Classe Doppia accesa, senza racket: finestra Ladro (seconda classe) con avviso e debilitazioni; «Scegli il Racket» → il racket finisce nella seconda classe (riga della seconda classe nel piano), la specializzazione del Guerriero resta com'era.
- Classe Doppia spenta con il Ladro seconda classe: nessun Attacco Furtivo né debilitazioni.
