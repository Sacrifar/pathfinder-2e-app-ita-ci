# Revisione #526: uniformazioni C, runa Colpo Potente e corsivi (claude/uniformazioni-c)

Commit `78b7e1605` e `ff3faa23e`. Base `2fed70c4d` (`lavoro/migliorie-6`, contiene già la #523 e la #524). Report del delegato: `docs/report/uniformazioni-c.md`.

La revisione è in sola lettura: `git show`, `git grep` e tre script node nello scratchpad, sotto `r526/`:
- `diff.cjs` confronta i JSON chiave per chiave;
- `en.cjs` mette accanto a ogni valore cambiato la frase inglese del JSON Foundry con lo stesso `_id`;
- `resti.cjs` cerca le forme della runa rimaste in tutti i JSON di `src/data/i18n` e nei `.ts`.

## Esito: 0 alte, 1 media, 2 basse

## Controlli
- **Chiavi invariate:** nessuna chiave cambiata. In `creatures-summon.json` cambia solo il valore di «Holy Striking Spear». Negli altri JSON cambiano solo descrizioni (`descriptions.*`), mai un `names`. `git merge-tree` con la base attuale non dà conflitti.
- **Ogni sostituzione riguarda la runa sull'arma:** ho letto le 61 frasi accanto all'inglese.
  - Sono tutte armi, scudi o fasciature con «+N striking» nell'inglese. Nessuna riguarda il talento Forceful Shot, che in italiano si chiama anch'esso «Colpo Potente».
  - I tre casi senza cifra sono giusti:
    - Flensing Slice: «major striking weapon» diventa «un'arma con una runa di colpo potente maggiore»;
    - Morphic Strike: «handwraps of mighty blows» diventa «le fasciature dei colpi potenti»;
    - `weapons.handwrapsRunes`.
- **Superiore e maggiore:** greater = superiore e major = maggiore in tutti i casi:
  - Spark Dancer, Bloody Fang, Petrification Cannon, Leydroth, Brilliant Rapier, Fleshrender, Retribution, Luck Blade, Blade of the Black Sovereign, Beast Staff (Major), i cristalli, gli oli e Weapon Shot (Greater) con superiore;
  - Jorngarl's Harm e Serithtial con maggiore.
  - Il Dwarven Thrower ha prima «+2 colpo potente», poi «+2 Colpo Potente Superiore del Ritorno» (con la maiuscola), come l'inglese.
- **Accordi e articoli:** restano giusti, per esempio «un'arma +2…», «Questa pepperbox +2…», «come umbone dello scudo +1 colpo potente», «Le spine sono punte per scudo +1 colpo potente». L'etichetta `{Punte dello Scudo +1 Colpo Potente}` resta dentro il link.
- **Incudine d'Argento di Torag:** le rune di proprietà, cioè i due link Sacro e Infuocato Superiore, ora vengono dopo «colpo potente superiore», e i link restano intatti.
- **Corsivi:**
  - `<em>Vedere l'Invisibile</em> non` coincide con `spells.it.json` (See the Unseen = Vedere l'Invisibile).
  - Senza l'etichetta, il link di Illusory Object mostra «Oggetto Illusorio», il nome del dizionario.
- **Guardia:**
  - La regola nuova «preposizione davanti a colpo potente» non segnala nessun testo giusto: la guardia è verde.
  - Il lookbehind lascia libere «runa/rune di colpo potente», anche con la maiuscola (flag `i`).
  - Le frasi di prova coprono le 4 forme sbagliate e le 10 giuste.
  - Il test dei corsivi esteso a `<i>`, spazi interni ed etichette `@UUID[...spells...]` è corretto: l'etichetta di equipaggiamento resta libera, come atteso.

## Rilievi

### M1: restano 38 casi con la cifra dopo «colpo potente», nella forma che la PR vuole togliere
- **Cosa succede:** la PR porta 61 casi a «<arma> +N colpo potente», ma toglie solo quelli con la preposizione. Le stesse armi senza preposizione e con la cifra dopo restano, e la guardia non le vede, perché controlla la preposizione e non l'ordine.
  - Restano 38 casi in 36 valori.
  - Dopo la PR, in `equipment-combat.it.json` convivono «Questo *klar +1 colpo potente*» (Hippopotamus Klar) e, poche righe sopra, «Questo *klar ferente colpo potente +1*».
- **Dove:**
  - `equipment-combat.it.json`, 32 casi alle righe:
    - 202, 203, 207, 215, 216, 217, 218, 219, 223, 224, 226, 236, 244, 246;
    - 879, 880, 881, 882, 883, 885, 888, 889, 890, 893, 894, 932;
    - 1047, 1048, 1051, 1052, 1053, 1054.
    - Esempi: «archi lunghi colpo potente +1», «tridente colpo potente superiore +2», «spadone empio colpo rapido colpo potente maggiore +4».
  - `equipment.it.json:6649` «bastone colpo potente superiore +2», e `equipment.it.json:7167` «arma colpo potente +1». È lo stesso Potency Crystal di cui la PR corregge la versione Greater.
  - `spells.it.json:2346`, 3 volte: «un'arma <em>colpo potente +1</em>», «L'arma diventa <em>colpo potente superiore +2</em>», «…<em>colpo potente maggiore +3</em>».
  - `creatures-mc-texts/t08.it.json:61` (Shoki, Infuse Staff), «un bastone colpo potente +1». L'inglese dice «+1 striking staff».
  - **Ordine confuso, da sistemare insieme:**
    - `equipment-combat.it.json:947` «falcetto +3 tagliente tonante superiore colpo potente superiore»;
    - `equipment-combat.it.json:1056` «+2, terrificante superiore, a rapido colpo, colpo potente superiore»;
    - `equipment.it.json:6724` «lunga lancia +2 superiore gelida colpo potente superiore».
- **Correzione:**
  - Spostare la cifra prima di «colpo potente», come negli altri 61 casi: «archi lunghi +1 colpo potente», «klar ferente +1 colpo potente», «arma +1 colpo potente», «L'arma diventa un'arma +2 colpo potente superiore», «un bastone +1 colpo potente».
  - Per i tre casi confusi, seguire l'inglese: «falcetto +3 colpo potente superiore tagliente tonante superiore», «lunga lancia +2 colpo potente superiore gelida superiore».
  - Aggiungere alla guardia una regola sull'ordine, per esempio `{ nome: 'cifra dopo colpo potente', re: /colpo potente(?: superiore| maggiore)?(?:<\/em>)?\s*\+\d/giu }`. Con lo script non ha falsi positivi: segnala solo i 38 casi qui sopra.

### B1: Spiritsight Crossbow, «dello spirito fantasma» non è la runa Ghost Touch
- **Dove:** `equipment.it.json:6161` (2UX3tlC5vKeQjG7t), «balestra +1 colpo potente dello spirito fantasma».
- **Perché è un problema:** l'inglese dice «+1 striking ghost touch crossbow», e la runa Ghost Touch nel dizionario è «Tocco Spettrale». Altri testi la scrivono già così, per esempio «falcetto +1 colpo potente e tocco spettrale». L'errore c'era già, ma è nella frase che la PR tocca.
- **Correzione:** «balestra +1 colpo potente tocco spettrale», oppure «… e tocco spettrale», come le voci vicine.

### B2: «fasce» rimaste per le Fasciature dei Colpi Potenti
- **Dove:**
  - `feats.it.json:9069` «fasce da mano dei colpi potenti», già segnalato dal delegato;
  - `src/utils/championBlessingSystem.ts:54` «delle fasce dei colpi possenti», non segnalato;
  - `src/utils/__fixtures__/qaFixturesC.ts:55` «Fasce dei Colpi Potenti», in una nota di fixture.
- **Perché è un problema:** la PR porta a «fasciature dei colpi potenti» la Morphic Strike e `weapons.handwrapsRunes`, ma questi tre restano. In `championBlessingSystem.ts` c'è anche «possenti» invece di «potenti».
- **Correzione:** «fasciature dei colpi potenti» in tutti e tre.

## Note (non rilievi)
- **Rune di proprietà in posizioni diverse:** prima o dopo «colpo potente», come in «pugnale a ritorno +1 colpo potente» (riga 266) e «Dardo +1 Colpo Potente del Ritorno» (riga 338). Era già così, e la PR sposta solo la cifra. Si può uniformare in un lotto futuro.
- **Possibili falsi positivi della regola nuova, oggi zero:**
  - una citazione del talento Forceful Shot («con Colpo Potente», `feats.it.json` names), oggi assente;
  - «rune fondamentali di colpo potente», perché il lookbehind accetta solo «runa/rune » subito prima.
  Se capitano, basta allargare il lookbehind.
- **«Lancia Sacra Colpo Potente»:** il nome è accettabile, nella stessa forma di «un'arma sacra colpo potente» (t09, Zuishin).
- **Scansione dei file delle evocazioni:** `creatures-summon.json`, `creatures-summon-abilities.json` e `creatures-original.json` non sono sotto la guardia, come dice il delegato. Vale la pena aggiungerli.

## Test eseguiti
Nel worktree della PR (`uniformazioni-a-b83e4e`, fermo su `ff3faa23e`, pulito), con `maxForks=2`:
- `formeTestiIt`, `glossarioVietati`, `nomiDuplicati`, `runeGradeNamesIt`, `nomiOggettiInDescrizione`;
- 5 file, **68 verdi**.

## Non verificato
- Suite completa, `tsc -b`, lint e `test:isolated`. `test:guardie` l'ha lanciato il delegato: verde.
- Nessuna prova nel browser: valgono le ricette del report del delegato.
