# Revisione #726: seguiti di contatori e durate (claude/fix-durate-2, punta a600c3405)

## Ricontrollo del commit 5e60f0ebc (Chatterer of Follies)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

- **Testo dell'oggetto:** «Confounding Chatter … Choose an adjacent creature. **Until the end of your turn**, that creature takes a –1 status penalty to Will saves against…». Il turno che conta è quello di **chi impugna** (*your*), non quello del bersaglio.
- **Come si usa:** è un'attivazione a azione gratuita, con il requisito «Your last action was a move action». Si usa quindi durante il turno di chi impugna. La carta dell'effetto (`effect-chatterer-of-follies`: -1 di stato alla Volontà contro incantamento e illusione) sta sulla scheda del bersaglio.
- **In sessione:** la carta cade al primo passaggio di turno (`hasTurnPassed`, poi `endPassingTurnEffects`). Il primo passaggio dopo che la carta è stata accesa è la fine del turno di chi impugna, quindi è il momento giusto. Il codice gestisce bene i casi limite:
  - la stessa istantanea ricevuta due volte non conta come passaggio;
  - tornare a un round precedente non conta;
  - con un solo partecipante conta il passaggio al round dopo;
  - all'inizio dello scontro (senza turno precedente) non succede nulla.
- **Altri effetti:** la caduta tocca solo le carte elencate in `ENDS_WITH_THE_PASSING_TURN`, cioè solo Chatterer. Gli altri effetti a fine turno, come la Bomba di Zolfo, restano col loro conteggio (test «gli altri effetti a turno restano»). La caduta avviene prima del conteggio del turno di chi ha la carta, nello stesso aggiornamento.
- **Fuori sessione:** la scheda non vede i turni degli altri, quindi resta la fine del turno di chi ha la carta (`expiry: 'turn-end'`), oppure la si toglie a mano. È il ripiego giusto.
- **Test:** `useTurnEffects.sourceTurn.dom.test.tsx` copre i quattro casi (passaggio a un terzo, passaggio al bersaglio, partecipante unico, istantanea ripetuta).

**Nota, non un rilievo:** se il bersaglio accende la carta in ritardo, dopo che il turno di chi impugna è già passato, la carta dura fino al passaggio seguente. È un uso fuori dal testo, e il giocatore la toglie a mano.

Non ho lanciato test.

---

## Prima revisione (punta a600c3405)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Revisione in sola lettura:
- diff del codice rispetto alla base 7db2d1f15;
- description JSON delle voci toccate (lette con uno script);
- Player Core (Composition, Focus Spells) e la class feature Revitalizing Rage;
- grep dei lettori delle funzioni tolte.

Non ho lanciato test né `tsc -b`.

**Unione:** `git merge-tree --write-tree origin/lavoro/migliorie-6 a600c3405` è pulito.

## Punti 1 e 2: codice tolto senza lettori
- **`applyMutagen` e `exploitVulnerability`:** sulla base 7db2d1f15 compaiono **solo** nella loro definizione. Non hanno chiamanti in `src`, test compresi. Dopo il commit non resta nessun riferimento.
- **`getMutagenDuration`:** ha un solo lettore (`alchemistMutagens.ts:456`, la riga della linguetta Mutageni). Ora restituisce «By mutagen», tradotto con la chiave nuova `alchemist.durationByMutagen` nella mappa delle durate di `AlchemistModal`. È giusto: i mutageni durano 1 minuto, 10 minuti o 1 ora secondo il grado, e «1 ora» fisso era falso. Con Mutageno Persistente resta «fino alle prossime preparazioni».

## Punto 4: Furia Rivitalizzante
- **Testo** (class feature, Player Core 2): «Instead of needing to wait 1 minute… you need only to spend at least one full turn not in a Rage».
- **Codice:** l'attesa vale 2 alla fine della Furia. All'inizio di un turno scende a 1, e la fine di quel turno la chiude (`tickRageWaitAtTurnStart` e `tickRageFullTurnLock`). I casi:
  - **Furia finita durante il tuo turno:** la fine di quel turno non la chiude (vale ancora 2), quindi serve tutto il turno dopo. È giusto: quel turno non era intero fuori dalla Furia.
  - **Furia finita fuori dal tuo turno:** basta il turno successivo intero. È la correzione chiesta, ed è giusta.
  - **Furia scaduta all'inizio del turno** (i 10 round, in `tickRage`): l'attesa parte già a 1, perché quel turno è tutto fuori dalla Furia. È giusto.
  - **17° livello preso durante l'attesa di 1 minuto:** al primo inizio di turno l'attesa scende a 1, quindi basta un turno. È giusto.

## Punto 6: rango iniziale degli incantesimi di focalizzazione
- **Regola:** Player Core, «Focus spells are automatically heightened to half your level», come i trucchetti.
- **Codice:** `comesFromSelfHeighteningSpell` aggiunge il tratto `focus` a `cantrip`. Il selettore parte da `getAutoHeightenRank(livello)`, mai sotto il minimo dell'effetto, solo se il personaggio ha la fonte. Nel modulo delle offerte parte dal rango più alto offerto.
- **Cosa resta uguale:** il rango si sceglie ancora; cambia solo quello di partenza. È giusto.

