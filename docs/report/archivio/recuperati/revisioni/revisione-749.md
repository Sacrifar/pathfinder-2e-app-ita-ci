# Revisione PR #749: servitori e incantesimi spirituali nell'iniziativa

Punta `ec015221b`. Diff letto: `origin/claude/fix-qa-n264-sessione...origin/claude/feat-servitori-iniziativa` (35 file, +897 −8), più il report `docs/report/feat-servitori-iniziativa.md`. Gravità secondo la «Scala delle gravità» di `docs/QA-PLAYBOOK.md`.

## Esito

**Approvabile dopo due correzioni piccole: 0 bloccanti, 0 alte, 0 medie, 2 basse, 2 cosmetiche.** Sincronizzazione, permessi Firestore, ordine dei turni, svuotamento e regole dei tre incantesimi sono corretti.

## Rilievi

### B1 (bassa): la nota del Guardiano Spirituale fa pensare che protegga solo quando lo lanci o lo Sostieni

- **Dove:** `src/i18n/it.ts` (`effects.note.spiritualGuardian`), `src/i18n/en.ts` e `src/data/errataSystem.ts:1184` (testo EN).
- **Testo attuale:** «Attacca o protegge solo quando lo lanci o lo Sostieni…» / «It attacks or protects only when you Cast or Sustain it…».
- **Regola** (description del JSON `spells/rank-5/spiritual-guardian.json`, Player Core): Lanciare o Sostenere serve a dare l'ordine. La protezione dura finché non ordini di attaccare o di proteggere un'altra creatura, oppure finché il guardiano non viene distrutto: vale quindi anche nei turni dei nemici.
- **Scenario:** il giocatore legge la carta e, durante il turno di un mostro, non toglie i 10 danni dal guardiano, perché pensa che protegga solo nel proprio turno. La frase dopo («Mentre protegge ed è adiacente…») attenua l'equivoco ma non lo toglie.
- **Fix consigliato:**
  - IT: «Attacca, o sceglie chi proteggere, solo quando lo lanci o lo Sostieni; la protezione dura finché non gli ordini altro.»
  - EN: «It attacks, or picks whom to protect, only when you Cast or Sustain it; the protection lasts until you command otherwise.»

### B2 (bassa, latente): il tetto di 8 voci può tagliare senza avviso le righe in fondo

- **Dove:** `src/utils/sessionMinions.ts` (ordine: compagni e famiglio, costrutto, evocazioni, promemoria spirituali) e `src/utils/sessionMinionsRead.ts` (`slice(0, MAX_PUBLISHED_MINIONS)`).
- **Scenario:** un PG con compagno, famiglio e 6 evocazioni attive accende il Guardiano Spirituale. Il Guardiano è la 9ª voce: non viene pubblicato, e il GM non vede né la riga né i PF. Oggi è un caso teorico, perché nessun PG normale ha più di 3 o 4 tirapiedi.
- **Fix consigliato:** mettere le righe spirituali prima delle evocazioni, oppure pubblicare un conto delle voci tagliate e mostrare «+N» sotto la riga.

### C1 (cosmetica): spazio tolto in una riga che la PR non riguarda

- `effects.note.restfulBanner1` ha perso lo spazio dopo i due punti, sia in `it.ts` sia in `en.ts` (`'effects.note.restfulBanner1':"…"`).
- È rumore nel diff. Va rimesso lo spazio.

### C2 (cosmetica): accordo di «sostenuto»

- La riga dice «2 azioni · sostenuto» (`gm.minion.sustained`).
- La carta dell'evocazione nella scheda usa il femminile («Sostenuta», «Non sostenuta», `summon.status.*`), e il glossario (riga 59) indica «Sostenuta» per la durata nell'interfaccia.
- «Evocato · sostenuto» è grammaticalmente coerente, quindi non è un errore. Per uniformità con la carta si potrebbe usare «sostenuta» e «da sostenere».

## Punti controllati senza rilievi

### Sincronizzazione e `firestore.rules`

- Regole non toccate.
- `minions` va solo sul documento del membro (`members/{uid}`). Le regole `create` e `update` dei membri (`firestore.rules:52-64`) non hanno `keys().hasOnly`: controllano solo `uid`, `updatedAt` e i campi facoltativi elencati. Un campo `minions` (lista) è quindi ammesso, sia nelle sessioni con GM sia in quelle senza GM.
- La regola del documento della sessione (riga 44, `hasOnly([...])`) non è coinvolta: nessuna scrittura nuova su `gmSessions/{code}`.
- Nessun `undefined` scritto. `getSessionMinions` passa da `readSessionMinions`, che copia solo i campi definiti (`hp`/`maxHp` solo in coppia, `tempHp` solo se maggiore di 0, `sustained` solo se booleano). Il payload ha sempre `minions: stats.minions ?? []`.
- Dimensione limitata: al massimo 8 voci, stringhe di 80 caratteri.
- Lettura difensiva: un membro scritto da un client vecchio (senza `minions`), o con valori sporchi, produce `[]` o voci ripulite.

### Righe figlie fuori da turni e ordine

