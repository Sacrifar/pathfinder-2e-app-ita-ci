# Ricontrollo PR #769: punta 74f6da319 (diff contro c0889bce0, senza la parte della #767)

## Esito

**0 alte, 0 medie, 0 basse, 2 cosmetiche.** La M1 di `revisione-769-b.md` è chiusa: il primo dato vecchio della cache non chiude più l'avviso, perché il confronto si fa col turno di invio e non col primo dato. La competenza di Ombre segue la regola: di bonus di competenza ne vale uno solo, e la spunta porta solo la parte in più. Il nuovo `STACKING_TYPES: 'proficiency'` non toglie due volte quella parte: le competenze già sulla scheda sono buff di tipo diverso. Improvvisazione da Non Addestrato è `'penalty'` (recalcModifiers.ts:242), gli effetti di competenza sono senza tipo (`BONUS_TYPES` di recalcEffects.ts non ha `proficiency`). Ne segue che `'proficiency'` mette in gara solo le spunte fra loro (Ombre da due Comandanti).

## Cosmetiche

- **C1: avviso arrivato tardi.** `isSignalTurnOver` chiude se il turno di invio è stato visto e poi lasciato, oppure se il round è successivo. Se l'avviso arriva quando la sessione è già passata a un altro turno **dello stesso round**, il primo dato è diverso da `sent` ma non è mai stato `sent`. Lo stesso accade quando il primo dato viene dalla cache e il dato del server è un turno successivo dello stesso round. In questi casi l'avviso resta fino al round dopo o alla chiusura a mano. È il prezzo della correzione di M1: i dati della cache non si distinguono da quelli del server. Succede solo con un ritardo di rete o una scheda in background; nessun danno, l'avviso dice comunque chi l'ha mandato.
- **C2: turno di invio sbagliato dopo un errore di ascolto.** Se l'ascolto della sessione di chi invia va in errore, `useTurnEffects` pubblica `round 1, currentTurn ''`. Il segnale parte allora con `turn: '1|'`, e chi riceve a un round ≥ 2 lo chiude al primo dato (`parseInt(current) > 1`). Caso raro: senza ascolto la scheda di chi invia non segue nemmeno i turni. Con `running: false` si potrebbe omettere `turn`.

## Schede provate sul codice

