# Revisione #709: contatori e durate (claude/fix-contatori-durate)

## Ricontrollo del delta f50e3dbf0 → 6e23fc131

**Esito: 0 alte, 0 medie, 1 bassa (B2, una guardia che prova la funzione sbagliata).** B1 è chiuso. La fusione dei contatori non cambia il comportamento arrivato dalla base.

Revisione in sola lettura: il commit proprio 6493c33fd e `git show --remerge-diff` sulle due unioni (88ce8f189, 6e23fc131). Non ho lanciato test né `tsc -b`.

**Unione:** `git merge-tree --write-tree origin/lavoro/migliorie-6 6e23fc131` è pulito con la base di adesso (17b867e14). Nell'albero unito `turnEffects.ts`, `compositionDuration.ts` e `RestModal.tsx` restano identici a quelli del ramo, quindi le unioni arrivate dopo (#716, #719, #720) non toccano la fusione.

### B1: chiuso
- **Correzione** (6493c33fd): `restUnleashPsyche` riporta la Psiche Scatenata a riposo (`isActive: false`, `roundsRemaining: 0`, `roundsUntilRecover: 0`) all'azzeramento dell'iniziativa, qualunque sia il conteggio. Il vecchio caso «1 round» è tolto da `endOneRoundTimers`.
- **Test:** copre i tre stati (2 round, 1 round, recupero di 2) e controlla che una psiche già a riposo restituisca lo stesso oggetto.

### Fusione dei contatori (unione 6e23fc131): il comportamento della base non cambia
Ho confrontato, voce per voce, la `activateLibraryEffect` della base (9a39c240d) con quella fusa.

- **Round delle voci `countdown`.** La base usava `durationRounds(def.duration)`, la fusione usa `libraryEffectCounter(def)`. Le due funzioni differiscono in tre casi: oltre 10 minuti, effetti sostenuti, fine a fine turno. Nessuna delle cinque voci `countdown` ci ricade:

  | Voce | Durata nei dati | Base | Fusione |
  |---|---|---|---|
  | Enter Spirit Trance | 1 minuto, non sostenuto | 10 | 10 |
  | One with the Spirits | 1 minuto | 10 | 10 |
  | Trance of Celerity | 1 minuto | 10 | 10 |
  | Expel Maelstrom (Success) | 1 minuto | 10 | 10 |
  | Expel Maelstrom (Failure) | 10 minuti | 100 | 100 (il tetto è 10 minuti compresi) |

- **Voci `partOf`** (le tre Invocazioni): prendono i round rimasti alla trance, e senza trance accesa non hanno contatore, come nella base.
- **Riaccensione:** `countdown` e `partOf` rinnovano la carta invece di aggiungerne una, e una trance rinnovata fa finire le sue Invocazioni (`dropOrphanedParts`), come nella base. La ricerca dell'offerta agli alleati ora vale solo per le composizioni, quindi non tocca le trance.
- **Conteggio a inizio turno:** la condizione `counts` per gli effetti accesi a mano è la stessa della base (`fromAlly` o `ownTurnEnded`). La fusione aggiunge solo il caso di fine turno (`expiry`), che le trance non hanno.
- **Fine delle Invocazioni con la trance:** `dropOrphanedParts` è chiamato in tutti i punti in cui un effetto può sparire: inizio turno, fine turno, iniziativa azzerata, riposo (`endTimedEffectsOnRest`) e spegnimento a mano (`deactivateEffect`). I primi tre c'erano già nella base; fine turno e riposo sono in più e servono.
- **Riposo** (unione 88ce8f189): `endSoulSurgesOnRest(endTimedEffectsOnRest(updated))` tiene tutte e due le chiusure. L'anima consumata di Soul Vessel Mount e Rubare la Morte (#719) non passano da `turnEffects.ts`: si chiudono a mano o col riposo, e la fusione non le tocca.
- **Test della base:** l'unione non li ha modificati, tranne i conteggi di `effectSuggestions.test.ts`, sommati correttamente (173 incantesimi, 170 oggetti, 113 talenti).

### B2 (bassa): la guardia sulle voci `countdown` prova una funzione che il codice non usa più
- **Dove:** `maelstromRivethunEffects.test.ts:121`, «ogni voce con `countdown` ha una durata che si conta in round».
- **Il problema:** la guardia usa `durationRounds`, che dopo la fusione non ha più lettori nel codice (resta in `compositionDuration.ts` solo per questo test). Il contatore vero è `libraryEffectCounter`. Una voce `countdown` futura da 20 minuti, o sostenuta, passerebbe la guardia e resterebbe senza contatore.
- **Correzione proposta:** la guardia chiama `libraryEffectCounter(d)` e `durationRounds` si toglie.

