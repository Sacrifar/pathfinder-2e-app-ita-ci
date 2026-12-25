# Ricontrollo PR #768 — punta 8deb504f0 (diff contro ecef9ae03)

Correzione della C1 di `revisione-768-c.md` (Xun, secondo menu), allargata a ogni concessione con due scelte.

## Esito

**0 alte, 0 medie, 0 basse, 2 cosmetiche.** La causa è quella dichiarata e la correzione è giusta. `ctx.picks?.[slotIndex++]` è una catena opzionale: se `picks` è `undefined`, JavaScript salta tutta l'espressione, compreso `slotIndex++`. I due chiamanti che camminano senza scelte (`getCuratedGrantChoices` per i talenti, `featurePlanChoices` per l'eredità) davano quindi a ogni slot l'indice 0. La scheda passa sempre un array (`storedGrantPicks`, `heritageGrantPicks || …` lato piano), per cui nella scheda il contatore avanzava già. Le **posizioni** nel piano non cambiano: indice = scelte del talento + ordine dello slot, prima e dopo. Cambiano solo i nomi (`grantPick_1` invece di un secondo `grantPick_0`), e le schede salvate restano allineate.

## Cosmetiche

- **C1 — Spazio perso.** `featChoiceParsing.ts:174`: `if (repeated &&choiceIndex !== undefined …`. La riga è toccata dal diff solo per questo.
- **C2 — Da ricordare quando si corregge B771 (Dedizione dell'Evocatore).** `storedGrantPicks` legge le scelte dell'Evocatore per nome (`grantPick_(\d+)`), perché il talento ha una scelta nascosta (tradizione del drago). Le vecchie schede salvate con due `grantPick_0` hanno in mappa **solo l'ultima scelta fatta**: il vecchio `setFeatPlanChoice` cancellava gli alias `_grantPick_0_N` dell'altra posizione. La regex la mette poi nello slot 0. Il piano corretto leggerebbe invece le due posizioni (nuovo ripiego di `getFeatChoiceValue`): mostrerebbe A e B, mentre la scheda applicherebbe solo B, nello slot sbagliato. Oggi il caso non si raggiunge (B771: il piano non offre quei menu) e il delegato lo dichiara. Nel fix di B771 serve un ripiego per posizione in `storedGrantPicks` per gli slot assenti dalla mappa, oppure una migrazione.

## Schede provate sul codice

### `walkSkillGrant` / `takePick` (contatore fuori dall'accesso)
- **Old Soul (Dhampir, `count: 2`), piano senza scelte.** Prima: due menu `grantPick_0`. Scelta A nel primo, il secondo mostrava A (chiave generica `_grantPick_0_\d+`) e non lo escludeva: il filtro `others` di `featPlanChoices` confronta flag diversi, e qui i flag erano uguali. Ora `grantPick_0` / `grantPick_1`: il secondo è vuoto e senza A. **Regge** (test nuovo).
- **Xun 8° con una sola abilità elencata da salire.** Primo menu [Furtività], secondo con il ripiego, senza Furtività dopo la scelta. La scheda dà Furtività e Società esperte. **Regge** (test nuovo).
- **Scheda con le scelte (`storedGrantPicks`).** `picks` è sempre un array, quindi il contatore avanzava già: nessun cambiamento per la scheda. **Regge.**
- **Eredità nel piano** (`heritage-grant-N`, Vishkanya di Sangue Antico e simili). Prima ogni menu era `heritage-grant-0` e scriveva `next[0]`, quindi un secondo menu sovrascriveva il primo. Ora `next[slot.index]`. Le vecchie `heritageGrantPicks` con una sola posizione restano valide. **Regge.**
- **Lato scheda per l'eredità** (`run(heritageGrant, character.heritageGrantPicks)` con `undefined`, nessuna scelta salvata): prima e dopo `raw` è `undefined`; cambia solo l'indice degli slot, che la scheda non usa. **Regge.**

### `getFeatChoiceValue` (ripiego per posizione delle `grantPick_`)
- **Scheda salvata col nome doppio, seconda scelta fatta per ultima** (`choices: [A, B]`, mappa `{X_grantPick_0_1: B}`, caso del test). `grantPick_0` all'indice 0: la chiave esatta `_grantPick_0_0` manca, il ripiego dà `choices[0]` = A. Prima la chiave generica dava B nel primo menu. `grantPick_1` all'indice 1: `choices[1]` = B. Il piano coincide con la scheda, che legge per posizione. **Regge.**
- **Scheda salvata col nome doppio, prima scelta fatta per ultima** (mappa `{X_grantPick_0_0: A}`). La chiave esatta dà A, il ripiego dà B. **Regge.**
- **Solo la prima scelta salvata** (`choices: [A]`). Il secondo menu ha `choices[1]` assente; si passa alla chiave generica `_grantPick_0_\d+`, che però cerca `grantPick_1` e non trova nulla, quindi il menu resta vuoto. Prima mostrava A. **Regge** ed è la correzione.
- **Nuova scheda**: chiavi esatte `_grantPick_1_N`, ripiego mai usato. **Regge.**
- **Talento senza `choiceMap`**: si arriva a `choices[idx]` con `idx = choiceIndex`, lo stesso valore. **Regge.**
- **`featChoiceMigration`** chiama la funzione solo sulle scelte del talento (`parsed`), mai su `grantPick_`, e senza `choices`. Nessun effetto. **Regge.**
- **Slot che sparisce** (una base diversa toglie il primo «se già»): il secondo slot prende posizione e nome del primo e legge il suo valore. Succedeva già prima, ed è coerente con la scheda, che legge per posizione. Non è materia del diff.

### Livello abbassato
- La base del piano resta al livello dello slot (diff precedente). Il contatore non dipende dal livello, e un talento sopra il livello attuale resta salvato e non applicato. **Regge.**

## Regole

- Old Soul (`XXAqMjml33jnQiDO`, talento del Dhampir): due abilità a scelta addestrate, `count: 2` in `featSkillGrants.ts`. Le due scelte devono essere distinte, come ora.
- Xun: già verificato nelle revisioni precedenti, nessun cambiamento di regola.

## Confronto con il report del delegato

- Causa, perimetro (Old Soul, Xun, eredità) e lettura per posizione: coincidono col codice.
- «L'unico talento che la scheda legge per nome è la Dedizione dell'Evocatore … non corretto»: vero. Aggiungo il meccanismo (in mappa resta solo l'ultima scelta, finita nello slot 0) e il collegamento col fix di B771 (C2).
- B770 «la scheda ne applica una sola»: vale se si lascia il secondo menu col valore riproposto. Se lo si cambia, la scheda le applicava tutte e due. Formulazione accettabile.
- Riga 12 del browser (Guerriero con eredità Dhampir e Old Soul): coerente con il dato, Old Soul è un talento del Dhampir.

## Non verificato

- Nessun test eseguito (ramo non in questo worktree, nessun cambio di branch); niente browser.