- `initiativeOrder` (`gmSessionLogic.ts:73`) non cambia: costruisce le voci dei PG dai membri (`id: m.uid`) e non legge `minions`.
- Di conseguenza «Turno successivo», l'ordine a mano (`applyManualOrder`), le frecce e il numero dei combattenti non vedono le righe figlie.
- Le righe vengono disegnate solo da `InitiativeMinions`, dentro la riga del PG, nei punti dove `!e.isMonster`: `SessionPanel` (GM e tabella senza GM), `SheetInitiativePanel`, `MobileInitiativePanel`.
- Non hanno tasti, frecce né numero d'iniziativa.
- «Svuota iniziativa» non scrive nulla sui membri. Le righe delle evocazioni e dei compagni restano finché esistono sulla scheda, e questo è corretto: non sono combattenti.
- Le carte spirituali si chiudono con lo scontro tramite il meccanismo già esistente `endsWithEncounter` (`compositionDuration.ts`): la durata «1 minutes» rientra in `UP_TO_A_MINUTE` e la carta è stata vista in un turno (`seenTurn`). Il riposo lungo le toglie tramite `endsWithRest` (`def.sustained`).
- Chiavi React `kind-id`. I compagni vengono dalle stesse fonti della stampa (`getPrintCompanions`: `classCompanionPets` + `getVisiblePets`), quindi non c'è un rischio nuovo di doppioni.

### Durate e regole

- **Tirapiedi** (Player Core p. 301): «2 azioni», nessuna reazione, nel turno del padrone. Il tooltip lo dice. «Da sostenere» compare solo nel turno del padrone, e solo per le evocazioni con `requiresSustain`. Le carte spirituali e le creature a 0 PF non mostrano «2 azioni».
- **Armamento Spirituale** (rango 2, Player Core): il JSON conferma «Each time you Sustain the spell, you can repeat the attack» e «uses and contributes to your multiple attack penalty». La nota è corretta. Carta senza PF e senza grado: giusto, perché nessuna regola dipende dal grado.
- **Guardiano Spirituale** (rango 5): 50 PF che non recupera, persi solo proteggendo; i primi 10 danni; gli alleati fiancheggiano. Con l'intensificazione +2, +1d8 e +20 PF.
  - `spiritHitPoints`: `50 + 20 × floor((grado − 5)/2)`. Fa 50 al 5° e 6°, 70 al 7°, 110 al 10°: corretto.
  - `setSpiritHp` tiene il valore tra 0 e il massimo. «+1» è disabilitato al massimo ed è dichiarato come correzione: va bene, perché l'incantesimo non recupera PF.
- **Arma Spirituale** (versione non Remaster, rango 2 nei dati Foundry): il JSON dice «doesn't take up space, grant flanking, or have any other attributes a creature would». «Niente fiancheggiamento» è corretto.
- **Nessun buff ai tre spirituali.** Le carte non hanno `rules`, e `getSpiritRows` produce solo righe promemoria.
- La parte c) non è fatta ed è dichiarata.

### Testi IT/EN e glossario

- Le 11 chiavi `gm.minion.*` e le 6 chiavi `effects.*` ci sono in entrambe le lingue.
- I nomi dei tre incantesimi in `effectNamesIt.ts` coincidono con `spells.it.json:1461-1468`: «Armamento Spirituale», «Guardiano Spirituale», «Arma Spirituale».
- «Evocato» è il tratto summoned del glossario (riga 156). «servitore» non compare (glossario: minion = Tirapiedi, servant = servitore).
- «Sostenere» è maiuscolo come azione nelle note («lo Sostieni»).

### Layout a 375 (solo dal codice)

- `.initiative-minions` ha `width: 100%` e va a capo:
  - in `.gm-combatant-row` grazie a `flex-wrap: wrap` (`gm-session.css:55`); nel tracker mobile del GM la riga è già a colonna (riga 583);
  - sul telefono grazie alla regola nuova `.mobile-initiative-row:has(.initiative-minions) { flex-wrap: wrap }`, con il nome a `flex: 1 1 0`, perché `.mobile-initiative-name` ha già `flex: 1 1 auto`.
- `.initiative-minions .initiative-minion` (specificità 0,2,0) batte `.sheet-initiative li` (0,1,1), quindi bordo e padding del combattente non passano alle righe figlie. Il grassetto e l'oro della riga corrente, e la classe `.me` sul telefono, sono annullati da `font-weight: normal` e dal colore sull'elenco.
- I tasti PF del Guardiano sono 32×32 su desktop e 44×44 sotto i 768 px (`desktop.css`). Sono solo un'etichetta (i numeri), non elementi interattivi della riga figlia.
- Non misurato nel browser.

## Non verificato

- Niente nel browser e nessun emulatore Firestore: le regole sono lette, non provate.
- Non ho controllato che `publishSessionCharacter` venga chiamato a ogni cambio dei PF di un compagno o di un'evocazione. Il report del delegato lo afferma, e il QA con login (righe 5-7 del report) lo copre.
- Suite, tsc, lint e build non lanciati (sono compito della CI).