### Non verificato
- **Controlli:** test, `tsc -b`, lint e guardie non li ho lanciati io. W dichiara 196 file di test e i quattro audit verdi dopo la terza unione.
- **Browser:** le ricette restano al QA.

---

## Revisione della punta f50e3dbf0

- **Base:** `lavoro/migliorie-6` cd7aa28f4, già contenuta nel ramo.
- **Come:** revisione in sola lettura (diff, description JSON, Player Core, confronto delle durate di W). Nessun test lanciato.

## Esito: 0 alte, 0 medie, 1 bassa. Da correggere prima del merge.

### B1. Psiche Scatenata a fine combattimento: l'attesa resta bloccata fino al combattimento dopo
- **Dove:** `endOneRoundTimers` in `turnEffects.ts`, chiamata da `applyCombatResetEffects`.
- **Cosa fa:** una Psiche Scatenata con 1 round rimasto viene fatta finire con `decrementUnleashPsyche`, che la mette in recupero con `roundsUntilRecover: 2`. Quel recupero cala solo all'inizio di un turno, cioè nel combattimento successivo.
- **Cosa succede al tavolo:** nel combattimento dopo, `canUnleashPsyche` rifiuta il recupero. Psiche Scatenata richiede di aver lanciato un incantesimo nel turno precedente, quindi il primo turno utile è il 2, ma resta bloccata fino al turno 3.
- **Altri due casi:**
  - una psiche con 2 round rimasti resta attiva fuori dal combattimento;
  - un recupero di 2 round non si azzera.
- **Le regole:** Psiche Scatenata richiede «You're in an encounter». A combattimento chiuso i 2 round della psiche e i 2 del recupero sono passati comunque.
- **Correzione proposta:** all'azzeramento la psiche torna a riposo (`isActive: false`, `roundsUntilRecover: 0`) qualunque sia il conteggio, con un test in `turnEffects.test.ts`.
- **Perché lo conto in questa PR:** prima la psiche restava attiva con 1 round, quindi era già sbagliato. Ma il caso nuovo di `endOneRoundTimers` è di questa PR, e la regola giusta è a portata di mano.

## Punto 1: tabella del censimento, verificata
**La regola.** Le durate in round calano all'inizio del tuo turno; ciò che dura «fino alla fine del (prossimo) turno» finisce alla fine del turno (Player Core, «Durations»). Il codice è coerente con questa regola.

**Riga per riga:**
- **Furia:** 10 round. Accesa nel turno N, finisce all'inizio del turno N+10, cioè un minuto esatto.
  - Attesa di 1 minuto dei PF temporanei (`RAGE_TEMP_HP_LOCK_ROUNDS` = 10): conta all'inizio del turno. `tickRageMinuteLock` gira prima di `tickRage`, quindi l'attesa che parte ora non cala nello stesso istante.
  - Furia Rivitalizzante: con la Furia finita all'inizio del turno l'attesa vale 1 e si chiude a fine turno, cioè dopo il turno intero passato senza Furia. Con la Furia fermata a mano l'attesa vale 2: si chiude alla fine del turno dopo, che è il turno intero. È giusto.
  - Furia Putrescente: il danno resta a fine turno.