## Punto 7: una sola composizione per volta
- **Regola** (Player Core, Composition): «If you cast a new composition spell, any ongoing effects from your previous composition end immediately».
- **Codice** (`compositionLimit.ts`):
  - «Composizione» vuol dire un incantesimo col tratto `composition`.
  - Accenderne o offrirne una che il personaggio conosce chiude l'offerta e la carta propria della precedente.
  - Le carte ricevute da un altro bardo restano, così come quelle di composizioni che il personaggio non conosce, che vengono da un altro bardo. È giusto.
  - Inspire Heroics e l'inno che potenzia contano come un solo lancio (`isOtherComposition`). È giusto.
- **Armonizzare** («a harmonized composition doesn't end if you cast another composition») e **Sinfonia della Musa** («all previous compositions' effects continue»): con uno dei due la scheda non chiude nulla e il modulo non dice «Sostituisce».
  - Per la Sinfonia è esatto.
  - Per Armonizzare è la scelta prudente, perché la scheda non sa quale composizione è armonizzata. Il giocatore toglie a mano quella che finisce.
- **Talenti e livello:** si leggono con `getEffectiveFeats` (slug o `_id` via `getFeatById`), quindi si rispetta il livello.

## Il cricchetto featLevelReaders
Nella PR non c'è nessuna voce nuova, ed è giusto. Al primo giro `compositionLimit.ts` leggeva i talenti con `getActiveFeats` e la guardia `featLevelReaders.audit.test.ts` è diventata rossa. W l'ha corretto alla radice, con `getEffectiveFeats` (commit a600c3405), invece di registrare la chiamata. Il file della guardia è invariato.

## Punto 9: durate rilette
Ho controllato sulle description le dieci voci cambiate:

| voce | testo | ora | giudizio |
|---|---|---|---|
| Chatterer of Follies | «Until the end of your turn, that creature takes a –1 status penalty» | 0 round, fine turno | giusto (vedi nota sotto) |
| Prayer-Touched Weapon | «Until the end of your turn, the weapon deals an extra 1d6» | 0, fine turno | giusto |
| High-Speed Regeneration (Velocità) | «+10-foot status bonus to your Speed until the end of your turn» | 0, fine turno | giusto |
| Guiding Words | «the first time the targeted ally makes an attack roll before the end of their next turn» | 1, fine turno | giusto |
| Hand Chords (Bellows Pipes) | «+1 status bonus to the next … you attempt before the end of your next turn» | 1, fine turno | giusto |
| Sulfur Bomb | «–1 status penalty … until the end of its next turn» | 1, fine turno | giusto |
| Entreat Spirit | Duration «1 minute» | 10 round | giusto |
| Body of Air | «lasts until the end of your next turn, but you can Sustain the form up to 5 minutes» | senza contatore | giusto: dipende da Sostenere |
| Eye of the Arclords | 1 minuto, 2 da maestro, 5 da leggendario in Arcano | senza contatore | giusto: dipende dal grado |
| Wand of Fey Flames | la durata la decide il tiro salvezza di Revealing Light | senza contatore | giusto |

Gli altri contatori nuovi (punto 8):
- **Ascesa Ciclonica:** «for 10 minutes», quindi 100 round. Giusto.
- **Sintonia del terreno:** 1 round, come la voce di libreria.
- **Doni del GM:** prendono il contatore dalla durata della voce. Un dono uguale rimandato rinnova i round solo se ne restano di meno, ed è giusto.

## Punto 5 e punto 3
- **Punto 5, carte di chi offre:** `includesSelf` è giusto dove il testo comprende chi lancia.
  - Bless e Benediction: «You and your allies».
  - Blessing of Defiance, solo nella versione a 3 azioni («you and all willing allies»): l'offerta fissa quella scelta, e un lancio diverso non è quell'offerta.
  - Ectoplasmic Aura: «you and all allies».
  - Cavalier's Banner.

  Le aure e le posture del Cineticista restano fuori, ed è giusto.
- **Punto 3, riposo lungo:** 8 ore superano ogni forma a tempo. `endTimedFormsOnRest` chiude solo la forma di battaglia con round e la Forma Selvatica con durata; le forme senza scadenza restano.

## Note, non rilievi
- **Chatterer of Follies:** la penalità finisce alla fine del turno di chi impugna, ma la carta sta sul bersaglio e cade alla fine del turno del bersaglio. W lo segnala, e non è modellabile senza il turno altrui.
- **Codice senza scrittori:** la catena dei mutageni (`activeMutagen`, `decreaseMutagenDuration`) e `activeCompositions.ts` non hanno più chi li scrive. W li elenca come visti di passaggio; possono essere tolti in un lotto di pulizia.

## Non verificato
- **Controlli:** test, `tsc -b`, lint e guardie non li ho lanciati io (W li dichiara non lanciati).
- **Browser:** le ricette 1-9 restano al QA.
