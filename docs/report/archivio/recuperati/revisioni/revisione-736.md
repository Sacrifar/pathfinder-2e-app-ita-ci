# Revisione #736: carte da 1 minuto e fine dello scontro (claude/fix-carte-minuto, punta 0091ef020)

## Ricontrollo di M1 (577217449)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.** M1 è chiusa. `merge-tree` è pulito (cf41742fd). Non ho lanciato test.

### Come funziona

- **Il segno.** `markSeenTurn` mette `seenTurn` su tutte le carte proprie (non su quelle `fromAlly`), sulle offerte e sulla quota dei PF temporanei. Lo fa sia all'inizio del tuo turno (prima dei tick) sia alla fine (`tickTurnEffects`). I turni degli altri (`endPassingTurnEffects`) non segnano niente.
- **Cosa chiude l'azzeramento.**
  - Ciò che dura 1 minuto o meno (carte, offerte, PF di Vampiric Spell e Harvest Blood), solo con il segno.
  - «encounter» e posizioni sempre.
  - Revitalizing Finisher (`until: 'encounter'` senza round) sempre. ✓
- **Salvataggio.** Il segno sopravvive (`migrateCharacter`, per carte e offerte). Una quota di PF rinnovata nasce senza segno, ed è giusto.
- **Test.** Coprono:
  - preparazione → resta (Zerk col suo +2 compreso);
  - dopo l'inizio o la fine del turno → chiusa;
  - accesa dopo il tuo ultimo turno → resta;
  - il segno dopo il ricarico;
  - le carte ricevute non vengono segnate;
  - stessa scheda quando non c'è nulla da segnare.

### I tre scostamenti: vanno bene tutti

1. **Le voci con 1 round rimasto cadono anche senza turno visto.** Va bene. È il comportamento di prima (`endOneRoundActiveEffects` e `endOneRoundAllyOffers`), e una carta da 1 round accesa per prepararsi non coprirebbe comunque lo scontro dopo: scadrebbe al tuo primo inizio turno. Nessuna preparazione utile si perde.
2. **Le offerte hanno un `seenTurn` proprio.** Va bene, anzi è più preciso. Offerta e carta di chi lancia vengono segnate nello stesso momento, e il ritiro dell'offerta (`removeManualAllyOffer`) toglie anche la carta, quindi non possono divergere.
3. **Resta una carta accesa nel tuo turno se si svuota prima che il turno finisca.** Va bene: è il caso «accesa dopo il tuo ultimo turno» che il consiglio lasciava già fuori di proposito.
   - **Quando capita:** lo scontro finisce durante il tuo turno, per esempio perché abbatti l'ultimo nemico.
   - **Perché non pesa:** la carta si vede, si toglie con la X, e nello scontro dopo scade comunque dopo 10 round.
   - **Perché non conviene chiuderla:** distinguerla da una preparazione non si può.

---

**Esito: 0 alte, 1 media, 0 basse. Da correggere (la decisione aperta).**

Ho rivisto in sola lettura il diff `fd9e3abe1..0091ef020` (2 commit). `merge-tree` con `origin/lavoro/migliorie-6` è pulito (4deb16951). Non ho lanciato test.

## 1. Le 4 eccezioni e i 5 test riscritti

**Eccezioni giuste.** Ho controllato le description:
- Dragon Wings: «Heightened (8th) The duration increases to 10 minutes»;
- Musical Accompaniment: «Heightened (2nd)… 10 minutes»;
- Eye of the Arclords: 2 o 5 minuti con Arcana da maestro o leggendario;
- Albatross Curse (Failure): «Critical Failure… 1 hour», con una carta sola per i due gradi.