- **Forme, Forma Selvaggia, mutageni:** durate in minuti, all'inizio del turno. È giusto.
- **Psiche Scatenata** (description: «remains Unleashed for 2 rounds … can't use Unleash Psyche again for 2 rounds»):
  - si attiva all'inizio del turno N, dopo il conteggio di quel turno;
  - si chiude all'inizio del turno N+2;
  - torna usabile al turno N+4;
  - è giusto, salvo l'azzeramento (B1).
- **Sfruttare Vulnerabilità:** «You gain the following effects until you Exploit Vulnerabilities again». Togliere il conteggio è giusto. `getActiveExploitations` filtra ancora su `exploitedRounds > 0`, ma nessuna schermata lo chiama, come scrive W.
- **Evocazioni:** i round della durata all'inizio del turno, il controllo di Sostenere a fine turno. Sono separati bene (`countSummonRound` e `tickSummonPet`).
- **Panache, oggetti accesi «fino a fine turno», spaventato:** restano a fine turno, che è giusto.

**«Fino alla fine del tuo prossimo turno»** (`expiry: 'turn-end'`):
- 1 round: all'inizio del turno dopo scende a 0 ma resta; `endActiveEffects` lo toglie alla fine di quel turno. È giusto.
- 0 round («fino alla fine di questo turno»): si toglie alla fine del turno.
- All'azzeramento dell'iniziativa questi effetti cadono (`endOneRoundActiveEffects`).

**Il confronto delle durate di W** (`W-confronto-durate.txt`, 404 righe): ho filtrato tutte le righe in cui il tipo di scadenza contraddice la frase del testo.
- Restano solo le tre correzioni di W, e le ho rilette sulle description:
  - Serrate: «until the start of your next turn»;
  - Flamboyant Cruelty: «until the end of your turn»;
  - Staggering Fire: «until the end of its turn».
- I casi apparenti sono a posto:
  - Bastone Sussurrante (alleato): «For the next minute», quindi 1 minuto è giusto;
  - Braccialetto di Seta: «for 1 round»;
  - Armatura Cromatica e Passi di Piombo: la frase sul turno riguarda un'altra creatura, o l'incantesimo è sostenuto.
- Le durate a 0 round «fine turno» con testi diversi (Discomfiting Whispers, Vision of Weakness, Inspired Stratagem) valgono per un tiro solo nel turno: è giusto.
- **Minuti:**
  - fino a 10 minuti → 10 round per minuto, senza scadenza a fine turno, anche se nei dati c'è `turn-end`. È giusto: un minuto non finisce «a fine turno»;
  - oltre 10 minuti nessun contatore;
  - sostenuti senza contatore, tranne gli effetti da un round per ogni Sostenere;
  - le durate che salgono col grado sono escluse. Sono scelte ragionevoli per la scheda da tavolo.

## Furia della #702 e scadenze della #703: non si rompono
- **Fine incontro:** `applyEncounterEndEffects` chiama ancora `stopRaging` e poi l'azzeramento.
  - `endOneRoundTimers` gira prima di `clearRageTempHpLock`, quindi l'attesa lasciata da una Furia chiusa lì cade subito.
- **#703:** composizioni (`ownTurnEnded`, `markActiveEffects` diventata `endActiveEffects`), voci preimpostate e scadenza `daily` sono invariate per gli effetti senza `expiry`.
- **Unione con la #707** (`claude/fix-oggetti-armi`), provata con `merge-tree`: niente conflitti in `turnEffects.ts`, `useTurnEffects.ts` e `turnEffects.test.ts`, e nel risultato non resta nessun riferimento a `isInitiativeResetTransition`, che la #707 toglie. I conflitti di quell'unione sono in altri file (MAPPA, InnateSpellsTab, i18n, …) e vanno risolti da chi unisce per secondo.

## Punti 2-7
2. **Inno di Raccolta, Canto della Forza, Tempo Triplo:** gli effetti Foundry sono già nei dati. Le regole corrispondono al testo:
   - CA e TS +1, resistenza fisica pari a metà del rango (a rango 3 fa 1);
   - Atletica +1 e CD contro le sue azioni;
   - +3 m a tutte le velocità.
   - Durata 1 round.
3. **Contatore agli altri effetti di libreria:** verificato sopra. `maxActiveEffectRounds` arriva alla durata intera.
4. **Offerta e carta propria:**
   - le chiavi delle composizioni hanno il prefisso `composition:`, quindi la sostituzione «una alla volta» funziona;
   - riaccendendo, `normalizeManualAllyOffer` rimette il rango della composizione al massimo, quindi non si perde il rango;
   - togliere la carta ritira anche l'offerta;
   - − e + muovono tutte e due.
5. **Bonus in pausa:** il riposo lungo li fa scadere con `expireTemporaryBuffs`; i turni non li toccano.
6. **Selettore:** il trucchetto del personaggio parte da metà livello per eccesso, tra il minimo e il massimo dell'effetto. Il caso di Scudo di prima resta coperto dalla regola generale.
7. **Stampa:** stesse righe e stessi segnaposto (`{type}`, `{value}`) del riquadro a schermo, con le stringhe già tradotte.

## Visto di passaggio (di W, preesistenti)
Sono d'accordo con l'elenco di W. In particolare: il riposo lungo non chiude le forme che non vengono dalla Furia, e i mutageni di `applyMutagen` hanno 600 round fissi.
