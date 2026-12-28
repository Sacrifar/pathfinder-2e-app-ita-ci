# Revisione PR #699 — `claude/fix-blasonare-scudo` (0773ae804)

## Ricontrollo del delta (d9b3728b7): **approvabile, 0 alte, 0 medie, 0 basse**

Tre commit (7743d78b9, 95f0ac51b, d9b3728b7), 18 file. `git merge-tree` con `origin/lavoro/migliorie-6` attuale: pulito.

### B1 e F1: risolti
- **B1.** Un solo controllo, `isHeldShieldBroken` in `shieldStats.ts`: PF ≤ 0, oppure PF alla Soglia di Rottura o sotto, calcolata come nella casella dello scudo (`shieldStatsBeforeAdjustments` + `getShieldBrokenThreshold`). Lo usano Antimagia, Energia, Rinforziatore Scintillante, CA, Mettersi al Riparo, aure e regole proprie dello scudo.
  - Rinforziatore Scintillante si spegne perché `getDerivedToggles` non dà più `self:shield:raised` con lo scudo rotto. Il suo predicato lo richiede: test «Sparkling Targe: no tick».
- **F1.** La `Resistance` al personaggio è tolta da `featSupplementRules.ts`. La resistenza è una riga della casella dello scudo.

### Punto 1: uno scudo rotto non dà niente, tranne le penalità. Giusto
- **Regola.** Player Core, Broken: «A broken object can't be used for its normal function, nor does it grant bonuses» (l'eccezione è solo per le armature). Alzare uno scudo è la sua funzione: CA, Mettersi al Riparo e tutto ciò che dipende dallo scudo alzato cadono. Le regole che l'oggetto concede sono bonus, quindi cadono anche loro.
- **Regole proprie degli scudi.** Ho letto tutti i 126 scudi (Foundry e custom):
  - bonus di oggetto alle abilità (Medic's Shield, Helmsman's Recourse, Glamorous Buckler, Hippopotamus Klar);
  - bonus di circostanza ai TS (Cursebreak Bulwark, Dragonslayer's, Evil-Reflecting, Reflecting, Spellguard);
  - resistenze (Shield of Mental Fortitude, Starfall, Broadleaf);
  - aure (Forge Warden, Unified Legion);
  - Colpo e alterazioni di Lion's Shield.

  Sono tutti bonus o funzioni dell'oggetto, e il filtro li toglie. L'unica penalità è il −5 m alla Velocità di Sapling Shield espanso (`FlatModifier` negativo). Resta insieme alla sua `RollOption`, perché senza l'interruttore la penalità non si leggerebbe. Le `ItemAlteration` dello scudo espanso (PF, Durezza, CA) cadono. Il filtro «`FlatModifier` con numero negativo» copre l'unico caso esistente.
- **Mettersi al Riparo.** Prima la riga compariva con PF > 0, ora solo con lo scudo integro. Coerente con `getAC`, che già non dava il bonus dello scudo rotto.

### Punto 2: la resistenza di Blasonare l'Energia come riga di testo. Basta
- Il testo dice «The shield also gains resistance»: è dello scudo, non riduce i danni del personaggio.
- La scheda non calcola i danni che subisce lo scudo quando Blocca con lo Scudo. Non esiste un calcolo automatico: il giocatore toglie a mano i PF dello scudo, e la Durezza stessa è un numero mostrato. La riga «Resistenza dello scudo: freddo 7 …» accanto alla Durezza e alle note di Bloccare con lo Scudo è quindi il modo coerente di mostrarla.
- **Requisiti della riga:** scudo integro, interruttore del tipo acceso, dominio corrispondente; valore = metà del livello per difetto.
- **Testi:** IT ed EN presenti, con il nome «Blasonare l'Energia».

### Punto 3: gli interruttori «Energia (scudo)» solo con uno scudo integro. Giusto
- Le regole Energia dello scudo ora ci sono anche con gli interruttori spenti, col predicato sull'interruttore: sono loro a mettere gli interruttori nel pannello.
- Con lo scudo rotto, o senza scudo, spariscono: l'effetto non si può attivare. È la regola del pannello situazionale (solo voci che lì si attivano davvero).
- La scelta salvata non si cancella e torna quando lo scudo viene riparato.
- Gli interruttori dell'arma (1d4 / 1d6) non cambiano.

### Punto 4: allyBuffCatalogC1b, PF completi. Giustificato
- **Forge Warden** (PF 40, Soglia di Rottura 20) e **Unified Legion** (PF 64, Soglia di Rottura 32): con i vecchi 10 PF erano rotti, quindi i test sarebbero diventati rossi per la regola nuova, non per un errore. Valori confermati sui JSON.
- **Copertura aggiunta:** Forge Warden a 20 PF, alzato, non offre l'aura.

### Punto 5: Scudo Benedetto spostato in `championBlessingChoice.ts`. Spostamento puro
- `getSelectedBlessings`, `getBlessingSlots`, `getBlessedShieldReinforcingValue` e `getBlessedShieldStats` sono identici.
- L'unica riga cambiata è `hasBlessedShield(character)` → `getSelectedBlessings(character).includes('blessed-shield')`, che è proprio quello che faceva `hasBlessing`.
- `championBlessingSystem.ts` riesporta tutto, quindi i chiamanti restano validi.
- **Ciclo di import.** `shieldStats.ts` importa ora `championBlessingChoice`, che dipende solo da `classMetadata`, `shieldRunes`, `featSlotUsage` e `featIdMatch`. Le altre due dipendenze nuove, `equippedDefense` e `armorPenalties`, non hanno import di valori. Il delegato dichiara il controllo dei cicli nel giro mirato: la guardia dei cicli è in `test:guardie`, che il delegato non ha ancora lanciato (lo dichiara).

### Punto 6: commit 7743d78b9 (`fortuneEffects.test.ts`). Rosso sulla base, confermato
- **Origine.** La #694 (commit 89a00c5a4, «modellati gli effetti sull'arma scelta lasciati fuori») ha aggiunto `equipment-effects/effect-commanding-draw.json` a `effect-library.json`. È nella base (fcff85406).
- **I due test rossi sulla base**, verificati staticamente sul codice:
  1. `EXCLUDED` contiene «Commanding Draw», e il test controlla che nessun nome escluso sia in libreria;
  2. il ciclo sui `RollTwice` accetta un selettore non letto solo per Orchard's Endurance, e il selettore di Commanding Draw è quello dell'arma scelta (`{item|…}-attack`).

  Il delegato riporta «2 rossi», che corrispondono.
- **La correzione è giusta.** Commanding Draw esce dagli esclusi e diventa la seconda eccezione del ciclo. Il motivo è scritto: lo legge il Colpo dell'arma scelta, come prova `weaponChoiceEffects.lasciatiFuori.test.ts`. Unico difetto, solo estetico: manca lo spazio in `'Deck of Destiny','Instinct Crown'`.
- **`ruleCoverage.json`: da non toccare.** `ruleCoverage.ts:604` (nella base) avvolge già il rilevatore `RollTwice` con `isWeaponChoiceRule` per gli effetti in libreria: la regola di Commanding Draw risulta coperta senza voci ignorate.
- **`docs/report/sf2-effetti-fortuna.md`: da allineare, con una riga.** La tabella «Escluse» elenca ancora Commanding Draw, e l'elenco `EXCLUDED` del test rimanda a quel report. Basta una nota: «dalla #694 è in libreria, letto dal Colpo dell'arma scelta (weaponChoiceEffects.ts)». È fuori dal compito di questa PR e non è un rilievo: si può fare qui o con la prossima modifica ai documenti.

### Da ricontrollare nel browser (delta)
- Scudo a PF uguali alla Soglia di Rottura, alzato:
  - CA senza bonus;
  - nessuna spunta di Antimagia, Energia o Rinforziatore Scintillante;
  - niente Mettersi al Riparo;
  - nessuna offerta di aura.
- Sapling Shield espanso e rotto: il −5 m alla Velocità resta.
- Blasonare l'Energia con dominio: nella casella dello scudo c'è la riga della resistenza, con «freddo» e non «gelo», a 1440 e 375, in IT ed EN.

### Comandi (delta)
- `git fetch`, `git log` e `git diff 0773ae804..d9b3728b7`.
- `git show` di `situationalToggles.ts`, `classFeatureChoices.ts`, `sheetStats.ts`, `itemToggleStats.ts`, `championBlessingSystem.ts` (prima) e `championBlessingChoice.ts`.
- Script nello scratchpad sulle regole dei 126 scudi.
- HP dei due scudi delle aure dai JSON.
- Player Core: Broken.
- Su fcff85406: `git log -S` su `effect-library.json`, test della base, `ruleCoverage.ts` e `ruleCoverage.json`, `sf2-effetti-fortuna.md`.
- `git merge-tree` con la base.
- Nessun test lanciato.

---

Merge-base fcff85406. `git merge-tree` con `origin/lavoro/migliorie-6`: pulito. 11 file.

## Verdetto
**Da correggere: 0 alte, 0 medie, 1 bassa (B1).** C'è anche un fuori lista preesistente, F1: la resistenza di Blasonare l'Energia va al personaggio invece che allo scudo.

## Rilievi

### Alti
Nessuno.

### Medi
Nessuno.

### Bassi
**B1 — uno scudo rotto dà ancora il bonus ai tiri salvezza e la riga del Blocco.**
- **Regola.** Player Core, «Broken»: «A broken object can't be used for its normal function, nor does it grant bonuses — with the exception of armor».
- **Il codice della PR.** `emblazonShield.ts` decide solo da `character.equippedShield` e `shieldState.raised` (Antimagia), o dal solo scudo imbracciato (Energia). Non guarda i PF dello scudo.
- **Il resto della scheda lo fa già.** La CA esclude lo scudo rotto (`sheetStats.ts:203`, `isShieldBroken`). Il pannello Difesa mostra lo scudo come non alzato quando è rotto (`DefensePanel.tsx:475-476`).
- **Lo scenario.** Uno Scudo d'Acciaio con l'Antimagia, alzato, scende alla Soglia di Rottura:
  - nella CA il +2 sparisce;
  - il tiro salvezza offre ancora la spunta +2 «Contro un incantesimo o un effetto magico»;
  - il riquadro dice ancora «Blocco con lo Scudo anche contro i danni degli incantesimi dei nemici».

  Lo stesso succede con l'Energia, anche a scudo abbassato.
- **Correzione.** In `getEmblazonShieldRules` e `getShieldBlockNotes` niente per uno scudo rotto, con la stessa prova di `sheetStats.ts`: PF ≤ 0 oppure `isShieldBroken` sulla Soglia di `getShieldDisplayStats`. Serve un test per tutti e due i talenti.
- **Rinforziatore Scintillante.** Ha lo stesso buco (`classFeatureChoices.ts:271`, solo `shieldState.raised`). Conviene chiuderlo insieme, con la stessa funzione. È codice preesistente, quindi da solo sarebbe un fuori lista.

## Fuori lista (preesistente, da assegnare subito)
**F1 — la resistenza di Blasonare l'Energia (scudo) va al personaggio.**
- **Testo.** «The **shield** also gains resistance to that damage type equal to half your level if you have a domain spell…».
- **Il codice.** `featSupplementRules.ts` (`emblazon-energy`) mette una `Resistance` del personaggio. `clericSupplement.test.ts:51-52` lo conferma: `sh.resistances` ha freddo 7.
- **Cosa succede al tavolo.** Il chierico di 14° si toglie 7 danni da freddo da ogni colpo, mentre la regola li toglie solo al danno che lo scudo assorbe con Blocco con lo Scudo.
- **Correzione.** Togliere la regola dalle resistenze del personaggio. La resistenza va scritta come riga dello scudo nel riquadro, «resistenza al freddo 7 dello scudo», accanto alla riga del Blocco che questa PR aggiunge.

## Controllato

### Regole (description JSON e Player Core)
- **Blasonare l'Antimagia, scudo:** «When the wielder has the shield raised, they gain the shield's circumstance bonus to saving throws against magic, and they can use Shield Block against damage from their enemies' spells».
  - Il bonus è una spunta del tiro salvezza, che compare solo a scudo alzato, con lo scudo scelto e imbracciato.
  - Il valore viene da `getShieldAcBonus`, come in Foundry (`@actor.heldShield.acBonus`).
  - La scelta «arma o scudo» tiene il flag `weapon`: gli effetti già salvati restano sull'arma.
- **Blasonare l'Energia, scudo:** «The wielder gains the shield's circumstance bonus to saving throws against that damage type and can use Shield Block against damage of that type».
  - Lo scudo alzato non è richiesto: confermato dal testo (Player Core pag. 117 e description) e dalla regola Foundry di `effect-emblazon-energy.json`, che non ha `self:shield:raised` nel predicato.
  - **La scelta di W è giusta.**
- **Parata.** Resta una riga di testo nel riquadro dello scudo: la reazione si usa a mano.
- **Livello.** `effectLevelOnSheet` per l'Antimagia, `characterHasEffectiveFeatId` (slug e `_id`) per l'Energia.

### Pannello situazionale
- Nessun interruttore né riga di conferma nuovi.
- L'Energia usa gli interruttori «Blasonare l'Energia (scudo): tipo» che c'erano già.
- Le spunte nuove stanno nell'elenco dei modificatori del tiro, come quella del Rinforziatore Scintillante. Lo prova il test `emblazonShield.test.ts` («adds no switch or confirmation row»).

### Rinforziatore Scintillante: nessun doppione
- Rinforziatore Scintillante e Antimagia danno entrambi un bonus di circostanza ai TS contro la magia, pari al bonus dello scudo.
- Spuntati insieme non si sommano: `stackOptionalBonus` tiene solo il più alto per i tipi `circumstance`, `status` e `item`.
- Sono due righe da fonti diverse, una per ciascun talento: è giusto.

### Testi IT/EN
Chiavi presenti in entrambi i dizionari:
- `defense.blockMagic` / `defense.blockEnergy`;
- `effects.onShieldSaves`;
- `situational.situation.defend-against-magic`;
- `item:damage:type:acid|cold|electricity|fire|sonic`.

I nomi coincidono col catalogo: Blasonare l'Antimagia, Blasonare l'Energia, Blocco con lo Scudo, Stratagemma Ispirato (ora con la maiuscola). I tipi di danno sono quelli del glossario: «freddo», «elettricità», «sonori».

Le etichette nuove cambiano anche altrove, come dichiarato: la condizione del Rinforziatore Scintillante ora ha un nome italiano e le spunte `item:damage:type:` dicono «Danni da …». Per un tiro salvezza «Danni da fuoco» si legge come «contro danni da fuoco»: va bene.

## Da ricontrollare nel browser
- La tabella del report del delegato (scheda K), a 1440 e 375, in IT e in EN.
- Dopo la correzione di B1: scudo alzato portato sotto la Soglia di Rottura. Non devono comparire né la spunta né la riga del Blocco.

## Comandi eseguiti
- `git fetch`, `git merge-base`, `git diff --stat` e lettura completa del diff del codice (234 righe).
- `git merge-tree` con `lavoro/migliorie-6`: pulito.
- `git show` delle description e delle regole Foundry di Emblazon Energy, `effect-emblazon-energy` ed Emblazon Antimagic.
- Grep nel Player Core: Emblazon Energy e la regola «Broken».
- `git grep` di Sparkling Targe, `getShieldAcBonus`, `isShieldBroken`, `stackOptionalBonus`, `emblazon-energy-shield` e dei nomi italiani.
- Nessun test lanciato.