Ho anche scandito tutte le carte di libreria scritte «1 minuto o meno», cercando nella propria description e in quella della fonte una durata più lunga. Le altre corrispondenze non sono eccezioni:
- Expel Maelstrom (Success): il successo dura 1 minuto, sono i 10 minuti del fallimento a non avere una carta;
- Valorous Coin: l'ora è la moneta, l'effetto dura 1 minuto;
- Adapt Self (Darkvision / Swim): i 10 minuti valgono solo per l'opzione caldo/freddo;
- Hyperfocus: al massimo 1 minuto;
- le immunità di 10 minuti (Shield, Glass Shield, Guiding Words, Ocean's Balm…) non sono la durata della carta.

**Angelic Wings** (3 round, 1 minuto dal 5°) finisce giustamente con lo scontro. Elenco completo. ✓

**I 5 test riscritti cambiano attesa per la ragione giusta**, cioè la regola nuova richiesta:
- `allyOffersManual`: l'offerta di Benedire ora cade; resta lo stendardo del Cavaliere, che non ha durata;
- `compositionDuration` (2 test): la composizione prolungata dura al massimo 4 round, cioè meno di 1 minuto, quindi cade con la sua offerta;
- `libraryEffectCounter`: Benedire cade, Eroismo (10 minuti) resta;
- `encounterEffects`: Benedire → Eroismo e `spell:protection` → `spell:resist-energy` come esempi di ciò che resta. Le voci sostituite sono ora da 1 minuto.

Nessun test è stato riscritto solo per tornare verde. ✓

**Il resto del codice.**
- Si decide sulla durata scritta, non sui round rimasti: una carta da 10 minuti con 8 round resta.
- Le offerte senza durata scritta usano i round del catalogo (Benedizione).
- Le carte ricevute seguono l'alleato.
- Il test sull'intera libreria tiene ferme le 4 eccezioni. ✓

## 2. M1 (media): «Svuota iniziativa» prima di uno scontro nuovo spegne le preparazioni

- **Perché capita spesso.** «Svuota iniziativa» (`clearInitiativeFields`) toglie anche i mostri e azzera il turno. Per preparare uno scontro nuovo il GM di solito lo preme prima di inserire i mostri nuovi, a volte molto dopo la fine reale dello scontro precedente.
- **Cosa si perde.** Se in mezzo il giocatore ha acceso una carta da 1 minuto in vista dello scontro, questa sparisce senza avviso. Esempi:
  - Zerk stadio 1: il +2 all'iniziativa si perde proprio prima del tiro d'iniziativa;
  - Benedire lanciata davanti alla porta;
  - un mutageno.

  A schermo il numero è sbagliato e nessuno se ne accorge. È peggio del caso che la PR corregge: una carta rimasta in più si vede e si toglie con la X.
- **L'alternativa a orari non si fa coi dati di oggi.** Non c'è un orario di accensione sulle carte (`ActiveEffect` non ha `startedAt`), né un orario d'avvio dell'iniziativa nella sessione: c'è solo `initiativeClearedAt`. E anche aggiungendoli resta il limite di fondo: l'app non sa quando uno scontro finisce finché il GM non svuota. Una carta accesa a scontro finito ma con l'iniziativa ancora piena sembrerebbe accesa in combattimento.
- **Si fa invece con un segno «ha visto un tuo turno» (opzione consigliata).** All'azzeramento chiudere una carta da 1 minuto o meno solo se ha già attraversato almeno un tuo turno in iniziativa. Le carte accese dopo il tuo ultimo turno restano, e le preparazioni sopravvivono. In gran parte i dati ci sono già:
  - per le carte senza `expiry`, `ownTurnEnded` viene messo alla fine del tuo turno (`endActiveEffects`);
  - per quelle con `expiry`, `roundsRemaining` scende all'inizio del turno;
  - serve un campo booleano unico (per esempio `seenTurn`), messo da `tickTurnEffects` e da `applyTurnStartEffects` su tutte le carte proprie, comprese le 21 senza contatore (sostenute);
  - le offerte agli alleati possono seguire la carta di chi lancia.
- **Perché è meglio al tavolo.**
  - Chiude comunque quasi tutto ciò che è stato acceso durante lo scontro: ogni carta accesa prima del tuo ultimo turno.
  - Non tocca le preparazioni, perché fuori iniziativa nessun turno scorre.
  - Il caso che lascia fuori (una carta accesa dopo il tuo ultimo turno di quello scontro) è raro, si vede, e scade comunque dopo 10 round nello scontro dopo. Quello che evita è un bonus all'iniziativa perso in silenzio.
- **Test da aggiungere:**
  - Benedire accesa, un tuo turno, poi svuota → sparita;
  - Zerk o Benedire accese a iniziativa vuota o senza turni, poi svuota → restano, e il +2 all'iniziativa c'è ancora;
  - la stessa cosa con una carta sostenuta senza contatore;
  - un'offerta da 1 minuto che ha visto un turno → ritirata con la carta.

## Non verificato

- **Controlli:** test, guardie e build non li ho lanciati.
- **Browser:** le ricette restano al QA, e per la ricetta 3 W segnala una fixture mancante.
- **Doni del GM:** che quelli da 1 minuto finiscano con lo scontro (non sono `fromAlly`) l'ho solo letto, come W.