### `fitProficiencyTicks` / `sheetProficiencyBonus` (Ombre al Chiaro di Luna, alleato di 5°)
- **Non addestrato in Furtività, nient'altro:** competenza della scheda 0, la spunta dà +5 (il livello). **Regge.**
- **Addestrato:** scheda 5+2 = 7 > 5, la spunta sparisce e resta il +2/+3/+4 di circostanza. **Regge.**
- **Improvvisazione da Non Addestrato:** al 3° dà 1, spunta +2; al 4° dà 2, +2; al 5° dà 4, +1 (test); al 6° dà 5, +1; dal 7° dà il livello, spunta sparita (test). Al tiro il buff di Improvvisazione è `'penalty'` e `stackOptionalBonus` non lo toglie una seconda volta. **Regge.**
- **Seguire l'Esperto di libreria sulla Furtività:** il +5 di competenza sta nei buff sempre attivi (`isEffectProficiencyBuff`), la spunta di competenza sparisce, la circostanza aggiunge solo +1 sopra il +2 (test). Seguire l'Esperto su Atletica non tocca la Furtività. **Regge.**
- **Competenza senza livello:** nessuna spunta di competenza, resta la circostanza. Il livello come competenza non esiste in quella variante, quindi è coerente. Il testo della variante (GM Core) non l'ho trovato nei .txt.
- **Keen Follower:** cambia solo la circostanza (+3/+4 a esperto/maestro). La competenza non cambia. **Regge** (test).
- **Abilità Eclettica, Furtività non addestrata:** scheda = livello, spunta sparita. **Regge.**
- **Due Comandanti con Ombre:** due spunte di competenza +5, al tiro vale la più alta (`STACKING_TYPES`). **Regge** (test).
- **Altre spunte di competenza nei dati** (sono tutte le `FlatModifier` di tipo proficiency con predicato): Keen Recollection (`skill-check`), Honeyed Words, Bloc Tactics, Mimic Undead, Summoner's Visage (Inganno). Su Inganno il calcolo usa l'abilità giusta. Su `skill-check` la scheda conta il grado «non addestrato», cioè il caso del predicato di Keen Recollection. Prima la spunta si sommava a Improvvisazione o Eclettica, ora porta solo la differenza: è un miglioramento. Le spunte non di abilità (Martial Experience, Warrior's Training Ring: `strike-attack-roll`) non sono toccate. **Regge.**
- **Nomi:** «Shadows in the Moonlight (proficiency)» / «Ombre al Chiaro di Luna (competenza)» solo quando c'è accanto la spunta di circostanza della stessa fonte. **Regge.**

### `sendTacticSignal` (turno di invio)
- **Giocatore in iniziativa, stessa sessione:** `turn: '3|com'` (test). **Regge.**
- **Turno di un'altra sessione nell'archivio** (cambio di sessione): niente `turn` (test). **Regge.**
- **Fuori iniziativa:** `'1|'`. Alla partenza dell'iniziativa `previous === sent`, quindi l'avviso si chiude. Ragionevole.
- **Regole Firestore:** `members` non ha `hasOnly`, quindi il campo nuovo dentro `tacticSignal` è ammesso. **Regge.**

### `readTacticSignal` / `collectTacticSignals`
- `turn` assente, numerico, vuoto, senza `|` o troppo lungo: si scarta il turno, non il segnale (test). **Regge.**
- `currentTurn` con un `|` dentro: la regex accetta e `parseInt` legge solo il round. **Regge.**

### `isSignalTurnOver` + `TacticSignalNotices` (iniziativa)
- **Primo dato dalla cache di un turno precedente** (2|goblin), poi 3|com = sent, poi 3|goblin: si chiude solo all'ultimo (test). **Regge**, chiude M1.
- **Iniziativa che salta un turno** (3|com → 3|orco, il goblin è saltato): `previous === sent`, si chiude. **Regge.**
- **Primo dato già al round dopo:** si chiude (test). **Regge.**
- **Senza turno di invio:** resta fino a «Ho capito» (test). **Regge.**
- **Combattimento chiuso a metà** (3|com → 1|): `previous === sent`, si chiude. Se era chiuso prima del primo dato, resta: vedi C1.
- **Pagine senza un altro ascolto della sessione** (/characters, /builder): stesso percorso, il primo dato vecchio non chiude più. **Regge.**

### Testi
- «stai Seguendo l'Esperto» e «tratto Rumorosa dell'armatura» (`noisy: 'Rumorosa'` in traitLabel.ts:95): chiude le cosmetiche della revisione b. **Regge.**
- «è il bersaglio di Cercare e Distruggere» (translations.ts:3282) / «it is the Seek and Destroy target». **Regge.**

### Guardia sulle tattiche nuove
- La regex `reaction|free action|swap` sulle descrizioni, con Wait For It escluso e motivato: una tattica nuova che dà una reazione la fa diventare rossa. Una tattica che concede un'azione senza quelle parole le sfugge. Va bene come rete. **Regge.**

### Audit dei testi
- `TacticSignalNotices` montato con `_showTacticSignalForTests` dopo il montaggio, e la parte al tavolo di Insta-Ballista e Cry Havoc!. La funzione esportata è solo per i test, sullo stesso modello di `resetAllyOffersStore`. **Regge.**

## Regole

- Seguire l'Esperto (Player Core): «add your level as a proficiency bonus … even if you're untrained», più la circostanza +2/+3/+4. La competenza è un bonus come gli altri: ne vale uno, il più alto. La correzione segue questa regola.
- Improvvisazione da Non Addestrato: `@actor.level + clamp(-2, floor((level-7)/2), 0)`, cioè livello −2 al 3°-4°, −1 al 5°-6°, il livello dal 7°. I numeri del test sono coerenti.

## Confronto con il report del delegato

- Le correzioni dichiarate (competenza, nomi, «Rumorosa», guardia, turno di invio, audit) coincidono col codice.
- «Ritirata: Seguire l'Esperto di libreria non aggiunge il livello agli addestrati»: confermato da `calculateSkills` (`effectWins` prende il più alto).
- La riga del browser su Ombre: va aggiunto il caso «non addestrato con Improvvisazione al 5°», con la spunta «(competenza)» a +1.

## Non verificato

- Nessun test eseguito (ramo non in questo worktree), niente browser, niente Firestore vero.
- Il testo della variante «competenza senza livello» per i bonus «aggiungi il livello» non l'ho trovato nei .txt.
