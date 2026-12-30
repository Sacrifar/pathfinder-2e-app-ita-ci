# Revisione #562: fuori lista del QA n249

PR in bozza #562, branch `claude/fuori-lista-n249` (commit `1d84d5d29`), verso `lavoro/migliorie-6`. La revisione è in sola lettura.

## Esito: 0 alte, 1 media, 2 basse

## Metodo
- Letto tutto il diff (`gh pr diff 562`, `git diff --word-diff`), compreso il file di scan.
- Usato `git grep` sul commit per controllare:
  - la tabella dei termini in `lotti-testi-creature.md`;
  - le regole in `glossario-vietati.json` e il motore `glossarioLib`;
  - le forme della frase condivisa nei testi;
  - Tarrasque, Velocizzat*, Isqulugia, Cursed Domain, chiave planare, preda.
- Cercato parole incollate e spazi doppi nei campi `it` cambiati: nessuno.

## Controlli puliti
- **Note degli incantesimi:**
  - passano da `SPELL_NOTES_IT` e `SPELL_ONLY_IT` in `src/utils/monsterRowsIt.ts`, il meccanismo giusto;
  - `src/data/pf2e/` non è toccato.
- **«Self Only, no Planar Key…»:** si divide sulla virgola, quindi diventa «solo su sé stesso, non serve una chiave planare…». Il test lo copre.
- **Coerenza dei termini:**
  - «chiave planare» è come negli oggetti e negli incantesimi;
  - «preda» è come le capacità dell'Eumenide (Designate / Trip / Taunt Quarry);
  - «Dominio Maledetto» è come il nome della capacità `Cursed Domain` di Swamp Blight. Maiuscolo come nome, giusto;
  - «Tar Root» non compare altrove, quindi l'originale non entra in conflitto con nulla.
- **Bhuta:** la nota «Only While Within the Area to Which the Bhuta is Bound» è aggiunta anche se non era nel brief. È corretta.
- **Isqulugia:** le tre varianti (`n3a-01`, `n6a-01`, `n6c-01`) ora sono uguali: «dovute a Isqulugia … questa afflizione … rimossa».
- **Frase dei budini:**
  - 12 voci inglesi con «Slimes, molds, and other oozes»;
  - 12 rese italiane uguali, tutte «… in segrete umide e foreste ombrose»;
  - non resta nessun «dungeon umidi».
- **Tarrasque in `l27`:** tutte le capacità hanno l'articolo («Il Tarrasque», «del Tarrasque», «quando il Tarrasque»), con maiuscole e minuscole giuste.
- **Spazi:** nessuna parola incollata e nessuno spazio doppio nei campi cambiati.

## Rilievi

### M1: «Mucillagini» va contro un termine già deciso
- **Dove:** 12 voci con la frase condivisa dei budini: `n1a-02`, `n1a-04`, `n1b-02`, `n1b-03`, `n2c-01`, `n2c-02` (2), `n4c-03`, `n4c-04`, `n5a-01`, `n6c-02` (2). Più la riga nuova di `GLOSSARIO-IT.md`.
- **Cosa:**
  - La tabella dei termini ricorrenti (`lotti-testi-creature.md` riga 169) dice per le creature «**mai «mucillagini»** né «gelatine»».
  - La regola `creature-oozes-melma` (pattern `mucillagin`, filtro `creatures-`, revisione #553) esiste proprio per questo.
  - La guardia resta verde solo perché la regola non ha `flags: "i"` e «Mucillagini» comincia con la maiuscola.
- **Correzione:** una resa senza «mucillagini» che non ripeta «melme». Per esempio:
  - «Melme, muffe e simili si trovano in segrete umide e foreste ombrose»;
  - oppure «Melme, muffe e altre creature gelatinose si trovano…».
  - Poi aggiornare la riga del glossario.
- **In più**, consigliato: aggiungere `"flags": "i"` a `creature-oozes-melma`, per chiudere il buco delle maiuscole.
- **Se invece si tiene «Mucillagini»:** serve una decisione esplicita. Vanno aggiornate la riga 169 della tabella e la regola, che oggi lo vietano.

### B1: «condizione di Velocizzata» (`n5c-01` Overclock)
- **Cosa:** nei testi delle creature il nome della condizione resta nella forma del termine di gioco, senza «di»:
  - 9 «condizione Velocizzato»;
  - 56 «condizione Rallentato»;
  - 12 «condizione Afferrato».
- Questa è l'unica «condizione di Velocizzata».
- «Diventa Velocizzata» va bene: c'è già «la creatura è Velocizzata».
- **Correzione:** «Questa condizione Velocizzato termina…». Aggiornare anche la riga del glossario, che oggi scrive «condizione di Velocizzata».

### B2: il file di scan delle note in inglese conta anche note ormai tradotte
- **Dove:** `docs/report/note-incantesimi-inglesi-n249.txt`, «106 note distinte».
- **Cosa:**
  - Contiene le 6 note tradotte dalla PR stessa:
    - Eumenid;
    - le due del Bhuta;
    - «Plants and Fungi Only»;
    - «Plants Only»;
    - «Within Cursed Domain Only».
  - Contiene anche 3 note già in italiano: «solo alberi in fiore», «solo in fiore», «una volta a settimana».
  - Quindi le note che restano davvero in inglese sono circa 97, e il file non dice come è stato generato né a quale commit.
- Il resto dell'elenco è plausibile come note che restano invariate: «Good Only» e «Gems Only» non sono in `SPELL_ONLY_IT`, e «and Plants Only» comincia con «and».
- **Correzione:** rigenerare il file dopo la PR, oppure togliere quelle 9 righe e aggiungere un'intestazione con commit e criterio. Basta prima del lotto delle note.

## Note
- Nelle **descrizioni** il Tarrasque resta senza articolo:
  - «La progenie più potente è Tarrasque»;
  - «Tarrasque e Xotani sono…» (2).
- La scelta del glossario vale solo per le capacità e, accanto a Xotani, è difendibile. Non è un difetto della PR. Se si vuole uniformare: «è il Tarrasque», «il Tarrasque e Xotani».

## Comandi eseguiti
Leggono soltanto:
- `gh pr view`, `gh pr diff`;
- `git fetch`, `git diff`, `git show`, `git grep`, `git log`.

## Non verificato
- Nessun test eseguito: né `monsterRowsIt.test.ts` né le guardie.
- Lo scan non è stato rigenerato: ho verificato le righe a campione con la logica di `monsterSpellNoteIt`.
- Nessuna prova nel browser.
